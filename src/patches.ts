import {
  type Game,
  type Plane,
  best,
  blocked,
  distance,
  hangar,
  models,
  catalog,
  defaultModel,
  isProp,
  network,
  stats,
  tier,
} from './engine'
import { cities, city } from './cities'
import { zones, zone, accessible } from './reach'
import { completed } from './stories'
import { transfers } from './links'

export const chapters = ['First flights', 'West Coast', 'Away days', 'Special delivery', 'Legacy']
function patch<T extends string>(
  id: T,
  name: string,
  paint: string,
  hex: string,
  task: string,
  note: string,
) {
  return { id, name, paint, hex, task, note }
}
// IDs, not album positions, are part of the save format.
export const patches = [
  patch(
    'wings',
    'First Feather',
    'Kingfisher',
    '#157abc',
    'Run two routes. Complete a flight on each and keep both open.',
    'The first time two of our planes passed in the sky, both pilots waved.',
  ),
  patch(
    'hub',
    'Three Spokes',
    'Apricot',
    '#e77b28',
    'Fly three routes out of a single hub. SFO is already a hub.',
    'Three lines on a map. Three crews at the same diner after the last flight.',
  ),
  patch(
    'silver',
    'Silver State',
    'Sagebrush',
    '#538563',
    'Link Reno and Vegas nonstop, and fly to either from California.',
    'The desert looks empty until the sun goes down. Then every town lights a little fire.',
  ),
  patch(
    'pacific',
    'Pacific Explorer',
    'Deep fir',
    '#096857',
    'Fly from California to Portland, then Portland to Seattle.',
    'Three states, two hops, one unbroken blanket of pines.',
  ),
  patch(
    'sun',
    'California Dreaming',
    'Sunset',
    '#ee5444',
    'Keep eight California airports in service at once. Any mix of routes counts.',
    'The bridge cast its shadow on the fog today. A second bridge, way out at sea.',
  ),
  patch(
    'pup',
    'The Underdog',
    'Barnstormer',
    '#9a4932',
    'Fly four profitable propeller routes to tiny fields (base size 1). Fit eco kits and fly 20 legs per route.',
    '‘No jets here,’ said the windsock. We sent a little prop with a very big heart.',
  ),
  patch(
    'isle',
    'Island Hopper',
    'Hibiscus',
    '#d12877',
    'Link Honolulu and Kahului nonstop. Feed either island from California.',
    'A surfboard came through baggage claim first. Its owner was already in sandals.',
  ),
  patch(
    'ice',
    'Arctic Explorer',
    'Aurora',
    '#128f99',
    'Keep Anchorage–Juneau flying for 25 legs. Both directions count.',
    'For once the cabin went quiet. A green ribbon danced along the wing.',
  ),
  patch(
    'vegas',
    'High Roller',
    'Jackpot gold',
    '#c48a0a',
    'Bring 10,000 passengers into Las Vegas. Only inbound flights count.',
    'Cabin lights dimmed on approach. Who needs reading lamps over the Strip?',
  ),
  patch(
    'mail',
    'Signed & Sealed',
    'Airmail',
    '#b92c4d',
    'Finish a passenger chapter and help 100 travelers make connections.',
    'A hundred changes of planes. And one handwritten thank-you on the back of a ticket.',
  ),
  patch(
    'puffin',
    'Atlantic Mail',
    'Sea glass',
    '#347a93',
    'Trace the northern mail run: New York to Reykjavík to London.',
    'A puffin supervised the handoff in Iceland. A very serious little postmaster.',
  ),
  patch(
    'cargo',
    'Heavy Lift',
    'Container orange',
    '#cf5912',
    'Run three Osprey FX routes carrying at least 60 tons per flight each.',
    'Our crews can tell a load of coffee beans from a load of oranges before the doors even open.',
  ),
  patch(
    'orbit',
    'Around the World',
    'Stratosphere',
    '#464bd4',
    'Close a nonstop chain of eastbound routes around the globe. Any loop works.',
    'The whole planet on one ticket. We got home in time to see the same sun rise twice.',
  ),
  patch(
    'atlas',
    'Golden Atlas',
    'Royal indigo',
    '#6d3ca1',
    'Serve all six world regions at once and collect three gold seals on postcard tours.',
    'The paper map split along the folds. We kept every piece.',
  ),
  patch(
    'ace',
    'Old Faithful',
    'Heritage red',
    '#ad291f',
    'Log 10,000 flights with one aircraft. Keep it flying with an eco kit. Route changes are fine.',
    'Remember when those wheels were new? The crew saved a seat for the plane’s first mechanic.',
  ),
]
export type PatchId = (typeof patches)[number]['id']
type Receipt = { id: PatchId; day: number; flights: number; inscription?: string }
export type PatchState = { vegas: number; earned: Receipt[]; pin?: PatchId }
const album = (s: Game): PatchState => (s.patches ??= { vegas: 0, earned: [] })
export function validatePatches(s: Game): boolean {
  const a = s.patches
  if (a === undefined) return true
  if (
    !a ||
    !Number.isSafeInteger(a.vegas) ||
    a.vegas < 0 ||
    a.vegas > s.pax ||
    !Array.isArray(a.earned) ||
    a.earned.length > patches.length
  )
    return false
  const seen = new Set<string>()
  for (const r of a.earned) {
    if (
      !r ||
      !patches.some((p) => p.id === r.id) ||
      seen.has(r.id) ||
      (r.inscription !== undefined && (typeof r.inscription !== 'string' || r.inscription.length > 1500)) ||
      !Number.isSafeInteger(r.day) ||
      r.day < 1 ||
      r.day > 1 + Math.floor(s.t / 86400) ||
      !Number.isSafeInteger(r.flights) ||
      r.flights < 0 ||
      r.flights > s.flights
    )
      return false
    seen.add(r.id)
  }
  return a.pin === undefined || seen.has(a.pin)
}
// Before back flips. An odd batch has one extra arrival in the initial direction.
export function settlePatches(s: Game, p: Plane, q: { pax: number }, n: number, extra = 0) {
  if (!q.pax || (p.a !== 'LAS' && p.b !== 'LAS')) return
  const arrivals = Math.floor((n + Number((p.back ? p.a : p.b) === 'LAS')) / 2)
  if (arrivals) album(s).vegas += arrivals * q.pax + extra
}
export function patchPaints(s: Game): string[][] {
  return patches.filter((p) => s.patches?.earned.some((x) => x.id === p.id)).map((p) => [p.paint, p.hex])
}
export function pinPatch(s: Game, id?: PatchId) {
  if (!s.patches || (id !== undefined && !s.patches.earned.some((x) => x.id === id))) return false
  if (id === undefined) delete s.patches.pin
  else s.patches.pin = id
  return true
}

