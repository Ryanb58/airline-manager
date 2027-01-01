import type { Game } from './engine'
export const tours = [
  {
    name: 'The Golden Triangle',
    stops: ['SFO', 'LAS', 'LAX'],
    ink: '#C23B61',
    paint: 'Sunset rose',
    letter:
      'A last ribbon of fog curls around the bridge. From here, the lights of the Strip are only a hop away.',
  },
  {
    name: 'Above the Alps',
    stops: ['ZRH', 'MUC', 'VCE', 'MXP'],
    ink: '#4977a2',
    paint: 'Alpine blue',
    letter: 'From the lake to the lagoon, we can trace the white spine of the Alps from a window seat.',
  },
  {
    name: 'Savanna Express',
    stops: ['NBO', 'ZNZ', 'JNB', 'VFA'],
    ink: '#aa671f',
    paint: 'Amber',
    letter: 'The spray from Victoria Falls rises above the trees. A little cloud, even in a clear blue sky.',
  },
  {
    name: 'Blossom Line',
    stops: ['HND', 'KIX', 'FUK', 'CTS'],
    ink: '#ca5599',
    paint: 'Blossom',
    letter:
      'A flash of pink, then the mountain through the clouds. Everyone on the left leans toward the glass.',
  },
  {
    name: 'Spine of the Andes',
    stops: ['LIM', 'CUZ', 'LPB', 'SCL'],
    ink: '#347847',
    paint: 'Valley green',
    letter: 'The terraces look like contours drawn on a map. At this altitude the mountains feel very close.',
  },
  {
    name: 'Crossing the Date Line',
    stops: ['SYD', 'NAN', 'PPT', 'AKL'],
    ink: '#0096ad',
    paint: 'Lagoon',
    letter: 'A gleaming ring of coral appears in the blue. We crossed into yesterday on the way here.',
  },
]
export const grades = ['Postcard', 'Silver seal', 'Gold seal']
export function progress(s: Game, i: number) {
  const t = tours[i],
    rank = s.album?.[i] || 0,
    legs = t.stops.map((a, j) => {
      const b = t.stops[(j + 1) % t.stops.length],
        plane = s.planes.find((p) => (p.a === a && p.b === b) || (p.b === a && p.a === b))
      return { a, b, plane, n: plane ? plane.flights - (plane.start ?? 0) : 0 }
    })
  const need = [1, 300, 5000, 5000][rank],
    types = new Set(legs.flatMap((l) => (l.plane ? [l.plane.m] : []))).size,
    distinct = Math.min(rank + 1, 3),
    hubs = t.stops.filter((c) => s.hubs[c]).length
  const ready =
    rank < 3 &&
    types >= distinct &&
    legs.every((l) => l.n >= need && (rank === 0 || l.plane?.kit)) &&
    (rank < 2 || hubs >= 2)
  return { rank, legs, need, types, distinct, hubs, ready }
}
export function stamp(s: Game, index: number) {
  if (!Number.isInteger(index) || !tours[index] || !progress(s, index).ready) return false
  s.album ??= tours.map(() => 0)
  s.album[index]++
  return true
}
