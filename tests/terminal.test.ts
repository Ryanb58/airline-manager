import { it, expect } from 'vitest'
import { fresh, stats, advance } from '../src/engine'
import { movements, terminalFocus } from '../src/terminalShow'
import { journey } from '../src/stories'
import { airStage, rotate, turnaround } from '../src/ground'
import { traveler } from '../src/traveler'
import { concourseTraffic, terminalLayout } from '../src/terminalLayout'

it('spreads built lots on the exposed concourse without losing the outer tap targets', () => {
  for (const width of [390, 417, 555, 822, 1058, 1184]) {
    const { shops, board, gate, campus, tower } = terminalLayout(width)
    const left = 195 - width / 2
    expect(shops[0] - 58).toBeGreaterThanOrEqual(left)
    expect(shops[2] + 58).toBeLessThanOrEqual(left + width)
    expect(Math.min(campus[0], tower) - 22).toBeGreaterThanOrEqual(left)
    expect(campus[7] + 22).toBeLessThanOrEqual(left + width)
    expect(board + 82).toBeLessThan(182) // case and name occupy 182–277
    expect(gate - 48).toBeGreaterThan(277)
  }
})

it('keeps space between travelers and cases even while someone stops to shop', () => {
  for (const width of [390, 417, 555, 822, 1058, 1184]) {
    const { shops } = terminalLayout(width)
    for (let mask = 0; mask < 8; mask++) {
      const stops = shops.filter((_, i) => mask & (1 << i)).map((x) => x + 15)
      let minGap = Infinity
      for (let t = 0; t < 60; t += 0.25) {
        const people = concourseTraffic(width, 9, stops, t).sort((a, b) => a.x - b.x)
        for (let i = 1; i < people.length; i++) minGap = Math.min(minGap, people[i].x - people[i - 1].x)
      }
      expect(minGap).toBeGreaterThanOrEqual(75.99)
    }
  }
  expect(concourseTraffic(390, 0, [], 0)).toEqual([])
})

it('departure board uses actual airborne and turn seconds, even with a connecting inbound', () => {
  const s = fresh(),
    p = s.planes[0]
  const { turn, air, duration } = stats(s, p)
  expect(movements(s)[0]).toMatchObject({ inbound: true, eta: 5, dep: 29 })
  advance(s, duration - p.sec)
  expect(movements(s)[0]).toMatchObject({ inbound: false, dep: 2 * duration })
  advance(s, duration)
  expect(movements(s)[0]).toMatchObject({ inbound: true, dest: 'LAX', eta: air, dep: duration })
  advance(s, air + 1)
  expect(movements(s)[0]).toMatchObject({ eta: -1, dep: turn - 1 })
  advance(s, turn - 1)
  expect(movements(s)[0]).toMatchObject({ inbound: false, dep: 2 * duration })
})

it('keeps the selected arrival, turn and takeoff in focus despite another departure', () => {
  const s = fresh()
  const p = s.planes[0]
  const other = { ...p, id: 3, a: 'SFO', b: 'RNO', back: true }
  s.planes.push(other)
  other.sec = stats(s, other).duration - 3
  const view = (id = p.id) => terminalFocus(movements(s), journey(s), id)
  const { air, duration } = stats(s, p)
  p.sec = air - 15
  expect(movements(s)[0].p).toBe(other)
  expect(view().away?.p).toBe(p)
  expect(view().focus).toBeUndefined()
  expect(view(3).focus?.p).toBe(other)
  p.sec = air - 3
  expect(view().focus).toMatchObject({ dest: 'LAX', eta: 3 })
  p.sec = air
  expect(view().focus).toMatchObject({ dest: 'LAX', eta: 0 })
  p.sec = duration - 1
  advance(s, 1)
  expect(view().focus).toBeUndefined()
  expect(view().departure?.p).toBe(p)
  expect(view().gate?.p).toBe(p)
  p.sec = air + 1
  expect(view().away).toBeUndefined()
  expect(view().gate?.dest).toBe('LAX')
  expect(view(99).gate).toBeUndefined()
})

it('keeps a manual Nimbus departure and its passenger on the same short leg through liftoff', () => {
  const s = fresh()
  const p = s.planes[0]
  p.m = 9
  p.b = 'RNO'
  const q = stats(s, p)
  p.sec = q.duration - 3
  expect(rotate(s, p, p.flights, 0.75)).toBe(35)
  advance(s, (q.duration - p.sec) / 2)
  expect(turnaround(s, p).push.running).toBe(true)
  expect(traveler(s, 0, p.id)).toMatchObject({ from: 'SFO', code: 'RNO' })
  const view = (code: string) => terminalFocus(movements(s, code), journey(s), p.id)
  expect(view('SFO').focus?.p).toBe(p)
  advance(s, q.duration - p.sec)
  expect(view('SFO').departure?.p).toBe(p)
  expect(airStage(p.sec, q.air)).toBe('Taking off')
  expect(traveler(s, 0, p.id)).toMatchObject({ from: 'SFO', code: 'RNO' })
  advance(s, q.air - 3)
  expect(view('SFO').departure).toBeUndefined()
  expect(view('RNO').focus?.eta).toBeCloseTo(3)
  expect(airStage(p.sec, q.air)).toBe('Landing')
  advance(s, 3)
  expect(traveler(s, 0, p.id)).toMatchObject({ from: 'RNO', code: 'SFO' })
})

it('only schedules actual SFO assignments; supports reverse, idle and cargo aircraft', () => {
  const s = fresh(),
    p = s.planes[0]
  s.planes.push(
    { ...p, id: 2, a: 'LAX', b: 'SFO', back: false, m: 4, sec: 2 },
    { ...p, id: 3, a: 'LAX', b: 'LAS' },
    { ...p, id: 4, a: '', b: '' },
  )
  const f = movements(s)
  expect(f).toHaveLength(2)
  expect(f[1]).toMatchObject({ inbound: true, dest: 'LAX', pax: 0, p: { id: 2 } })
  expect(f[0].p).toBe(p)
})

it('other airports get only their own flights and the opposite direction on a shared route', () => {
  const s = fresh(),
    p = s.planes[0],
    { duration, air } = stats(s, p)
  s.planes.push({ ...p, id: 2, sec: 0, a: 'SFO', b: 'LAS' }, { ...p, id: 3, sec: 0, a: 'LAX', b: 'SAN' })
  expect(movements(s, 'LAX').map((f) => f.p.id)).toEqual([3, 1])
  expect(movements(s, 'LAX')[1]).toMatchObject({
    inbound: false,
    dest: 'SFO',
    dep: 2 * duration - p.sec,
    eta: duration + air - p.sec,
  })
  const elapsed = duration - p.sec
  advance(s, elapsed)
  expect(movements(s, 'LAX').find((f) => f.p === p)).toMatchObject({
    inbound: true,
    dest: 'SFO',
    dep: duration,
  })
  expect(movements(s, 'JFK')).toEqual([])
})
