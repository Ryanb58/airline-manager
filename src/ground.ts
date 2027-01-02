import { type Game, type Plane, models, stats, tier, isProp } from './engine'
import { retime } from './port'

// A team runs at all stations. A hire records the flight count, not a wall clock:
// training and promotions are earned just as reliably during a long absence.
export const teams = [
  {
    name: 'Sofia Ramirez',
    role: 'Shuttle driver',
    price: 400,
    rank: 0,
    job: 'I’ll pick up passengers at every arrival. You handle boarding and takeoff.',
  },
  {
    name: 'Leo Park',
    role: 'Fuel team',
    price: 1800,
    rank: 0,
    job: 'Send the tanker as soon as the aircraft is clear.',
  },
  {
    name: 'Ava Ortiz',
    role: 'Cabin services',
    price: 4500,
    rank: 0,
    job: 'Clean and cater in parallel with two cabin teams.',
  },
  {
    name: 'Otis Cole',
    role: 'Baggage',
    price: 8500,
    rank: 1,
    job: 'Sort bags and move freight on every cargo flight.',
  },
  {
    name: 'Nia Shah',
    role: 'Boarding',
    price: 1200,
    rank: 0,
    job: 'Board every group so you only need to fly.',
  },
  {
    name: 'Eli Reed',
    role: 'Ramp lead',
    price: 90000,
    rank: 2,
    job: 'Arrange taxi clearance and pushback across the fleet.',
  },
]
export type Ground = {
  shuttle?: number
  pilots?: boolean
  hires: (number | null)[]
  equipment?: number
  assisted: number
  earned: number
  spareUntil: number
  rescues: number
}
export type Turn = { starts: Partial<Record<Task, number>>; spare?: number; tips?: number; rotation?: number }
const init = (s: Game) =>
  (s.ground ??= { hires: teams.map(() => null), assisted: 0, earned: 0, spareUntil: 0, rescues: 0 })
export const hired = (s: Game, i: number) => s.ground?.hires[i] != null
export const shuttles = [
  { name: 'Golf cart', seats: 4, speed: 1, price: 0, rank: 0 },
  { name: 'Electric cart', seats: 4, speed: 1.25, price: 1500, rank: 0 },
  { name: 'Passenger van', seats: 8, speed: 1.35, price: 8500, rank: 1 },
  { name: 'Airport bus', seats: 24, speed: 1.45, price: 48000, rank: 1 },
  { name: 'Articulated bus', seats: 60, speed: 1.55, price: 250000, rank: 2 },
  { name: 'Automated train', seats: 180, speed: 1.8, price: 1500000, rank: 3 },
]
export const train = (s: Game) => s.ground?.shuttle === shuttles.length - 1
export const pilotPrice = 3500
export const pilotFlights = 3
export const staffed = (s: Game) =>
  !s.founder || (s.ground?.pilots && (train(s) || (hired(s, 0) && hired(s, 4))))
export function upgradeShuttle(s: Game) {
  const level = (s.ground?.shuttle ?? 0) + 1
  const upgrade = shuttles[level]
  if (!upgrade || !s.flights || tier(s) < upgrade.rank || s.cash < upgrade.price) return false
  s.cash -= upgrade.price
  init(s).shuttle = level
  return true
}
export function trainPilots(s: Game) {
  if (s.ground?.pilots || s.flights < pilotFlights || s.cash < pilotPrice) return false
  s.cash -= pilotPrice
  init(s).pilots = true
  return true
}
export const vipPickup = (p: Plane) => (p.flights + p.id) % 5 === 2
export const trainingFlights = (i: number) => (i === 4 ? 2 : i === 1 ? 3 : i === 2 ? 6 : 1)
export function canHireGround(s: Game, i: number) {
  const team = teams[i]
  return (
    Number.isInteger(i) &&
    !!team &&
    !hired(s, i) &&
    s.flights >= trainingFlights(i) &&
    tier(s) >= team.rank &&
    s.cash >= team.price
  )
}
export function hireGround(s: Game, i: number) {
  if (!canHireGround(s, i)) return false
  return retime(s, () => {
    s.cash -= teams[i].price
    init(s).hires[i] = s.flights
  })
}

