import { expect, it } from 'vitest'
import {
  advance,
  assign,
  claim,
  commuterStart,
  defaultModel,
  founderStart,
  fresh,
  hire,
  openRoute,
  schedule,
  stats,
} from '../src/engine'
import {
  allocateEquipment,
  dispatchGround,
  equipmentPrice,
  hireGround,
  parkShuttle,
  rotate,
  trainPilots,
  upgradeShuttle,
  teams,
  turnaround,
} from '../src/ground'
import { parseSave } from '../src/store'

it('pays founder tips once, then delegates each job only after its hire', () => {
  const initial = founderStart()
  const plane = initial.planes[0]
  advance(initial, 3600)
  expect(initial.flights).toBe(0)
  expect(initial.cash).toBe(0)
  expect(parkShuttle(initial, plane, 'arrival', 0, 1)).toBe(30)
  expect(initial.cash).toBe(30)
  const s = parseSave(JSON.stringify(initial))
  const p = s.planes[0]
  expect(parkShuttle(s, p, 'arrival', 0, 1)).toBeUndefined()
  advance(s, 600)
  expect(turnaround(s, p).phase).toBe('board')
  expect(parkShuttle(s, p, 'board0', 0, 1)).toBe(30)
  expect(s.cash).toBe(60)
  advance(s, 600)
  expect(s.flights).toBe(0)
  expect(rotate(s, p, 0, 0.75)).toBe(35)
  const due = stats(s, p).net + turnaround(s, p).bonus
  advance(s, 300)
  expect(s.cash).toBe(60 + due)
  expect(s.flights).toBe(1)
  expect(claim(s)).toBe(false)
  expect(hireGround(s, 0)).toBe(true)
  expect(claim(s)).toBe(true)
  expect(s.cash).toBeGreaterThanOrEqual(8000)
  advance(s, 300)
  expect(turnaround(s, p).phase).toBe('board')
  expect(parkShuttle(s, p, 'board0', 1, 1)).toBeTruthy()
  advance(s, 300)
  expect(rotate(s, p, 1, 0.75)).toBe(35)
  advance(s, 300)
  expect(hireGround(s, 4)).toBe(true)
  advance(s, 300)
  expect(turnaround(s, p).phase).toBe('depart')
  expect(trainPilots(s)).toBe(false)
  expect(rotate(s, p, 2, 0.75)).toBe(35)
  advance(s, 300)
  expect(s.flights).toBe(3)
  expect(trainPilots(s)).toBe(true)
  const offline = parseSave(JSON.stringify(s))
  advance(offline, 3600)
  expect(offline.flights).toBeGreaterThan(30)
})

it('waits for input on only the attended flight and hands back control after departure', () => {
  const s = fresh(),
    p = s.planes[0]
  s.cash = 100000
  s.miles = 100000
  const other = openRoute(s, 8, 'SFO', 'LAS', 1)!
  const gate = { plane: p, serial: 0 }
  advance(s, 120, true, gate)
  expect(other.flights).toBeGreaterThan(0)
  expect(p.flights).toBe(0)
  expect(parkShuttle(s, p, 'arrival', 0, 1)).toBe(30)
  advance(s, 60, true, gate)
  expect(turnaround(s, p).phase).toBe('board')
  expect(parkShuttle(s, p, 'board0', 0, 1)).toBe(30)
  advance(s, 60, true, gate)
  expect(turnaround(s, p).phase).toBe('depart')
  const offline = parseSave(JSON.stringify(s))
  advance(offline, 90)
  expect(offline.planes[0].flights).toBeGreaterThan(0)
  expect(rotate(s, p, 0, 0.75)).toBe(35)
  advance(s, 90, true, gate)
  expect(p.flights).toBeGreaterThan(1)
})

