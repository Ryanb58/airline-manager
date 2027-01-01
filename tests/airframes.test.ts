import { expect, it } from 'vitest'
import {
  advance,
  buy,
  claim,
  commuterStart,
  defaultModel,
  fit,
  fresh,
  hire,
  models,
  openRoute,
  quote,
  schedule,
  stats,
} from '../src/engine'

it('starts inbound to SFO, settles Bluebell after 29 seconds and funds another charter', () => {
  const s = fresh()
  const p = s.planes[0]
  expect(p).toMatchObject({ id: 1, name: 'Bluebell', m: 8, a: 'SFO', b: 'LAX' })
  expect(p.sec).toBeLessThan(stats(s, p).air)
  expect(p.back).toBe(true)
  expect(stats(s, p).turn).toBeGreaterThanOrEqual(20)
  expect(defaultModel(s)).toBe(8)
  advance(s, 28)
  expect(s.flights).toBe(0)
  advance(s, 1)
  expect([s.flights, s.pax, s.tons]).toEqual([1, 3, 0])
  expect(claim(s)).toBe(true)
  expect(buy(s, 0)).toBeUndefined()
  expect(openRoute(s, defaultModel(s), 'SFO', 'SAN', 1)?.m).toBe(8)
  expect(commuterStart().planes[0].m).toBe(0)
})

it.each([8, 9, 10, 11])('dispatches and refits Local model %i', (m) => {
  const s = fresh()
  s.cash = 200000
  expect(quote(s, m, 'SFO', 'LAX').net).toBeGreaterThan(0)
  expect(hire(s)).toBe(true)
  expect(schedule(s, 'SFO', m, ['MRY'], 0)).toBe(true)
  advance(s, 60)
  const p = s.planes[1]
  expect(p).toMatchObject({ m, a: 'SFO', b: 'MRY' })
  const before = stats(s, p)
  expect(fit(s, p)).toBe(true)
  expect(s.cash).toBeGreaterThan(0)
  expect(stats(s, p).cost).toBeLessThan(before.cost)
  expect(buy(s, 1)).toBeUndefined()
  expect(buy(s, models.length)).toBeUndefined()
})
