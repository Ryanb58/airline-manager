import { it, expect } from 'vitest'
import {
  advance,
  airlineYear,
  buy,
  buyDemo,
  commuterStart,
  dispatchIdle,
  exchange,
  fresh,
  hire,
  idlePlan,
  models,
  onDuty,
  openRoute,
  preset,
  resume,
  retire,
  salary,
  schedule,
  windowSec,
} from '../src/engine'
import { parseSave } from '../src/store'

function funded(s = fresh()) {
  s.cash = salary + 200000
  s.flights = 6
  s.miles=2022
  return s
}
it('locks manager actions and refuses an unaffordable hire or a second salary', () => {
  const s = fresh(),
    before = structuredClone(s)
  expect(hire(s)).toBe(false)
  expect(schedule(s, 'SFO', 0, ['LAS'], 0)).toBe(false)
  expect(dispatchIdle(s, 'SFO', false)).toBe(0)
  expect(s).toEqual(before)
  s.cash = 100000
  expect(hire(s)).toBe(true)
  expect(s.cash).toBe(0)
  s.cash = 100000
  expect(hire(s)).toBe(false)
  expect(s.cash).toBe(100000)
  expect(s.manager).toEqual({ until: 7 * 86400, years: 1 })
})
it('expires exactly at year end with no renewal, purchase, or loss of existing service', () => {
  const s = funded()
  hire(s)
  advance(s, airlineYear - 1)
  expect(onDuty(s)).toBe(true)
  const prior = s.cash,
    gross = s.gross,
    cost = s.cost
  expect(schedule(s, 'SFO', 0, ['LAS'], 0)).toBe(true)
  advance(s, 1)
  expect(onDuty(s)).toBe(false)
  expect(s.order).toBeUndefined()
  advance(s, airlineYear * 2)
  expect(s.cash).toBe(prior + s.gross - gross - (s.cost - cost))
  expect(s.planes).toHaveLength(1)
  expect(s.gross).toBeGreaterThan(gross)
  expect(schedule(s, 'SFO', 0, ['LAS'], 0)).toBe(false)
  expect(hire(s)).toBe(true)
  expect(s.manager?.years).toBe(2)
  expect(s.order).toBeUndefined()
})
it('commits a preview of compatible idle aircraft only, at no additional cost', () => {
  const s = funded()
  buy(s, 0)
  buy(s, 0)
  hire(s)
  const prior = structuredClone(s)
  const plan = idlePlan(s, 'LAX', true)
  expect(s).toEqual(prior)
  expect(plan.length).toBe(2)
  expect(dispatchIdle(s, 'LAX', true)).toBe(2)
  expect(s.planes.slice(1).map((p) => p.b)).toEqual(plan.map((p) => p.b))
  expect(s.planes[0]).toEqual(prior.planes[0])
  expect(s.cash).toBe(prior.cash)
  expect(dispatchIdle(s, 'LAX', true)).toBe(0)
})
it('rejects invalid authority and stops on conflicting manual routes, without charging', () => {
  const s = funded()
  hire(s)
  for (const stops of [
    [],
    ['LAS', 'LAS'],
    ['LAX'],
    ['JFK'],
    ['bad'],
    ['LAS', 'SAN', 'SJC', 'SMF', 'RNO', 'FAT'],
  ])
    expect(schedule(s, 'SFO', 0, stops, 0)).toBe(false)
  expect(schedule(s, 'SFO', 0, ['LAS'], -1)).toBe(false)
  expect(schedule(s, 'SFO', 0, ['LAS'], 0)).toBe(true)
  expect(schedule(s, 'SFO', 0, ['FAT'], 0)).toBe(false)
  openRoute(s, 0, 'SFO', 'LAS', 1)
  advance(s, 60)
  expect(s.order).toBeUndefined()
  expect(s.dispatch).toMatchObject({ spent: 0, stopped: true })
  expect(s.planes.length).toBe(2)
})
it('keeps the approved reserve even across a sale, and buys no more than one plane each minute', () => {
  const s = funded()
  s.t = windowSec * 4 - 60
  hire(s)
  expect(schedule(s, 'SFO', 0, ['LAS', 'SAN'], 36000)).toBe(true)
  s.cash = 35000
  advance(s, 60)
  expect(s.planes.length).toBe(1)
  s.cash = 74000
  advance(s, 60)
  expect(s.planes.length).toBe(2)
  expect(s.cash).toBeGreaterThanOrEqual(36000)
  expect(s.dispatch?.spent).toBe(32400)
  expect(s.order?.stops).toEqual(['SAN'])
  advance(s, 60)
  expect(s.planes.length).toBe(2)
  advance(s, 3600)
  expect(s.planes.length).toBe(3)
  expect(s.dispatch?.spent).toBe(64800)
})
it('resolves offline orders identically to stepwise play; reloads do not buy twice', () => {
  const s = funded(commuterStart())
  hire(s)
  s.t = windowSec - 150.5
  s.cash = 0
  expect(schedule(s, 'SFO', 1, ['LAS', 'SAN', 'PHX'], 128000)).toBe(true)
  const copy = parseSave(JSON.stringify(s))
  const now = s.wall + 36000000
  for (let i = 0; i < 36000; i++) advance(s, 1)
  resume(copy, now)
  resume(copy, now)
  expect(copy.dispatch?.opened).toBe(3)
  expect(copy).toEqual({ ...s, wall: now })
  expect(copy.cash).toBe(copy.gross - copy.cost - copy.dispatch!.spent)
})
it('orders that cannot be financed stop at expiry, without interfering with clock rollback', () => {
  const s = funded()
  s.unlock = true
  hire(s)
  s.cash = 0
  const wall = s.wall
  expect(schedule(s, 'SFO', 7, ['JFK'], 0)).toBe(true)
  resume(s, wall - 86400000)
  expect(s.t).toBe(0)
  expect(s.order).toBeTruthy()
  advance(s, airlineYear * 2)
  expect(s.order).toBeUndefined()
  expect(s.planes.length).toBe(1)
})
it('validates orders and salaries in imports, while preserving pre-manager saves', () => {
  const s = funded()
  expect(parseSave(JSON.stringify(s))).toEqual(s)
  hire(s)
  schedule(s, 'SFO', 0, ['LAS'], 36000)
  expect(parseSave(JSON.stringify(s))).toEqual(s)
  for (const patch of [
    { manager: undefined },
    { manager: { years: 1, until: airlineYear + 1 } },
    { order: { ...s.order, reserve: -1 } },
    { order: { ...s.order, stops: ['x'] } },
    { exchangeDay: 3 },
  ])
    expect(() => parseSave(JSON.stringify({ ...s, ...patch }))).toThrow()
})
it('only sells one demonstrator per day and bases resale on actual purchase price', () => {
  const s = fresh()
  s.cash = 30000
  expect(buyDemo(s, 0, 0)).toBeUndefined()
  advance(s, 60)
  const before = s.cash,
    plane = buyDemo(s, 0, 0)!
  expect(plane.paid).toBe(27000)
  expect(s.cash).toBe(before - 27000)
  retire(s, plane)
  expect(s.cash).toBe(before - 27000 + 17550)
  expect(buyDemo(s, 0, 0)).toBeUndefined()
  advance(s, 86400)
  const deal = exchange(s)
  expect(deal.available).toBe(true)
  s.cash = deal.paid
  expect(buyDemo(s, deal.m, 0)).toBeUndefined()
  expect(buyDemo(s, deal.m, 1)?.paid).toBe(models[deal.m].price * 0.75)
})
it('supports a funded airline with hundreds of planes through a year of idle time', () => {
  const s = preset(260)
  hire(s)
  advance(s, airlineYear)
  expect(s.planes).toHaveLength(260)
  expect(onDuty(s)).toBe(false)
  expect(parseSave(JSON.stringify(s))).toEqual(s)
})
