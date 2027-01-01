import { type Game, distance, stats } from './engine'
import { city } from './cities'
import { cast, type Goal } from './storyCast'
export { cast, shirtColor } from './storyCast'

const skinTones = ['#ffe1bf', '#f7bc8f', '#df935e', '#bc6e46', '#965135', '#794331']
const hairTones = ['#292339', '#663335', '#b25032', '#fbbd51', '#eee0d4', '#48475c', '#392225']
const palette = [
  [1, 0],
  [3, 6],
  [4, 4],
  [2, 5],
  [0, 0],
  [5, 6],
  [2, 2],
  [1, 6],
  [4, 0],
  [0, 4],
  [2, 6],
  [0, 1],
  [4, 0],
  [1, 0],
  [5, 6],
  [3, 5],
  [1, 3],
  [2, 0],
  [3, 6],
  [0, 2],
  [2, 5],
  [4, 1],
  [1, 6],
  [0, 3],
  [5, 5],
  [2, 2],
  // Specialists have their own portraits rather than doubling as regulars.
  [2, 0],
  [4, 0],
  [3, 5],
  [0, 6],
  [5, 6],
  [1, 0],
  [3, 2],
  [5, 0],
  [1, 1],
  [3, 4],
]
export function complexion(index: number) {
  const [s, h] = palette[index % palette.length] ?? palette[0]
  return { skin: skinTones[s], hair: hairTones[h] }
}

export type Ticket = { index: number; chapter: number; path: string[]; gold: boolean; encore?: string[] }
type Booking = Ticket & { leg: number; ready: number; riding?: number; reprise?: number }
export type StoryState = { active?: Booking; tickets: Ticket[]; unread?: boolean; stamp?: number }
export const completed = (s: Game) => s.story?.tickets.length ?? 0
export const mastery = ['Collector’s gilt', '#d99315']
export const seals = (s: Game) => s.story?.tickets.filter((t) => t.gold).length ?? 0
export function storyPaints(s: Game) {
  const paints =
    s.story?.tickets
      .filter((t) => t.chapter === cast[t.index].chapters.length - 1)
      .map((t) => [cast[t.index].paint, cast[t.index].bag]) ?? []
  if (seals(s) === chapters) paints.push(mastery)
  return paints
}
export const nextChapter = (s: Game, index: number) =>
  s.story?.tickets.filter((t) => t.index === index).length ?? 0
export const chapters = cast.reduce((n, c) => n + c.chapters.length, 0)
export const goalTitle = {
  direct: 'Nonstop',
  change: 'Change planes',
  small: 'Small field',
  tour: 'Tourist favorite',
  business: 'Business city',
  long: 'Long flight',
}
export const goalHelp = {
  direct: 'one flight',
  change: 'two flights',
  small: 'size 1–2 destination',
  tour: 'tourism 8+ at destination',
  business: 'business 8+ at destination',
  long: 'a leg over 1,000 km',
}
export function line(s: Game, t: Ticket, text: string) {
  const last = s.story?.tickets.find((p) => p.index === t.index && p.chapter === t.chapter - 1)?.path.at(-1)
  return text
    .replace('$from', city[t.path[0]].name)
    .replace('$to', city[t.path.at(-1)!].name)
    .replace('$last', last ? city[last].name : '')
}
const intro = (i: number, c: number) => i === 0 && c === 0
export function invite(s: Game, i: number) {
  const chapter = nextChapter(s, i),
    part = cast[i]?.chapters[chapter]
  return { chapter, part, open: !!part && s.flights >= part.flights && (i === 0 || completed(s) > 0) }
}

