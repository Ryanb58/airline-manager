import { type Game, type Plane, stats, tier, ranks, models, isProp } from './engine'
import { city } from './cities'

type Counter = { level: number; units: number; earned: number }
type Employee = { id: number; xp: number; stars: number; post: string }
type Terminal = {
  wing: number
  lots: Record<string, Counter>
}
// Keep the original SFO lots in place for existing saves. Other hubs only
// need local facilities; training, research and the museum belong to HQ.
export type PortState = Terminal & {
  branches?: Record<string, Terminal>
  archive: Record<number, { legs: number; km: number }>
  team: Employee[]
  research: number
}
const blank = (): PortState => ({ wing: 0, lots: {}, archive: {}, team: [], research: 0 })
export const terminal = (s: Game, code: string): Terminal | undefined =>
  code === 'SFO' ? s.port : s.port?.branches?.[code]
export const level = (s: Game, key: string, code = 'SFO') => terminal(s, code)?.lots[key]?.level ?? 0
export function sales(s: Game, code?: string) {
  if (!s.port) return 0
  const total = (t?: Terminal) => (t ? Object.values(t.lots).reduce((x, r) => x + r.earned, 0) : 0)
  if (code) return total(terminal(s, code))
  let earned = total(s.port)
  for (const hub in s.port.branches) earned += total(s.port.branches[hub])
  return earned
}
export function cups(s: Game) {
  let count = s.port?.lots.cafe?.units ?? 0
  for (const code in s.port?.branches) count += s.port.branches[code].lots.cafe?.units ?? 0
  return count
}
export const headcount = (s: Game) => s.port?.team.length ?? 0
// Terminal projects use one lot, regardless of upgrades. Campus buildings are across the bay.
export const projects = [
  {
    key: 'cafe',
    group: 0,
    name: 'Fog Bell Café',
    rank: 0,
    prices: [4000, 26000, 145000],
    unit: 'cups',
    rates: [6, 10, 15],
    detail: 'One coffee for every three local passengers.',
  },
  {
    key: 'gift',
    group: 0,
    name: 'Gift shop',
    rank: 1,
    prices: [14000, 64000, 370000],
    unit: 'gifts',
    rates: [18, 29, 42],
    detail: 'Tourist destinations sell more postcards.',
  },
  {
    key: 'vip',
    group: 0,
    name: 'VIP lounge',
    rank: 2,
    prices: [110000, 750000, 5e6],
    unit: 'visits',
    rates: [15, 23, 34],
    detail: 'Every premium ticket includes a lounge pass.',
  },
  {
    key: 'hotel',
    group: 0,
    name: 'Airport hotel',
    rank: 2,
    prices: [130000, 1e6, 8e6],
    unit: 'stays',
    rates: [60, 95, 140],
    detail: 'Day rooms for travelers connecting at SFO.',
  },
  {
    key: 'deck',
    group: 0,
    name: 'Sky deck',
    rank: 3,
    prices: [2e6, 16e6, 72e6],
    unit: 'visits',
    rates: [5, 16, 38],
    detail: 'Tourists pay admission. Word spreads about SFO.',
  },
  {
    key: 'bags',
    group: 1,
    name: 'Baggage belts',
    rank: 1,
    prices: [32000, 240000, 2e6],
    unit: 'turns',
    detail: 'Parallel belts speed up turns on SFO routes.',
  },
  {
    key: 'hangar',
    group: 1,
    name: 'Service hangar',
    rank: 2,
    prices: [175000, 1350000, 11e6],
    unit: 'services',
    detail: 'On-site engineers cut maintenance on SFO routes.',
  },
  {
    key: 'intl',
    group: 1,
    name: 'Intl. terminal',
    rank: 3,
    prices: [4e6, 45e6, 360e6],
    unit: 'transfers',
    detail: 'New arrival halls improve connections at SFO.',
  },
  {
    key: 'cargo',
    group: 1,
    name: 'Cargo depot',
    rank: 4,
    prices: [90e6, 550e6, 1200e6],
    unit: 'tonnes',
    detail: 'Bigger holds and new freight contracts at SFO.',
  },
  {
    key: 'ops',
    group: 2,
    name: 'Operations',
    rank: 2,
    prices: [210000],
    unit: 'flights',
    detail: 'Choose how to prioritize connecting flights.',
  },
  {
    key: 'academy',
    group: 2,
    name: 'Pilot academy',
    rank: 3,
    prices: [5e6, 100e6],
    unit: 'flights',
    detail: 'Train every specialist faster. Unlock senior ranks.',
  },
  {
    key: 'lab',
    group: 2,
    name: 'Research lab',
    rank: 4,
    prices: [140e6, 1600e6, 15e9],
    unit: 'flights',
    detail: 'Choose a fleet-wide experiment. Switch for free.',
  },
  {
    key: 'museum',
    group: 2,
    name: 'Air museum',
    rank: 5,
    prices: [1e9, 12e9, 85e9],
    unit: 'flights',
    detail: 'Fly each model to fill the gallery. Each level adds 25% to propeller aircraft fares.',
  },
  {
    key: 'tower',
    group: 2,
    name: 'Global tower',
    rank: 6,
    prices: [38e9, 360e9, 1.2e12],
    unit: 'flights',
    detail: 'Showcase your heritage in a world flagship HQ.',
  },
]
export const wings = [2, 4, 6, 8, 9]
export const land = [75000, 750000, 12e6, 145e6]
export const room = (s: Game, code = 'SFO') =>
  wings[terminal(s, code)?.wing ?? 0] -
  projects.filter((p) => p.group !== 2 && level(s, p.key, code) > 0).length
