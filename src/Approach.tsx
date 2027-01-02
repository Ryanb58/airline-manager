import { useLayoutEffect, useRef } from 'react'
import { actors } from './terminalActors'
import { brushes, clamp, cycle, gold, white } from './terminalArt'
import { terminalLayout } from './terminalLayout'
import { travelerLook } from './traveler'
import type { Plane } from './engine'

export function Sofia({ greeting = false }: { greeting?: boolean }) {
  const guide = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = guide.current!.getContext('2d')!
    const sofia = actors(c, brushes(c))
    const uniform = { color: '#1762ee', skin: '#da9066', hair: '#40243b', bag: gold }
    const animate = greeting && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    function paint() {
      c.clearRect(0, 0, 180, 240)
      const t = animate ? cycle(0.3 + (performance.now() - start) / 1000, 5) : 1
      sofia.person(85, 228, 3.75, 0, uniform, t, false, true)
    }
    paint()
    if (!animate) return
    const tick = window.setInterval(paint, 60)
    return () => clearInterval(tick)
  }, [greeting])
  return (
    <canvas
      className={greeting ? 'approach-guide' : 'crew-sofia'}
      ref={guide}
      width={180}
      height={240}
      aria-hidden="true"
    />
  )
}

// Frame the runway of the actual terminal. The approach runs on its own
// clock: choosing a name or missing the landing never advances the airline.
export function Approach({
  plane,
  paint,
  descent,
  rollout,
}: {
  plane: Plane
  paint: string
  descent: number
  rollout: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef({ paint, descent, rollout })
  useLayoutEffect(() => {
    state.current = { paint, descent, rollout }
  }, [paint, descent, rollout])
  useLayoutEffect(() => {
    const el = canvas.current!
    const c = el.getContext('2d', { alpha: false })!
    const b = brushes(c)
    const { rect, dot, line, shadow, cloud, grad } = b
    const cast = actors(c, b)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const guests = [1, 3, 4].map(travelerLook)
    let painted: typeof state.current | undefined
    let frame = 0,
      last = -Infinity
    function draw(ms: number) {
      frame = requestAnimationFrame(draw)
      if (ms - last < 1000 / 40) return
      last = ms
      const t = reduced.matches ? 1 : ms / 1000
      const { paint, descent, rollout } = state.current
      const width = el.clientWidth,
        height = el.clientHeight
      if (!width || !height) return
      const ratio = Math.min(devicePixelRatio, 2.5, 2400 / width, 2400 / height)
      const pixels = Math.round(width * ratio),
        rows = Math.round(height * ratio)
      if (reduced.matches && painted === state.current && el.width === pixels && el.height === rows) return
      painted = reduced.matches ? state.current : undefined
      if (el.width !== pixels || el.height !== rows) {
        el.width = pixels
        el.height = rows
      }
      const wide = height <= 520 && width >= 570
      const scale = Math.min(width / 265, height / 345)
      const w = width / scale,
        h = height / scale
      const taxi = 1 - (1 - rollout) ** 3
      const center = wide ? 0.5 - taxi * 0.25 : 0.5
      const runway = height * 0.53 - taxi * (wide ? 0 : Math.max(0, 281 - height * 0.43) + 40)
      const left = 195 - w * center,
        top = 181 - runway / scale
      c.setTransform(scale * ratio, 0, 0, scale * ratio, -left * scale * ratio, -top * scale * ratio)
      c.lineJoin = c.lineCap = 'round'
      const layout = terminalLayout(w)
      layout.tower = left + w * 0.09
      b.airfield({}, layout, left - 1, w + 2, top - 1, h + 2, 'SFO')
      // The stand extends into the foreground under the controls.
      rect(left - 1, 288, w + 2, h, grad(288, 160, '#c5d5e0', '#91adc7'))
      for (let i = -4; i <= 4; i++) {
        line(195 + i * 100, 289, 195 + i * 210, top + h, '#7693aa38', 1)
      }
      for (const [x, y, k] of [
        [0.22, 0.15, 0.8],
        [0.78, 0.21, 1.1],
        [0.5, 0.07, 0.5],
        [0, 0.32, 0.55],
      ]) {
        cloud(left + cycle(x * w + 46 + t * 2 * k, w + 95) - 46, top + h * y, k)
      }
      for (let i = 0; i < w / 32; i++) {
        const x = left + i * 32
        dot(x, 191, 2.5, '#795d39')
        dot(x, 190, 2, cycle(i - t * 4, 8) < 1 ? white : gold)
      }
      // The wheels meet the runway first, then the aircraft rolls to the stand.
      const landing = clamp(rollout * 2.5)
      const progress = descent * (1 - landing) + landing
      const x = 195 - Math.min(42, w * 0.08) * (1 - taxi) * (1 - descent * 0.75)
      const y =
        181 - (1 - progress) * h * (wide ? 0.12 : 0.178) + taxi * 32 + Math.sin(t * 1.9) * 2 * (1 - progress)
      const size =
        Math.min(wide ? 1.16 : 1.34, w / (plane.m >= 8 && plane.m <= 10 ? 251 : 392)) * (1 + taxi * 0.12)
      shadow(x, 182 + taxi * 32, (45 + 20 * progress) * size, 3 + 3 * progress)
      cast.plane(x, y, size, plane.m, paint, plane.id, t, 0.065 * (1 - landing))
      if (rollout > 0.4 && rollout < 0.92) {
        const u = (rollout - 0.4) / 0.52
        for (let i = 0; i < 5; i++) {
          c.globalAlpha = (1 - u) * 0.8
          dot(x - 8 - u * (13 + i * 11), y - u * (4 + (i % 3) * 6), 3 + u * 6, white)
        }
        c.globalAlpha = 1
      }
      cast.truck(left + cycle(30 + t * 18, w + 100) - 50, 242, 0.64, 1, t)
      const edge = Math.min(w * 0.41, 226)
      const compact = width < 630 || wide
      for (let i = 0; i < guests.length; i++) {
        const dir = i === 0 ? 1 : -1
        const px = 195 - dir * (edge - (i === 2 ? 30 : 0) + (compact ? 108 : -24) * taxi)
        cast.person(
          px,
          (height < 740 && !wide ? 242 : 276) + (i % 2) * 11,
          dir * 0.76,
          i + 1,
          guests[i],
          t,
          rollout > 0 && rollout < 1,
          false,
          i !== 2,
        )
      }
    }
    draw(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [plane])
  return (
    <>
      <canvas
        className="approach-airfield"
        ref={canvas}
        aria-label={`${plane.name} at San Francisco airport`}
      />
      <Sofia greeting />
    </>
  )
}
