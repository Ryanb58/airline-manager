import { city } from './cities'
import { type Game, type Plane, type Fare, stats, models, distance, tier, isProp } from './engine'
import { level, serveHotel } from './port'

// A reservation belongs to ONE directional departure, never to a city-wide
// balance. Flight serials survive pauses, fare changes and mid-leg upgrades.
type Booking = { flight: number; n: number; extra: number; closed: boolean }
export const strategies = ['Auto', 'Feeders', 'Express'] as const
export type Strategy = (typeof strategies)[number]
export type LinkState = {
  completed: number
  gross: number
  extra: number
  policy: Record<string, Strategy>
  plan: string
  pending: Record<number, Booking[]>
}
const blank = (): LinkState => ({ completed: 0, gross: 0, extra: 0, policy: {}, plan: '', pending: {} })
export const transfers = (s: Game) => s.links?.completed ?? 0
export const connectionIncome = (s: Game) => s.links?.gross ?? 0
export const policy = (s: Game, h: string) => (level(s, 'ops') ? (s.links?.policy[h] ?? 'Auto') : 'Auto')
export function specialize(s: Game, h: string, focus: Strategy) {
  if (
    tier(s) < 2 ||
    !level(s, 'ops') ||
    !Object.hasOwn(s.hubs, h) ||
    !strategies.includes(focus) ||
    policy(s, h) === focus
  )
    return false
  const l = (s.links ??= blank())
  l.policy[h] = focus
  return true
}
export function dropLinks(s: Game, p: Plane) {
  // idlePlan uses a shallow copy of Game. Don't mutate the live queue there.
  if (s.links?.pending[p.id]) {
    const pending = { ...s.links.pending }
    delete pending[p.id]
    s.links = { ...s.links, pending }
  }
}
const outbound = (p: Plane, flight: number) =>
  (flight - p.flights) % 2 === 1 ? (p.back ? p.b : p.a) : p.back ? p.a : p.b
const block = (p: Plane) => Math.floor(models[p.m].seats * 0.4)
const count = (n: number) => Number.isSafeInteger(n) && n >= 0
export function validateLinks(s: Game): boolean {
  const l = s.links
  if (l === undefined) return true
  if (
    !l ||
    ![l.completed, l.gross, l.extra].every(count) ||
    l.completed * 2 > s.pax ||
    l.gross > s.gross ||
    l.extra > s.pax ||
    typeof l.plan !== 'string' ||
    l.plan.length > 50000
  )
    return false
  if (
    !l.policy ||
    typeof l.policy !== 'object' ||
    Array.isArray(l.policy) ||
    !l.pending ||
    typeof l.pending !== 'object' ||
    Array.isArray(l.pending)
  )
    return false
  for (const [h, f] of Object.entries(l.policy))
    if (!Object.hasOwn(s.hubs, h) || !strategies.includes(f)) return false
  let committed = l.completed * 2
  for (const [id, qs] of Object.entries(l.pending)) {
    const p = s.planes.find((x) => String(x.id) === id)
    if (!p?.a || !Array.isArray(qs) || !qs.length || qs.length > 10) return false
    let last = p.flights
    for (const q of qs) {
      if (
        !q ||
        !count(q.flight) ||
        q.flight <= last ||
        q.flight > p.flights + 10 ||
        !s.hubs[outbound(p, q.flight)] ||
        !count(q.n) ||
        q.n < 1 ||
        q.n > block(p) ||
        !count(q.extra) ||
        q.extra > q.n ||
        typeof q.closed !== 'boolean'
      )
        return false
      committed += q.n
      last = q.flight
    }
  }
  return committed <= s.pax && committed <= l.gross
}

// Cache the answer across all markers of one map repaint.
const waits = new WeakMap<
  Game,
  { t: number; pending: LinkState['pending']; totals: Record<string, number> }
>()
export function connecting(s: Game, code: string): number {
  if (!s.links || !s.hubs[code]) return 0
  const old = waits.get(s),
    { pending } = s.links
  if (old && old.t === s.t && old.pending === pending) return old.totals[code] || 0
  const totals: Record<string, number> = {}
  for (const p of s.planes) {
    const list = pending[p.id]
    if (!list) continue
    for (const q of list)
      if (q.flight > p.flights + 1) {
        const h = outbound(p, q.flight)
        totals[h] = (totals[h] || 0) + q.n
      }
  }
  waits.set(s, { t: s.t, pending, totals })
  return totals[code] || 0
}

