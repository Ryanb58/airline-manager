import { cities, city } from './cities'
import { accessible } from './reach'
import {
  assign,
  best,
  blocked,
  capacity,
  distance,
  hangar,
  models,
  isProp,
  licensed,
  network,
  price,
  quote,
  stats,
  tier,
  windowSec,
  type Fare,
  type Game,
  type Plane,
} from './engine'

// Timetables, event opportunities and corporate payouts share the existing market clock.
// Only actual completed legs post traffic; no independent timer and no offline approximation.
export const editions = [
  {
    title: 'Neon Nights',
    paint: 'Laser Rose',
    color: '#dc2473',
    places: 'LAS AUS MSY BCN LAX SFO',
    pitch: 'The headliner just announced an encore. Every seat is a backstage pass.',
    goal: 'Fly fans in',
    unit: 'arrivals',
    boost: 'Demand +50% · fares +12%',
    base: 1000,
  },
  {
    title: 'Moonshot',
    paint: 'Orbital Flame',
    color: '#fb5211',
    places: 'IAH MCO LAX TUS KIX OAK',
    pitch: 'Mission control needs one last shipment of telescope parts before liftoff.',
    goal: 'Deliver launch hardware',
    unit: 't inbound',
    boost: 'Cargo +50% · freight +25%',
    base: 40,
  },
  {
    title: 'Petal Parade',
    paint: 'Wild Sakura',
    color: '#ce63ad',
    places: 'HND IAD SEA YVR PDX SFO',
    pitch: 'Each visiting city gets a float. The first blossoms are already out!',
    goal: 'Bring visitors from different cities',
    unit: 'origins',
    boost: 'Demand +45% · fares +10%',
    base: 2,
  },
  {
    title: 'Lantern Mail',
    paint: 'Paper Lantern',
    color: '#ae2d2d',
    places: 'HKG SIN ICN YYZ SMF SEA',
    pitch: 'Handwritten wishes are going out to the world. Distance counts as much as weight.',
    goal: 'Send mail out · tonnes × km',
    unit: 't·km',
    boost: 'Cargo +25% · freight +35%',
    base: 24000,
  },
  {
    title: 'The Away Cup',
    paint: 'Golden Boot',
    color: '#db9000',
    places: 'MEX GRU LHR MAD DEN PHX',
    pitch: 'Two teams, two stadiums. Help both sets of supporters make the return fixture.',
    goal: 'Carry fans both ways',
    unit: 'arrivals',
    boost: 'Demand +60% · fares +8%',
    base: 600,
  },
  {
    title: 'Cloud Regatta',
    paint: 'Spinnaker',
    color: '#009dc6',
    places: 'JAC ABQ MRY RNO SAN SBA',
    pitch: 'Balloon crews need a lift between heats. Only nimble props can match their rhythm.',
    goal: 'Land a propeller aircraft',
    unit: 'landings',
    boost: 'Demand +65% · fares +15%',
    base: 10,
  },
  {
    title: 'Big Screen Week',
    paint: 'Silver Screen',
    color: '#5b50b6',
    places: 'NCE YYZ LAX JFK SLC SFO',
    pitch: 'Festival jurors want the biggest international audience yet. Long trips earn extra credit.',
    goal: 'Fly guests in · passengers × km',
    unit: 'pax·km',
    boost: 'Demand +50% · fares +18%',
    base: 600000,
  },
  {
    title: 'Reef Research',
    paint: 'Kelp Forest',
    color: '#118061',
    places: 'HNL OGG SYD CUN SAN SEA',
    pitch: 'It takes a village to study a coral colony. Bring the scientists and their gear.',
    goal: 'Deliver the entire expedition',
    unit: 'arrivals',
    boost: 'Demand +30% · cargo +35%',
    base: 500,
  },
]
const effects = [
  [1.5, 1.12, 1, 1],
  [1, 1, 1.5, 1.25],
  [1.45, 1.1, 1, 1],
  [1, 1, 1.25, 1.35],
  [1.6, 1.08, 1, 1],
  [1.65, 1.15, 1, 1],
  [1.5, 1.18, 1, 1],
  [1.3, 1, 1.35, 1],
]
const scales = [1, 1, 1, 2, 4, 6, 9, 12]
const prizes = [0, 0, 115000, 650000, 3800000, 19000000, 85000000, 270000000]
type Loan = { id: number; a: string; b: string; fare: Fare; start: number }
type Round = {
  slot: number
  kind: number
  code: string
  rank: number
  done: number
  extra: number
  from: string[]
  loan?: Loan
}
export type WorldState = {
  live: Round
  prints: number[]
  bonus: number
  scores: number[]
  cups: number[]
  ally: number // index or -1
  signed: number // market index, -1 before any agreement
  bought: number[] // seconds into current round at purchase, -1 independent, 0 long-term holding
  dividends: number
  last?: { kind: number; code: string; won: boolean; paid: number; winners: number[]; returned?: boolean }
}
const zeros = () => [0, 0, 0, 0]
const slot = (s: Game) => Math.floor(s.t / windowSec)
const cargoJob = (kind: number) => kind === 1 || kind === 3
const fitsJob = (kind: number, m: number) =>
  cargoJob(kind) ? models[m].cargo : models[m].seats && (kind !== 7 || models[m].cargo)