// A single equipment pool. Switching fleets preserves work already done,
// just like reassigning a specialist or switching research.
export const fleets = ['Props', 'Passenger jets', 'Freighters']
export const equipmentPrice = 350000
export const fleetFor = (m: number) => (isProp(m) ? 0 : models[m].seats ? 1 : 2)
export function allocateEquipment(s: Game, group: number) {
  const g = s.ground
  if (!g || !hired(s, 5) || !Number.isInteger(group) || !fleets[group] || g.equipment === group) return false
  const price = g.equipment === undefined ? equipmentPrice : 0
  if (s.cash < price) return false
  return retime(s, () => {
    s.cash -= price
    g.equipment = group
  })
}

// In-house teams save both time and contractor costs on relevant flights.
export function crewFactor(s: Game, m: number) {
  if (!s.ground) return 1
  const seats = models[m].seats
  let n = 0
  for (let i = 0; i < teams.length; i++) {
    if (!seats && i === 2) continue
    if (i === 3 && seats && seats <= 9) continue
    if (hired(s, i)) n++
  }
  return 1 - n * 0.06
}
export function groundSeconds(s: Game, m: number, base: number) {
  const saving = s.ground?.equipment === fleetFor(m) ? 2 : 0
  return Math.max(5, Math.round(base * crewFactor(s, m)) - saving)
}

export type Task =
  'arrival' | 'fuel' | 'clean' | 'cater' | 'bags' | 'board0' | 'board1' | 'board2' | 'board3' | 'push'
const teamFor = {
  arrival: 0,
  fuel: 1,
  clean: 2,
  cater: 2,
  bags: 3,
  board0: 4,
  board1: 4,
  board2: 4,
  board3: 4,
  push: 5,
}
const clamp = (n: number) => Math.max(0, Math.min(n, 1))
type Quote = ReturnType<typeof stats>
export const station = (p: Plane) => (p.back ? p.a : p.b)
export const outbound = (p: Plane) => (p.back ? p.b : p.a)
export const takeoffSeconds = (air: number) => Math.min(7, air * 0.5)
export const finalApproachSeconds = (air: number) => Math.min(6, air * 0.5)
export function airStage(sec: number, air: number) {
  if (sec < takeoffSeconds(air)) return 'Taking off'
  return air - sec <= finalApproachSeconds(air) ? 'Landing' : 'In flight'
}
const priority = (p: Plane) => p.flights >= 6 && (p.id + p.flights) % 5 === 0
const delayed = (s: Game, p: Plane) => priority(p) && s.planes.length > 1 && p.turn?.starts.fuel === undefined
const localCover = 0.36
export function fuelDeadline(s: Game, p: Plane, q: Quote) {
  // Give dispatch advance notice on final approach, not for an entire leg.
  if (!delayed(s, p) || p.turn?.spare !== undefined || q.air - p.sec > 10) return 0
  return Math.max(0, q.air + localCover * q.turn - p.sec)
}
export const rescueBonus = (net: number) => Math.max(150, Math.round(net * 0.15))
const unit = (q: Quote) => Math.max(24, Math.round(q.net * 0.025))
const manualBonus = (s: Game, p: Plane, q: Quote) =>
  p.turn
    ? (Object.keys(p.turn.starts).length - (p.turn.rotation !== undefined ? 1 : 0)) * unit(q) +
      (p.turn.spare !== undefined ? rescueBonus(q.net) : 0) +
      (s.founder ? 0 : (p.turn.tips ?? 0)) +
      Math.round((q.net * (p.turn.rotation ?? 0)) / 100)
    : 0