it('pays a precision tip and rotation premium only once, including across a reload', () => {
  const s = fresh(),
    p = s.planes[0],
    q = stats(s, p)
  expect(parkShuttle(s, p, 'arrival', 0, -0.01)).toBeUndefined()
  expect(parkShuttle(s, p, 'arrival', 0, 1)).toBe(30)
  expect(parkShuttle(s, p, 'arrival', 0, 1)).toBeUndefined()
  advance(s, 25)
  expect(rotate(s, p, 0, 0.75)).toBe(35)
  expect(rotate(s, p, 0, 0.75)).toBeUndefined()
  const reload = parseSave(JSON.stringify(s))
  advance(reload, 3)
  expect(reload.ground?.earned).toBe(24 + 30 + Math.round(q.net * 0.35))
  expect(parkShuttle(reload, reload.planes[0], 'arrival', 1, 1)).toBe(90)
})

it('charges for upgrades once and settles trained pilot flights consistently offline', () => {
  const s = fresh()
  s.cash = 5e6
  expect(upgradeShuttle(s)).toBe(false)
  advance(s, 400)
  expect(upgradeShuttle(s)).toBe(true)
  expect(s.ground?.shuttle).toBe(1)
  expect(trainPilots(s)).toBe(true)
  expect(trainPilots(s)).toBe(false)
  const offline = parseSave(JSON.stringify(s))
  advance(offline, 600)
  for (let i = 0; i < 600; i++) advance(s, 1)
  expect(offline.cash).toBe(s.cash)
  expect(offline.ground).toEqual(s.ground)
  expect(offline.ground!.earned).toBeGreaterThan(0)
})

it('turns a real arrival early, with no payment before departure or double credit on reload', () => {
  const s = fresh(),
    p = s.planes[0],
    q = stats(s, p),
    initial = s.cash
  expect(hireGround(s, 0)).toBe(false)
  expect(dispatchGround(s, p, 'push', 0)).toBe(false)
  expect(dispatchGround(s, p, 'arrival', 0)).toBe(true)
  expect(dispatchGround(s, p, 'arrival', 0)).toBe(false)
  expect(dispatchGround(s, p, 'fuel', 0)).toBe(true)
  advance(s, 7.2)
  expect(turnaround(s, p).phase).toBe('service')
  expect(dispatchGround(s, p, 'cater', 0)).toBe(false)
  expect(dispatchGround(s, p, 'clean', 0)).toBe(true)
  advance(s, 3)
  expect(dispatchGround(s, p, 'board0', 0)).toBe(true)
  advance(s, 3)
  expect(dispatchGround(s, p, 'push', 0)).toBe(true)
  expect(dispatchGround(s, p, 'push', 0)).toBe(false)
  expect(s.cash).toBe(initial)
  const reload = parseSave(JSON.stringify(s))
  advance(reload, 2)
  expect(reload.t).toBeLessThan(29)
  expect(reload.flights).toBe(1)
  const bonus = turnaround(s, p).unit * 5
  expect(reload.cash).toBe(initial + q.net + bonus)
  expect(reload.planes[0].earned).toBe(q.net + bonus)
  expect(reload.gross).toBe(q.gross + bonus)
  expect(dispatchGround(reload, reload.planes[0], 'arrival', 0)).toBe(false)
  advance(reload, q.duration * 500)
  expect(reload.ground).toMatchObject({ assisted: 1, earned: bonus })
  expect(reload.planes[0].turn).toBeUndefined()
})

it('uses one shared cabin team, then automates parallel service and shortens the actual cycle', () => {
  const s = commuterStart(),
    p = s.planes[0],
    q = stats(s, p)
  advance(s, 29 + 5 * q.duration + q.air + 5)
  const fraction = (p.sec - q.air) / q.turn
  expect(dispatchGround(s, p, 'clean', 6)).toBe(true)
  expect(dispatchGround(s, p, 'cater', 6)).toBe(false)
  expect(dispatchGround(s, p, 'fuel', 6)).toBe(true)
  expect(hireGround(s, 2)).toBe(true)
  expect(hireGround(s, 2)).toBe(false)
  const faster = stats(s, p)
  expect(faster.turn).toBeLessThan(q.turn)
  expect((p.sec - faster.air) / faster.turn).toBeCloseTo(fraction)
  expect(
    turnaround(s, p)
      .services.slice(0, 2)
      .every((j) => j.running),
  ).toBe(true)
  const other = parseSave(JSON.stringify(s))
  advance(s, 3600)
  for (let n = 0; n < 180; n++) advance(other, 20)
  expect(s.cash).toBe(other.cash)
  expect(s.flights).toBe(other.flights)
  expect(s.ground).toEqual(other.ground)
})