const objective = (e: Round) => {
  if (e.kind === 2) return e.rank >= 5 ? 3 : 2
  if (e.kind === 5) return 10 + 4 * (e.rank - 2)
  return editions[e.kind].base * scales[e.rank]
}
const second = (e: Round) => (e.kind === 4 ? objective(e) : e.kind === 7 ? 24 * scales[e.rank] : 0)
const won = (e: Round) => e.done >= objective(e) && e.extra >= second(e)
export const festival = (s: Game) => {
  const e = s.world?.live
  if (!e || e.slot !== slot(s)) return
  return {
    ...editions[e.kind],
    ...e,
    target: objective(e),
    target2: second(e),
    unit2: e.kind === 4 ? 'departures' : 't inbound',
    ends: (e.slot + 1) * windowSec,
    won: won(e),
    reward: prizes[e.rank],
  }
}
export const wins = (s: Game) => s.world?.prints.reduce((a, b) => a + b, 0) ?? 0
export const trophies = (s: Game) => s.world?.cups.filter(Boolean).length ?? 0
export const acquired = (s: Game) => s.world?.bought.filter((v) => v >= 0).length ?? 0
export function worldPaints(s: Game): string[][] {
  const w = s.world
  if (!w) return []
  return [
    ...editions.filter((_, i) => w.prints[i]).map((e) => [e.paint, e.color]),
    ...carriers.filter((_, i) => w.cups[i]).map((r) => [r.name, r.color]),
    ...(acquired(s) === 4 ? [['United Skies', '#a47711']] : []),
  ]
}

