import { city } from './cities'
import { stats, type Game } from './engine'

export type Desk = {
  flights: number
  vips: number
  bonus: number
  gate: boolean
  level: number
  next?: number
}
export const prices = [12000, 38000, 95000]
export const interval = 2700
const guests = [
  ['A touring violinist', 'My concert starts tonight. Is there room for my violin?'],
  ['A wildlife photographer', 'Could I get a window seat? I’m following the migration.'],
  ['A visiting astronaut', 'This time I’d like someone else to handle the landing.'],
  ['A film director', 'I’m scouting a location. Which side has the best view?'],
  ['A champion surfer', 'The board goes in the hold. The lucky shorts stay with me.'],
]
const empty = (): Desk => ({ flights: 0, vips: 0, bonus: 0, gate: false, level: 0 })
export const desk = (s: Game, c: string) => s.desks?.[c] ?? empty()
export function record(s: Game, c: string, n: number) {
  const d = ((s.desks ??= {})[c] ??= empty())
  d.flights += n
}
export const unlocked = (s: Game) => s.visited.length >= 3 && s.flights >= 5
export const competition = (s: Game) => unlocked(s) && (s.visited.length >= 4 || !!s.guestCount)
const reward = (c: string) => 2000 + 500 * city[c].size

// One non-expiring lead, not a queue. Rerouting can move it to another open desk.
export function vip(s: Game, preferred?: string) {
  if (!unlocked(s) || s.t < (s.guestAt ?? 0)) return null
  const count = s.guestCount ?? 0
  const links = new Map<string, number>()
  for (const p of s.planes) {
    if (!p.a) continue
    const q = stats(s, p)
    if (q.net <= 0 || !q.pax) continue
    for (const c of [p.a, p.b]) if (!s.desks?.[c]?.level) links.set(c, (links.get(c) ?? 0) + 1)
  }
  if (!links.size) return null
  const codes = [...links.keys()].sort((a, b) => links.get(b)! - links.get(a)!)
  const code = preferred && links.has(preferred) ? preferred : codes[count % codes.length]
  const [name, line] = guests[count % guests.length]
  return { code, name, line, reward: reward(code), options: codes }
}
function pay(s: Game, c: string, d: Desk, n = 1) {
  const tip = reward(c) * Math.max(1, d.level) * n
  d.vips += n
  d.bonus += tip
  s.gross += tip
  s.cash += tip
}
export function host(s: Game, c: string, invitation = false) {
  if (vip(s, invitation ? c : undefined)?.code !== c) return false
  record(s, c, 0)
  pay(s, c, desk(s, c))
  s.guestAt = s.t + 900
  s.guestCount = (s.guestCount ?? 0) + 1
  return true
}

// Rival flight schedules vary by airport and rotate on the simulation clock.
// Their capped reach means even a single long-haul service can eventually win.
export function localMarket(s: Game, c: string) {
  const d = desk(s, c),
    airport = city[c],
    wave = Math.floor(s.t / 900) % 4
  const scores = [
    d.flights + 5 * d.vips,
    4 * airport.size + airport.biz + [2, 6, 4, 0][wave],
    3 * airport.size + airport.tour + [5, 0, 3, 8][wave],
  ]
  const total = scores.reduce((a, b) => a + b, 0)
  const shares = scores.map((x) => Math.floor((100 * x) / total))
  const order = scores
    .map((x, i) => ({ i, remainder: (100 * x) % total }))
    .sort((a, b) => b.remainder - a.remainder)
  for (let i = 0, left = 100 - shares.reduce((a, b) => a + b, 0); i < left; i++) shares[order[i].i]++
  return {
    names: [s.name, 'Meridian Air', 'Sunfinch'],
    scores,
    shares,
    target: 1 + Math.max(scores[1], scores[2]),
    gate: d.gate,
  }
}
export function claimGate(s: Game, c: string) {
  const d = s.desks?.[c]
  if (!d || d.gate || !competition(s)) return false
  const m = localMarket(s, c)
  if (m.scores[0] < m.target) return false
  d.gate = true
  return true
}
export function promote(s: Game, c: string) {
  const d = s.desks?.[c]
  if (!d?.vips || d.level >= prices.length || s.cash < prices[d.level]) return false
  s.cash -= prices[d.level++]
  d.next ??= s.t + interval
  if (d.level === 3) claimGate(s, c)
  return true
}
export function runDesk(s: Game, c: string, d: Desk, until: number) {
  if (!d.next || d.next > until) return
  const n = 1 + Math.floor((until - d.next) / interval)
  d.next += interval * n
  if (
    s.planes.some((p) => {
      if (p.a !== c && p.b !== c) return false
      const q = stats(s, p)
      return q.net > 0 && q.pax > 0
    })
  )
    pay(s, c, d, n)
}
