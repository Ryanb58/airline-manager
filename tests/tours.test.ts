import { expect, it } from 'vitest'
import { advance, expand, fit, fresh, openRoute, preset, retire } from '../src/engine'
import { tours, progress, stamp } from '../src/tours'
import { parseSave } from '../src/store'

it('a first tour starts with the free service, pays once, then persists independently of sold aircraft', () => {
  const s = fresh()
  s.cash = 100000
  advance(s,30) // Nevada rights follow the first completed flight.
  openRoute(s, 0, 'SFO', 'LAS', 1)
  openRoute(s, 0, 'LAS', 'LAX', 1)
  expect(stamp(s, 0)).toBe(false)
  advance(s, 70)
  expect(stamp(s, 0)).toBe(true)
  expect(stamp(s, 0)).toBe(false)
  retire(s, s.planes[1])
  expect(parseSave(JSON.stringify(s)).album).toEqual([1, 0, 0, 0, 0, 0])
  expect(stamp(s, -1)).toBe(false)
})
for (const [i, t] of tours.entries())
  it(`gold is achievable: ${t.name}`, () => {
    const s = fresh()
    s.cash = 1e13
    s.unlock = true
    for (const a of t.stops) {
      if (!s.visited.includes(a)) s.visited.push(a)
      expand(s, a)
      expand(s, a)
    }
    const routes = progress(s, i).legs
    for (let j = 0; j < routes.length; j++) {
      const { a, b, plane } = routes[j]
      const p = plane || openRoute(s, [2, 3, 5, 2][j], a, b, 1)!
      expect(p).toBeTruthy()
      fit(s, p)
    }
    advance(s, 30 * 86400)
    for (let j = 0; j < 3; j++) expect(stamp(s, i)).toBe(true)
    expect(stamp(s, i)).toBe(false)
    expect(parseSave(JSON.stringify(s)).album![i]).toBe(3)
  })
it('rejects huge foreign balances and forged postcard levels', () => {
  const s = preset(1)
  expect(() => parseSave(JSON.stringify({ ...s, cash: Number.MAX_SAFE_INTEGER }))).toThrow()
  expect(() => parseSave(JSON.stringify({ ...s, album: [4, 3, 3, 3, 3, 3] }))).toThrow()
})