// Use hardware for group count: a mid-turn fare or market change may change
// the passenger count, but cannot create a new round of dispatchable jobs.
function groupCount(m: number) {
  const { seats, cargo } = models[m]
  const load = seats || cargo
  return load <= 9 ? 1 : load <= 24 ? 2 : load <= 104 ? 3 : 4
}

// All times here are fractions of the real ground window. A retime (bags,
// staff, research) preserves that fraction. Only interventions need saving.
export function turnaround(s: Game, p: Plane, q = stats(s, p)) {
  const t = (p.sec - q.air) / q.turn
  const cargo = !models[p.m].seats
  const total = cargo ? q.tons : q.pax
  const small = !cargo && models[p.m].seats <= 9
  const groups = groupCount(p.m)
  const waitingForFuel = delayed(s, p)
  function job(key: Task, ready: number, fallback: number, length: number, skip = false) {
    const dispatch = p.turn?.starts[key]
    const backup = key === 'fuel' ? p.turn?.spare : undefined
    const passengers = !cargo && (key === 'arrival' || key.startsWith('board'))
    const auto =
      backup !== undefined ||
      (train(s) && passengers) ||
      (hired(s, teamFor[key]) &&
        !(key === 'fuel' && waitingForFuel) &&
        !(key === 'push' && s.founder && !s.ground?.pilots))
    const scheduled = auto && key !== 'push' ? (backup ?? ready) : Math.min(dispatch ?? fallback, fallback)
    const start = skip ? ready : Math.max(ready, scheduled)
    const end = skip ? start : start + length
    return {
      key,
      ready,
      start,
      end,
      skip,
      auto,
      progress: skip ? 1 : clamp((t - start) / length),
      available: !skip && !auto && t >= ready && t < start && dispatch === undefined,
      running: !skip && t >= start && t < end,
    }
  }
  const arrival = job('arrival', 0, 0.12, 0.08)
  // A successful pickup brings the service team to the stand with the cart.
  const staged = p.turn?.tips && p.turn.starts.arrival !== undefined
  const clean = job('clean', arrival.end, staged ? arrival.end : 0.3, 0.075, cargo)
  const cater = job(
    'cater',
    hired(s, 2) ? arrival.end : clean.end,
    staged ? clean.end : 0.415,
    0.065,
    cargo || small,
  )
  const fuel = job('fuel', arrival.end, waitingForFuel ? localCover : staged ? arrival.end : 0.31, 0.12)
  const bags = job('bags', arrival.end, staged ? arrival.end : 0.31, 0.12, small)
  const services = [clean, cater, fuel, bags]
  const serviced = Math.max(...services.map((j) => j.end))
  let ready = serviced
  const boarding = Array.from({ length: groups }, (_, i) => {
    const j = job(`board${i}` as Task, ready, 0.49 + (0.323 / groups) * (i + 0.58), 0.12 / groups)
    ready = j.end
    return j
  })
  // The ramp lead requests clearance immediately. Show taxiing for the
  // rest of the shorter scheduled turn instead of waiting at the gate.
  const push =
    hired(s, 5) && (!s.founder || s.ground?.pilots)
      ? job('push', ready, ready, 1 - ready)
      : job('push', ready, 0.925, 0.075)
  const index = boarding.findIndex((j) => j.end > t)
  const phase =
    t < 0
      ? 'approach'
      : t < arrival.end
        ? 'unload'
        : t < serviced
          ? 'service'
          : index >= 0
            ? 'board'
            : 'depart'
  const current = t < arrival.end ? arrival : index >= 0 ? boarding[index] : push
  const boarded = index < 0 ? total : Math.floor((total * index) / groups)
  const group = index < 0 ? 0 : Math.floor((total * (index + 1)) / groups) - boarded
  const issue = fuelDeadline(s, p, q) > 0
  // The live gate can wait at the next playable job. Skip hired teams, empty
  // groups and any task the staff have already begun.
  const nextInput = [
    ...(!cargo && total
      ? [
          arrival,
          ...boarding.filter(
            (_, i) => Math.floor((total * (i + 1)) / groups) > Math.floor((total * i) / groups),
          ),
        ]
      : []),
    ...(!s.ground?.pilots ? [push] : []),
  ].find((j) => !j.auto && t < j.start && p.turn?.starts[j.key] === undefined)
  return {
    t,
    phase,
    cargo,
    small,
    total,
    index,
    groups,
    group,
    boarded,
    services,
    arrival,
    current,
    nextInput,
    push,
    issue,
    progress: phase === 'service' ? clamp((t - arrival.end) / (serviced - arrival.end)) : current.progress,
    bonus: manualBonus(s, p, q) + pilotBonus(s, q, p.turn),
    unit: unit(q),
    spare: rescueBonus(q.net),
  } as const
}