type Segment = { from: string; to: string; km: number }
function likes(goal: Goal, a: Segment, b?: Segment) {
  const d = city[(b ?? a).to]
  switch (goal) {
    case 'direct':
      return !b
    case 'change':
      return !!b
    case 'small':
      return d.size <= 2
    case 'tour':
      return d.tour >= 8
    case 'long':
      return Math.max(a.km, b?.km ?? 0) > 1000
    case 'business':
      return d.biz >= 8
  }
}
// Rank actual services, not all known cities. Retain at most three alternatives per
// length. The first trip always teaches a transfer; later requests can compromise.
export function options(s: Game, index: number): Ticket[] {
  const { chapter, open } = invite(s, index)
  return open ? paths(s, index, chapter) : []
}
function paths(s: Game, index: number, chapter: number) {
  const part = cast[index].chapters[chapter]
  const graph = new Map<string, Segment[]>()
  for (const p of s.planes) {
    if (!p.a) continue
    const q = stats(s, p)
    if (q.net <= 0 || q.pax < part.party) continue
    for (const [from, to] of [
      [p.a, p.b],
      [p.b, p.a],
    ]) {
      if (!graph.has(from)) graph.set(from, [])
      graph.get(from)!.push({ from, to, km: q.km })
    }
  }
  const past = s.story?.tickets.filter((t) => t.index === index) ?? [],
    last = past.at(-1)?.path.at(-1),
    first = intro(index, chapter)
  type Choice = Ticket & { score: number }
  const nonstops: Choice[] = [],
    changes: Choice[] = []
  function consider(a: Segment, b?: Segment) {
    const gold = likes(part.goal, a, b),
      dest = (b ?? a).to,
      group = b ? changes : nonstops
    const score =
      (gold ? 100 : 0) +
      (a.from === last ? 32 : 0) +
      (past.some((p) => p.path.at(-1) === dest) ? 0 : 15) +
      (first
        ? (b?.from === 'SFO' ? 20 : 0) + (dest === 'LAS' ? 10 : 0) + (a.from === 'LAX' ? 5 : 0)
        : part.goal === 'long'
          ? Math.min(8, (a.km + (b?.km ?? 0)) / 2000)
          : (((dest.charCodeAt(0) * 7 + dest.charCodeAt(1) * 11 + dest.charCodeAt(2) * 13) *
              (index + chapter + 1)) %
              17) /
            2)
    if (group.length >= 3 && group[2].score >= score) return
    const path = b ? [a.from, a.to, b.to] : [a.from, a.to]
    group.push({ index, chapter, path, gold, score })
    group.sort((x, y) => y.score - x.score)
    group.splice(3)
  }
  for (const edges of graph.values())
    for (const a of edges) {
      if (!first) consider(a)
      for (const b of graph.get(a.to)!) if (b.to !== a.from) consider(a, b)
    }
  return [...nonstops, ...changes].sort((x, y) => y.score - x.score).map(({ score, ...t }) => t)
}
const connect = 3,
  eps = 1e-8