it('keeps concurrent departure receipts with their aircraft, regardless of offline batch size', () => {
  const s = fresh()
  s.cash = 120000
  s.flights = 100
  const p = s.planes[0],
    other = openRoute(s, 0, 'SFO', 'SAN', 1)!
  expect(dispatchGround(s, p, 'arrival', 0)).toBe(true)
  expect(dispatchGround(s, other, 'fuel', 0)).toBe(true)
  const split = structuredClone(s)
  advance(s, 45)
  for (let i = 0; i < 45; i++) advance(split, 1)
  expect(s.planes).toEqual(split.planes)
  expect(s.ground).toEqual(split.ground)
  expect(s.ground?.assisted).toBe(2)
  expect(p.lastGateBonus! + other.lastGateBonus!).toBe(s.ground?.earned)
  advance(s, 120)
  expect(s.planes.every((x) => x.lastGateBonus === undefined)).toBe(true)
})

it('boards a commuter in groups only after servicing, then releases it once', () => {
  const s = commuterStart(),
    p = s.planes[0]
  advance(s, 5)
  expect(dispatchGround(s, p, 'arrival', 0)).toBe(true)
  advance(s, 2)
  for (const job of ['clean', 'fuel', 'bags'] as const) expect(dispatchGround(s, p, job, 0)).toBe(true)
  advance(s, 2)
  expect(dispatchGround(s, p, 'cater', 0)).toBe(true)
  expect(dispatchGround(s, p, 'board0', 0)).toBe(false)
  advance(s, 2)
  expect(dispatchGround(s, p, 'board1', 0)).toBe(false)
  expect(dispatchGround(s, p, 'board0', 0)).toBe(true)
  advance(s, 2)
  expect(turnaround(s, p).boarded).toBe(12)
  expect(dispatchGround(s, p, 'board1', 0)).toBe(true)
  advance(s, 2)
  expect(dispatchGround(s, p, 'push', 0)).toBe(true)
  expect(parseSave(JSON.stringify(s)).planes[0].turn).toEqual(p.turn)
  advance(s, 2)
  expect(s.flights).toBe(1)
  expect(p.lastGateBonus).toBe(turnaround(s, p).unit * 8)
})

it('rations one backup across two flights, lets unassisted flights continue and cancels stale work', () => {
  const s = fresh()
  s.cash = 50000
  advance(s, 29)
  claim(s)
  const a = s.planes[0],
    b = openRoute(s, 0, 'SFO', 'LAS', 1)!
  s.flights = 17
  a.flights = 9
  b.flights = 8
  expect(turnaround(s, a).issue).toBe(false)
  a.sec = stats(s, a).air - 5
  b.sec = stats(s, b).air
  expect(turnaround(s, a).issue && turnaround(s, b).issue).toBe(true)
  expect(dispatchGround(s, a, 'spare', 9)).toBe(true)
  expect(turnaround(s, a).services[2].auto).toBe(true)
  expect(dispatchGround(s, a, 'fuel', 9)).toBe(false)
  expect(dispatchGround(s, b, 'spare', 8)).toBe(false)
  expect(parseSave(JSON.stringify(s)).ground?.spareUntil).toBe(s.t + 45)
  expect(assign(s, a, 'SFO', 'SAN', 1)).toBe(true)
  expect(a.turn).toBeUndefined()
  advance(s, 90)
  expect(b.flights).toBeGreaterThan(8)
  expect(s.ground?.earned).toBe(0)
})

