import { describe, it, expect } from 'vitest'
import { fresh, type Game, openRoute, advance, retire, fit, blocked, licensed, stats } from '../src/engine'
import { parseSave } from '../src/store'
import {
  patches,
  patchLog,
  collectPatch,
  patchReady,
  patchHint,
  validatePatches,
  pinPatch,
  patchPaints,
  eastboundLoop,
  settlePatches,
  type PatchId,
} from '../src/patches'

const mature = () => ({ ...fresh(), cash: 1e12, unlock: true })
const open = (s: Game, a: string, b: string, m = 0) => {
  const p = openRoute(s, m, a, b, 1)
  expect(p, `${a}-${b} m=${m}`).toBeDefined()
  return p!
}
const ready = (s: Game, id: PatchId) => patchLog(s).find((x) => x.id === id)!.ready
const load = (s: Game) => parseSave(JSON.stringify(s))

describe('embroidered route patches', () => {
  it('waits for flown routes; never repossesses a pin or paint, and never pays twice', () => {
    const s = fresh()
    s.cash = 90000
    expect(validatePatches(s)).toBe(true)
    expect(patchReady(s)).toBe(0)
    expect(pinPatch(s, 'wings')).toBe(false)
    advance(s, 38)
    expect(patchHint(s, 'wings')).toMatchObject({ page: 'plan', code: 'SFO', b: 'LAS', m: 0 })
    const p = open(s, 'SFO', 'LAS')
    expect(collectPatch(s, 'wings')).toBe(false)
    advance(s, 45)
    expect(patchReady(s)).toBe(1)
    expect(collectPatch(s, 'wings')).toBe(true)
    expect(s.patches?.pin).toBe('wings')
    expect(collectPatch(s, 'wings')).toBe(false)
    expect(patchReady(s)).toBe(0)
    retire(s, p)
    const t = load(s)
    expect(t.patches).toEqual(s.patches)
    expect(t.patches?.earned[0].inscription).toBe('Bluebell & AM-002')
    expect(pinPatch(t, 'atlas')).toBe(false)
    expect(pinPatch(t)).toBe(true)
    expect(t.patches?.pin).toBeUndefined()
    expect(patchPaints(t)).toEqual([['Kingfisher', '#157abc']])
  })
  it('recognizes a qualifying hub, Nevada feeder and West Coast network independently', () => {
    const s = mature()
    open(s, 'SFO', 'LAS')
    open(s, 'LAS', 'RNO')
    advance(s, 100)
    expect(ready(s, 'silver')).toBe(true)
    expect(ready(s, 'hub')).toBe(false)
    open(s, 'SFO', 'PDX')
    open(s, 'PDX', 'SEA')
    advance(s, 100)
    expect(ready(s, 'hub')).toBe(true)
    expect(ready(s, 'pacific')).toBe(true)
    for (const b of ['SAN', 'MRY', 'FAT', 'SJC', 'SBA', 'STS']) open(s, 'SFO', b)
    advance(s, 100)
    expect(ready(s, 'sun')).toBe(true)
  })
  it('counts only profitable eco props with 20 legs and size-one service', () => {
    const s = mature()
    const squad = ['MRY', 'BFL', 'ACV', 'STS'].map((b) => open(s, 'SFO', b))
    for (const p of squad.slice(0, 3)) fit(s, p)
    advance(s, 1500)
    expect(ready(s, 'pup')).toBe(false)
    fit(s, squad[3])
    expect(ready(s, 'pup')).toBe(true)
    squad[0].start = squad[0].flights - 19
    expect(ready(s, 'pup')).toBe(false)
  })
  it('uses both real Hawaiian airports and connects Alaska at turboprop range', () => {
    const s = mature()
    open(s, 'SFO', 'HNL', 3)
    open(s, 'HNL', 'OGG')
    open(s, 'SFO', 'SEA', 1)
    open(s, 'SEA', 'JNU', 1)
    open(s, 'JNU', 'ANC', 1)
    advance(s, 3000)
    expect(ready(s, 'isle')).toBe(true)
    expect(ready(s, 'ice')).toBe(true)
  })
  it('counts inbound LAS traffic across odd/even windows, departure orientations and reloads', () => {
    const s = mature(),
      p = open(s, 'SFO', 'LAS')
    settlePatches(s, { ...p, a: 'LAS', b: 'SFO' }, { pax: 24 }, 3)
    expect(s.patches?.vegas).toBe(24)
    settlePatches(s, { ...p, back: true }, { pax: 24 }, 2)
    expect(s.patches?.vegas).toBe(48)
    delete s.patches
    const q = stats(s, p)
    advance(s, q.duration * 3)
    expect(s.patches!.vegas).toBe(q.pax * 2)
    const t = load(s)
    advance(s, 86400)
    for (let n = 0; n < 144; n++) advance(t, 600)
    expect(t.patches).toEqual(s.patches)
    expect(ready(s, 'vegas')).toBe(true)
  })
  it('requires both passenger achievements, not just volume', () => {
    const s = mature()
    s.story = { tickets: [{ index: 0, chapter: 0, path: ['LAX', 'SFO', 'LAS'], gold: false }] }
    expect(ready(s, 'mail')).toBe(false)
    s.links = { completed: 100, gross: 0, extra: 0, pending: {}, policy: {}, plan: '' }
    expect(ready(s, 'mail')).toBe(true)
  })
  it('distinguishes a globe-spanning circuit from a disconnected network or local date-line triangle', () => {
    const s = mature()
    open(s, 'SFO', 'JFK', 3)
    open(s, 'JFK', 'LHR', 3)
    open(s, 'LHR', 'DXB', 3)
    open(s, 'DXB', 'HND', 5)
    open(s, 'JFK', 'KEF', 3)
    open(s, 'KEF', 'LHR', 2)
    advance(s, 800)
    expect(ready(s, 'puffin')).toBe(true)
    expect(ready(s, 'orbit')).toBe(false)
    open(s, 'SFO', 'HND', 5)
    advance(s, 400)
    expect(ready(s, 'orbit')).toBe(true)
    expect(
      eastboundLoop([
        { a: 'NAN', b: 'PPT' },
        { a: 'PPT', b: 'AKL' },
        { a: 'AKL', b: 'NAN' },
      ]),
    ).toEqual([])
  })
  it('uses actual loaded cargo, not just model capacity, and tracks veteran careers', () => {
    const s = mature()
    open(s, 'SFO', 'OAK', 4)
    open(s, 'SFO', 'MEM', 4)
    open(s, 'SFO', 'LAS', 4)
    fit(s, s.planes[0])
    advance(s, 200)
    expect(ready(s, 'cargo')).toBe(false)
    open(s, 'SFO', 'JFK', 4)
    advance(s, 300)
    expect(ready(s, 'cargo')).toBe(true)
    advance(s, 10000 * stats(s, s.planes[0]).duration)
    expect(ready(s, 'ace')).toBe(true)
  })
  it('rewards all six world regions only with three gold postcards', () => {
    const s = mature()
    for (const b of ['LIM', 'LHR', 'HND', 'CAI', 'SYD']) open(s, 'SFO', b, 6)
    advance(s, 1000)
    s.album = [3, 3, 2, 0, 0, 0]
    expect(ready(s, 'atlas')).toBe(false)
    expect(patchHint(s, 'atlas').page).toBe('tours')
    s.album[2] = 3
    expect(collectPatch(s, 'atlas')).toBe(true)
    expect(load(s).patches?.pin).toBe('atlas')
  })
  it('validates imported patch progress and rejects future, unknown, duplicate and unowned marks', () => {
    const s = mature()
    open(s, 'SFO', 'LAS')
    advance(s, 600)
    collectPatch(s, 'wings')
    const a = s.patches!
    for (const bad of [
      null,
      {},
      { ...a, vegas: s.pax + 1 },
      { ...a, earned: [null] },
      { ...a, earned: [...a.earned, ...a.earned] },
      { ...a, earned: [{ ...a.earned[0], day: 3 }] },
      { ...a, earned: [{ ...a.earned[0], id: 'other' }] },
      { ...a, pin: 'pup' },
    ]) {
      expect(() => parseSave(JSON.stringify({ ...s, patches: bad }))).toThrow()
    }
    expect(load(s).patches).toEqual(s.patches)
  })
  it('never links an illegal route through a suggestion', () => {
    for (const s of [fresh(), mature()])
      for (const p of patches) {
        const hint = patchHint(s, p.id)
        if (hint.page === 'plan') {
          expect(licensed(s, hint.m!)).toBe(true)
          expect(blocked(s, hint.m!, hint.code!, hint.b!)).toBe('')
        }
      }
  })
})