// Filled seats only. A local passenger who upgraded to a through ticket is
// already in the manifest; counting them again here would double race scores.
export type AddedSeats = { toA: number; toB: number }
type Leg = { p: Plane; q: ReturnType<typeof stats>; landings: number; fills: Map<Plane, AddedSeats> }
type Spoke = {
  leg: Leg
  code: string
  budget: number
  used: number
  spare: number
  uplift: number
  incoming: number
  depart: number
  serial: number
}
type Pair = {
  x: Spoke
  y: Spoke
  eff: number
  direct: boolean
  demand: number
  groups: number
  n: number
  xs: number
  ys: number
  score: number
  cycle: number
}
type Hub = { h: string; spokes: Spoke[]; pairs: Pair[]; delay: number; mode: Strategy }
type Plan = { key: string; hubs: Hub[]; legs: Leg[] }
const cache = new WeakMap<Game, Plan>()
const eps = 1e-8
const looseFloor = (n: number, d: number) => Math.floor((n + eps) / d)
const looseCeil = (n: number, d: number) => Math.ceil((n - eps) / d)
const arrivals = (p: Plane, q: Leg['q'], dt: number) => (q.net > 0 ? looseFloor(p.sec + dt, q.duration) : 0)

// One finite flexible market per outer city pair. A competing nonstop takes
// most of the customers, a bad detour loses more. No second hub can re-sell
// the same market. Pick its quickest practical interchange before allocating.
function build(s: Game, legs: Leg[], key: string): Plan {
  const hubs: Hub[] = [],
    byCode: Record<string, Hub> = {},
    nonstop = new Set<string>()
  for (const leg of legs) {
    const { p, q } = leg
    if (q.net <= 0) continue
    nonstop.add(p.a + p.b)
    nonstop.add(p.b + p.a)
    for (const h of [p.a, p.b]) {
      if (!s.hubs[h]) continue
      let hub = byCode[h]
      if (!hub) {
        const delay = Math.max(3, 13 - s.hubs[h] - level(s, 'intl', h) * 2)
        hub = byCode[h] = { h, delay, mode: policy(s, h), spokes: [], pairs: [] }
        hubs.push(hub)
      }
      const code = p.a === h ? p.b : p.a
      hub.spokes.push({
        leg,
        code,
        budget: block(p),
        used: 0,
        spare: 0,
        uplift: 0,
        incoming: 0,
        depart: 0,
        serial: 0,
      })
    }
  }
  const best = new Map<string, { hub: Hub; pair: Pair; duration: number }>()
  for (const hub of hubs) {
    const { spokes, mode, h } = hub
    for (let i = 0; i < spokes.length; i++)
      for (let j = 0; j < i; j++) {
        const x = spokes[i],
          y = spokes[j],
          a = x.leg.q,
          b = y.leg.q,
          X = city[x.code],
          Y = city[y.code]
        const eff = distance(x.code, y.code) / (a.km + b.km)
        if (eff < 0.22) continue
        const od = x.code < y.code ? x.code + y.code : y.code + x.code
        const duration = a.duration + b.duration + hub.delay
        if ((best.get(od)?.duration ?? Infinity) <= duration) continue
        const cycle = Math.max(a.duration, b.duration) * 2
        const groups = Math.min(3, Math.floor(cycle / (2 * Math.min(a.duration, b.duration))))
        const direct = nonstop.has(od)
        const demand = Math.round(
          ((((5 + X.size * Y.size * 2.6) * (X.biz + X.tour + Y.biz + Y.tour)) / 26) *
            eff *
            (direct ? 0.24 : 1) *
            (1 + 0.12 * s.hubs[h]) *
            cycle) /
            90,
        )
        if (demand < 1) continue
        const feeder = isProp(x.leg.p.m) || isProp(y.leg.p.m)
        const score =
          (mode === 'Express' ? 9000 / duration : mode === 'Feeders' && feeder ? 500 : 0) +
          Math.sqrt(demand / cycle) * eff * (feeder ? 1.25 : 1)
        const pair = { x, y, eff, direct, demand, groups, n: 0, xs: 0, ys: 0, score, cycle }
        best.set(od, { hub, pair, duration })
      }
  }
  for (const { hub, pair } of best.values()) hub.pairs.push(pair)
  for (const hub of hubs) {
    hub.pairs.sort((a, b) => b.score - a.score)
    // Small feeders may deliver up to three cohorts per wide-body flight.
    // Disjoint seat blocks on both aircraft; 40% per hub leaves a local
    // floor even on a Premium service with only 84% of seats for sale.
    for (const pair of hub.pairs) {
      const { x, y, demand } = pair
      const slow = x.leg.q.duration >= y.leg.q.duration ? x : y,
        fast = slow === x ? y : x
      const room = Math.min(demand, slow.budget - slow.used)
      if (!room || fast.used === fast.budget) continue
      const groups = (pair.groups = Math.min(pair.groups, room))
      const n = (pair.n = Math.min(Math.floor(room / groups), fast.budget - fast.used))
      pair.xs = x.used
      pair.ys = y.used
      fast.used += n
      slow.used += n * groups
    }
    hub.pairs = hub.pairs.filter((p) => p.n)
  }
  return { key, hubs, legs }
}
function timetable(s: Game, dt: number, quotes?: Leg['q'][]): Plan {
  const legs: Leg[] = []
  const fills = new Map<Plane, AddedSeats>()
  let key = String(level(s, 'intl')) + ';'
  for (const h in s.hubs) {
    key += h + s.hubs[h] + policy(s, h) + ';'
    const intl = level(s, 'intl', h)
    if (h !== 'SFO' && intl) key += `i${intl};`
  }
  for (let i = 0; i < s.planes.length; i++) {
    const p = s.planes[i]
    if (!p.a || !models[p.m].seats) continue
    const q = quotes?.[i] ?? stats(s, p)
    key += `${p.id}:${p.a}${p.b}${p.m}/${q.net > 0 ? q.duration : 0};`
    legs.push({ p, q, landings: arrivals(p, q, dt), fills })
  }
  let plan = cache.get(s)
  if (!plan || plan.key !== key) {
    plan = build(s, legs, key)
    cache.set(s, plan)
  } else {
    for (let i = 0; i < legs.length; i++) Object.assign(plan.legs[i], legs[i])
  }
  for (const hub of plan.hubs)
    for (const x of hub.spokes) {
      const { p, q } = x.leg,
        d = q.duration,
        away = (p.back ? p.b : p.a) === hub.h
      const seats = Math.round(models[p.m].seats * (q.fare === 2 ? 0.84 : 1))
      x.spare = Math.floor((seats - q.pax) / (s.hubs[x.code] ? 2 : 1))
      x.uplift = Math.round(q.ticket * ((isProp(p.m) ? 0.38 : 0.24) + 0.09 * level(s, 'intl', hub.h)))
      x.incoming = (away ? 2 * d : d) - p.sec
      x.depart = (away ? 0 : d) - p.sec
      x.serial = p.flights + (away ? 1 : 2)
    }
  return plan
}