// Rotate between territory worth opening and airports a small fleet can already serve.
const props = [1, 0, 11, 10, 9, 8]
// Prefer a legal launch with today's range and gates, not a fixed inaccessible world city.
function host(s: Game, kind: number, index: number) {
  const net = network(s),
    rank = tier(s)
  const preferred = editions[kind].places.split(' ').filter((c) => city[c])
  const rotate = (list: string[], step: number) =>
    list.slice(step % list.length).concat(list.slice(0, step % list.length))
  const active = Object.keys(net.use)
  const options = [
    ...new Set([
      ...(index % 3 === 1 ? rotate(active, index * 7) : []),
      ...rotate(preferred, Math.floor(index / editions.length)),
      ...rotate(active, index * 13),
    ]),
  ]
  for (const b of options) {
    if (!accessible(s, b)) continue
    const room = capacity(s, b) - (net.use[b] || 0)
    if (kind === 2 && (capacity(s, b) < 3 || (!s.visited.includes(b) && s.visited.length < 3))) continue
    if (kind === 5 && !room && !s.planes.some((p) => isProp(p.m) && (p.a === b || p.b === b))) continue
    if (
      net.use[b] &&
      kind !== 5 &&
      (room > 0 || s.planes.some((p) => (p.a === b || p.b === b) && fitsJob(kind, p.m)))
    )
      return b
    if (!room) continue
    for (const a of s.visited) {
      for (const m of kind === 5 ? props : [rank, 3, 2, ...props]) {
        if (models[m].rank > rank || !fitsJob(kind, m)) continue
        if (!blocked(s, m, a, b, net) && best(s, m, a, b).net > 0) return b
      }
    }
  }
  return active[0] || 'SFO'
}
function nextRound(s: Game, kind: number, index: number): Round {
  return { slot: slot(s), kind, code: host(s, kind, index), rank: tier(s), done: 0, extra: 0, from: [] }
}
export function syncWorld(s: Game) {
  const w = s.world
  if (!w) {
    if (s.planes.length < 2 || s.visited.length < 3 || tier(s) < 2) return
    s.world = {
      live: nextRound(s, 0, 0),
      prints: editions.map(() => 0),
      bonus: 0,
      scores: zeros(),
      cups: zeros(),
      ally: -1,
      signed: -1,
      bought: zeros().fill(-1),
      dividends: 0,
    }
    return
  }
  const e = w.live
  if (e.slot === slot(s)) return
  // Book all one-off checks at the market close so a partial simulation window
  // can't advance an automated aircraft order earlier than another window.
  const paid = won(e) ? prizes[e.rank] : 0,
    winners: number[] = []
  let dividend = 0
  if (tier(s) >= 4)
    for (let i = 0; i < carriers.length; i++) {
      const flights = timetable(i, e.slot)
      if (w.scores[i] > rivalTotal(flights, windowSec)) {
        w.cups[i]++
        winners.push(i)
      }
      if (w.bought[i] >= 0) {
        dividend += payout(flights, w.bought[i])
        w.bought[i] = 0
      }
    }
  s.cash += paid + dividend
  s.gross += paid + dividend
  w.bonus += paid
  w.dividends += dividend
  w.last = { code: e.code, kind: e.kind, paid, won: won(e), winners }
  // A later manual reroute or sale overrides a loan. Never evict another service.
  const loan = e.loan
  if (loan) {
    const p = s.planes.find((p) => p.id === loan.id && p.start === loan.start)
    if (p) w.last.returned = assign(s, p, loan.a, loan.b, loan.fare)
  }
  w.live = nextRound(s, (e.kind + 1) % editions.length, slot(s))
  w.scores = zeros()
}

export function settleWorld(
  s: Game,
  p: Plane,
  q: ReturnType<typeof stats>,
  n: number,
  fills?: import('./links').AddedSeats,
) {
  const w = s.world
  if (!w || !n) return
  const e = w.live
  // Award standings only after a Continental close; accumulate from round open
  // even if the airline earns that license partway through a long absence.
  for (let i = 0; i < carriers.length; i++) w.scores[i] += n * scoring(i, p.a, p.b, q)
  if (fills) {
    const extra = fills.toA + fills.toB
    if (business(p.a, p.b)) w.scores[0] += extra * q.km
    if (beach(p.a, p.b)) w.scores[1] += extra
  }
  if (e.code !== p.a && e.code !== p.b) return
  const inbound = Math.floor((n + Number((p.back ? p.a : p.b) === e.code)) / 2)
  const prior = won(e),
    pax = inbound * q.pax + (fills ? (e.code === p.a ? fills.toA : fills.toB) : 0),
    freight = inbound * q.tons
  switch (e.kind) {
    case 0:
      e.done += pax
      break
    case 1:
      e.done += freight
      break
    case 2: {
      const origin = p.a === e.code ? p.b : p.a
      if (pax && !e.from.includes(origin)) {
        e.from.push(origin)
        e.from.sort()
        e.done = e.from.length
      }
      break
    }
    case 3:
      e.done += (n - inbound) * q.tons * q.km
      break
    case 4:
      e.done += pax
      e.extra += (n - inbound) * q.pax + (fills ? (e.code === p.a ? fills.toB : fills.toA) : 0)
      break
    case 5:
      if (isProp(p.m)) e.done += inbound
      break
    case 6:
      e.done += pax * q.km
      break
    case 7:
      e.done += pax
      e.extra += freight
      break
  }
  if (!prior && won(e)) w.prints[e.kind]++
}

