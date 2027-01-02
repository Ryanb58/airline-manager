import { type Desk, record, claimGate, runDesk } from './stations'
import { cities, city, usState } from './cities'
import { randomAirlineName } from './airlineNames'
import { sampler, type Reading } from './logbook'
import { accessible, legMiles, zone } from './reach'
import { type StoryState, completed, settleStory } from './stories'
import { type PortState, cups, portMods, sales, settlePort } from './port'
import { type LinkState, connectionIncome, dropLinks, settleLinks, transfers } from './links'
import { type WorldState, worldMods, settleWorld, syncWorld, wins } from './festivals'
import { type PatchState, settlePatches } from './patches'
import type { ParadeState } from './parade'
import {
  type Ground,
  type Turn,
  crewFactor,
  groundSeconds,
  hired,
  staffed,
  settleGround,
  turnaround,
  vipPickup,
} from './ground'
export const models = [
  [
    'Redwood',
    'Pipit 24',
    'Light turboprop',
    36000,
    24,
    1,
    940,
    510,
    0.4,
    78,
    96,
    8,
    1,
    'Short hops and tiny runways. Your first workhorse.',
  ],
  [
    'Redwood',
    'Kestrel 68',
    'Regional turboprop',
    128000,
    68,
    2,
    1680,
    620,
    0.78,
    156,
    98,
    10,
    1,
    'More seats without giving up small airfields.',
  ],
  [
    'Aravento',
    'Swift 100',
    'Regional jet',
    870000,
    104,
    3,
    3280,
    842,
    1.6,
    385,
    97,
    11,
    2,
    'Quick turns on busy city pairs.',
  ],
  [
    'Rainier',
    'Merlin 210',
    'Narrow-body',
    7200000,
    210,
    6,
    5860,
    880,
    2.4,
    690,
    99,
    14,
    2,
    'Cross a continent on a single tank.',
  ],
  [
    'Rainier',
    'Osprey FX',
    'Freighter',
    32000000,
    0,
    86,
    8100,
    830,
    3.4,
    1100,
    95,
    16,
    2,
    'Cargo only. Link industrial centers to fill the hold.',
  ],
  [
    'Aérovance',
    'Albatross 330',
    'Wide-body',
    185000000,
    330,
    15,
    11350,
    920,
    4.9,
    1600,
    98,
    19,
    3,
    'An ocean liner with a generous cargo deck.',
  ],
  [
    'Rainier',
    'Condor 580',
    'Long-haul',
    1250000000,
    580,
    22,
    15900,
    970,
    7.6,
    2800,
    97,
    24,
    4,
    'Build up your hubs to fill two passenger decks.',
  ],
  [
    'Valmont',
    'Halo X',
    'Supersonic',
    17500000000,
    260,
    5,
    20030,
    2160,
    9,
    4200,
    96,
    16,
    3,
    'Twice the speed. Exclusive fares on global business corridors.',
  ],
  [
    'Highplain',
    'Sparrow 4',
    'Single piston',
    8000,
    3,
    0,
    820,
    225,
    0.07,
    18,
    96,
    8,
    1,
    'Private charters for three guests. Low fuel burn keeps short hops affordable.',
    2.6,
  ],
  [
    'Nimbus',
    'Veil 4',
    'Premium single piston',
    16000,
    3,
    0,
    1240,
    335,
    0.11,
    32,
    98,
    7,
    1,
    'A fast executive cabin. Business travelers pay extra for privacy.',
    3.2,
  ],
  [
    'Highplain',
    'Finch 9',
    'Single turboprop',
    22500,
    9,
    0,
    1380,
    405,
    0.17,
    44,
    98,
    6,
    1,
    'Quick turns for small groups heading to remote airfields.',
    1.65,
  ],
  [
    'Redwood',
    'Regent 12',
    'Twin turboprop',
    31000,
    12,
    1,
    1560,
    470,
    0.27,
    62,
    99,
    9,
    1,
    'Longer charters with room for a tonne of express freight.',
    1.35,
  ],
].map(
  (
    [
      maker,
      name,
      kind,
      price,
      seats,
      cargo,
      range,
      speed,
      fuel,
      service,
      reliability,
      turn,
      runway,
      desc,
      charter = 1,
    ],
    id,
  ) => ({
    maker: String(maker),
    rank: id < 8 ? id : 0,
    charter: +charter,
    name: String(name),
    kind: String(kind),
    price: +price,
    seats: +seats,
    cargo: +cargo,
    range: +range,
    speed: +speed,
    fuel: +fuel,
    service: +service,
    reliability: +reliability,
    turn: +turn,
    runway: +runway,
    desc: String(desc),
  }),
)
export const isProp = (m: number) => models[m].rank <= 1
export function aircraftLabel(m: number) {
  const { name, seats, cargo } = models[m]
  return `${name} · ${seats ? `${seats} seats` : `${cargo} t cargo only`}`
}
export const catalog = models.map((_, i) => i).sort((a, b) => models[a].price - models[b].price)
export const ranks = [
  'Local',
  'Regional',
  'National',
  'International',
  'Continental',
  'Transoceanic',
  'Global',
  'Pioneer',
]
export const thresholds = [0, 6, 80, 1200, 12000, 75000, 400000, 2000000]
export const limits = [3, 6, 12, 24, 48, 85, 150, 300]
export const events = [
  ['Coastal escape', 'Tourist fares +20%'],
  ['Trade fair', 'Freight rates +40%'],
  ['Clear skies', 'Fuel costs −30%'],
  ['Summit season', 'Business fares +25%'],
  ['Fleet week', 'New aircraft −10%'],
  ['Festival circuit', 'Passenger demand +35%'],
]
export const windowSec = 14400
export type Fare = 0 | 1 | 2
export const fares = ['Value', 'Standard', 'Premium']
export type Plane = {
  turn?: Turn
  lastGateBonus?: number
  paint?: string
  start?: number
  id: number
  m: number
  name: string
  a: string
  b: string
  sec: number
  back: boolean
  fare: Fare
  kit: boolean
  paid: number
  flights: number
  earned: number
}
export type Game = {
  founder?: boolean
  ground?: Ground
  edition: number
  story?: StoryState
  port?: PortState
  links?: LinkState
  world?: WorldState
  patches?: PatchState
  parade?: ParadeState
  regulars?: number[]
  desks?: Record<string, Desk>
  guestAt?: number
  guestCount?: number
  miles: number
  trace?: Reading[]
  guide?: 'welcome' | 'landed' | 'first-route'
  notificationRead?: string
  startView?: 'apron' | 'map'
  exchangeDay?: number
  manager?: { until: number; years: number }
  order?: { a: string; m: number; stops: string[]; reserve: number }
  dispatch?: { opened: number; spent: number; last: string; stopped: boolean }
  album?: number[]
  v: number
  wall: number
  t: number
  cash: number
  name: string
  color: string
  flights: number
  pax: number
  tons: number
  gross: number
  cost: number
  planes: Plane[]
  next: number
  hubs: Record<string, number>
  visited: string[]
  goal: number
  stateAwards?: number
  contract: null | { code: string; done: number; target: number; reward: number }
  jobs: number
  auto: boolean
  unlock: boolean
  sound: boolean
  music: boolean
  haptic: boolean
}
export function expandedAirport(s: Game) {
  return s.goal >= 2 || s.planes.filter((p) => p.a).length >= 2 || Object.keys(s.hubs).length > 1
}
export function startScreen(s: Game) {
  if (s.startView) return s.startView
  if (s.t < 2 * 86400) return 'apron'
  const established = s.planes.filter((p) => p.a).length >= 9
  const staffed = (s.ground?.hires.filter((n) => n !== null).length ?? 0) >= 3
  const developed =
    s.port && (Object.keys(s.port.lots).length > 0 || Object.keys(s.port.branches ?? {}).length > 0)
  return established || (staffed && developed) ? 'map' : 'apron'
}
export const welcoming = (s: Game) => s.guide === 'welcome' || s.guide === 'landed'
export const landingReward = 50
export function landFirstPlane(s: Game) {
  if (!s.founder || s.guide !== 'welcome' || s.flights) return false
  s.guide = 'landed'
  s.cash += landingReward
  return true
}
// Existing airlines retain the scheduled service they started with.
export function founderStart(): Game {
  const s = fresh()
  s.founder = true
  s.cash = 0
  const p = s.planes[0]
  p.sec = stats(s, p).air
  return s
}
export function fresh(): Game {
  const s = commuterStart()
  const p = s.planes[0]
  s.cash = 2000
  p.back = true
  p.m = 8
  p.paid = models[p.m].price
  p.sec = stats(s, p).duration - 29
  return s
}
export function commuterStart(): Game {
  return {
    guide: 'welcome',
    miles: 0,
    v: 2,
    edition: 1,
    wall: Date.now(),
    t: 0,
    name: randomAirlineName(),
    color: '#1762ee',
    cash: 32500,
    flights: 0,
    pax: 0,
    tons: 0,
    gross: 0,
    cost: 0,
    planes: [
      {
        id: 1,
        m: 0,
        name: 'Bluebell',
        a: 'SFO',
        b: 'LAX',
        sec: 7,
        back: false,
        fare: 1,
        kit: false,
        paid: 36000,
        flights: 0,
        earned: 0,
      },
    ],
    next: 2,
    hubs: { SFO: 1 },
    visited: ['SFO', 'LAX'],
    goal: 0,
    contract: null,
    jobs: 0,
    auto: false,
    unlock: false,
    sound: true,
    music: false,
    haptic: true,
  }
}
export const trafficGoals = [0, 0, 0, 0, 600000, 5500000, 120000000, 520000000]
export const traffic = (s: Game) => s.pax + 6 * s.tons
export const tier = (s: Game) =>
  s.unlock ? 7 : thresholds.findLastIndex((n, i) => n <= s.flights && trafficGoals[i] <= traffic(s))