export function dispatchGround(s: Game, p: Plane, task: Task | 'spare', serial: number) {
  if (!s.planes.includes(p) || !p.a || p.flights !== serial) return false
  const q = stats(s, p)
  if (q.net <= 0) return false
  const turn = turnaround(s, p, q)
  if (task === 'spare') {
    if (!turn.issue || (s.ground?.spareUntil ?? 0) > s.t) return false
    const ledger = init(s)
    ledger.spareUntil = s.t + 45
    ledger.rescues++
    ;(p.turn ??= { starts: {} }).spare = Math.max(turn.t, 0)
    return true
  }
  const item = turn.services.find((j) => j.key === task) ?? turn.current
  const prebook =
    (task === 'arrival' || task === 'fuel') &&
    turn.t < 0 &&
    (!item.auto || (task === 'arrival' && !turn.cargo && vipPickup(p))) &&
    !item.skip &&
    p.turn?.starts[task] === undefined &&
    !(task === 'fuel' && turn.issue)
  if (!prebook && (item.key !== task || !item.available || (turn.issue && task === 'fuel'))) return false
  const work: Turn = (p.turn ??= { starts: {} })
  work.starts[task] = Math.max(0, turn.t)
  // An early release consumes the remaining gate slack only, never an
  // airborne second. The engine still owns departure, tickets and settlement.
  if (task === 'push') {
    p.sec = q.duration - q.turn * 0.075
    work.starts.push = 0.925
  }
  return true
}

export function parkShuttle(s: Game, p: Plane, task: Task, serial: number, accuracy: number) {
  if (!(accuracy >= 0 && accuracy <= 1) || (task !== 'arrival' && !task.startsWith('board'))) return
  const a = turnaround(s, p)
  const count = Math.min(shuttles[s.ground?.shuttle ?? 0].seats, task === 'arrival' ? a.total : a.group)
  if (!count || a.cargo || !dispatchGround(s, p, task, serial)) return
  const tip = Math.round(count * (accuracy >= 0.75 ? 10 : accuracy >= 0.4 ? 6 : 3) * (vipPickup(p) ? 3 : 1))
  p.turn!.tips = (p.turn!.tips ?? 0) + tip
  // Founders can watch the first hire fund grow with each successful stop.
  // Older saves may still have unpaid tips waiting for departure.
  if (s.founder) {
    s.cash += tip
    s.gross += tip
    p.earned += tip
    init(s).earned += tip
  }
  return tip
}

export function rotate(s: Game, p: Plane, serial: number, speed: number) {
  if (!(speed >= 0 && speed <= 1) || !dispatchGround(s, p, 'push', serial)) return
  const error = Math.abs(speed - 0.75)
  const rate = error <= 0.045 ? 35 : error <= 0.11 ? 20 : error <= 0.2 ? 10 : 0
  // Pilot assistance carries no manual bonus, even on an early release.
  p.turn!.rotation = rate
  return rate
}
const pilotBonus = (s: Game, q: Quote, turn?: Turn) =>
  s.ground?.pilots && !turn?.rotation ? Math.round(q.net * 0.1) : 0