const normal = Object.freeze({ fuel: 1, demand: 1, ticket: 1, cargo: 1, freight: 1 })
export function worldMods(s: Game, m: number, a: string, b: string) {
  // Most route quotes miss the event. Until the first partnership, those
  // quotes need neither league classification nor multiplier allocations.
  const w = s.world
  if (!w || (w.signed < 0 && w.live.code !== a && w.live.code !== b)) return normal
  let fuel = 1,
    demand = 1,
    ticket = 1,
    cargo = 1,
    freight = 1
  const e = w.live
  if (e.slot === slot(s) && (e.code === a || e.code === b)) [demand, ticket, cargo, freight] = effects[e.kind]
  if (w.signed >= 0) {
    const boost = (i: number) => (w.bought[i] >= 0 ? 2 : w.ally === i ? 1 : 0)
    if (business(a, b)) ticket *= 1 + 0.06 * boost(0)
    if (beach(a, b)) {
      demand *= 1 + 0.18 * boost(1)
      ticket *= 1 + 0.05 * boost(1)
    }
    cargo *= 1 + 0.06 * boost(2)
    freight *= 1 + 0.04 * boost(2)
    if (models[m].rank <= 2 || city[a].size <= 2 || city[b].size <= 2) fuel *= 1 - 0.15 * boost(3)
  }
  return { fuel, demand, ticket, cargo, freight }
}

// Both the planner and a one-market loan use real gates, routes and fares.
export function proposals(s: Game) {
  const e = festival(s)
  if (!e) return {}
  const net = network(s),
    b = e.code,
    available = hangar(s)
  // A new route or loan always needs an unoccupied host gate. Don't search a
  // full airport with every one of a 300-plane fleet.
  if ((net.use[b] ?? 0) >= capacity(s, b)) return {}
  const preferred = (
    cargoJob(e.kind) ? [4, 3, 2, ...props] : e.kind === 5 ? props : [3, 2, ...props, 5, 6, 7]
  ).filter((m) => fitsJob(e.kind, m))
  const origins = (e.kind === 2 ? s.visited.filter((c) => !e.from.includes(c)) : s.visited)
    .filter((c) => c !== b && !net.pairs.has(c + b))
    .sort((a, c) => distance(a, b) - distance(c, b))
  const outward = s.visited.includes(b)
    ? cities.filter((c) => !s.visited.includes(c.code) && accessible(s, c.code))
    : []
  const candidate = (m: number, p?: Plane) => {
    if (!licensed(s, m) || (p && p.a && p.start === p.flights && stats(s, p).net > 0)) return
    for (const a of origins) {
      if (blocked(s, m, a, b, net, p)) continue
      const q = best(s, m, a, b, p?.kit)
      if (q.net > 0) return { m, id: p?.id, code: a, b, q }
    }
    for (const { code } of outward) {
      if (blocked(s, m, b, code, net, p)) continue
      const q = best(s, m, b, code, p?.kit)
      if (q.net > 0) return { m, id: p?.id, code: b, b: code, q }
    }
  }
  const parked = s.planes.filter((p) => !p.a && preferred.includes(p.m))
  let idle
  for (const p of parked) {
    idle = candidate(p.m, p)
    if (idle) break
  }
  const buys = preferred.map((m) => candidate(m)).filter((x) => !!x)
  const purchase = buys.find((x) => price(s, x.m) <= s.cash) ?? buys.at(-1)
  const lending = s.planes
    .filter((p) => p.a && p.a !== b && p.b !== b && preferred.includes(p.m))
    .sort((a, c) => preferred.indexOf(a.m) - preferred.indexOf(c.m))
  let loan
  for (const p of lending) {
    const r = candidate(p.m, p)
    if (r && e.ends - s.t >= r.q.duration) {
      loan = { ...r, p }
      break
    }
  }
  const plan = idle ?? (available ? purchase : undefined) ?? loan ?? purchase
  return { plan, loan }
}
export function lend(s: Game, expectedSlot: number, id: number, origin: string) {
  const e = s.world?.live,
    { loan } = proposals(s)
  if (!e || e.slot !== expectedSlot || e.loan || !loan || loan.p.id !== id || loan.code !== origin)
    return false
  const { p, code, b, q } = loan,
    { a, b: old, fare, flights } = p
  if (!assign(s, p, code, b, q.fare)) return false
  e.loan = { id, a, b: old, fare, start: flights }
  return true
}