export const licensed = (s: Game, m: number) => Number.isInteger(m) && models[m]?.rank <= tier(s)
export const period = (s: Game) => Math.floor(s.t / windowSec) % events.length
export const capacity = (s: Game, c: string) =>
  city[c].size * 2 + 4 * (s.hubs[c] || 0) + Number(!!s.desks?.[c]?.gate)
export const size = (s: Game, c: string) => Math.min(4, city[c].size + (s.hubs[c] || 0))
export function network(s: Game) {
  const use: Record<string, number> = {},
    pairs = new Set<string>()
  for (const p of s.planes)
    if (p.a) {
      use[p.a] = (use[p.a] || 0) + 1
      use[p.b] = (use[p.b] || 0) + 1
      pairs.add(p.a + p.b)
      pairs.add(p.b + p.a)
    }
  return { use, pairs }
}
export function distance(a: string, b: string) {
  const r = Math.PI / 180,
    A = city[a],
    B = city[b]
  return Math.round(
    12742 *
      Math.asin(
        Math.min(
          1,
          Math.sqrt(
            Math.sin(((A.lat - B.lat) * r) / 2) ** 2 +
              Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(((A.lon - B.lon) * r) / 2) ** 2,
          ),
        ),
      ),
  )
}
export function blocked(s: Game, m: number, a: string, b: string, net = network(s), except?: Plane) {
  if (!Object.hasOwn(city, a) || !Object.hasOwn(city, b) || a === b || !s.visited.includes(a))
    return 'Choose two cities'
  const M = models[m]
  if (!Number.isInteger(m) || !M) return 'Choose an aircraft'
  if (distance(a, b) > M.range) return 'Out of range'
  if (Math.min(size(s, a), size(s, b)) < M.runway) return 'Runway too short'
  if (net.pairs.has(a + b)) return 'Already served'
  if ([a, b].some((c) => (net.use[c] || 0) - Number(c === except?.a || c === except?.b) >= capacity(s, c)))
    return 'No gates'
  if (!accessible(s, b)) return 'World level ' + (zone[b].index + 1)
  return ''
}
export function quote(s: Game, m: number, a: string, b: string, fare: Fare = 1, kit = false, ev = period(s)) {
  const A = city[a],
    B = city[b],
    M = models[m],
    port = portMods(s, m, a, b),
    world = worldMods(s, m, a, b),
    hold = port.cargo * world.cargo,
    km = distance(a, b),
    hub = (s.hubs[a] || 0) + (s.hubs[b] || 0)
  const biz = (A.biz + B.biz) / 20,
    tour = (A.tour + B.tour) / 20,
    cargo = (A.cargo + B.cargo) / 20
  const seats = M.seats,
    premium = fare === 2
  const demand = Math.round(
    (8 + (A.size * B.size * 15 + km * 0.009) * (biz + tour) * 0.59) *
      (1 + 0.18 * hub) *
      (ev === 5 ? 1.35 : 1) *
      [1.38, 1, 0.5 + 0.22 * biz][fare] *
      port.demand *
      world.demand,
  )
  const pax = Math.min(demand, Math.round(seats * (premium ? 0.84 : 1))),
    tons = Math.round(Math.min(M.cargo, 3 + 88 * cargo ** 3 + hub * 6) * hold)
  const ticket = Math.round(
    (37 + km * 0.102) *
      [0.84, 1, 1.16 + biz * 0.29][fare] *
      (1 + (ev === 0 ? tour * 0.2 : ev === 3 ? biz * 0.25 : 0)) *
      // The prestige fare is for time saved, not for substituting a jet
      // on every local hop. Only long business corridors earn the full 2.15×.
      (m === 7 ? 1 + 1.15 * Math.min(km / 7200, 1) * biz : m === 5 ? 1.1 : 1) *
      (m === 9 ? M.charter + biz * 1.2 : M.charter) *
      port.ticket *
      world.ticket,
  )
  const freight = Math.round(
      tons * (120 + km * 0.6) * (0.55 + cargo * 0.64) * (ev === 1 ? 1.4 : 1) * world.freight,
    ),
    gross = pax * ticket + freight
  // Shift part of cruise into the playable ramp sequence without changing
  // scheduled income, connections, upgrade savings or old saves' leg clocks.
  const cruise = Math.max(9, Math.round((km / M.speed) * 23)),
    ramp = Math.min(12, Math.floor(cruise / 2)),
    air = cruise - ramp,
    turn = ramp + groundSeconds(s, m, (M.turn + (100 - M.reliability)) * port.turn),
    duration = air + turn
  const fuel = Math.round(km * M.fuel * (kit ? 0.72 : 1) * (ev === 2 ? 0.7 : 1) * port.fuel * world.fuel),
    fees = (A.size + B.size) * Math.round(14 + M.seats * 0.11 + M.cargo * 0.8),
    crew = Math.round((45 + seats * 1.2 + M.cargo * 1.7) * (1 + (km / M.speed) * 0.65) * crewFactor(s, m)),
    service = Math.round(M.service * (1 + km / 3600) * (kit ? 0.8 : 1) * port.service)
  const cost = fuel + fees + crew + service,
    net = gross - cost
  return {
    pax,
    tons,
    gross,
    cost,
    net,
    rate: (net * 60) / duration,
    km,
    air,
    turn,
    duration,
    fees,
    fuel,
    crew,
    service,
    demand,
    ticket,
    freight,
    fare,
  }
}
export function best(s: Game, m: number, a: string, b: string, kit = false) {
  let q = quote(s, m, a, b, 1, kit)
  if (models[m].seats)
    for (const f of [0, 2] as const) {
      const test = quote(s, m, a, b, f, kit)
      if (test.net > q.net) q = test
    }
  return q
}
export const stats = (s: Game, p: Plane) =>
  s.auto ? best(s, p.m, p.a, p.b, p.kit) : quote(s, p.m, p.a, p.b, p.fare, p.kit)