it('handles cargo without a cabin or catering, and never stalls an automated fleet', () => {
  const s = fresh()
  s.unlock = true
  s.cash = 1e9
  advance(s, 400)
  const p = openRoute(s, 4, 'SFO', 'JFK', 1)!
  for (let i = 0; i < teams.length; i++) expect(hireGround(s, i)).toBe(true)
  const q = stats(s, p)
  advance(s, q.air)
  const a = turnaround(s, p)
  expect(a.cargo).toBe(true)
  expect(a.total).toBe(q.tons)
  expect(a.services.filter((j) => !j.skip).map((j) => j.key)).toEqual(['fuel', 'bags'])
  advance(s, q.duration * 30)
  expect(p.flights).toBe(30)
  expect(parseSave(JSON.stringify(s)).ground).toEqual(s.ground)
})

it('funds an arrivals hire and a second charter before unlocking later teams', () => {
  const s = fresh()
  advance(s, 29)
  claim(s)
  const before = stats(s, s.planes[0])
  expect(hireGround(s, 0)).toBe(true)
  expect(hireGround(s, 1)).toBe(false)
  expect(hireGround(s, 2)).toBe(false)
  const after = stats(s, s.planes[0])
  expect(after.crew).toBeLessThan(before.crew)
  expect(after.turn).toBeLessThan(before.turn)
  expect(openRoute(s, defaultModel(s), 'SFO', 'LAS', 1)?.m).toBe(8)
  expect(claim(s)).toBe(true)
  advance(s, 90)
  expect(hireGround(s, 1)).toBe(true)
  expect(hireGround(s, 2)).toBe(false)
})

it('assigns a shared equipment pool to just one fleet and preserves work across policy changes', () => {
  const s = fresh(),
    prop = s.planes[0]
  s.unlock = true
  s.cash = 2e7
  advance(s, 29)
  const jet = openRoute(s, 2, 'SFO', 'SEA', 1)!
  expect(allocateEquipment(s, 1)).toBe(false)
  hireGround(s, 5)
  const cost = s.cash,
    a = stats(s, prop),
    b = stats(s, jet)
  prop.sec = a.air + a.turn / 2
  expect(allocateEquipment(s, 0)).toBe(true)
  expect(stats(s, prop).turn).toBe(a.turn - 2)
  expect(stats(s, jet).turn).toBe(b.turn)
  expect(allocateEquipment(s, 1)).toBe(true)
  expect(prop.sec).toBeCloseTo(a.air + a.turn / 2)
  expect(stats(s, jet).turn).toBe(b.turn - 2)
  expect(s.cash).toBe(cost - equipmentPrice)
  expect(parseSave(JSON.stringify(s)).ground?.equipment).toBe(1)
})

it('rejects malformed crew and task state, while prior airline saves are still playable', () => {
  const s = commuterStart()
  expect(parseSave(JSON.stringify(s)).planes[0].m).toBe(0)
  s.planes[0].turn = { starts: { clean: -1 } }
  expect(() => parseSave(JSON.stringify(s))).toThrow()
  s.planes[0].turn = { starts: JSON.parse('{"x":0}') }
  expect(() => parseSave(JSON.stringify(s))).toThrow()
  delete s.planes[0].turn
  advance(s, 29)
  hireGround(s, 0)
  s.ground!.hires[0] = 2
  expect(() => parseSave(JSON.stringify(s))).toThrow()
})

it('considers pending gate income when Piper dispatches an order during an absence', () => {
  const s = fresh()
  s.cash = 120000
  expect(hire(s)).toBe(true)
  advance(s, 205)
  const p = s.planes[0]
  expect(dispatchGround(s, p, 'arrival', p.flights)).toBe(true)
  s.cash = 8000 - stats(s, p).net - 20
  expect(schedule(s, 'SFO', 8, ['MRY'], 0)).toBe(true)
  const other = structuredClone(s)
  advance(s, 60)
  for (let i = 0; i < 60; i++) advance(other, 1)
  expect(s.planes).toHaveLength(2)
  expect(s.planes).toEqual(other.planes)
})