const beaches = ['HNL', 'OGG', 'MIA', 'CUN', 'SAN', 'SJD', 'PVR', 'MLE']
const beach = (a: string, b: string) => beaches.includes(a) || beaches.includes(b)
const business = (a: string, b: string) => city[a].biz >= 9 && city[b].biz >= 9
export const carriers = [
  {
    name: 'Meridian Air',
    color: '#353589',
    tag: 'Nightjar',
    m: 5,
    fare: 2,
    price: 14e9,
    league: 'Boardroom express',
    unit: 'pax·km',
    rule: 'Passenger-km between business capitals (both rated 9+).',
    tip: 'Premium ocean liners. Beat their low seat density with packed business routes.',
    perk: '+6% fares on business pairs',
    routes: ['SFO JFK', 'LHR JFK', 'HND SFO', 'LAX ORD', 'SFO LHR', 'LAX JFK'],
  },
  {
    name: 'Sunfinch',
    color: '#e45a22',
    tag: 'Sorbet',
    m: 3,
    fare: 0,
    price: 6e9,
    league: 'Endless summer',
    unit: 'passengers',
    rule: `Passengers either way · ${beaches.join(', ')}.`,
    tip: 'Value fares to the sand. They fly far; you can run frequent shuttles.',
    perk: '+18% demand and +5% fares on beach routes',
    routes: ['LAX HNL', 'SEA SAN', 'SFO SJD', 'JFK MIA', 'LAX PVR', 'LAX OGG'],
  },
  {
    name: 'Ironwing',
    color: '#38556c',
    tag: 'Mammoth',
    m: 4,
    fare: 1,
    price: 10e9,
    league: 'Heavy lift',
    unit: 't cargo',
    rule: 'All cargo worldwide, even in passenger holds.',
    tip: 'Big freighters on long routes. Link nearby industrial hubs to cycle your holds faster.',
    perk: '+6% cargo and +4% freight rates worldwide',
    routes: ['MEM LAX', 'SFO ORD', 'HKG HND', 'LAX JFK', 'SFO MEM', 'MEM ORD'],
  },
  {
    name: 'Hopscotch',
    color: '#008675',
    tag: 'Pogo',
    m: 1,
    fare: 1,
    price: 3e9,
    league: 'Town to town',
    unit: 'flights',
    rule: 'Passenger legs ≤800 km touching a size 1 or 2 field, before hub upgrades.',
    tip: 'Quick regional shuttles. A Pipit on a tiny route can outpace their Kestrels.',
    perk: '−15% fuel on small fields or models up to Swift',
    routes: ['SFO SBA', 'LAX FAT', 'PDX EUG', 'LAX PSP', 'SFO RNO', 'SEA GEG'],
  },
] as const
export function scoring(i: number, a: string, b: string, q: ReturnType<typeof stats>) {
  if (i === 0) return business(a, b) ? q.pax * q.km : 0
  if (i === 1) return beach(a, b) ? q.pax : 0
  if (i === 2) return q.tons
  return +(q.pax > 0 && q.km <= 800 && Math.min(city[a].size, city[b].size) <= 2)
}

// Suggest a service that actually scores in the selected league. Sample only
// a few launch fields; this is a short list for the planner, not a global optimizer.
export function challengeRoute(s: Game, i: number) {
  const net = network(s)
  const modelsToTry = [
    [5, 3, 2],
    [3, 2, 1],
    [4, 3, 2],
    [0, 1],
  ][i]
  const origins = s.visited.filter((a) => (net.use[a] ?? 0) < capacity(s, a) && (i !== 0 || city[a].biz >= 9))
  let route,
    score = 0
  for (const a of origins.slice(0, 6)) {
    for (const { code: b } of cities) {
      if ((i === 0 && !business(a, b)) || (i === 1 && !beach(a, b))) continue
      for (const m of modelsToTry) {
        if (!licensed(s, m) || blocked(s, m, a, b, net)) continue
        const q = best(s, m, a, b)
        if (q.net <= 0) continue
        const rate = scoring(i, a, b, q) / q.duration
        if (rate > score) {
          score = rate
          route = { code: a, b, m }
        }
        break
      }
    }
  }
  return route
}
// Each rival has its own three-aircraft competitive squadron. Fly its schedule
// against the public market only: no player hubs, staff, alliance or event perks.
export function timetable(i: number, round: number) {
  const c = carriers[i],
    market = { hubs: {}, t: round * windowSec } as Game
  return [0, 1, 2].map((j) => {
    const [a, b] = c.routes[(round + j) % c.routes.length].split(' ')
    const q = quote(market, c.m, a, b, c.fare)
    return { a, b, q, points: scoring(i, a, b, q) }
  })
}
type Flights = ReturnType<typeof timetable>
const rivalTotal = (flights: Flights, t: number) =>
  flights.reduce((sum, f) => sum + Math.floor(t / f.q.duration) * f.points, 0)