export const price = (s: Game, m: number) => Math.round(models[m].price * (period(s) === 4 ? 0.9 : 1))
// The first route can be previewed before collecting the grant in Review.
export function defaultModel(s: Game) {
  const budget = s.cash + (s.goal === 0 ? 6000 : 0)
  return catalog.findLast((i) => licensed(s, i) && price(s, i) <= budget) ?? catalog[0]
}
export const hangar = (s: Game) => s.planes.length < limits[tier(s)]
export function buy(s: Game, m: number) {
  if (!licensed(s, m)) return
  return deliver(s, m, price(s, m))
}

// One returned demonstrator per airline day. No real-time streak or claim window.
export function exchange(s: Game) {
  const day = Math.floor(s.t / 86400)
  const m = day === 0 ? 0 : tier(s) - ((day - 1) % Math.min(tier(s) + 1, 3))
  return {
    day,
    m,
    paid: Math.round(models[m].price * 0.75),
    available: s.flights > 0 && s.exchangeDay !== day,
  }
}
export function buyDemo(s: Game, model: number, day: number) {
  const deal = exchange(s)
  if (!deal.available || model !== deal.m || day !== deal.day) return
  const p = deliver(s, model, deal.paid)
  if (p) s.exchangeDay = day
  return p
}

function deliver(s: Game, m: number, paid: number) {
  if (!hangar(s) || s.cash < paid) return
  const id = s.next++
  s.cash -= paid
  const p: Plane = {
    id,
    m,
    name: 'AM-' + String(id).padStart(3, '0'),
    a: '',
    b: '',
    sec: 0,
    back: false,
    fare: 1,
    kit: false,
    flights: 0,
    earned: 0,
    paid,
  }
  s.planes.push(p)
  return p
}
export function assign(s: Game, p: Plane, a: string, b: string, f: Fare) {
  if (
    (p.a && p.start === p.flights && stats(s, p).net > 0) ||
    !s.planes.includes(p) ||
    blocked(s, p.m, a, b, undefined, p) ||
    ![0, 1, 2].includes(f) ||
    quote(s, p.m, a, b, f, p.kit).net <= 0
  )
    return false
  if (p.a) dropLinks(s, p)
  delete p.turn
  delete p.lastGateBonus
  Object.assign(p, { a, b, start: p.flights, sec: 0, back: false, fare: f })
  if (!s.visited.includes(b)) s.visited.push(b)
  return true
}
export function openRoute(s: Game, m: number, a: string, b: string, f: Fare, p?: Plane) {
  if (
    !models[m] ||
    blocked(s, m, a, b, undefined, p) ||
    ![0, 1, 2].includes(f) ||
    (p && p.m !== m) ||
    quote(s, m, a, b, f, p?.kit).net <= 0
  )
    return
  const plane = p || buy(s, m)
  if (plane && assign(s, plane, a, b, f)) return plane
}
export function retire(s: Game, p: Plane) {
  if (s.planes.includes(p) && s.planes.length > 1 && s.planes.some((other) => other !== p && other.a)) {
    dropLinks(s, p)
    s.planes = s.planes.filter((o) => o !== p)
    s.cash += Math.floor(p.paid * 0.65)
    return true
  }
  return false
}
export const kitPrice = (m: number) =>
  [6000, 23000, 95000, 360000, 1200000, 3800000, 11000000, 45000000, 950, 1700, 3100, 4800][m]
