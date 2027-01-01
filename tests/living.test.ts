import { it, expect } from 'vitest'
import { fresh, advance, resume, stats, openRoute, retire, preset, models } from '../src/engine'
import { develop, expandPort, recruit, promote, projects, specialize, level } from '../src/port'
import { parseSave } from '../src/store'
import { regularIndex, traveler } from '../src/traveler'
import { book, options } from '../src/stories'
import { commission } from '../src/parade'
import { settleLinks } from '../src/links'
import { settleWorld } from '../src/festivals'
import { settlePatches } from '../src/patches'

it('imports an unextended v2 airline once without backdating a single receipt or passenger', () => {
  const s = fresh()
  advance(s, 210.25)
  const legacy = { ...s, edition: undefined, regulars: undefined }
  const loaded = parseSave(JSON.stringify(legacy))
  expect(loaded).toEqual({ ...legacy, edition: 1 })
  expect(loaded.links).toBeUndefined()
  expect(loaded.port).toBeUndefined()
  expect(loaded.story).toBeUndefined()
  expect(() => parseSave(JSON.stringify({ ...loaded, edition: 2 }))).toThrow(/newer/)
  expect(parseSave(JSON.stringify(loaded))).toEqual(loaded)
  const p = loaded.planes[0],
    i = regularIndex(p)
  expect(traveler(loaded, i, p.id).flights).toBe(0)
  advance(loaded, stats(loaded, p).duration - p.sec)
  expect(traveler(loaded, i, p.id).flights).toBe(1)
  expect(regularIndex(p)).toBe((i + 1) % 16)
})

it('counts filled seats by direction once for a destination event and the Vegas patch', () => {
  const s = fresh()
  Object.assign(s, { cash: 1e12, unlock: true, miles: 1e9 })
  const p = openRoute(s, 5, 'SFO', 'LAS', 2)!
  expect(p).toBeDefined()
  advance(s, 0.01)
  const e = s.world!.live
  e.code = 'LAS'
  e.kind = 0
  const q = stats(s, p),
    n = 8
  const fills = settleLinks(s, s.t + q.duration * n)?.get(p)
  expect(fills?.toB).toBeGreaterThan(0)
  expect(fills!.toB + (q.pax * n) / 2).toBeLessThanOrEqual((models[p.m].seats * n) / 2)
  settleWorld(s, p, q, n, fills)
  settlePatches(s, p, q, n, fills!.toB)
  expect(e.done).toEqual((q.pax * n) / 2 + fills!.toB)
  expect(s.patches?.vegas).toBe(e.done)
})

it('carries a story, airport, promotion, event and bank through the same offline week, without paying twice', () => {
  const s = preset(18)
  s.cash = 5e11
  s.auto = true
  expect(develop(s, 'cafe')).toBe(true)
  expect(develop(s, 'hotel')).toBe(true)
  expect(recruit(s, 0)).toBe(true)
  expect(recruit(s, 0)).toBe(false)
  const trip = options(s, 0)[0]
  expect(book(s, trip)).toBe(true)
  expect(book(s, trip)).toBe(false)
  const twin = parseSave(JSON.stringify(s)),
    start = s.wall
  for (let elapsed = 0; elapsed < 604800;) {
    elapsed = Math.min(604800, elapsed + 373)
    resume(twin, start + elapsed * 1000)
  }
  resume(s, start + 604800000)
  // Elapsed subsecond flight phases have different floating point sums.
  // All money, passengers, schedules and rewards must still be exact.
  const withoutChart = ({ trace, planes, ...rest }: typeof s) => ({
    ...rest,
    planes: planes.map((p) => ({ ...p, sec: p.sec.toFixed(8) })),
  })
  expect(withoutChart(twin)).toEqual(withoutChart(s))
  const copy = parseSave(JSON.stringify(s))
  resume(copy, copy.wall)
  resume(copy, start)
  expect(copy).toEqual(s)
  expect(s.story?.tickets).toHaveLength(1)
  expect(s.port?.lots.hotel.earned).toBeGreaterThan(0)
  expect(promote(s, 0)).toBe(true)
  expect(promote(s, 0)).toBe(false)
  expect(parseSave(JSON.stringify(s))).toEqual(s)
}, 20000)

it('survives simultaneous upgrades, plane retirement and a loaded 300-plane suspension', () => {
  const s = preset(300)
  s.cash = 1.6e13
  s.auto = true
  for (const p of projects) {
    if (p.key === 'tower') break
    for (const _ of p.prices) {
      if (!develop(s, p.key)) {
        expect(expandPort(s)).toBe(true)
        expect(develop(s, p.key)).toBe(true)
      }
    }
    expect(level(s, p.key)).toBe(p.prices.length)
  }
  for (let i = 0; i < 10; i++) expect(recruit(s, i)).toBe(true)
  expect(commission(s, 12)).toBe(true)
  expect(commission(s, 12)).toBe(false)
  expect(s.planes.length).toBe(300)
  advance(s, 28800)
  for (const which of [1, 2, 0]) expect(specialize(s, which)).toBe(true)
  const copy = parseSave(JSON.stringify(s))
  expect(copy).toEqual(s)
  const plane = copy.planes.find((p) => copy.links?.pending[p.id])!
  expect(plane).toBeDefined()
  expect(retire(copy, plane)).toBe(true)
  expect(retire(copy, plane)).toBe(false)
  advance(copy, 300)
  expect(parseSave(JSON.stringify(copy))).toEqual(copy)
}, 20000)