// Every leg is reversible. Orient it toward increasing longitude on its short arc.
// Every directed cycle then winds around Earth, unlike a triangle near the date line.
// DFS is linear, even in dense hub networks; the stack gives us the actual itinerary.
export function eastboundLoop(routes: Pick<Plane, 'a' | 'b'>[]): string[] {
  const edges = new Map<string, string[]>(),
    done = new Set<string>(),
    stack = new Map<string, number>()
  for (let { a, b } of routes) {
    const delta = (city[b].lon - city[a].lon + 360) % 360
    if (delta === 0 || delta === 180) continue
    if (delta > 180) [a, b] = [b, a]
    if (!edges.has(a)) edges.set(a, [])
    edges.get(a)!.push(b)
  }
  function visit(a: string): string[] | undefined {
    if (done.has(a)) return
    if (stack.has(a)) return [...Array.from(stack.keys()).slice(stack.get(a)), a]
    stack.set(a, stack.size)
    for (const b of edges.get(a) ?? []) {
      const path = visit(b)
      if (path) return path
    }
    stack.delete(a)
    done.add(a)
  }
  for (const a of edges.keys()) {
    const path = visit(a)
    if (path) return path
  }
  return []
}
const ca = (code: string) => zone[code].index === 0
const legs = (p: Plane) => p.flights - (p.start ?? 0)
const tiny = (p: Plane) => !!p.a && isProp(p.m) && (city[p.a].size === 1 || city[p.b].size === 1)
const between = (p: Plane, a: string, b: string) => (p.a === a && p.b === b) || (p.a === b && p.b === a)
const fromCA = (p: Plane, stops: string[]) =>
  (stops.includes(p.a) && ca(p.b)) || (stops.includes(p.b) && ca(p.a))