function flight(s: Game, t: Booking) {
  const [from, to] = t.path.slice(t.leg),
    p = s.planes.find((p) => (p.a === from && p.b === to) || (p.b === from && p.a === to))
  const q = p && stats(s, p)
  const paused = !p || !q || q.net <= 0 || q.pax < cast[t.index].chapters[t.chapter].party
  if (!p || !q || paused)
    return { planeId: p?.id ?? 0, paused: true, takeoff: Infinity, landing: Infinity, aboard: false }
  // A leg starts at sec=0; landing is before turnaround. Never teleport onto a
  // departing flight after the fact, even if both planes land simultaneously.
  const outbound = (p.back ? p.b : p.a) === from
  let takeoff = (outbound ? 0 : q.duration) - p.sec
  if (!(outbound && t.riding === p.id)) {
    const earliest = Math.max(0, t.ready - s.t)
    if (takeoff < earliest - eps)
      takeoff += 2 * q.duration * Math.ceil((earliest - takeoff - eps) / (2 * q.duration))
  }
  return { planeId: p.id, paused: false, takeoff, landing: takeoff + q.air, aboard: takeoff <= eps }
}
export function journey(s: Game) {
  const t = s.story?.active
  if (t) return { ...t, ...flight(s, t) }
}
export function book(s: Game, t: Ticket) {
  if (s.story?.active) return false
  const offer = options(s, t.index).find((o) => o.chapter === t.chapter && o.path.join() === t.path.join())
  if (!offer) return false
  const state = (s.story ??= { tickets: [] })
  state.active = { ...offer, leg: 0, ready: s.t }
  delete state.unread
  delete state.stamp
  return true
}
// Keep the original route and words forever. A return visit can stamp that
// same keepsake in gold, but never earns another chapter, paint or sale.
export function encore(s: Game, n: number) {
  const t = s.story?.tickets[n]
  if (!s.story?.active && t && !t.gold) return paths(s, t.index, t.chapter).find((o) => o.gold)
}
export function reprise(s: Game, n: number, route: string[]) {
  const offer = encore(s, n)
  if (!s.story || !offer || route.join() !== offer.path.join()) return false
  s.story.active = { ...offer, reprise: n, leg: 0, ready: s.t }
  delete s.story.unread
  delete s.story.stamp
  return true
}
export function cancelTrip(s: Game) {
  if (s.story) delete s.story.active
}
// Engine calls once per stable quote window, before advancing any aircraft.
// This is a label on paid seats, not a new leg or a second sale. At most two
// landing checks, whether away for a second or a year. Each path is acyclic.
export function settleStory(s: Game, until: number) {
  const state = s.story,
    t = state?.active
  if (!state || !t) return
  const dt = until - s.t
  while (t.leg < t.path.length - 1) {
    const f = flight(s, t)
    if (dt < f.landing - eps) {
      if (dt >= f.takeoff - eps) t.riding = f.planeId
      else delete t.riding
      return
    }
    delete t.riding
    t.leg++
    t.ready = s.t + f.landing + connect
  }
  const { index, chapter, path, gold } = t
  if (t.reprise !== undefined) {
    const original = state.tickets[t.reprise]
    original.encore = path
    original.gold = true
    state.stamp = t.reprise
  } else {
    state.tickets.push({ index, chapter, path, gold })
    state.unread = true
  }
  delete state.active
}
export function storyLead(s: Game) {
  const j = journey(s),
    last = s.story?.tickets.at(-1)
  if (j) {
    const name = cast[j.index].name.split(' ')[0]
    return j.paused
      ? 'Rebook ' + name
      : j.aboard
        ? `${name} → ${j.path[j.leg + 1]}`
        : `${name} at ${j.path[j.leg]}`
  }
  if (s.story?.unread && last) return 'Gift from ' + cast[last.index].name.split(' ')[0]
  if (s.story?.stamp !== undefined) return 'Gold seal earned'
  if (s.flights < 4) return ''
  if (!completed(s)) {
    const seen = new Set<string>()
    for (const p of s.planes)
      if (p.a) {
        const q = stats(s, p)
        if (q.net > 0 && q.pax) {
          if (seen.has(p.a) || seen.has(p.b)) return 'The red violin case'
          seen.add(p.a)
          seen.add(p.b)
        }
      }
  } else if (
    cast.some((_, i) => invite(s, i).open) &&
    s.planes.some((p) => {
      if (!p.a) return false
      const q = stats(s, p)
      return q.pax && q.net > 0
    })
  )
    return 'Passenger stories'
  return ''
}
export function validateStory(s: Game) {
  const st = s.story
  if (st === undefined) return true
  if (
    !st ||
    !Array.isArray(st.tickets) ||
    st.tickets.length > chapters ||
    (st.unread !== undefined &&
      (typeof st.unread !== 'boolean' || (st.unread && (!st.tickets.length || st.active))))
  )
    return false
  const counts = cast.map(() => 0)
  let n = 0
  function validRoute(path: string[]) {
    return (
      Array.isArray(path) &&
      [2, 3].includes(path.length) &&
      path.every((c) => s.visited.includes(c)) &&
      new Set(path).size === path.length
    )
  }
  function qualifies(goal: Goal, path: string[]) {
    const leg = (i: number) => ({ from: path[i], to: path[i + 1], km: distance(path[i], path[i + 1]) })
    return likes(goal, leg(0), path.length === 3 ? leg(1) : undefined)
  }
  function valid(t: Ticket, original?: Ticket) {
    if (
      !t ||
      !Number.isInteger(t.index) ||
      !cast[t.index] ||
      (original
        ? original.index !== t.index || original.chapter !== t.chapter || original.gold || !t.gold
        : counts[t.index] !== t.chapter) ||
      typeof t.gold !== 'boolean' ||
      !validRoute(t.path) ||
      (!n && !intro(t.index, t.chapter)) ||
      (intro(t.index, t.chapter) && t.path.length !== 3)
    )
      return false
    const part = cast[t.index].chapters[t.chapter]
    if (!part || s.flights < part.flights) return false
    const earned = qualifies(part.goal, t.path)
    return t.encore === undefined
      ? earned === t.gold
      : t.gold && !earned && validRoute(t.encore) && qualifies(part.goal, t.encore)
  }
  for (const t of st.tickets) {
    if (!valid(t)) return false
    counts[t.index]++
    n++
  }
  if (
    st.stamp !== undefined &&
    (!Number.isInteger(st.stamp) || !st.tickets[st.stamp]?.encore || st.active || st.unread)
  )
    return false
  const a = st.active
  return (
    a === undefined ||
    (!!a &&
      a.encore === undefined &&
      (a.reprise === undefined
        ? valid(a)
        : Number.isInteger(a.reprise) && !!st.tickets[a.reprise] && valid(a, st.tickets[a.reprise])) &&
      Number.isInteger(a.leg) &&
      a.leg >= 0 &&
      a.leg < a.path.length - 1 &&
      Number.isFinite(a.ready) &&
      a.ready >= 0 &&
      a.ready <= s.t + connect + 1e-5 &&
      (a.riding === undefined || (Number.isSafeInteger(a.riding) && a.riding > 0 && a.riding < s.next)))
  )
}
