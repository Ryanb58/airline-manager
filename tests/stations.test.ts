import { it, expect } from 'vitest'
import { advance, blocked, capacity, fresh, openRoute, retire, snapshot } from '../src/engine'
import {
  claimGate,
  competition,
  desk,
  host,
  interval,
  localMarket,
  prices,
  promote,
  vip,
} from '../src/stations'
import { parseSave } from '../src/store'
function start() {
  const s = fresh()
  s.cash = 500000
  s.miles = 10000
  openRoute(s, 0, 'SFO', 'SBA', 1)
  advance(s, 120)
  return s
}
it('reveals just one guest on a growing network and enforces the cooldown', () => {
  const first = fresh()
  advance(first, 5000)
  expect(vip(first)).toBeNull()
  const s = start()
  expect(competition(s)).toBe(false)
  expect(vip(s)?.code).toBe('SFO')
  expect(promote(s, 'SFO')).toBe(false)
  const cash = s.cash
  expect(host(s, 'LAX')).toBe(false)
  expect(host(s, 'SFO')).toBe(true)
  expect(host(s, 'SFO')).toBe(false)
  expect(s.cash).toBe(cash + 4000)
  expect(competition(s)).toBe(true)
  advance(s, 899)
  expect(vip(s)).toBeNull()
  advance(s, 1)
  expect(vip(s)?.code).not.toBe('SFO')
})
it('earns a usable third gate on flights alone and preserves it through a save', () => {
  const s = start()
  advance(s, 30) // Reach six flights for the fourth hangar slot.
  openRoute(s, 0, 'LAX', 'SBA', 1)
  openRoute(s, 0, 'SFO', 'SAN', 1)
  expect(competition(s)).toBe(true)
  expect(claimGate(s, 'SBA')).toBe(false)
  expect(blocked(s, 0, 'SBA', 'SAN')).toBe('No gates')
  advance(s, 900)
  const m = localMarket(s, 'SBA')
  expect(m.shares.reduce((a, b) => a + b)).toBe(100)
  expect(claimGate(s, 'SBA')).toBe(true)
  expect(claimGate(s, 'SBA')).toBe(false)
  expect(openRoute(s, 0, 'SBA', 'SAN', 1)).toBeDefined()
  advance(s, 3600)
  expect(capacity(parseSave(JSON.stringify(s)), 'SBA')).toBe(3)
})
it('charges once per rank, handles fractional ticks, and settles offline with the same automatic gate and tips', () => {
  const s = start()
  advance(s, 0.25)
  host(s, 'SFO')
  s.cash = prices[0] - 1
  expect(promote(s, 'SFO')).toBe(false)
  s.cash = prices.reduce((a, b) => a + b)
  for (const price of prices) {
    const before = s.cash
    expect(promote(s, 'SFO')).toBe(true)
    expect(s.cash).toBe(before - price)
  }
  expect(s.cash).toBe(0)
  expect(promote(s, 'SFO')).toBe(false)
  expect(desk(s, 'SFO').gate).toBe(false)
  const online = parseSave(JSON.stringify(s)),
    before = snapshot(s)
  advance(s, 86400)
  for (let i = 0; i < 86400; i += 30) advance(online, 30)
  expect(s.desks).toEqual(online.desks)
  expect(s.cash).toBe(online.cash)
  expect(snapshot(s).tips - before.tips).toBe(32 * 12000)
  expect(snapshot(s).gates - before.gates).toBe(1)
})
it('does not pay a manager for a closed station or accrue a backlog', () => {
  const s = start()
  host(s, 'SFO')
  promote(s, 'SFO')
  advance(s, 900)
  const code = vip(s)!.code
  host(s, code)
  promote(s, code)
  retire(
    s,
    s.planes.find((p) => p.b === code)!,
  )
  const previous = desk(s, code).bonus
  advance(s, interval * 4)
  expect(desk(s, code).bonus).toBe(previous)
  openRoute(s, 0, 'SFO', code, 1)
  advance(s, interval)
  expect(desk(s, code).vips).toBe(2)
})
it('loads legacy games without reconstructing past routes and rejects corrupt manager clocks', () => {
  const s = start()
  delete s.desks
  expect(parseSave(JSON.stringify(s)).desks).toBeUndefined()
  host(s, 'SFO')
  promote(s, 'SFO')
  desk(s, 'SFO').next = s.t
  expect(() => parseSave(JSON.stringify(s))).toThrow()
})

it('lets the player direct one invitation to a different active airport', () => {
  const s = start()
  expect(host(s, 'JFK', true)).toBe(false)
  expect(host(s, 'SBA', true)).toBe(true)
  expect(host(s, 'SFO', true)).toBe(false)
  expect(promote(s, 'SBA')).toBe(true)
  advance(s, 900)
  expect(host(s, 'SBA', true)).toBe(false)
})
