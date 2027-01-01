import { city } from './cities'
import type { Hit, RouteOverlay } from './world'

type Pin = 'origin' | 'destination' | 'available' | 'closed' | 'locked'
export type Stop = { code: string; kind: Pin }
const colors = {
  origin: '#153c74',
  destination: '#008261',
  available: '#125de2',
  closed: '#66778b',
  locked: '#66778b',
}

// Priority is given to the chosen pair, then the best returns. Reserve room
// for actual markers before placing labels so labels never steal another tap.
export function drawStops(
  stops: Stop[],
  a: string,
  b: string,
  blocked: boolean,
  top: number,
  bottom: number,
  controls: Hit,
  ...[g, w, h, z, point]: Parameters<RouteOverlay['draw']>
) {
  const hits: Hit[] = []
  const taken = [controls]
  function overlaps(x: number, y: number, width: number, height: number) {
    return taken.some((r) => Math.abs(x - r.x) < width + r.w && Math.abs(y - r.y) < height + r.h)
  }
  function dot(x: number, y: number, r: number, color: string) {
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fillStyle = color
    g.fill()
  }
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (b) {
    const start = point(a),
      end = point(b)
    // Follow the shorter path across the date line, just like live flights.
    const span = end.x - start.x,
      dx = span - z * Math.round(span / z),
      dy = end.y - start.y,
      k =
        (dy < 0 ? -1 : 1) *
        Math.min(0.18, Math.min(64, (h - top - bottom) * 0.22) / Math.max(1, Math.hypot(dx, dy))),
      ox = -dy * k,
      oy = dx * k,
      ink = blocked ? '#9c5738' : '#1153d5'
    for (const shift of [0, z, -z]) {
      const x = start.x + shift,
        y = start.y
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + dx / 2 + 2 * ox, y + dy / 2 + 2 * oy, x + dx, y + dy)
      g.lineWidth = 7
      g.strokeStyle = 'white'
      g.stroke()
      g.lineWidth = 4
      g.strokeStyle = ink
      g.setLineDash([8, 7])
      g.stroke()
      g.setLineDash([])
      if (Math.hypot(dx, dy) < 95 || blocked) continue
      const cx = x + dx / 2 + ox,
        cy = y + dy / 2 + oy
      taken.push({ x: cx, y: cy, w: 15, h: 15 })
      g.save()
      g.translate(cx, cy)
      g.rotate(Math.atan2(dy, dx))
      const jet = new Path2D(
        'M16 0Q16 3 9 3H4L-4 14H-7L-4 3L-11 2L-14 6H-16L-15 0L-16 -6H-14L-11 -2L-4 -3L-7 -14H-4L4 -3H9Q16 -3 16 0Z',
      )
      g.lineWidth = 3.6
      g.strokeStyle = 'white'
      g.stroke(jet)
      g.fillStyle = ink
      g.fill(jet)
      g.restore()
    }
  }
  const pins = []
  for (const { code, kind } of stops) {
    const { x, y } = point(code),
      selected = kind === 'origin' || kind === 'destination',
      muted = kind === 'closed' || kind === 'locked'
    if (x < 5 || x > w - 5 || y < top + 3 || y > h - bottom - 3) continue
    if (!selected && overlaps(x, y, muted ? 23 : 17, muted ? 22 : 16)) continue
    const radius = selected ? 13 : muted ? 7 : 9
    taken.push({ x, y, w: radius + 5, h: radius + 5 })
    hits.push({ x, y, w: 21, h: 21, code })
    pins.push({ x, y, code, kind, radius, selected, muted })
  }
  for (const { x, y, code, kind, radius, selected, muted } of pins) {
    const color = blocked && kind === 'destination' ? '#9c5738' : colors[kind]
    if (selected) dot(x, y, radius + 9, color + '38')
    dot(x, y + 2, radius + 3, '#0e315335')
    dot(x, y, radius + 2.5, '#fff')
    dot(x, y, radius, color)
    if (kind === 'locked') {
      g.strokeStyle = 'white'
      g.lineWidth = 1.4
      g.beginPath()
      g.arc(x, y - 1, 2.1, Math.PI, 2 * Math.PI)
      g.stroke()
      g.fillStyle = 'white'
      g.fillRect(x - 3.3, y - 1, 6.6, 4.5)
    } else dot(x, y, selected ? 5 : muted ? 2.7 : 3.5, '#fff')
    const fs = selected ? 15 : muted ? 12 : 13
    g.font = `${selected ? 900 : 800} ${fs}px "DM Sans Variable", sans-serif`
    const captions = selected || z > 17500 || (!muted && z > 7600) ? [city[code].name, code] : [code]
    const hh = selected ? 15 : 12
    placement: for (const caption of captions) {
      const ww = Math.ceil(g.measureText(caption).width / 2) + 9
      const mx = ww + radius + 6,
        my = hh + radius + 6
      const dir = x > w / 2 ? -1 : 1
      for (const [xx, yy] of [
        [x + dir * mx, y],
        [x - dir * mx, y],
        [x, y - my],
        [x, y + my],
        // A small offset can clear the next city's label on compact maps
        // while keeping this pin directly below or above its caption.
        [x + 12, y - my],
        [x - 12, y - my],
        [x + 12, y + my],
        [x - 12, y + my],
      ]) {
        if (
          xx < ww + 5 ||
          xx > w - ww - 5 ||
          yy < top + hh + 3 ||
          yy > h - bottom - hh - 3 ||
          overlaps(xx, yy, ww, hh)
        )
          continue
        taken.push({ x: xx, y: yy, w: ww + 3, h: hh + 5 })
        hits.push({ x: xx, y: yy, w: ww + 4, h: 20, code })
        g.beginPath()
        g.roundRect(xx - ww, yy - hh, 2 * ww, 2 * hh, 9)
        g.fillStyle = selected ? color : '#fffffffa'
        g.shadowColor = '#0a2b545c'
        g.shadowBlur = 6
        g.shadowOffsetY = 2
        g.fill()
        g.shadowColor = 'transparent'
        g.fillStyle = selected ? 'white' : muted ? '#4d5d76' : '#1047aa'
        g.fillText(caption, xx, yy + 0.5)
        break placement
      }
    }
  }
  g.restore()
  return hits
}