// Only the first leg of an elapsed batch could have received a manual assist.
export function settleGround(s: Game, p: Plane, q: Quote, legs: number) {
  // A receipt belongs to the aircraft's most recent departure. Another
  // aircraft settling in the same offline batch must not overwrite it.
  if (p.lastGateBonus !== undefined) delete p.lastGateBonus
  if (!p.turn && !s.ground?.pilots) return
  const first = manualBonus(s, p, q) + pilotBonus(s, q, p.turn)
  const automatic = pilotBonus(s, q)
  const bonus = first + (legs - 1) * automatic
  const ledger = init(s)
  ledger.assisted += automatic ? legs : 1
  ledger.earned += bonus
  if (legs === 1 || automatic) p.lastGateBonus = legs === 1 ? first : automatic
  s.cash += bonus
  s.gross += bonus
  p.earned += bonus
  delete p.turn
}

export function validateGround(s: Game) {
  const count = (v: number) => Number.isSafeInteger(v) && v >= 0
  const g = s.ground
  if (g !== undefined) {
    if (
      !g ||
      (g.shuttle !== undefined && (!count(g.shuttle) || !shuttles[g.shuttle])) ||
      (g.pilots !== undefined && typeof g.pilots !== 'boolean') ||
      !Array.isArray(g.hires) ||
      g.hires.length !== teams.length ||
      !g.hires.every((n) => n === null || (count(n) && n > 0 && n <= s.flights)) ||
      (g.equipment !== undefined && (!count(g.equipment) || !fleets[g.equipment] || !hired(s, 5))) ||
      ![g.assisted, g.earned, g.rescues].every(count) ||
      g.assisted > s.flights ||
      g.earned > s.gross ||
      !Number.isFinite(g.spareUntil) ||
      g.spareUntil < 0 ||
      g.spareUntil > s.t + 45.001
    )
      return false
  }
  return s.planes.every((p) => {
    if (
      p.lastGateBonus !== undefined &&
      (!p.a || !p.flights || !g?.assisted || !count(p.lastGateBonus) || p.lastGateBonus > g.earned)
    )
      return false
    const w = p.turn
    if (w === undefined) return true
    if (!p.a || !w || !w.starts || typeof w.starts !== 'object' || Array.isArray(w.starts)) return false
    const { air, turn } = stats(s, p)
    const now = (p.sec - air) / turn
    const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= Math.max(0, now) + 1e-7
    if (
      w.spare !== undefined &&
      (!g?.rescues || !priority(p) || !valid(w.spare) || w.spare >= localCover || w.starts.fuel !== undefined)
    )
      return false
    const seats = models[p.m].seats
    if (w.rotation !== undefined && (w.starts.push === undefined || ![0, 10, 20, 35].includes(w.rotation)))
      return false
    if (
      w.tips !== undefined &&
      (!count(w.tips) ||
        !seats ||
        w.tips > seats * 60 ||
        !Object.keys(w.starts).some((k) => k === 'arrival' || k.startsWith('board')))
    )
      return false
    if (w.spare === undefined && !Object.keys(w.starts).length) return false
    return Object.entries(w.starts).every(([k, t]) => {
      if (!Object.hasOwn(teamFor, k) || !valid(t)) return false
      if (k === 'arrival') return t < 0.12
      if (k === 'fuel') return t < 0.31
      if (t < 0.08 - 1e-7) return false
      if (k === 'cater') return seats > 9 && t < 0.415
      if (k === 'clean') return seats > 0 && t < 0.3
      if (k === 'bags') return (!seats || seats > 9) && t < 0.31
      if (k === 'push') return t === 0.925
      const i = Number(k.slice(5)),
        groups = groupCount(p.m)
      return i < groups && t < 0.49 + (0.323 / groups) * (i + 0.58)
    })
  })
}
