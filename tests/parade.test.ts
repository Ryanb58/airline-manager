import { expect, it } from 'vitest'
import { fresh, stats } from '../src/engine'
import { cities } from '../src/cities'
import { available, commission, paradePaints, validateParade, works } from '../src/parade'

it('locks at license, milestone and exact budget; purchase persists without changing profits', () => {
  const s = fresh(),
    p = s.planes[0]
  s.cash = 25e9
  s.tons = 5e6
  expect(commission(s, 0)).toBe(false)
  s.flights = 4e5
  s.pax = 120e6
  s.tons--
  expect(available(s)).toBe(0)
  s.tons++
  expect(available(s)).toBe(1)
  s.cash--
  expect(commission(s, 0)).toBe(false)
  s.cash++
  const q = stats(s, p)
  expect(commission(s, 0)).toBe(true)
  expect(s.cash).toBe(0)
  expect(stats(s, p)).toEqual(q)
  s.cash = 25e9
  expect(commission(s, 0)).toBe(false)
  expect(s.parade?.flying).toBe(0)
  expect(paradePaints(s)).toEqual([[works[0].name, works[0].color]])
})

it('supports every collection with no sequential purchase requirement', () => {
  const s = fresh()
  s.cash = 10.5e12
  s.flights = 7500000
  s.tons = 2e8
  s.planes[0].flights = 1e6
  s.visited = cities.map((c) => c.code)
  expect(available(s)).toBe(16)
  for (let id = 15; id >= 0; id--) expect(commission(s, id)).toBe(true)
  s.planes[0].m = 5
  expect(validateParade(s)).toBe(true)
  expect(available(s)).toBe(0)
  expect(s.cash).toBe(0)
})

it('validates old saves and rejects corrupted displays', () => {
  const s = fresh()
  expect(validateParade(s)).toBe(true)
  for (const parade of [
    null,
    {},
    { owned: [1], flying: 0 },
    { owned: [1, 1], flying: 1 },
    { owned: [16], flying: null },
    { owned: [0.5], flying: null },
  ])
    expect(validateParade(Object.assign({}, s, { parade }))).toBe(false)
})