const regions = [...new Set(cities.map((x) => x.region))]
const orbit = ['SFO', 'JFK', 'LHR', 'DXB', 'HND', 'SFO']
const step = (label: string, value: number, target = 1) => ({ label, value, target })
export function patchLog(s: Game) {
  const active = s.planes.filter((p) => p.a && legs(p) > 0),
    ports = new Set<string>(),
    spokes: Record<string, number> = {}
  let hub = 'SFO',
    veteran: Plane | undefined
  for (const p of active) {
    for (const code of [p.a, p.b]) {
      ports.add(code)
      if (s.hubs[code]) {
        spokes[code] = (spokes[code] ?? 0) + 1
        if (spokes[code] > (spokes[hub] ?? 0)) hub = code
      }
    }
    if (p.kit && p.flights > (veteran?.flights ?? 0)) veteran = p
  }
  const fields = [...ports].filter(ca),
    covered = new Set([...ports].map((c) => city[c].region))
  const line = (a: string, b: string, n = 1) =>
    step(`${a}–${b}`, legsOrZero(active.find((p) => between(p, a, b))), n)
  const feed = (...stops: string[]) => step('CA feeder', Number(active.some((p) => fromCA(p, stops))))
  const loop = eastboundLoop(active)
  const goals: Record<PatchId, ReturnType<typeof step>[]> = {
    wings: [step('Routes', active.length, 2)],
    hub: [step(`${hub} spokes`, spokes[hub] ?? 0, 3)],
    silver: [line('LAS', 'RNO'), feed('LAS', 'RNO')],
    pacific: [feed('PDX'), line('PDX', 'SEA')],
    sun: [step('Airports', fields.length, 8)],
    pup: [
      step(
        'Eco routes',
        active.filter((p) => p.kit && tiny(p) && legs(p) >= 20 && stats(s, p).net > 0).length,
        4,
      ),
    ],
    isle: [feed('HNL', 'OGG'), line('HNL', 'OGG')],
    ice: [line('ANC', 'JNU', 25)],
    vegas: [step('Arrivals', s.patches?.vegas ?? 0, 10000)],
    mail: [step('Chapters', completed(s)), step('Transfers', transfers(s), 100)],
    puffin: [line('JFK', 'KEF'), line('KEF', 'LHR')],
    cargo: [step('Freighters', active.filter((p) => p.m === 4 && stats(s, p).tons >= 60).length, 3)],
    orbit: [step('Eastbound loop', Number(loop.length > 0))],
    atlas: [
      step('Regions', covered.size, regions.length),
      step('Gold seals', s.album?.filter((r) => r === 3).length ?? 0, 3),
    ],
    ace: [step(veteran?.name || 'Eco flights', veteran?.flights ?? 0, 10000)],
  }
  const missing = regions.filter((r) => !covered.has(r))
  return patches.map((p) => {
    const receipt = s.patches?.earned.find((x) => x.id === p.id),
      meters = goals[p.id]
    const trail =
      p.id === 'atlas' && missing.length
        ? 'Missing: ' + missing.join(', ')
        : p.id === 'sun'
          ? fields.join(' · ')
          : p.id === 'orbit'
            ? loop.length
              ? loop.join(' → ')
              : `Try ${orbit.join(' → ')}`
            : ''
    return { ...p, meters, receipt, trail, ready: !receipt && meters.every((x) => x.value >= x.target) }
  })
}
function legsOrZero(p?: Plane) {
  return p ? legs(p) : 0
}
export const patchReady = (s: Game) => patchLog(s).filter((p) => p.ready).length
export function collectPatch(s: Game, id: PatchId) {
  const entry = patchLog(s).find((p) => p.id === id && p.ready)
  if (!entry) return false
  const a = album(s)
  if (!a.earned.length) a.pin = id
  // Retain the names and routes even after a retirement or network redesign.
  const receipt: Receipt = { id, day: 1 + Math.floor(s.t / 86400), flights: s.flights }
  if (id === 'orbit' || id === 'sun') receipt.inscription = entry.trail
  if (id === 'ace') receipt.inscription = `In honor of ${entry.meters[0].label}`
  if (id === 'wings')
    receipt.inscription = s.planes
      .filter((p) => p.a && legs(p) > 0)
      .slice(0, 2)
      .map((p) => p.name)
      .join(' & ')
  a.earned.push(receipt)
  return true
}

