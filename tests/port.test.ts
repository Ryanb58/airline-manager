import { test, expect } from 'vitest'
import {
  advance,
  claim,
  commuterStart,
  fresh,
  openRoute,
  preset,
  startScreen,
  stats,
  type Game,
} from '../src/engine'
import { hireGround } from '../src/ground'
import { linkBoard } from '../src/links'
import { parseSave } from '../src/store'
import {
  automate,
  cups,
  develop,
  exhibited,
  expandPort,
  level,
  place,
  placeTeam,
  portMods,
  projects,
  promote,
  recommendations,
  recruit,
  room,
  roster,
  sales,
  serveHotel,
  settlePort,
  specialize,
  terminal,
  validatePort,
} from '../src/port'
test('development, lot expansion and operational savings are local to each route endpoint', () => {
  const s = preset(18)
  s.unlock = true
  s.cash = 1e10
  expect(develop(s, 'cafe', 'SAN')).toBe(false)
  expect(develop(s, 'lab', 'LAX')).toBe(false)
  expect(develop(s, 'hangar')).toBe(true)
  const legacy = parseSave(JSON.stringify(s))
  expect(legacy.port?.branches).toBeUndefined()
  expect(level(legacy, 'hangar')).toBe(1)
  expect(develop(s, 'hangar', 'LAX')).toBe(true)
  expect(develop(s, 'bags', 'LAX')).toBe(true)
  expect(portMods(s, 0, 'SFO', 'LAX').service).toBeCloseTo(0.64)
  expect(portMods(s, 0, 'LAS', 'LAX').service).toBeCloseTo(0.8)
  expect(portMods(s, 0, 'LAS', 'DEN').service).toBe(1)
  expect(portMods(s, 0, 'SFO', 'LAS').turn).toBe(1)
  expect(portMods(s, 0, 'LAX', 'LAS').turn).toBeCloseTo(0.91)
  expect(develop(s, 'cafe', 'LAX')).toBe(false)
  expect(expandPort(s, 'LAX')).toBe(true)
  expect(develop(s, 'cafe', 'LAX')).toBe(true)
  expect(develop(s, 'cafe', 'LAX')).toBe(true)
  expect([room(s), room(s, 'LAX'), room(s, 'LAS')]).toEqual([1, 1, 2])
  expect([level(s, 'cafe'), level(s, 'cafe', 'LAX')]).toEqual([0, 2])
  const p = s.planes[0]
  settlePort(s, p, stats(s, p), 1)
  expect(sales(s, 'LAX')).toBeGreaterThan(0)
  expect(sales(s)).toBe(sales(s, 'LAX'))
  expect(sales(s, 'SFO')).toBe(0)
  expect(parseSave(JSON.stringify(s)).port).toEqual(s.port)
})
test('each hub pays for its own transfers and café sales once, online or offline', () => {
  const s = preset(18)
  s.cash = 1e10
  s.unlock = true
  const before = linkBoard(s).find((h) => h.h === 'LAX')!.rate
  for (const code of ['LAX', 'LAS', 'SFO']) {
    expect(develop(s, 'hotel', code)).toBe(true)
    expect(develop(s, 'intl', code)).toBe(true)
    expect(expandPort(s, code)).toBe(true)
    expect(develop(s, 'cafe', code)).toBe(true)
  }
  expect(linkBoard(s).find((h) => h.h === 'LAX')!.rate).toBeGreaterThan(before)
  const live = parseSave(JSON.stringify(s))
  const completed = s.links!.completed
  advance(s, 3600)
  for (let i = 0; i < 360; i++) advance(live, 10)
  expect(live.cash).toBe(s.cash)
  expect(live.port).toEqual(s.port)
  let guests = 0
  for (const code of ['LAX', 'LAS', 'SFO']) {
    const { hotel, intl, cafe } = terminal(s, code)!.lots
    expect(hotel.units).toBeGreaterThan(0)
    expect(hotel.units).toBe(intl.units)
    expect(hotel.earned).toBe(hotel.units * 60)
    expect(cafe.earned).toBeGreaterThan(0)
    guests += hotel.units
  }
  expect(guests).toBe(s.links!.completed - completed)
})
test('rejects shadow headquarters, station lots, local campus buildings and invalid preferences', () => {
  const s = preset(18)
  develop(s, 'cafe', 'LAX')
  const branch = terminal(s, 'LAX')!
  for (const branches of [
    { SFO: branch },
    { SAN: branch },
    { LAX: { ...branch, wing: -1 } },
    { LAX: { ...branch, lots: { lab: branch.lots.cafe } } },
  ]) {
    expect(() => parseSave(JSON.stringify({ ...s, port: { ...s.port, branches } }))).toThrow()
  }
  expect(() => parseSave(JSON.stringify({ ...s, startView: 'terminal' }))).toThrow()
})
test('time alone never graduates a new airline; experience or network scale does, unless overridden', () => {
  const s = fresh()
  advance(s, 2 * 86400)
  expect(startScreen(s)).toBe('apron')
  expect(openRoute(s, 8, 'SFO', 'SAN', 1)).toBeDefined()
  for (let i = 0; i < 3; i++) expect(hireGround(s, i)).toBe(true)
  expect(startScreen(s)).toBe('apron')
  expect(develop(s, 'cafe')).toBe(true)
  expect(startScreen(s)).toBe('map')
  s.startView = 'apron'
  expect(startScreen(parseSave(JSON.stringify(s)))).toBe('apron')
  const network = preset(18)
  delete network.startView
  expect(startScreen(network)).toBe('apron')
  advance(network, 2 * 86400)
  expect(startScreen(network)).toBe('map')
  expect(startScreen({ ...fresh(), startView: 'map' })).toBe('map')
})
function full(s: Game) {
  s.cash = 1e13
  s.unlock = true
  for (const item of projects) {
    if (!room(s) && item.group !== 2) expect(expandPort(s)).toBe(true)
    expect(develop(s, item.key)).toBe(true)
    while (develop(s, item.key)) {}
  }
  for (let i = 0; i < 10; i++) expect(recruit(s, i)).toBe(true)
}
test('café opens after the second route; no reward on purchase, only sales on touching SFO', () => {
  const s = commuterStart()
  expect(develop(s, 'cafe')).toBe(false)
  expect(validatePort(s)).toBe(true)
  advance(s, 29)
  claim(s)
  expect(openRoute(s, 0, 'LAX', 'LAS', 1)).toBeTruthy()
  const before = s.cash
  expect(develop(s, 'cafe')).toBe(true)
  expect(s.cash).toBe(before - 4000)
  expect(sales(s)).toBe(0)
  advance(s, 36)
  expect(cups(s)).toBe(8)
  expect(sales(s)).toBe(48)
  expect(develop(s, 'gift')).toBe(false)
})
test('retail uses actual fare; hotels collect once per SFO connection; no phantom receipts', () => {
  const s = preset(18),
    p = s.planes[0]
  develop(s, 'vip')
  develop(s, 'hotel')
  const q = stats(s, p)
  settlePort(s, p, { ...q, fare: 1 }, 5)
  expect(sales(s)).toBe(0)
  settlePort(s, p, { ...q, fare: 2 }, 5)
  expect(sales(s)).toBe(q.pax * 15 * 5)
  serveHotel(s, 8)
  expect(s.port!.lots.hotel.earned).toBe(480)
  expect(develop(s, 'gift')).toBe(false)
  expect(develop(s, 'ops')).toBe(true)
  expect(expandPort(s)).toBe(true)
  expect(develop(s, 'gift')).toBe(true)
  expect(expandPort(s)).toBe(false)
})
test('specialists earn XP, dream of flying props and switch assignments without minting an arrival', () => {
  const s = preset(18),
    p = s.planes[0],
    q = stats(s, p)
  p.sec = q.duration - 0.002
  expect(recruit(s, 0)).toBe(true)
  expect(recruit(s, 0)).toBe(false)
  expect(promote(s, 0)).toBe(false)
  expect(place(s, 0, 'XYZ')).toBe(false)
  expect(place(s, 0, 'SFO')).toBe(true)
  expect(portMods(s, 0, 'SFO', 'SEA').turn).toBeCloseTo(0.88)
  expect(portMods(s, 3, 'SFO', 'SEA').turn).toBeCloseTo(0.94)
  expect(portMods(s, 0, 'LAX', 'SEA').turn).toBe(1)
  expect(recommendations(s, 0).length).toBeGreaterThan(1)
  for (let i = 0; i < 5; i++) {
    automate(s)
    place(s, 0, 'SFO')
  }
  expect(p.sec).toBeLessThan(stats(s, p).duration)
  expect(p.sec).toBeCloseTo(q.air + ((q.turn - 0.002) * stats(s, p).turn) / q.turn)
  advance(s, 10000)
  expect(roster(s, 0)?.xp).toBeGreaterThan(2500)
  expect(promote(s, 0)).toBe(true)
  expect(promote(s, 0)).toBe(false)
  develop(s, 'academy')
  expect(promote(s, 0)).toBe(true)
  expect(specialize(s, 1)).toBe(false)
  s.cash = 1e9
  s.unlock = true
  develop(s, 'lab')
  expect(specialize(s, 1)).toBe(true)
  expect(portMods(s, 4, 'LAX', 'SEA').cargo).toBeGreaterThan(1)
})
test('museum royalty archive and global tower require completing flights on a diverse fleet', () => {
  const s = preset(18)
  full(s)
  expect(exhibited(s)).toBe(0)
  expect(level(s, 'tower')).toBe(1)
  for (let m = 0; m < 8; m++) {
    const p = { ...s.planes[0], m }
    settlePort(s, p, stats(s, p), 10)
    if (m === 4) expect(develop(s, 'tower')).toBe(true)
  }
  expect(exhibited(s)).toBe(8)
  expect(develop(s, 'tower')).toBe(true)
  expect(portMods(s, 3, 'SFO', 'LAX').ticket).toBeGreaterThan(1.15)
})
test('team placement improves or maintains quoted earnings without charging or completing flights', () => {
  const s = preset(18)
  full(s)
  const sum = () => s.planes.reduce((rate, p) => rate + stats(s, p).rate, 0)
  const old = sum(),
    before = [s.cash, s.flights]
  placeTeam(s)
  expect(sum()).toBeGreaterThanOrEqual(old - 0.0001)
  expect([s.cash, s.flights]).toEqual(before)
  for (const p of s.planes) expect(p.sec).toBeLessThan(stats(s, p).duration)
})
test('aggregate settlement equals online and persists through reload, malformed states refused', () => {
  const a = preset(18)
  full(a)
  const b = structuredClone(a)
  advance(a, 400)
  for (let i = 0; i < 400; i++) advance(b, 1)
  expect(b.port).toEqual(a.port)
  expect(parseSave(JSON.stringify(a)).port).toEqual(a.port)
  a.port!.team.push(a.port!.team[0])
  expect(validatePort(a)).toBe(false)
  b.port!.lots.lab.level = 8
  expect(validatePort(b)).toBe(false)
})