export function fit(s: Game, p: Plane) {
  if (!s.planes.includes(p) || p.kit || s.cash < kitPrice(p.m)) return false
  s.cash -= kitPrice(p.m)
  p.kit = true
  return true
}
export const hubPrice = (s: Game, c: string) =>
  [22000, 200000, 2200000, 140000000, 3500000000][s.hubs[c] || 0] * city[c].size
export function expand(s: Game, c: string) {
  if (!s.visited.includes(c) || (s.hubs[c] || 0) >= 5 || s.cash < hubPrice(s, c)) return false
  s.cash -= hubPrice(s, c)
  s.hubs[c] = (s.hubs[c] || 0) + 1
  return true
}
export function opportunities(s: Game, m: number, a: string, p?: Plane) {
  const net = network(s)
  return cities
    .filter((x) => !blocked(s, m, a, x.code, net, p))
    .map((x) => ({ b: x.code, ...best(s, m, a, x.code, p?.kit) }))
    .sort((x, y) => y.rate - x.rate)
}

export const salary = 100_000
export const airlineYear = 7 * 86400
export const onDuty = (s: Game) => (s.manager?.until ?? 0) > s.t
export function hire(s: Game) {
  if (onDuty(s) || s.cash < salary) return false
  s.cash -= salary
  s.manager = { until: s.t + airlineYear, years: (s.manager?.years ?? 0) + 1 }
  return true
}
// Plan with real gates and competing city pairs. Work on a copy so the preview is free.
export function idlePlan(s: Game, a: string, discover: boolean) {
  const copy = { ...s, visited: [...s.visited], planes: s.planes.map((p) => ({ ...p })) }
  const plan = []
  for (const p of copy.planes) {
    if (p.a) continue
    const q = opportunities(copy, p.m, a, p).find(
      (q) => q.net > 0 && (!discover || !copy.visited.includes(q.b)),
    )
    if (q && assign(copy, p, a, q.b, q.fare)) plan.push({ id: p.id, ...q })
    if (plan.length >= 10) break
  }
  return plan
}
export function dispatchIdle(s: Game, a: string, discover: boolean) {
  if (!onDuty(s) || s.order || !s.visited.includes(a)) return 0
  const plan = idlePlan(s, a, discover)
  for (const q of plan)
    assign(
      s,
      s.planes.find((p) => p.id === q.id)!,
      a,
      q.b,
      q.fare,
    )
  return plan.length
}
// Preflight the whole order, including gate and hangar limits. Authorizations are
// for the exact displayed routes and model; Piper never substitutes other flights.
export function schedule(s: Game, a: string, m: number, stops: string[], reserve: number) {
  if (
    !onDuty(s) ||
    s.order ||
    !licensed(s, m) ||
    !Number.isSafeInteger(reserve) ||
    reserve < 0 ||
    reserve > 3 * models[m].price ||
    stops.length < 1 ||
    stops.length > 5 ||
    new Set(stops).size !== stops.length ||
    stops.length + s.planes.length > limits[tier(s)]
  )
    return false
  const net = network(s)
  if (
    stops.some((b) => blocked(s, m, a, b, net) || best(s, m, a, b).net <= 0) ||
    (net.use[a] || 0) + stops.length > capacity(s, a)
  )
    return false
  s.order = { a, m, stops: [...stops], reserve }
  if (s.dispatch) s.dispatch.stopped = false
  return true
}

