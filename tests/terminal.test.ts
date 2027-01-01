import { it, expect } from 'vitest'
import { fresh, stats, advance } from '../src/engine'
import { movements } from '../src/terminalShow'

it('departure board uses actual airborne and turn seconds, even with a connecting inbound', () => {
  const s = fresh(),
    p = s.planes[0]
  const { turn, air, duration } = stats(s, p)
  expect(movements(s)[0].dep).toBe(2 * duration - p.sec)
  advance(s, duration - p.sec)
  expect(movements(s)[0]).toMatchObject({ inbound: true, dest: 'LAX', eta: air, dep: duration })
  advance(s, air + 1)
  expect(movements(s)[0]).toMatchObject({ eta: -1, dep: turn - 1 })
  advance(s, turn - 1)
  expect(movements(s)[0]).toMatchObject({ inbound: false, dep: 2 * duration })
})

it('only schedules actual SFO assignments; supports reverse, idle and cargo aircraft', () => {
  const s = fresh(),
    p = s.planes[0]
  s.planes.push(
    { ...p, id: 2, a: 'LAX', b: 'SFO', m: 4, sec: 2 },
    { ...p, id: 3, a: 'LAX', b: 'LAS' },
    { ...p, id: 4, a: '', b: '' },
  )
  const f = movements(s)
  expect(f).toHaveLength(2)
  expect(f[0]).toMatchObject({ inbound: true, dest: 'LAX', pax: 0, p: { id: 2 } })
  expect(f[1].p).toBe(p)
})