export const exhibited = (s: Game) => Object.keys(s.port?.archive ?? {}).length
export function site(s: Game, item: (typeof projects)[number], code = 'SFO') {
  const l = level(s, item.key, code),
    next = item.prices[l],
    requisite = item.key === 'tower' && l > 0 ? 7 : item.rank
  const need = item.key === 'tower' ? [0, 5, 8][l] : 0
  const expand = !l && item.group !== 2 && !room(s, code)
  const locked = !Object.hasOwn(s.hubs, code)
    ? 'Build a hub first'
    : item.group === 2 && code !== 'SFO'
      ? 'SFO headquarters only'
      : !next
        ? 'Fully upgraded'
        : tier(s) < requisite
          ? `${ranks[requisite]} license`
          : !l && s.planes.filter((p) => p.a).length < 2
            ? 'Open two routes'
            : need > exhibited(s)
              ? `Museum exhibits · ${exhibited(s)}/${need}`
              : ''
  return { l, next, expand, locked }
}
export function expandPort(s: Game, code = 'SFO') {
  const t = terminal(s, code)
  if (!t || !Object.hasOwn(s.hubs, code)) return false
  const c = land[t.wing]
  if (!c || room(s, code) || s.cash < c) return false
  s.cash -= c
  t.wing++
  return true
}
export function develop(s: Game, key: string, code = 'SFO') {
  const item = projects.find((p) => p.key === key)
  if (!item) return false
  const { l, next, locked, expand } = site(s, item, code)
  if (expand || locked || s.cash < next) return false
  return retime(s, () => {
    const port = (s.port ??= blank())
    const t = code === 'SFO' ? port : ((port.branches ??= {})[code] ??= { wing: 0, lots: {} })
    s.cash -= next
    if (l) t.lots[key].level++
    else t.lots[key] = { level: 1, earned: 0, units: 0 }
  })
}
// Preserve % through turnaround when shortening *or* extending a cycle. Repeated switches cannot mint legs.
export function retime(s: Game, apply: () => void) {
  const ramp = s.planes
    .filter((p) => p.a)
    .map((p) => ({ p, q: stats(s, p) }))
    .filter(({ p, q }) => p.sec >= q.air)
  apply()
  for (const { p, q } of ramp) {
    const next = stats(s, p)
    if (q.turn !== next.turn)
      p.sec = Math.min(next.duration - 1e-7, q.air + ((p.sec - q.air) / q.turn) * next.turn)
  }
  return true
}
export const programs = ['Blended wing', 'Cold chain', 'Short hops']
export function specialize(s: Game, which: number) {
  if (!level(s, 'lab') || !Number.isInteger(which) || !programs[which] || which === s.port?.research)
    return false
  return retime(s, () => {
    s.port!.research = which
  })
}
export const flagship = [0, 5, 10, 16]
// Stable employee IDs double as the portrait index minus 26. post="" means automatic network coverage.
export const specialists = [
  {
    name: 'Carlos Núñez',
    skill: 'Pit chief',
    rank: 2,
    price: 48000,
    mod: 'turn',
    base: 6,
    dream: 'Propeller aircraft',
    line: 'A plane is a very big dance partner. Watch the marshaller.',
    win: 'My little props are first off the blocks!',
  },
  {
    name: 'Mia Bell',
    skill: 'Host',
    rank: 2,
    price: 95000,
    mod: 'ticket',
    base: 2,
    dream: 'VIP lounge on route',
    line: 'I remember the tea first, the name second.',
    win: 'We’ve started a tea club by the lounge windows.',
  },
  {
    name: 'Oliver Day',
    skill: 'Navigator',
    rank: 2,
    price: 180000,
    mod: 'fuel',
    base: 8,
    dream: 'Wide-bodies & Halo',
    line: 'My favorite landmark? The bend of the horizon.',
    win: 'We caught the prettiest tailwind on that crossing.',
  },
  {
    name: 'Sophie Wu',
    skill: 'Travel writer',
    rank: 3,
    price: 1250000,
    mod: 'ticket',
    base: 2,
    dream: 'Honolulu · HNL',
    line: 'I write a postcard to myself from every beach.',
    win: 'Another sunset, another postcard for the fridge.',
  },
  {
    name: 'Amelia Reed',
    skill: 'Bush pilot',
    rank: 3,
    price: 4e6,
    mod: 'service',
    base: 15,
    dream: 'Tiny airports · size 1',
    line: 'Once I fixed a radio with a button and some fish wire.',
    win: 'Our little field has a runway sheep. Her name is Dot.',
  },
  {
    name: 'Hiro Mori',
    skill: 'Loadmaster',
    rank: 4,
    price: 55e6,
    mod: 'cargo',
    base: 10,
    dream: 'Osprey freighters',
    line: 'Puzzle night is fun, but have you packed a grand piano?',
    win: 'A vintage roadster went in with room for the surfboards.',
  },
  {
    name: 'Ria Flores',
    skill: 'Festival scout',
    rank: 4,
    price: 180e6,
    mod: 'demand',
    base: 16,
    dream: 'Tourism score 10',
    line: 'I keep a spare pair of dancing shoes in my desk.',
    win: 'I’m teaching the gate crew our local two-step.',
  },
  {
    name: 'Jay Okafor',
    skill: 'Air mechanic',
    rank: 5,
    price: 2e9,
    mod: 'fuel',
    base: 7,
    dream: 'Tokyo · HND',
    line: 'Airplanes hum. Every engine has its own key.',
    win: 'I can hear our Tokyo service a mile off.',
  },
  {
    name: 'Kit Snow',
    skill: 'Logistics',
    rank: 6,
    price: 36e9,
    mod: 'cargo',
    base: 10,
    dream: 'Cross-border routes',
    line: 'Nine passports. All for one shipment of penguins.',
    win: 'My customs forms are a work of art.',
  },
  {
    name: 'Noor Aziz',
    skill: 'Curator',
    rank: 7,
    price: 165e9,
    mod: 'ticket',
    base: 3,
    dream: 'Pipits with a museum',
    line: 'A stub, a date, a number. A whole life in a ticket.',
    win: 'I hung our first propeller on the gallery wall.',
  },
] as const
export function match(s: Game, i: number, m: number, a: string, b: string) {
  switch (i) {
    case 0:
      return isProp(m)
    case 1:
      return !!(level(s, 'vip', a) || level(s, 'vip', b))
    case 2:
      return models[m].rank >= 5
    case 3:
      return a === 'HNL' || b === 'HNL'
    case 4:
      return city[a].size === 1 || city[b].size === 1
    case 5:
      return m === 4
    case 6:
      return city[a].tour === 10 || city[b].tour === 10
    case 7:
      return a === 'HND' || b === 'HND'
    case 8:
      return city[a].country !== city[b].country
    case 9:
      return m === 0 && !!level(s, 'museum')
    default:
      return false
  }
}
export const roster = (s: Game, i: number) => s.port?.team.find((m) => m.id === i)
export const grades = ['Junior', 'Lead', 'Chief', 'Fellow']
export const xpGoals = [100, 2500, 60000]
export const training = (s: Game, m: Employee) =>
  m.stars === 3
    ? 'Top rank'
    : m.xp < xpGoals[m.stars]
      ? 'In training'
      : m.stars > level(s, 'academy')
        ? `Academy ${m.stars}`
        : ''