function dispatchOne(s: Game) {
  const { a, m, stops, reserve } = s.order!
  const b = stops[0]
  const log = (s.dispatch ??= { opened: 0, spent: 0, last: '', stopped: false })
  const halt = () => {
    log.stopped = true
    delete s.order
  }
  if (!licensed(s, m) || !hangar(s) || blocked(s, m, a, b)) return halt()
  if (s.cash < reserve + price(s, m)) return
  const q = best(s, m, a, b)
  const plane = openRoute(s, m, a, b, q.fare)
  if (!plane) return halt()
  log.opened++
  log.spent += plane.paid
  log.last = `${a}–${b}`
  if (s.guide === 'first-route') delete s.guide
  stops.shift()
  if (!stops.length) delete s.order
}

// Bound the first minute at which the next plane could be affordable. This lets
// long absences with expensive or unfunded orders skip empty dispatch checks.
function nextDispatch(s: Game) {
  const { m, reserve, a, stops } = s.order!
  const first = (Math.floor(s.t / 60) + 1) * 60
  // Non-flight income can fund an order before projected ticket revenue does.
  if (
    s.port ||
    s.planes.length > 1 ||
    s.planes[0]?.turn ||
    s.world ||
    (s.desks && Object.values(s.desks).some((d) => d.level))
  )
    return first
  if (!licensed(s, m) || !hangar(s) || blocked(s, m, a, stops[0])) return first
  const gap = price(s, m) + reserve - s.cash
  if (gap <= 0) return first
  let rate = 0,
    accrued = 0
  for (const p of s.planes)
    if (p.a) {
      const q = stats(s, p)
      if (q.net > 0) {
        rate += q.net / q.duration
        accrued += (q.net * p.sec) / q.duration
      }
    }
  // Rounding completed rotations down cannot pay more than the continuous estimate.
  const earliest = rate > 0 ? s.t + (gap - accrued) / rate : Infinity
  return Math.max(first, Math.ceil((earliest - 1e-6) / 60) * 60)
}
// A dispatch order is a single atomic purchase, including any requested routes.
export function batch(s: Game, m: number, a: string, count: number) {
  if (
    !licensed(s, m) ||
    !s.visited.includes(a) ||
    tier(s) < 3 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 10 ||
    s.cash < price(s, m) * count ||
    s.planes.length + count > limits[tier(s)] ||
    (network(s).use[a] || 0) + count > capacity(s, a)
  )
    return false
  const plan = opportunities(s, m, a).slice(0, count)
  if (plan.length !== count || plan.some((q) => q.net <= 0)) return false
  for (const r of plan) openRoute(s, m, a, r.b, r.fare)
  return true
}
// Parallel challenges keep the main milestone order stable for existing saves
// and let international airlines keep progressing outside the US.
export const stateTargets = [
  { target: 3, reward: 15000 },
  { target: 6, reward: 75000 },
  { target: 12, reward: 500000 },
  { target: 24, reward: 5000000 },
]
export function stateGoal(s: Game) {
  const states = new Set<string>()
  for (const code of s.visited) {
    const state = usState[code]
    if (state) states.add(state)
  }
  const next = stateTargets[s.stateAwards ?? 0]
  return { states, next, ready: !!next && states.size >= next.target }
}
export function claimStates(s: Game) {
  const { next, ready } = stateGoal(s)
  if (!ready) return false
  s.cash += next.reward
  s.stateAwards = (s.stateAwards ?? 0) + 1
  return true
}
export function milestones(s: Game) {
  const active = s.planes.filter((p) => p.a).length,
    hubs = Object.keys(s.hubs).length
  const list: [string, number, number, number, string][] = [
    s.founder
      ? ['Fly your first plane & hire Sofia', Number(s.flights > 0) + Number(hired(s, 0)), 2, 8000, 'flight']
      : ['Complete your first flight', s.flights, 1, 6000, 'flight'],
    ['Open a second route', active, 2, 12000, 'plan'],
    ['Fly 50 passengers', s.pax, 50, 20000, 'fleet'],
    ['Connect 5 airports', s.visited.length, 5, 65000, 'plan'],
    ['Build a second hub', hubs, 2, 140000, 'hubs'],
    ['Operate 8 routes', active, 8, 380000, 'plan'],
    ['Carry 10,000 passengers', s.pax, 10000, 900000, 'fleet'],
    ['Connect 15 airports', s.visited.length, 15, 2500000, 'plan'],
    ['Develop 6 hubs', hubs, 6, 6000000, 'hubs'],
    ['Connect 30 airports', s.visited.length, 30, 22000000, 'plan'],
    ['Move 100,000 t of freight', s.tons, 100000, 40000000, 'fleet'],
    ['Build 15 hubs', hubs, 15, 120000000, 'hubs'],
    ['Connect 75 airports', s.visited.length, 75, 350000000, 'plan'],
    ['Operate 120 routes', active, 120, 1450000000, 'plan'],
    ['Connect the world', s.visited.length, cities.length, 10000000000, 'plan'],
  ]
  return list.map(([title, current, target, reward, link]) => ({
    title,
    current,
    target,
    reward,
    link,
    ready: current >= target,
  }))
}
export function goal(s: Game) {
  return (
    milestones(s)[s.goal] ?? {
      title: 'Network complete',
      current: 1,
      target: 1,
      reward: 0,
      link: 'hubs',
      ready: false,
    }
  )
}
export function claim(s: Game) {
  const g = goal(s)
  if (!g.ready) return false
  s.cash += g.reward
  s.goal++
  if (s.goal >= 2) delete s.guide
  return true
}
export function offer(s: Game, code: string) {
  const target = [5, 16, 65, 200, 500, 1200, 2000, 4000][tier(s)],
    reward = [4500, 28000, 230000, 1400000, 8500000, 48000000, 210000000, 900000000][tier(s)]
  return { code, target, reward, done: 0 }
}
export function redeem(s: Game) {
  const c = s.contract
  if (!c || c.done < c.target) return false
  s.cash += c.reward
  s.contract = null
  s.jobs++
  return true
}
export const snapshot = (s: Game) => ({
  rampIncome: s.ground?.earned ?? 0,
  souvenirs: completed(s),
  sales: sales(s),
  cups: cups(s),
  transfers: transfers(s),
  connections: connectionIncome(s),
  wins: wins(s),
  miles: s.miles,
  tips: Object.values(s.desks ?? {}).reduce((n, d) => n + d.bonus, 0),
  gates: Object.values(s.desks ?? {}).filter((d) => d.gate).length,
  manager: onDuty(s),
  opened: s.dispatch?.opened || 0,
  spent: s.dispatch?.spent || 0,
  stopped: s.dispatch?.stopped || false,
  flights: s.flights,
  gross: s.gross,
  cost: s.cost,
  pax: s.pax,
  tons: s.tons,
  level: tier(s),
  t: s.t,
})
// Optional interventions last for one visit. Required jobs are derived from
// the saved roster, including during offline catch-up.
export type AttendedGate = { plane: Plane; serial: number }
export function advance(s: Game, elapsed: number, trace = true, gate?: AttendedGate) {
  if (!Number.isFinite(elapsed) || elapsed <= 0) return
  const end = s.t + Math.min(elapsed, 366 * 86400)
  // Economic replays can omit historical graph sampling, not any settlement.
  const samples = trace ? sampler(s, end) : undefined
  const staff = Object.entries(s.desks ?? {}).filter(([, d]) => d.level)
  const autoGate = staff.filter(([, d]) => d.level === 3 && !d.gate)
  syncWorld(s)
  while (s.t < end) {
    const market = (Math.floor(s.t / windowSec) + 1) * windowSec
    const first = (Math.floor(s.t / 60) + 1) * 60
    const check = s.order && end >= first ? Math.min(market, nextDispatch(s)) : Infinity
    let until = Math.min(end, market, check, samples?.next ?? Infinity)
    const owner = !staffed(s)
    // Do not batch past a completed manual turn: the next leg needs its
    // own pickup, boarding and takeoff decisions.
    const waits = owner ? new Map<Plane, number>() : undefined
    if (waits) {
      for (const p of s.planes) {
        if (!p.a) continue
        const q = stats(s, p)
        if (q.net <= 0) continue
        const job = turnaround(s, p, q).nextInput
        if (job) {
          waits.set(p, Math.max(p.sec, q.air + job.ready * q.turn + 1e-6))
          if (s.story?.active || tier(s) >= 2) until = Math.min(until, s.t + (q.duration - p.sec) / 2)
        } else until = Math.min(until, s.t + (q.duration - p.sec))
      }
    }
    let waitAt = Infinity
    if (gate && gate.plane.flights === gate.serial) {
      const p = gate.plane,
        q = stats(s, p)
      const a = turnaround(s, p, q)
      if (
        (a.phase === 'depart' && a.push.available) ||
        (a.t < 0 &&
          a.arrival.auto &&
          vipPickup(p) &&
          !a.cargo &&
          a.total &&
          p.turn?.starts.arrival === undefined)
      ) {
        waitAt = p.sec
      } else if (a.nextInput) {
        waitAt = Math.max(p.sec, q.air + a.nextInput.ready * q.turn + 1e-6)
      }
      // Keep story and connection accounting before the held departure,
      // even when a long frame spans several jobs.
      if (Number.isFinite(waitAt)) until = Math.min(until, s.t + (q.duration - p.sec) / 2)
    }
    if (autoGate.some(([, d]) => !d.gate)) until = Math.min(until, (Math.floor(s.t / 900) + 1) * 900)

    // National unlocks automatic banks and events. Stop at the exact earning
    // turn even on a week-long absence; never apply it to earlier tickets.
    if (!s.unlock && s.flights < thresholds[2] && s.planes.length >= 2) {
      for (const p of s.planes)
        if (p.a) {
          const q = stats(s, p)
          if (q.net > 0) until = Math.min(until, s.t + (q.duration - p.sec))
        }
    }
    const dt = until - s.t
    if (s.story) settleStory(s, until)
    const quotes: ReturnType<typeof stats>[] = []
    const seats = tier(s) >= 2 || s.links ? settleLinks(s, until, quotes) : undefined
    for (const [i, p] of s.planes.entries()) {
      if (!p.a) continue
      const q = quotes[i] ?? stats(s, p)
      if (q.net <= 0) continue
      const total = Math.min(p.sec + dt, waits?.get(p) ?? Infinity, p === gate?.plane ? waitAt : Infinity)
      const n = Math.floor((total + 1e-8) / q.duration)
      p.sec = Math.max(0, total - n * q.duration)
      if (!n) continue
      settlePort(s, p, q, n)
      settleGround(s, p, q, n)
      const fills = seats?.get(p)
      settleWorld(s, p, q, n, fills)
      settlePatches(s, p, q, n, p.a === 'LAS' ? fills?.toA : fills?.toB)
      // One rotating window-seat regular per completed passenger flight.
      // Whole cycles sum in constant time; no history is invented on import.
      if (q.pax) {
        const ledger = (s.regulars ??= Array(16).fill(0))
        const start = (p.id - 1 + p.flights) % 16
        for (let i = 0; i < Math.min(n, 16); i++) ledger[(i + start) % 16] += 1 + Math.floor((n - 1 - i) / 16)
      }
      if (n % 2) p.back = !p.back
      p.flights += n
      p.earned += n * q.net
      record(s, p.a, n)
      record(s, p.b, n)
      s.flights += n
      s.miles += legMiles(q.km) * n
      s.gross += n * q.gross
      s.cost += n * q.cost
      s.pax += n * q.pax
      s.tons += n * q.tons
      s.cash += n * q.net
      if (s.contract && [p.a, p.b].includes(s.contract.code))
        s.contract.done = Math.min(s.contract.target, s.contract.done + n)
    }
    // Settle completed legs against the outgoing market before schedules rotate.
    for (const [c, d] of autoGate) if (!d.gate) claimGate(s, c)
    // Fleet and fares are constant up to each market/dispatch boundary.
    for (const [c, d] of staff) runDesk(s, c, d, until)
    s.t = until
    for (const [c, d] of autoGate) if (!d.gate) claimGate(s, c)
    if (s.order && !onDuty(s)) delete s.order
    else if (s.t === check) dispatchOne(s)
    syncWorld(s)
    if (s.t === samples?.next) samples.log()
  }
  s.cash = Math.max(0, s.cash)
}
export function resume(s: Game, now = Date.now()) {
  const before = snapshot(s),
    dt = (now - s.wall) / 1000
  if (Number.isFinite(now) && dt > 0) {
    advance(s, dt)
    s.wall = now
  }
  return before
}
export function preset(n: number) {
  const s = commuterStart()
  if (n === 1) return s
  delete s.guide
  // Network-management lab scenarios start on World despite a short simulated history.
  s.startView = 'map'
  s.unlock = true
  s.cash = 1e14
  s.flights = n > 50 ? 4500000 : 4000
  s.miles = n > 50 ? 3500000000 : 1600000
  s.goal = n > 50 ? 13 : 5
  if (n === 18) {
    const services = [
      'SFO SEA',
      'SFO LAS',
      'LAX LAS',
      'LAX SAN',
      'SFO PDX',
      'SFO SLC',
      'SFO RNO',
      'LAS PHX',
      'LAS DEN',
      'LAX PHX',
      'SEA YVR',
      'SEA BOI',
      'BOI SLC',
      'SLC DEN',
      'PHX ABQ',
      'DEN ABQ',
      'PDX BOI',
    ]
    s.hubs = { SFO: 2, LAX: 1, LAS: 1 }
    services.forEach((pair, i) => {
      const [a, b] = pair.split(' '),
        m = (i % 3) + 1
      const q = best(s, m, a, b),
        p = openRoute(s, m, a, b, q.fare)
      if (p) p.sec = ((i * 0.618) % 1) * q.duration
    })
    s.unlock = false
    s.pax = 198000
    s.cash = 8100000
    advance(s, 2400)
    return s
  }
  const anchors = [
    'SFO',
    'LAX',
    'SEA',
    'DEN',
    'LAS',
    'ORD',
    'JFK',
    'LHR',
    'CDG',
    'HND',
    'DXB',
    'SIN',
    'SYD',
    'FRA',
    'GRU',
    'JNB',
    'DEL',
    'MAD',
    'MEX',
    'HKG',
  ].filter((c) => city[c])
  for (let i = 1; i < n; i++) {
    let a = anchors.filter((c) => s.visited.includes(c))[
      i % anchors.filter((c) => s.visited.includes(c)).length
    ]
    s.hubs[a] = 5
    const m = n > 50 ? 3 + (i % 5) : 1 + (i % 3)
    const opts = opportunities(s, m, a)
    if (!opts.length) {
      a = s.visited[i % s.visited.length]
      s.hubs[a] = 4
      opts.push(...opportunities(s, m, a))
    }
    const r =
      opts.find((r) => !s.visited.includes(r.b) && anchors.includes(r.b)) ||
      opts.find((r) => !s.visited.includes(r.b)) ||
      opts[0]
    if (!r) continue
    const p = openRoute(s, m, a, r.b, r.fare)
    if (p) p.sec = ((i * 0.618) % 1) * r.duration
  }
  s.pax = s.flights * 132
  s.unlock = false
  s.cash = n > 50 ? 22000000000 : 8100000
  advance(s, 2400)
  return s
}
