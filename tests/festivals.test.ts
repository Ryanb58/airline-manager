import { expect, it } from 'vitest'
import {
  advance,
  assign,
  fresh,
  models,
  openRoute,
  quote,
  retire,
  stats,
  tier,
  windowSec,
} from '../src/engine'
import { city } from '../src/cities'
import { parseSave } from '../src/store'
import {
  acquire,
  acquired,
  carriers,
  challengeRoute,
  editions,
  festival,
  lend,
  partner,
  proposals,
  race,
  scoring,
  settleWorld,
  syncWorld,
  timetable,
  validateWorld,
  wins,
  worldPaints,
} from '../src/festivals'

function regional() {
  const s = fresh()
  Object.assign(s, { flights: 79, miles: 40000, cash: 50e9 })
  openRoute(s, 1, 'LAX', 'SAN', 1)
  return s
}
function flying() {
  const s = regional()
  advance(s, 64)
  expect(festival(s)?.code).toBe('LAS')
  return s
}
function reload(s: ReturnType<typeof fresh>) {
  return parseSave(JSON.stringify(s))
}
it('starts at National, not one second earlier, with real pax and cargo effects isolated by airport', () => {
  const s = regional(),
    p = s.planes[0],
    dt = Math.min(...s.planes.map((plane) => stats(s, plane).duration - plane.sec))
  const base = quote(s, 3, 'SAN', 'LAS'),
    unchanged = stats(s, p)
  advance(s, dt - 1)
  expect(festival(s)).toBeUndefined()
  advance(s, 1)
  expect(tier(s)).toBe(2)
  expect(festival(s)?.title).toBe(editions[0].title)
  const q = quote(s, 3, 'SAN', 'LAS')
  expect(q.demand).toBeGreaterThan(base.demand)
  expect(q.pax).toBeGreaterThan(base.pax)
  expect(q.ticket).toBeGreaterThan(base.ticket)
  expect(stats(s, p)).toEqual(unchanged)
  advance(s, windowSec - s.t)
  expect(wins(s)).toBe(0)
  expect(s.world?.bonus).toBe(0)
  const b = festival(s)!.code,
    a = b === 'SFO' ? 'LAX' : 'SFO'
  const normal = quote({ ...s, world: undefined }, 4, a, b),
    boosted = quote(s, 4, a, b)
  expect(boosted.tons).toBeGreaterThan(normal.tons)
  expect(boosted.freight).toBeGreaterThan(normal.freight)
})
it('attributes only inbound arrivals and settles at close once, restoring a temporary assignment after reload', () => {
  const s = flying(),
    e = festival(s)!,
    { p, code, q } = proposals(s).loan!,
    { a, b } = p
  expect(lend(s, e.slot, p.id, code)).toBe(true)
  expect(lend(s, e.slot, p.id, code)).toBe(false)
  advance(s, q.duration * 2)
  expect(festival(s)?.done).toBe(q.pax)
  advance(s, windowSec - s.t - 1)
  expect(wins(s)).toBe(1)
  expect(s.world?.bonus).toBe(0)
  expect(worldPaints(s)).toContainEqual([e.paint, e.color])
  const copy = reload(s)
  advance(copy, 1)
  syncWorld(copy)
  syncWorld(copy)
  expect(copy.world?.bonus).toBe(e.reward)
  expect(copy.world?.last?.returned).toBe(true)
  expect(copy.planes.find((x) => x.id === p.id)).toMatchObject({ a, b })
  expect(reload(copy)).toEqual(copy)
})
it('respects a sale or later manual reassignment over the return ticket', () => {
  for (const sold of [false, true]) {
    const s = flying(),
      { p, code, q } = proposals(s).loan!
    expect(lend(s, 0, p.id, code)).toBe(true)
    advance(s, q.duration)
    if (sold) expect(retire(s, p)).toBe(true)
    else expect(assign(s, p, 'SFO', 'SJC', 1)).toBe(true)
    advance(s, windowSec)
    expect(s.planes.some((x) => x.id === p.id)).toBe(!sold)
    if (!sold) expect(p.b).toBe('SJC')
    expect(reload(s)).toEqual(s)
  }
})
it('counts both directions, distinct spokes, aircraft class, freight and distance as separate tasks', () => {
  for (let kind = 0; kind < editions.length; kind++) {
    const s = flying(),
      e = s.world!.live
    Object.assign(e, { kind, code: 'LAX' })
    const p = s.planes[0],
      q = stats(s, p)
    p.back = false
    settleWorld(s, p, q, 5)
    expect(e.done).toBe(
      [3 * q.pax, 3 * q.tons, 1, 2 * q.km * q.tons, 3 * q.pax, 3, 3 * q.pax * q.km, 3 * q.pax][kind],
    )
    expect(e.extra).toBe(kind === 7 ? 3 * q.tons : kind === 4 ? 2 * q.pax : 0)
    if (kind === 2) {
      settleWorld(s, p, q, 500)
      expect(e.done).toBe(1)
      const other = s.planes[1]
      settleWorld(s, other, stats(s, other), 2)
      expect(e.from).toEqual(['SAN', 'SFO'])
      expect(wins(s)).toBe(1)
    }
    if (kind === 5) {
      settleWorld(s, { ...p, m: 2 }, q, 100)
      expect(e.done).toBe(3)
    }
  }
})
it('gives the same world ledger for split ticks, market boundaries, a loan and a long absence', () => {
  const s = flying(),
    loan = proposals(s).loan!
  lend(s, 0, loan.p.id, loan.code)
  const copy = reload(s),
    span = windowSec * 11 + 113
  advance(s, span)
  for (let t = 0; t < span; t += 53.5) advance(copy, Math.min(53.5, span - t))
  expect(copy.world).toEqual(s.world)
  expect(copy.cash).toBe(s.cash)
  expect(reload(copy)).toEqual(copy)
})
it('uses feasible profitable rival schedules and settles the actual traffic race rather than a timed grant', () => {
  const s = flying()
  Object.assign(s, { flights: 15000, pax: 9000000 })
  for (let i = 0; i < 4; i++)
    for (let round = 0; round < 6; round++)
      for (const { a, b, q, points } of timetable(i, round)) {
        const m = models[carriers[i].m]
        expect(Math.min(city[a].size, city[b].size)).toBeGreaterThanOrEqual(m.runway)
        expect(q.km).toBeLessThanOrEqual(m.range)
        expect(q.net).toBeGreaterThan(0)
        expect(points).toBeGreaterThan(0)
      }
  expect(partner(s, 3)).toBe(false)
  for (const b of ['SBA', 'FAT', 'SJC', 'SMF', 'OAK', 'SNA'])
    expect(openRoute(s, 0, 'SFO', b, 1)).toBeTruthy()
  advance(s, windowSec - s.t - 1)
  expect(race(s, 3).ours).toBeGreaterThan(race(s, 3).theirs)
  advance(s, 1)
  expect(s.world?.cups).toEqual([0, 0, 0, 1])
  expect(partner(s, 3)).toBe(false)
})
it('requires a Global license, wins and funds, bounds switching, and prorates dividends from takeover', () => {
  const s = flying()
  s.unlock = true
  const w = s.world!
  w.cups = [1, 1, 3, 3]
  const before = quote(s, 4, 'SFO', 'LAX')
  expect(partner(s, 2)).toBe(true)
  expect(partner(s, 1)).toBe(false)
  const after = quote(s, 4, 'SFO', 'LAX')
  expect(after.tons).toBeGreaterThan(before.tons)
  advance(s, 7000)
  s.cash = carriers[2].price - 1
  expect(acquire(s, 2)).toBe(false)
  s.cash++
  const full = race(s, 2).dividend
  expect(acquire(s, 2)).toBe(true)
  expect(acquire(s, 2)).toBe(false)
  expect(s.cash).toBe(0)
  expect(acquired(s)).toBe(1)
  expect(quote(s, 4, 'SFO', 'LAX').tons).toBeGreaterThan(after.tons)
  const due = race(s, 2).dividend
  expect(due).toBeLessThan(full)
  expect(due).toBeGreaterThan(0)
  const copy = reload(s)
  advance(copy, windowSec - copy.t)
  expect(copy.world?.dividends).toBe(due)
  expect(partner(copy, 3)).toBe(true)
})
it('recommends launchable scoring routes in each market', () => {
  const s = flying()
  s.unlock = true
  for (let i = 0; i < 4; i++) {
    const { code, b, m } = challengeRoute(s, i)!
    const p = openRoute(s, m, code, b, 1)!
    expect(p).toBeDefined()
    expect(scoring(i, p.a, p.b, stats(s, p))).toBeGreaterThan(0)
  }
})
it('does not evict a replacement service when a loan ends', () => {
  const s = flying(),
    { p, code } = proposals(s).loan!,
    { a, b } = p
  expect(lend(s, 0, p.id, code)).toBe(true)
  const replacement = openRoute(s, 0, a, b, 1)!
  advance(s, windowSec - s.t)
  expect(s.world!.last?.returned).toBe(false)
  expect(replacement).toMatchObject({ a, b })
  expect(p.b).toBe('LAS')
  expect(reload(s)).toEqual(s)
})
it('rejects damaged state while accepting pre-feature saves', () => {
  expect(validateWorld(fresh())).toBe(true)
  const s = flying(),
    w = s.world!
  for (const bad of [
    null,
    {},
    { ...w, cups: [3] },
    { ...w, live: { ...w.live, code: 'constructor' } },
    { ...w, live: { ...w.live, kind: 100 } },
    { ...w, live: { ...w.live, slot: -1 } },
    { ...w, bought: [-1, 1, -1, -1] },
  ])
    expect(() => parseSave(JSON.stringify({ ...s, world: bad }))).toThrow()
})
