import { describe, expect, it } from 'vitest'
import { advance, assign, commuterStart, fresh, openRoute, preset, retire, stats } from '../src/engine'
import { parseSave } from '../src/store'
import {
  book,
  cast,
  cancelTrip,
  chapters,
  completed,
  encore,
  reprise,
  seals,
  invite,
  journey,
  line,
  options,
  storyLead,
  storyPaints,
  validateStory,
} from '../src/stories'
function start(s = fresh()) {
  s.flights = 4
  s.miles = 3000
  s.cash = 1e8
  openRoute(s, 0, 'SFO', 'LAS', 1)
  return s
}
describe('real passenger stories', () => {
  it('starts only with two operating passenger routes, after four completed flights', () => {
    const s = start()
    s.flights = 3
    expect(storyLead(s)).toBe('')
    expect(options(s, 0)).toEqual([])
    s.flights = 4
    expect(storyLead(s)).toBe('The red violin case')
    expect(options(s, 0)[0].path).toEqual(['LAX', 'SFO', 'LAS'])
    expect(options(s, 1)).toEqual([])
    s.planes[1].m = 4
    expect(options(s, 0)).toEqual([])
    expect(storyLead(s)).toBe('')
  })
  it('waits for a correctly directed takeoff; does not join a flight in the air', () => {
    const s = start(),
      p = s.planes[0],
      q = stats(s, p)
    p.back = true
    p.sec = 2
    const first = options(s, 0)[0]
    expect(book(s, first)).toBe(true)
    expect(book(s, first)).toBe(false)
    expect(journey(s)?.takeoff).toBe(2 * q.duration - 2)
    advance(s, 2 * q.duration - 2)
    expect(journey(s)?.aboard).toBe(true)
    advance(s, q.air - 1)
    expect(journey(s)?.leg).toBe(0)
    advance(s, 1)
    expect(journey(s)?.leg).toBe(1)
  })
  it('never transfers to an airborne or simultaneously arriving flight', () => {
    const s = start(commuterStart()),
      [a, b] = s.planes,
      air = stats(s, a).air
    a.back = true
    a.sec = 0
    b.sec = stats(s, b).air - air
    expect(b.sec).toBeGreaterThanOrEqual(0)
    book(s, options(s, 0)[0])
    advance(s, air)
    expect(journey(s)).toMatchObject({ leg: 1, aboard: false })
    expect(journey(s)!.takeoff).toBeGreaterThan(3)
    const saved = parseSave(JSON.stringify(s))
    advance(saved, journey(s)!.landing)
    expect(completed(saved)).toBe(1)
    expect(journey(saved)).toBeUndefined()
  })
  it('loads midway, completes once over a week, and never creates sales or passengers', () => {
    const s = start(),
      control = structuredClone(s),
      t = options(s, 0)[0]
    book(s, t)
    const live = structuredClone(s)
    advance(s, 604800)
    advance(control, 604800)
    for (let i = 0; i < 500; i++) advance(live, 0.1)
    const loaded = parseSave(JSON.stringify(live))
    advance(loaded, 604750)
    expect(loaded.story).toEqual(s.story)
    expect(s.story?.tickets).toEqual([t])
    expect(book(s, t)).toBe(false)
    delete s.story
    expect(s).toEqual(control)
  })
  it('survives reroutes and retirement, allowing free rebooking', () => {
    const s = start(),
      p = s.planes[0]
    book(s, options(s, 0)[0])
    advance(s, 5)
    expect(assign(s, p, 'SFO', 'RNO', 1)).toBe(true)
    expect(journey(s)?.paused).toBe(true)
    advance(s, 500)
    expect(completed(s)).toBe(0)
    expect(retire(s, p)).toBe(true)
    expect(journey(s)?.planeId).toBe(0)
    expect(validateStory(s)).toBe(true)
    cancelTrip(s)
    expect(storyLead(s)).toBe('')
    expect(openRoute(s, 0, 'SFO', 'SAN', 1)).toBeTruthy()
    expect(book(s, options(s, 0)[0])).toBe(true)
    advance(s, 400)
    expect(completed(s)).toBe(1)
  })
  it('allows a replacement aircraft for the second leg without repeating the first', () => {
    const s = start()
    book(s, options(s, 0)[0])
    advance(s, journey(s)!.landing)
    expect(retire(s, s.planes[1])).toBe(true)
    advance(s, 6000)
    expect(journey(s)?.leg).toBe(1)
    const replacement = openRoute(s, 0, 'SFO', 'LAS', 1)!
    expect(journey(s)?.planeId).toBe(replacement.id)
    advance(s, 500)
    expect(completed(s)).toBe(1)
  })
  it('rejects tampered routes, skips, duplicate awards, malformed or future progress', () => {
    const s = start()
    book(s, options(s, 0)[0])
    const state = structuredClone(s.story!)
    for (const bad of [
      null,
      {},
      { tickets: [], active: null },
      { tickets: [], active: { ...state.active, leg: 2 } },
      { tickets: [], active: { ...state.active, ready: 100 } },
      { tickets: [{ ...state.active, path: ['SFO', 'SFO', 'LAS'] }] },
      { tickets: [{ ...state.active, chapter: 2 }] },
      { tickets: [state.active, state.active] },
    ]) {
      Object.assign(s, { story: bad })
      expect(validateStory(s)).toBe(false)
      expect(() => parseSave(JSON.stringify(s))).toThrow()
    }
  })
  it('flies for a missed seal once, retaining the original note and route after reload', () => {
    const s = start(commuterStart())
    book(s, options(s, 0)[0])
    advance(s, 500)
    const missed = options(s, 0).find((t) => !t.gold)!
    book(s, missed)
    advance(s, 500)
    const second = encore(s, 1)!
    expect(reprise(s, 1, second.path)).toBe(true)
    const reloaded = parseSave(JSON.stringify(s))
    advance(reloaded, 500)
    expect(reloaded.story?.tickets[1]).toEqual({ ...missed, gold: true, encore: second.path })
    expect(seals(reloaded)).toEqual(2)
    expect(completed(reloaded)).toBe(2)
    expect(reprise(reloaded, 1, second.path)).toBe(false)
    expect(validateStory(reloaded)).toBe(true)
    reloaded.story!.stamp = 0
    expect(validateStory(reloaded)).toBe(false)
  })
  it('plays every part and unlocks ten distinct fleet paints on a 300-plane network', () => {
    const s = preset(300)
    for (let i = 0; i < cast.length; i++) {
      for (const part of cast[i].chapters) {
        const t = options(s, i)[0]
        expect(line(s, t, part.ask)).not.toContain('$')
        expect(book(s, t)).toBe(true)
        advance(s, 2400)
        expect(journey(s)).toBeUndefined()
      }
      expect(invite(s, i).open).toBe(false)
    }
    expect(completed(s)).toBe(chapters)
    const paints = seals(s) === chapters ? 11 : 10
    expect(storyPaints(s)).toHaveLength(paints)
    expect(new Set(storyPaints(s).map((p) => p[1])).size).toBe(paints)
    expect(parseSave(JSON.stringify(s)).story).toEqual(s.story)
  }, 30000)
})
