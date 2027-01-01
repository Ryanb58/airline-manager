import { type Game, tier, isProp } from './engine'

export type ParadeState = { owned: number[]; flying: number | null }

// Save IDs are positions. New collections append; never reorder a flight.
function series(
  theme: string,
  task: string,
  progress: (s: Game) => number,
  steps: [string, string, number][],
) {
  return steps.map(([name, color, target], i) => ({
    theme,
    name,
    color,
    task,
    progress,
    target,
    rank: i < 2 ? 6 : 7,
    price: [25, 100, 500, 2000][i] * 1e9,
  }))
}
export const works = [
  ...series('Sky freighters', 'tonnes of freight flown', (s) => s.tons, [
    ['Parcel Post', '#e24755', 5e6],
    ['Sunfish', '#cf7224', 25e6],
    ['Blue Whale', '#2176b5', 70e6],
    ['Cloud Admiral', '#553d9d', 200e6],
  ]),
  ...series(
    'Balloon club',
    'flights by active propeller aircraft',
    (s) => s.planes.reduce((total, p) => total + (p.a && isProp(p.m) ? p.flights : 0), 0),
    [
      ['County Fair', '#ca365a', 10000],
      ['Citrus Grove', '#149962', 50000],
      ['Night Lanterns', '#a63d8c', 200000],
      ['Ruby Jubilee', '#ad243f', 1000000],
    ],
  ),
  ...series('Atlas flyers', 'airports reached', (s) => s.visited.length, [
    ['Twin Tides', '#009db0', 50],
    ['Western Stars', '#bb5140', 100],
    ['Polar Arrows', '#4164c9', 150],
    ['Rainbow Squadron', '#aa4ddd', 210],
  ]),
  ...series('Kite festival', 'flights completed', (s) => s.flights, [
    ['First Light', '#be6279', 500000],
    ['River Koi', '#0a9291', 1500000],
    ['Golden Ray', '#ac7924', 4000000],
    ['Jade Dragon', '#08785a', 7500000],
  ]),
]

function valid(id: number) {
  return Number.isInteger(id) && id >= 0 && id < works.length
}
export function validateParade(s: Game): boolean {
  const p = s.parade
  if (p === undefined) return true
  return (
    !!p &&
    Array.isArray(p.owned) &&
    p.owned.length <= works.length &&
    p.owned.every(valid) &&
    new Set(p.owned).size === p.owned.length &&
    (p.flying === null || p.owned.includes(p.flying))
  )
}
export function ready(s: Game, id: number) {
  const w = works[id]
  return (
    valid(id) &&
    !s.parade?.owned.includes(id) &&
    tier(s) >= w.rank &&
    s.cash >= w.price &&
    w.progress(s) >= w.target
  )
}
export function available(s: Game) {
  return tier(s) < 6 ? 0 : works.filter((_, i) => ready(s, i)).length
}
export function commission(s: Game, id: number): boolean {
  if (!ready(s, id)) return false
  s.cash -= works[id].price
  const p: ParadeState = (s.parade ??= { owned: [], flying: null })
  p.owned.push(id)
  p.flying = id
  return true
}
export function paradePaints(s: Game): string[][] {
  return (s.parade?.owned ?? []).map((i) => [works[i].name, works[i].color])
}