export const crewReady = (s: Game) => s.port?.team.filter((m) => !training(s, m)).length ?? 0
export function recruit(s: Game, i: number) {
  const job = specialists[i]
  if (!Number.isInteger(i) || !job || tier(s) < job.rank || s.cash < job.price || roster(s, i)) return false
  return retime(s, () => {
    s.cash -= job.price
    ;(s.port ??= blank()).team.push({ id: i, xp: 0, stars: 0, post: '' })
  })
}
export function promote(s: Game, i: number) {
  const member = roster(s, i)
  if (!member || training(s, member)) return false
  return retime(s, () => {
    member.stars++
  })
}
export function place(s: Game, i: number, post: string) {
  const member = roster(s, i)
  if (!member || post === member.post || (post !== '' && !s.visited.includes(post))) return false
  return retime(s, () => {
    member.post = post
  })
}
export function automate(s: Game) {
  if (!s.port?.team.some((m) => m.post)) return false
  return retime(s, () => {
    for (const m of s.port!.team) m.post = ''
  })
}
export function strength(m: Employee, dream: boolean) {
  return specialists[m.id].base * (1 + m.stars * 0.25) * (dream ? 2 : 1) * (m.post ? 1 : 0.5)
}
export function portMods(s: Game, m: number, a: string, b: string) {
  const mods = { fuel: 1, turn: 1, service: 1, cargo: 1, demand: 1, ticket: 1 }
  if (!s.port) return mods
  // A route has one quote for both directions. Apply both hubs' reductions
  // multiplicatively so a pair of maxed hangars never gives free maintenance.
  for (const code of [a, b]) {
    const lots = terminal(s, code)?.lots
    if (!lots) continue
    if (lots.bags) mods.turn *= 1 - lots.bags.level * 0.09
    if (lots.hangar) mods.service *= 1 - lots.hangar.level * 0.2
    if (lots.cargo) mods.cargo += lots.cargo.level * 0.15
    if (lots.deck) mods.demand += lots.deck.level * 0.05
  }
  const lab = level(s, 'lab')
  if (lab)
    switch (s.port.research) {
      case 0:
        mods.fuel -= 0.1 * lab
        break
      case 1:
        mods.cargo += 0.06 * lab
        break
      case 2:
        if (models[m].rank <= 2) mods.turn -= 0.13 * lab
        break
    }
  const premium = flagship[level(s, 'tower')] / 100
  if (isProp(m)) mods.ticket += level(s, 'museum') * 0.25
  mods.ticket += premium
  mods.cargo += premium
  for (const member of s.port.team) {
    if (member.post && member.post !== a && member.post !== b) continue
    const k = specialists[member.id].mod
    const v = strength(member, match(s, member.id, m, a, b)) * 0.01
    // Stack reductions multiplicatively: advanced training never makes a cost negative.
    if (k === 'fuel' || k === 'turn' || k === 'service') mods[k] *= 1 - v
    else mods[k] += v
  }
  return mods
}
function book(s: Game, c: Counter, units: number, earned = 0) {
  c.units += units
  c.earned += earned
  s.gross += earned
  s.cash += earned
}
const tills = projects.filter((x) => x.rates && x.key !== 'hotel')
export function customers(key: string, p: Plane, q: ReturnType<typeof stats>, code = 'SFO') {
  if (p.a !== code && p.b !== code) return 0
  const tourists = city[p.a === code ? p.b : p.a].tour
  switch (key) {
    case 'cafe':
      return Math.round(q.pax / 3)
    case 'gift':
      return Math.round((q.pax * tourists) / 60)
    case 'deck':
      return Math.round((q.pax * tourists) / 30)
    case 'vip':
      return q.fare === 2 ? q.pax : 0
    default:
      return 0
  }
}
export function serveHotel(s: Game, transfers: number, code = 'SFO') {
  const lots = terminal(s, code)?.lots
  if (lots?.intl) book(s, lots.intl, transfers)
  if (lots?.hotel)
    book(
      s,
      lots.hotel,
      transfers,
      transfers * projects.find((p) => p.key === 'hotel')!.rates![lots.hotel.level - 1],
    )
}
// Use the completed leg's exact fare and load, not a second passenger simulation.
// No modifier depends on XP or exhibits; batches split at arbitrary times pay identically.
export function settlePort(s: Game, p: Plane, q: ReturnType<typeof stats>, n: number) {
  if (!s.port || n <= 0) return
  const { lots, team, archive } = s.port
  if (lots.museum) {
    const a = (archive[p.m] ??= { legs: 0, km: 0 })
    a.legs += n
    a.km += n * q.km
    // Collectors' editions: small and vintage routes earn a larger royalty per traveler.
    book(s, lots.museum, n, (q.pax + q.tons) * n * lots.museum.level * (isProp(p.m) ? 10 : 2))
  }
  for (const member of team) member.xp += n * (1 + (lots.academy?.level ?? 0))
  if (lots.academy) book(s, lots.academy, n)
  if (lots.ops) book(s, lots.ops, n)
  if (lots.lab) book(s, lots.lab, n)
  if (lots.tower) book(s, lots.tower, n)
  for (const code of [p.a, p.b]) {
    const local = terminal(s, code)?.lots
    if (!local) continue
    if (local.bags) book(s, local.bags, n)
    if (local.hangar) book(s, local.hangar, n)
    if (local.cargo) book(s, local.cargo, q.tons * n)
    for (const item of tills) {
      const till = local[item.key]
      if (!till) continue
      const volume = n * customers(item.key, p, q, code)
      book(s, till, volume, volume * item.rates![till.level - 1])
    }
  }
}
const uint = (n: number) => Number.isSafeInteger(n) && n >= 0
const record = (r: unknown) => !!r && typeof r === 'object' && !Array.isArray(r)
export function validatePort(s: Game): boolean {
  const c = s.port
  if (c === undefined) return true
  if (
    !c ||
    !record(c.archive) ||
    (c.branches !== undefined && (!record(c.branches) || Object.hasOwn(c.branches, 'SFO'))) ||
    !uint(c.research) ||
    !programs[c.research] ||
    !Array.isArray(c.team) ||
    c.team.length > specialists.length
  )
    return false
  for (const [code, t] of Object.entries({ SFO: c, ...c.branches })) {
    if (!Object.hasOwn(s.hubs, code) || !record(t) || !record(t.lots) || !uint(t.wing) || !wings[t.wing])
      return false
    for (const [key, r] of Object.entries(t.lots)) {
      const item = projects.find((p) => p.key === key)
      if (
        !item ||
        (code !== 'SFO' && item.group === 2) ||
        !r ||
        !uint(r.level) ||
        !r.level ||
        r.level > item.prices.length ||
        !uint(r.units) ||
        !uint(r.earned)
      )
        return false
    }
    if (room(s, code) < 0) return false
  }
  if (sales(s) > s.gross || (!level(s, 'lab') && c.research)) return false
  let legs = 0
  for (const [id, a] of Object.entries(c.archive)) {
    if (!Object.hasOwn(models, id) || id === 'length' || !a || !uint(a.legs) || !a.legs || !uint(a.km))
      return false
    legs += a.legs
  }
  if (
    legs !== (c.lots.museum?.units ?? 0) ||
    legs > s.flights ||
    exhibited(s) < [0, 0, 5, 8][level(s, 'tower')]
  )
    return false
  const seen = new Set<number>()
  for (const m of c.team) {
    if (
      !m ||
      !uint(m.id) ||
      !specialists[m.id] ||
      seen.has(m.id) ||
      !uint(m.xp) ||
      !uint(m.stars) ||
      m.stars > 1 + level(s, 'academy') ||
      m.xp < (xpGoals[m.stars - 1] ?? 0) ||
      (m.post !== '' && !s.visited.includes(m.post))
    )
      return false
    seen.add(m.id)
  }
  return true
}

