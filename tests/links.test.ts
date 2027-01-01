import { it, expect } from 'vitest'
import {
  advance,
  assign,
  commuterStart,
  expand,
  models,
  openRoute,
  preset,
  retire,
  stats,
  type Game,
  windowSec,
} from '../src/engine'
import {
  connecting,
  connectionIncome,
  forecastLinks,
  linkBoard,
  onward,
  planeLinks,
  specialize,
  transfers,
  validateLinks,
} from '../src/links'
import { parseSave } from '../src/store'
import { develop } from '../src/port'

function shuttle() {
  const s = commuterStart()
  Object.assign(s, { cash: 1e11, miles: 1e9, flights: 80 })
  s.planes[0].back = true
  s.planes[0].sec = 0
  expect(openRoute(s, 0, 'SFO', 'SMF', 1)).toBeDefined()
  return s
}
it('pairs actual directed services, pays per leg and skips the departure inside the transfer minimum', () => {
  const s = shuttle(),
    [x, y] = s.planes
  const a = stats(s, x),
    b = stats(s, y),
    balance = s.cash
  // LAX inbound at 36; SMF leaves at 42 (too soon) and 84. Arrival at 105.
  expect([a.duration, b.duration]).toEqual([36, 21])
  advance(s, 35.875)
  expect(connectionIncome(s)).toBe(0)
  advance(s, 0.125)
  const n = connecting(s, 'SFO')
  expect(n).toBeGreaterThan(0)
  expect(onward(s, 'SFO')[0]).toMatchObject({ wait: 48, n, code: 'SMF' })
  expect(connectionIncome(s)).toBe(Math.round(0.38 * a.ticket) * n)
  expect(x.earned).toBe(a.net + connectionIncome(s))
  expect(transfers(s)).toBe(0)
  advance(s, 68.875)
  expect(transfers(s)).toBe(0)
  advance(s, 0.125)
  expect(transfers(s)).toBe(n)
  expect(s.links?.extra).toEqual(0)
  expect(s.pax).toBe((x.flights + y.flights) * 24)
  expect(s.cash).toBe(balance + x.earned + y.earned)
  expect(s.gross).toBe(x.flights * a.gross + y.flights * b.gross + connectionIncome(s))
})
it('starts on the National earning turn including during a long absence; no pre-unlock payouts', () => {
  const s = shuttle()
  s.flights = 78
  const offline = structuredClone(s)
  advance(s, 36)
  expect(s.links).toBeUndefined()
  advance(s, 1200)
  advance(offline, 1236)
  expect(transfers(s)).toBeGreaterThan(0)
  expect(offline).toEqual(s)
})
it('never routes via a spoke, freighter, or back on the same aircraft', () => {
  const s = shuttle()
  s.unlock = true
  retire(s, s.planes[1])
  openRoute(s, 0, 'LAX', 'LAS', 1)
  openRoute(s, 4, 'SFO', 'JFK', 1)
  advance(s, 3600)
  expect(connectionIncome(s)).toBe(0)
  expand(s, 'LAX')
  advance(s, 3600)
  expect(transfers(s)).toBeGreaterThan(0)
})
it('cancels a deleted onward leg, not a ticket already delivered to the hub', () => {
  const s = shuttle()
  advance(s, 36)
  const reroute = parseSave(JSON.stringify(s)),
    keep = structuredClone(s)
  expect(retire(s, s.planes[1])).toBe(true)
  expect(connecting(s, 'SFO')).toBe(0)
  expect(assign(reroute, reroute.planes[1], 'LAX', 'SAN', 1)).toBe(true)
  expect(connecting(reroute, 'SFO')).toBe(0)
  retire(keep, keep.planes[0])
  const count = connecting(keep, 'SFO')
  for (const game of [s, reroute, keep]) advance(game, 600)
  expect(transfers(s) + transfers(reroute)).toBe(0)
  expect(transfers(keep)).toBe(count)
  expect(count).toBeGreaterThan(0)
})
it('uses idle seats on a widebody and batches the regional flights that feed it', () => {
  const s = shuttle()
  s.unlock = true
  const before = structuredClone(s)
  const preview = forecastLinks(s, 6, 'SFO', 'HND', 1)
  expect(s).toEqual(before)
  const p = openRoute(s, 6, 'SFO', 'HND', 1)!
  expect(planeLinks(s, p)).toEqual(preview)
  expect(preview.pax).toBeGreaterThan(0)
  expect(linkBoard(s)[0].pairs.some((x) => x.groups > 1)).toBe(true)
  advance(s, 3600)
  expect(s.links?.extra).toBeGreaterThan(0)
  expect(s.pax).toBe(s.planes.reduce((n, p) => n + stats(s, p).pax * p.flights, 0) + s.links!.extra)
  expect(s.pax).toBeLessThanOrEqual(s.planes.reduce((n, p) => n + models[p.m].seats * p.flights, 0))
})
it('competing hubs cannot sell the same city pair, or sell seats twice on shared links', () => {
  const s = preset(18)
  const markets = new Set<string>()
  for (const hub of linkBoard(s)) {
    const load = new Map<number, number>()
    for (const p of hub.pairs) {
      const key = [p.a.code, p.b.code].sort().join('')
      expect(markets.has(key)).toBe(false)
      markets.add(key)
      expect(p.n).toBeLessThanOrEqual(p.demand)
      for (const x of [p.a, p.b]) {
        const seats = (load.get(x.p.id) ?? 0) + p.n / (x.duration * 2 === p.cycle ? 1 : p.groups)
        expect(seats).toBeLessThanOrEqual(models[x.p.m].seats * 0.4)
        load.set(x.p.id, seats)
      }
    }
  }
  expect(markets.size).toBeGreaterThan(3)
})
it('strategies preview real changes, need Operations, and never pay twice on application', () => {
  const s = preset(18)
  expect(specialize(s, 'SFO', 'Feeders')).toBe(false)
  expect(develop(s, 'ops')).toBe(true)
  const before = structuredClone(s),
    preview = linkBoard(s, 'SFO', 'Feeders')
  expect(preview).not.toEqual(linkBoard(s))
  expect(s).toEqual(before)
  expect(specialize(s, 'SFO', 'Feeders')).toBe(true)
  expect(specialize(s, 'SFO', 'Feeders')).toBe(false)
  expect(linkBoard(s)).toEqual(preview)
  expect(s.cash).toBe(before.cash)
})
it('matches offline, sliced and reloaded settlements through market, strategy and timetable changes', () => {
  const s = preset(18)
  s.auto = true
  s.cash = 1e11
  expect(develop(s, 'hotel')).toBe(true)
  expect(develop(s, 'ops')).toBe(true)
  const cp = parseSave(JSON.stringify(s))
  const check = (seconds: number) => {
    advance(s, seconds)
    for (let left = seconds; left > 0; left -= 57.25) advance(cp, Math.min(left, 57.25))
    // Decimal seconds can differ by sub-nanoseconds across chunk sizes.
    const read = (g: Game) => ({ ...g, planes: g.planes.map((p) => ({ ...p, sec: p.sec.toFixed(7) })) })
    expect(read(s)).toEqual(read(cp))
    expect(parseSave(JSON.stringify(cp))).toEqual(cp)
  }
  check(123.125)
  for (const g of [s, cp]) {
    specialize(g, 'SFO', 'Express')
    develop(g, 'bags')
    develop(g, 'intl')
  }
  check(windowSec * 2)
  expect(s.port!.lots.hotel.earned).toBeGreaterThan(0)
}, 20000)
it('rejects malformed bookings and impossible historical totals', () => {
  const s = shuttle()
  advance(s, 36)
  for (const corrupt of [
    null,
    { gross: -1 },
    { completed: s.pax },
    { policy: { SFO: 'Bogus' } },
    { pending: { '-1': [] } },
    { pending: { 2: [{ flight: 5, n: 99, extra: 0, closed: false }] } },
  ]) {
    const copy = { ...s, links: corrupt && { ...s.links, ...corrupt } } as Game
    expect(validateLinks(copy)).toBe(false)
    expect(() => parseSave(JSON.stringify(copy))).toThrow()
  }
})
