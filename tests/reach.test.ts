import { it, expect } from 'vitest'
import { cities } from '../src/cities'
import {
  advance,
  blocked,
  fresh,
  hire,
  openRoute,
  opportunities,
  resume,
  retire,
  schedule,
  stats,
} from '../src/engine'
import { accessible, legMiles, reach, zone, zones } from '../src/reach'
import { parseSave } from '../src/store'
import { reading, trend } from '../src/logbook'

it('every airport has exactly one unlock, including shared country/continent boundaries', () => {
  const s = fresh()
  expect(zones.flatMap((z) => z.airports)).toHaveLength(cities.length)
  expect(cities.every((c) => zone[c.code])).toBe(true)
  for (const z of zones) {
    expect(z.airports.length).toBeGreaterThan(0)
    s.miles = z.miles - 1
    expect(z.airports.every((c) => !accessible(s, c.code) || s.visited.includes(c.code))).toBe(true)
    s.miles++
    expect(reach(s)).toBe(z.index)
    expect(z.airports.every((c) => accessible(s, c.code))).toBe(true)
  }
  expect(blocked(s, 0, 'SFO', 'LHR')).toBe('Out of range')
})
it('opens Nevada with the first completed leg and never spends miles', () => {
  const s = fresh()
  s.cash = 1000000
  const plane = s.planes[0],
    q = stats(s, plane)
  advance(s, q.duration - plane.sec - 0.25)
  expect(s.miles).toBe(0)
  expect(opportunities(s, 0, 'SFO').some((r) => r.b === 'LAS')).toBe(false)
  expect(openRoute(s, 0, 'SFO', 'LAS', 1)).toBeUndefined()
  expect(hire(s)).toBe(true)
  expect(schedule(s, 'SFO', 0, ['LAS'], 0)).toBe(false)
  advance(s, 0.25)
  expect(s.miles).toBe(337)
  expect(reach(s)).toBe(1)
  const p = openRoute(s, 0, 'SFO', 'LAS', 1)!
  expect(p).toBeDefined()
  advance(s, 100)
  const miles = plane.flights * legMiles(q.km) + p.flights * legMiles(stats(s, p).km)
  expect(retire(s, p)).toBe(true)
  expect(parseSave(JSON.stringify(s)).miles).toBe(miles)
})
it('keeps legacy routes and authorized orders without inventing mileage or history', () => {
  const s = fresh()
  s.cash = 500000
  s.miles = 300
  openRoute(s, 0, 'SFO', 'LAS', 1)
  hire(s)
  expect(schedule(s, 'SFO', 0, ['RNO'], 0)).toBe(true)
  const restored = parseSave(JSON.stringify({ ...s, miles: undefined, trace: undefined }))
  expect(restored.miles).toBe(0)
  expect(accessible(restored, 'LAS')).toBe(true)
  expect(accessible(restored, 'RNO')).toBe(true)
  advance(restored, 60)
  expect(restored.visited).toContain('RNO')
  const again = parseSave(JSON.stringify({ ...restored, miles: undefined }))
  expect(again.miles).toBe(restored.miles)
})
it('offline logbook matches periodic settlement and repeated resumes cannot mint miles', () => {
  const a = fresh(),
    b = structuredClone(a),
    elapsed = 9 * 86400 + 47
  const now = a.wall + elapsed * 1000
  resume(a, now)
  resume(a, now)
  resume(a, now - 2000)
  for (let t = 0; t < elapsed; t += 601) advance(b, Math.min(601, elapsed - t))
  expect(a.miles).toBe(b.miles)
  expect(a.trace!.length).toBeLessThan(160)
  expect(parseSave(JSON.stringify(a)).trace).toEqual(a.trace)
  for (const i of [0, 1, 2]) {
    expect(trend(a, i)).toEqual(trend(b, i))
    expect(trend(a, i).at(-1)).toEqual(reading(a))
  }
})
it('rejects invalid mileage and malformed snapshots', () => {
  const s = fresh()
  advance(s, 120)
  for (const miles of [-5, 0.33, null, '100', 1e30])
    expect(() => parseSave(JSON.stringify({ ...s, miles }))).toThrow()
  expect(() => parseSave(JSON.stringify({ ...s, trace: s.trace!.reverse() }))).toThrow()
})