const freshSeats = (x: Spoke, start: number, n: number) => Math.min(n, Math.max(0, x.spare - start))
const value = (x: Spoke, n: number, extra: number) => n * x.uplift + extra * x.leg.q.ticket
function book(s: Game, l: LinkState, x: Spoke, n: number, extra: number, completed: boolean) {
  const gross = value(x, n, extra)
  if (extra) {
    const { p, fills } = x.leg
    const seats = fills.get(p) ?? { toA: 0, toB: 0 }
    if ((p.a === x.code) === completed) seats.toA += extra
    else seats.toB += extra
    fills.set(p, seats)
  }
  s.pax += extra
  l.extra += extra
  s.gross += gross
  s.cash += gross
  l.gross += gross
  x.leg.p.earned += gross
  if (completed) l.completed += n
}

// For each slower round trip k, reserve the last eligible inbound (or
// first eligible onward) flight on the fast route. A group can be assigned
// only once, and its seats are not reused at the other hub. Count the entire
// stable interior with arithmetic progressions. Only the few reservations
// straddling either edge of the time window need to be individually visited.
function settleDirection(s: Game, l: LinkState, hub: Hub, pair: Pair, x: Spoke, y: Spoke, group: number) {
  const { n } = pair,
    a = x.leg.q.duration * 2,
    b = y.leg.q.duration * 2
  const { p, landings } = y.leg
  const inbound = x.leg.landings - (x.incoming > x.leg.q.duration ? 1 : 0)
  if (inbound < 1) return 0
  const total = Math.ceil(inbound / 2)
  const slowIn = a >= b,
    offset = x.incoming + hub.delay - y.depart
  // Departure j can take arrival i iff j*b >= offset + i*a.
  // With slow inbound the cohort uses j=ceil((offset+i*a)/b)+group.
  // Otherwise i=floor((j*b-offset)/a)-group; solve 0 <= i < total for j.
  const start = slowIn ? 0 : looseCeil(offset + group * a, b)
  const end = slowIn ? total : looseCeil(offset + (total + group) * a, b)
  if (end <= start) return 0
  const firstSerial = y.serial
  const last = Math.floor((p.flights + landings - firstSerial) / 2)
  const finish = slowIn ? looseFloor((last - group) * b - offset, a) + 1 : last + 1
  const tail = Math.max(start, Math.min(finish, end))
  const xs = (x === pair.x ? pair.xs : pair.ys) + (slowIn ? group * n : 0)
  const ys = (x === pair.x ? pair.ys : pair.xs) + (slowIn ? 0 : group * n)
  const vacant = freshSeats(y, ys, n)
  let arrived = end - start,
    dest = tail - start
  const old = l.pending[p.id]
  if (old)
    for (const r of old) {
      if (!r.closed || (r.flight - firstSerial) % 2) continue
      const j = (r.flight - firstSerial) / 2
      const k = slowIn ? looseFloor((j - group) * b - offset, a) : j
      if (k < start || k >= end || (slowIn && looseCeil(offset + k * a, b) + group !== j)) continue
      arrived--
      if (k < tail) dest--
    }
  for (let k = tail; k < end; k++) {
    const j = slowIn ? looseCeil(offset + k * a, b) + group : k
    const flight = firstSerial + 2 * j
    const list = (l.pending[p.id] ??= [])
    let r = list.find((r) => r.flight === flight)
    if (r?.closed) continue
    if (!r) list.push((r = { flight, n: 0, extra: 0, closed: false }))
    r.n += n
    r.extra += vacant
  }
  if (arrived) book(s, l, x, n * arrived, freshSeats(x, xs, n) * arrived, false)
  if (dest) book(s, l, y, n * dest, vacant * dest, true)
  return dest * n
}
export function settleLinks(s: Game, until: number, quotes: Leg['q'][] = []) {
  if (tier(s) < 2 || (!s.links && s.planes.length < 2)) return
  const dt = until - s.t
  if (dt <= 0) return
  let landed = false
  for (let i = 0; i < s.planes.length; i++) {
    const p = s.planes[i]
    if (!p.a || !models[p.m].seats) continue
    const q = (quotes[i] = stats(s, p))
    if (arrivals(p, q, dt)) landed = true
  }
  if (!landed) return
  const plan = timetable(s, dt, quotes)
  if (!s.links && !plan.hubs.some((h) => h.pairs.length)) return
  const l = (s.links ??= blank())
  // Changes close outstanding flights to new connecting sales. Already
  // ticketed passengers keep their seats unless their own service is cut.
  let key = plan.key + '|'
  for (const leg of plan.legs) key += leg.q.pax + ':' + leg.q.fare + ','
  if (l.plan !== key) {
    for (const list of Object.values(l.pending)) for (const r of list) r.closed = true
    l.plan = key
  }
  for (const hub of plan.hubs) {
    let hotel = 0
    for (const pair of hub.pairs)
      for (let g = 0; g < pair.groups; g++) {
        const completed =
          settleDirection(s, l, hub, pair, pair.x, pair.y, g) +
          settleDirection(s, l, hub, pair, pair.y, pair.x, g)
        hotel += completed
      }
    for (const x of hub.spokes) {
      const { p, landings } = x.leg
      const list = l.pending[p.id]
      if (!list) continue
      for (let i = list.length - 1; i >= 0; i--) {
        const r = list[i]
        if (r.flight > p.flights + landings || outbound(p, r.flight) !== hub.h) continue
        const extra = r.closed ? Math.min(r.n, x.spare) : r.extra
        book(s, l, x, r.n, extra, true)
        hotel += r.n
        list.splice(i, 1)
      }
      if (!list.length) delete l.pending[p.id]
      else if (list.length > 1) list.sort((a, b) => a.flight - b.flight)
    }
    if (hotel) serveHotel(s, hotel, hub.h)
  }
  return plan.legs[0]?.fills
}