type Hint = { title: string; sub: string } & import('./ui').View
// Keep expensive opportunity searches off the map. Only the inspected patch needs a hint.
export function patchHint(s: Game, id: PatchId): Hint {
  const active = s.planes.filter((p) => p.a),
    net = network(s),
    rank = tier(s)
  const plane = (p: Plane, title = 'Watch this route'): Hint => ({
    title,
    sub: `${p.a}–${p.b} · ${legs(p)} legs flown`,
    page: 'plane',
    id: p.id,
  })
  const fleet: Hint = {
    title: 'Review your fleet',
    sub: 'Reroute a plane or make room for another',
    page: 'fleet',
  }
  const route = (origins: string[], destinations: string[], freight = false): Hint => {
    const canBuy = hangar(s)
    const parked = models.map((_, i) => s.planes.find((p) => !p.a && p.m === i))
    const preferred = freight ? [4] : [...new Set([defaultModel(s), ...catalog])]
    if (!canBuy && !parked.some(Boolean)) return fleet
    const ready = origins.filter((a) => s.visited.includes(a))
    let need = Infinity
    for (const b of destinations) {
      if (!accessible(s, b)) {
        need = Math.min(need, zone[b].index)
        continue
      }
      for (const a of ready) {
        if (a === b || net.pairs.has(a + b)) continue
        for (const m of preferred) {
          const idle = parked[m]
          if (
            (!idle && !canBuy) ||
            models[m].rank > rank ||
            (!freight && !models[m].seats) ||
            (id === 'pup' && !isProp(m)) ||
            blocked(s, m, a, b, net)
          )
            continue
          const q = best(s, m, a, b, idle?.kit)
          if (q.net <= 0 || (freight && q.tons < 60)) continue

          return {
            title: `Plan ${a} → ${b}`,
            sub: `${idle ? 'Parked ' : ''}${models[m].name} · ${city[b].name}`,
            page: 'plan',
            code: a,
            b,
            m,
            id: idle?.id,
          }
        }
      }
    }

    if (isFinite(need))
      return { title: `World level ${need + 1}`, sub: `Unlock ${zones[need].name}`, page: 'reach' }
    const b = destinations[0]
    return b
      ? { title: `Scout ${city[b].name}`, sub: 'Check range, gates and license', page: 'airport', code: b }
      : fleet
  }
  const direct = (a: string, b: string) => {
    const existing = active.find((p) => between(p, a, b))
    if (existing) return plane(existing)
    if (s.visited.includes(a)) return route([a], [b])
    if (s.visited.includes(b)) return route([b], [a])
    // Bridge from the nearest visited field first.
    return route(
      [...s.visited].sort((x, y) => distance(x, a) - distance(y, a)),
      [a, b],
    )
  }
  const california = zones[0].airports.map((x) => x.code)
  function feeder(stops: string[], a: string, b: string) {
    const p = active.find((p) => legs(p) && fromCA(p, stops)) ?? active.find((p) => fromCA(p, stops))
    return !p ? route(california, stops) : !legs(p) ? plane(p) : direct(a, b)
  }
  switch (id) {
    case 'wings':
    case 'hub': {
      const hubs = Object.keys(s.hubs).sort((a, b) => (net.use[b] ?? 0) - (net.use[a] ?? 0))
      const pending = active.find((p) => !legs(p) && (id === 'wings' || p.a === hubs[0] || p.b === hubs[0]))
      if (pending) return plane(pending, 'Finish the first flight')
      return route(hubs, ['LAS', 'PDX', 'SAN', 'RNO', ...california])
    }
    case 'silver':
      return feeder(['LAS', 'RNO'], 'LAS', 'RNO')
    case 'pacific':
      return feeder(['PDX'], 'PDX', 'SEA')
    case 'isle':
      return feeder(['HNL', 'OGG'], 'HNL', 'OGG')
    case 'ice':
      return direct('JNU', 'ANC')
    case 'sun': {
      const fresh = california.filter((c) => !active.some((p) => p.a === c || p.b === c))
      return route(s.visited, fresh)
    }
    case 'pup': {
      const p = active.find((p) => tiny(p) && !p.kit)
      if (p) return plane(p, 'Fit an eco kit')
      const small = active.filter(tiny).find((p) => legs(p) < 20)
      return small
        ? plane(small, 'Keep flying to 20 legs')
        : route(
            s.visited,
            cities.filter((c) => c.size === 1).map((c) => c.code),
          )
    }
    case 'vegas': {
      const p = active.find((p) => models[p.m].seats && [p.a, p.b].includes('LAS'))
      return p ? plane(p, 'Track Vegas flights') : route(s.visited, ['LAS'])
    }
    case 'puffin':
      return active.some((p) => between(p, 'JFK', 'KEF') && legs(p))
        ? direct('KEF', 'LHR')
        : direct('JFK', 'KEF')
    case 'mail':
      return completed(s)
        ? { title: 'See your connections', sub: 'Review transfers and feeder routes', page: 'links' }
        : { title: 'Meet your passengers', sub: 'Start a journey', page: 'stories' }
    case 'cargo':
      return rank < 4
        ? { title: 'Osprey FX', sub: 'Requires a Continental license', page: 'model', m: 4 }
        : route(
            s.visited,
            cities.filter((x) => x.cargo >= 9).map((x) => x.code),
            true,
          )
    case 'atlas': {
      const served = new Set(
        active.filter((p) => legs(p)).flatMap((p) => [city[p.a].region, city[p.b].region]),
      )
      if (served.size === regions.length)
        return { title: 'Postcard tours', sub: 'Collect gold seals', page: 'tours' }
      return route(
        s.visited,
        cities.filter((x) => !served.has(x.region)).map((x) => x.code),
      )
    }
    case 'orbit': {
      for (let i = 1; i < orbit.length; i++) {
        const a = orbit[i - 1],
          b = orbit[i]
        if (!active.some((p) => between(p, a, b) && legs(p))) return direct(a, b)
      }
      return fleet
    }
    case 'ace': {
      const p = active.reduce((a, b) => (a.flights >= b.flights ? a : b))
      return plane(p, p.kit ? 'Follow your veteran' : 'Fit your veteran with a kit')
    }
  }
}