// Compare all possible postings in one pass. A flight is affected equally by a posting at either end.
// Quotes include fare automation but not secondary effects (connections, ancillary income).
export function recommendations(s: Game, id: number) {
  const member = roster(s, id),
    stars = member?.stars ?? 0
  const p = s.port ?? blank(),
    others = p.team.filter((x) => x.id !== id)
  const without = { ...s, port: { ...p, team: others } },
    slot = { id, stars, post: '', xp: 0 }
  const test = { ...s, port: { ...p, team: [...others, slot] } }
  const options = new Map<string, { rate: number; dreams: number; routes: number }>()
  function add(code: string, value: number, dream: boolean) {
    const o = options.get(code) ?? { rate: 0, dreams: 0, routes: 0 }
    o.routes++
    o.rate += value
    if (dream) o.dreams++
    options.set(code, o)
  }
  for (const flight of s.planes) {
    const { a, b, m } = flight
    if (!a) continue
    const base = stats(without, flight).rate
    const dream = match(s, id, m, a, b)
    slot.post = ''
    add('', stats(test, flight).rate - base, dream)
    slot.post = a
    const improvement = stats(test, flight).rate - base
    add(a, improvement, dream)
    add(b, improvement, dream)
  }
  if (member?.post && !options.has(member.post)) options.set(member.post, { rate: 0, dreams: 0, routes: 0 })
  return Array.from(options, ([code, o]) => ({ code, ...o })).sort((a, b) => b.rate - a.rate)
}

// A single greedy pass, not a promise of a global optimum. A later hire sees
// the updated costs, fare choices and rounding after each earlier placement.
export function placeTeam(s: Game) {
  if (!s.port?.team.length) return 0
  let moved = 0
  retime(s, () => {
    for (const m of s.port!.team) {
      const choices = recommendations(s, m.id)
      const best = choices[0]
      const current = choices.find((x) => x.code === m.post)
      if (best && current && best.rate > current.rate + 0.5) {
        m.post = best.code
        moved++
      }
    }
  })
  return moved
}
