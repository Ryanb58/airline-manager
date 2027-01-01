// Points in the 390-wide cutaway. Spread the actual destinations on a
// wider concourse, not copies of the same signs and furniture.
export const campusKeys = ['cargo', 'museum', 'hangar', 'academy', 'lab', 'ops', 'hotel', 'tower']
export const campusHeight = (i: number, level: number) => [25, 28, 30, 32, 27, 37, 48, 72][i] + 6 * level
export const shops = ['cafe', 'gift', 'vip']
export function terminalLayout(width: number) {
  const spread = Math.min(148, Math.max(0, (width - 390) * 0.23))
  return {
    spread,
    board: 94 - spread,
    gate: 333 + spread,
    shops: shops.map((_, i) => 195 + (i - 1) * (130 + spread)),
    campus: campusKeys.map((_, i) => 34 + i * 46 + (i < 4 ? -1 : 1) * spread * 1.44),
    tower: 35 - spread * 1.95,
    claim: 92 - spread * 0.54,
    transfers: 252 + spread * 0.54,
  }
}

// All shoppers use the same path. A stop adds time to the path, not a
// second lane crossing it. Reserve the length of a stop between walkers so
// even the shortest gap at a busy counter leaves room for a rolling case.
export function concourseTraffic(width: number, crowd: number, stops: number[], t: number) {
  const start = 195 - width / 2 - 40,
    pause = 52,
    length = width + 80 + stops.length * pause,
    count = Math.min(crowd, Math.floor(length / (pause + 76)))
  return Array.from({ length: count }, (_, i) => {
    let x = start + ((t * 27 + ((i + 0.35) * length) / count) % length)
    for (const stop of stops) {
      if (x < stop) break
      if (x < stop + pause) return { x: stop, walking: false }
      x -= pause
    }
    return { x, walking: true }
  })
}
