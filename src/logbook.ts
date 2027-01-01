import type { Game } from './engine'

export const ranges = [3600, 86400, 604800]
const intervals = [60, 1800, 14400]
export const reading = (s: Game) => ({
  t: s.t,
  gross: s.gross,
  profit: s.gross - s.cost,
  pax: s.pax,
  flights: s.flights,
})
export type Reading = ReturnType<typeof reading>

// All resolutions share the same simulation clock. On long absences only settle
// at the boundaries that will still be visible when the player comes back.
export function sampler(s: Game, end: number) {
  const trace = (s.trace ??= [reading(s)])
  let next = Infinity
  for (let i = 0; i < ranges.length; i++) {
    const unit = intervals[i]
    const start = Math.floor((end - ranges[i]) / unit) * unit
    const tick = Math.max(start, (Math.floor(s.t / unit) + 1) * unit)
    if (tick <= end) next = Math.min(next, tick)
  }
  if (next === Infinity) return
  const keep = (t: number) =>
    intervals.some((unit, i) => t % unit === 0 && t >= Math.floor((end - ranges[i]) / unit) * unit)
  s.trace = trace.filter((p, i) => keep(p.t) || (i === 0 && p.t >= end - ranges[2]))
  return {
    next,
    log() {
      s.trace!.push(reading(s))
      this.next = Math.min(
        ...intervals.map((unit, i) =>
          Math.max(Math.floor((end - ranges[i]) / unit) * unit, (Math.floor(s.t / unit) + 1) * unit),
        ),
      )
    },
  }
}

export function trend(s: Game, period: number) {
  const trace = s.trace ?? []
  const start = Math.floor((s.t - ranges[period]) / intervals[period]) * intervals[period]
  const points = trace.filter((p) => p.t >= start)
  if (points.at(-1)?.t !== s.t) points.push(reading(s))
  return points
}