// Steady-state service at this market's fares; real settlements above include
// the lag to the connecting departure and may still honor old reservations.
function forecast(pair: Pair, x: Spoke) {
  const flights = 120 / pair.cycle
  const n = pair.n * pair.groups
  const start = x === pair.x ? pair.xs : pair.ys
  const extra =
    x.leg.q.duration * 2 === pair.cycle ? freshSeats(x, start, n) : pair.groups * freshSeats(x, start, pair.n)
  return {
    p: x.leg.p,
    duration: x.leg.q.duration,
    code: x.code,
    extra,
    rate: value(x, n, extra) * flights,
    pax: n * flights,
  }
}
export function planeLinks(s: Game, p: Plane) {
  let pax = 0,
    rate = 0
  if (tier(s) >= 2 && p.a && models[p.m].seats)
    for (const hub of timetable(s, 0).hubs) {
      if (hub.h !== p.a && hub.h !== p.b) continue
      for (const pair of hub.pairs) {
        const x = pair.x.leg.p.id === p.id ? pair.x : pair.y.leg.p.id === p.id ? pair.y : null
        if (!x) continue
        const f = forecast(pair, x)
        pax += f.pax
        rate += f.rate
      }
    }
  return { pax, rate }
}
export function forecastLinks(s: Game, m: number, a: string, b: string, fare: Fare, p?: Plane) {
  if (!a || !b || !models[m]?.seats || tier(s) < 2) return { pax: 0, rate: 0 }
  const test: Plane = {
    ...(p ?? s.planes[0]),
    id: p?.id ?? s.next,
    m,
    a,
    b,
    fare,
    flights: 0,
    back: false,
    kit: p?.kit ?? false,
    sec: 0,
  }
  const planes = p ? s.planes.map((x) => (x.id === p.id ? test : x)) : [...s.planes, test]
  return planeLinks({ ...s, planes }, test)
}
export function linkBoard(s: Game, h?: string, focus?: Strategy) {
  const copy =
    h && focus && policy(s, h) !== focus
      ? { ...s, links: { ...(s.links ?? blank()), policy: { ...s.links?.policy, [h]: focus } } }
      : s
  return timetable(copy, 0)
    .hubs.map((hub) => {
      const pairs = hub.pairs.map((pair) => {
        const a = forecast(pair, pair.x),
          b = forecast(pair, pair.y)
        return {
          a,
          b,
          pax: a.pax,
          rate: a.rate + b.rate,
          n: pair.n * pair.groups,
          groups: pair.groups,
          eff: pair.eff,
          direct: pair.direct,
          demand: pair.demand,
          cycle: pair.cycle,
        }
      })
      return {
        h: hub.h,
        mode: hub.mode,
        delay: hub.delay,
        pairs,
        count: hub.spokes.length,
        rate: pairs.reduce((n, p) => n + p.rate, 0),
        pax: pairs.reduce((n, p) => n + p.pax, 0),
      }
    })
    .sort((a, b) => b.rate - a.rate)
}
export function onward(s: Game, h: string) {
  return s.planes
    .flatMap((p) => {
      const list = s.links?.pending[p.id]
      if (!list?.length || !(p.a === h || p.b === h)) return []
      const q = stats(s, p)
      return list
        .filter((r) => r.flight > p.flights + 1 && outbound(p, r.flight) === h)
        .map((r) => ({
          p,
          n: r.n,
          code: p.a === h ? p.b : p.a,
          wait: (r.flight - p.flights - 1) * q.duration - p.sec,
        }))
    })
    .sort((a, b) => a.wait - b.wait)
}