const payout = (flights: Flights, from: number) =>
  Math.floor(
    0.12 *
      flights.reduce(
        (sum, f) =>
          sum +
          (Math.floor(windowSec / f.q.duration) - Math.floor(from / f.q.duration)) * Math.max(0, f.q.net),
        0,
      ),
  )
export function race(s: Game, i: number) {
  const flights = timetable(i, slot(s)),
    t = s.t % windowSec,
    ours = s.world?.scores[i] ?? 0
  const theirs = rivalTotal(flights, t),
    target = rivalTotal(flights, windowSec) + 1
  const bought = s.world?.bought[i] ?? -1
  return {
    flights,
    t,
    ours,
    theirs,
    target,
    dividend: payout(flights, Math.max(0, bought)),
    share: Math.round((100 * ours) / Math.max(1, ours + theirs)),
  }
}
export function partner(s: Game, i: number) {
  const w = s.world
  if (!w || tier(s) < 6 || !w.cups[i] || w.bought[i] >= 0 || w.ally === i || w.signed === slot(s))
    return false
  w.ally = i
  w.signed = slot(s)
  return true
}
export function acquire(s: Game, i: number) {
  const w = s.world
  if (
    !w ||
    tier(s) < 6 ||
    !carriers[i] ||
    w.ally !== i ||
    w.bought[i] >= 0 ||
    w.cups[i] < 3 ||
    s.cash < carriers[i].price
  )
    return false
  s.cash -= carriers[i].price
  w.bought[i] = s.t % windowSec
  w.ally = -1
  return true
}

export function validateWorld(s: Game): boolean {
  const w = s.world
  if (w === undefined) return true
  if (!w || !w.live) return false
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0
  const airport = (a: string) => typeof a === 'string' && Object.hasOwn(city, a)
  const vector = (v: number[], length = 4) => Array.isArray(v) && v.length === length && v.every(count)
  const e = w.live,
    l = e.loan,
    prev = w.last
  if (
    !count(e.slot) ||
    e.slot !== slot(s) ||
    !count(e.rank) ||
    e.rank >= scales.length ||
    !count(e.kind) ||
    e.kind >= editions.length ||
    !airport(e.code) ||
    !count(e.done) ||
    !count(e.extra)
  )
    return false
  if (
    !Array.isArray(e.from) ||
    !e.from.every(airport) ||
    new Set(e.from).size !== e.from.length ||
    (e.kind === 2 ? e.done !== e.from.length : !!e.from.length)
  )
    return false
  if (
    l !== undefined &&
    (!l ||
      !count(l.id) ||
      !l.id ||
      l.id >= s.next ||
      !count(l.start) ||
      !airport(l.a) ||
      !airport(l.b) ||
      l.a === l.b ||
      ![0, 1, 2].includes(l.fare))
  )
    return false
  if (
    !vector(w.prints, editions.length) ||
    !vector(w.scores) ||
    !vector(w.cups) ||
    !count(w.bonus) ||
    !count(w.dividends) ||
    w.bonus + w.dividends > s.gross
  )
    return false
  if (won(e) && !w.prints[e.kind]) return false
  if (
    !Number.isInteger(w.ally) ||
    w.ally < -1 ||
    w.ally >= 4 ||
    !Number.isInteger(w.signed) ||
    w.signed < -1 ||
    w.signed > e.slot
  )
    return false
  if (
    !Array.isArray(w.bought) ||
    w.bought.length !== 4 ||
    !w.bought.every(
      (v, i) => v === -1 || (w.cups[i] >= 3 && v >= 0 && v <= s.t % windowSec && Number.isFinite(v)),
    )
  )
    return false
  if (w.ally !== -1 && (w.signed < 0 || !w.cups[w.ally] || w.bought[w.ally] !== -1)) return false
  if (
    prev !== undefined &&
    (!prev ||
      !airport(prev.code) ||
      !count(prev.kind) ||
      prev.kind >= editions.length ||
      typeof prev.won !== 'boolean' ||
      !count(prev.paid) ||
      prev.paid > w.bonus ||
      !Array.isArray(prev.winners) ||
      prev.winners.length > 4 ||
      !prev.winners.every((i) => count(i) && i < 4) ||
      (prev.returned !== undefined && typeof prev.returned !== 'boolean'))
  )
    return false
  return true
}
