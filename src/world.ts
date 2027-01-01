import { paintAtlas } from './atlas'
import { city, cities } from './cities'
import { Game, Plane, network, stats } from './engine'
import { cast, journey } from './stories'
import { festival } from './festivals'
import { connecting } from './links'
const pi = Math.PI,
  merc = (lat: number) => -Math.asinh(Math.tan((lat * pi) / 180)) / (2 * pi),
  unmerc = (y: number) => (Math.atan(Math.sinh(-y * 2 * pi)) * 180) / pi
const wrap = (x: number) => x - Math.round(x),
  clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b))

const cloud = [0, 1, 2].map((i) => {
  const im = new Image()
  im.src = `/cloud${i}.webp`
  return im
})
const jet = new Path2D(
  'M0 -27 Q4 -27 4 -17 L4 -7 L23 6 L23 10 L4 5 L3 16 L10 22 L10 25 L0 22 L-10 25 L-10 22 L-3 16 L-4 5 L-23 10 L-23 6 L-4 -7 L-4 -17 Q-4 -27 0 -27',
)
const single = new Path2D(
  'M0 -18 Q4 -18 4 -10 L22 -8 L22 -2 L4 -2 L2 11 L9 14 L9 17 L0 16 L-9 17 L-9 14 L-2 11 L-4 -2 L-22 -2 L-22 -8 L-4 -10 Q-4 -18 0 -18Z',
)
const trim = new Path2D('M-3 8H3L2 11L9 14V17L0 16L-9 17V14L-2 11Z M-22 -8H-18V-2H-22Z M18 -8H22V-2H18Z')
const star = new Path2D('M0 -9 L2.8 -3 L9 -2.7 L4 2 L5.6 8 L0 5 L-5.6 8 L-4 2 L-9 -2.7 L-2.8 -3Z')
export type Hit = { x: number; y: number; w: number; h: number; code?: string; id?: number; event?: boolean }
// A route draft borrows the live atlas, camera and gestures. No second
// full-resolution tile layer or game loop is needed during planning.
export type RouteOverlay = {
  frame: () => { codes: string[]; top: number; bottom: number; right: number }
  draw: (
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    z: number,
    point: (code: string) => { x: number; y: number },
  ) => Hit[]
  tap: (code: string) => void
}
type Arc = {
  x: number
  y: number
  dx: number
  dy: number
  ox: number
  oy: number
  p: Plane
  air: number
  duration: number
}
function pos(a: Arc, t: number) {
  return { x: a.x + t * a.dx + 4 * t * (1 - t) * a.ox, y: a.y + t * a.dy + 4 * t * (1 - t) * a.oy }
}
export function createWorld(
  canvas: HTMLCanvasElement,
  get: () => Game,
  select: (hit: Hit | undefined) => void,
) {
  const c = canvas.getContext('2d', { alpha: false })!,
    layer = document.createElement('canvas'),
    g = layer.getContext('2d', { alpha: false })!
  let w = 0,
    h = 0,
    dpr = 1,
    z = 1,
    X = 0,
    Y = 0,
    mode = 0,
    selected = 0,
    dirty = true,
    paused = false,
    frame = 0,
    prev = 0,
    ready = false
  let hits: Hit[] = [],
    controls: Hit[] = [],
    planes: Hit[] = [],
    arcs: Arc[] = []
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let lastTracked: number | undefined
  let draft: RouteOverlay | undefined
  let restore: { x: number; y: number; z: number } | undefined
  function xy(code: string) {
    const p = city[code]
    return { x: w / 2 + wrap(p.lon / 360 - X) * z, y: h / 2 + (merc(p.lat) - Y) * z }
  }
  // In the planner, allow enough separation to tap SFO and OAK independently.
  const maxScale = () => (draft ? 110000 : 62000)
  function move(x: number, y: number, k: number) {
    z = clamp(k, w, maxScale())
    X = wrap(x)
    Y = clamp(y, -0.5 + Math.min(0.44, h / 2 / z), 0.5 - Math.min(0.44, h / 2 / z))
    dirty = true
  }
  let tween: null | { t: number; x: number; y: number; z: number; tx: number; ty: number; tz: number } = null
  function fly(x: number, y: number, k: number, fast = false) {
    if (fast || reduced) {
      move(x, y, k)
      tween = null
    } else
      tween = { t: performance.now(), x: X, y: Y, z, tx: X + wrap(x - X), ty: y, tz: clamp(k, w, maxScale()) }
  }
  function fit(
    codes: string[] = Object.keys(network(get()).use),
    fast = false,
    bounds?: ReturnType<RouteOverlay['frame']>,
  ) {
    if (!codes.length) codes = ['SFO', 'LAX']
    const xs = codes.map((a) => city[a].lon / 360).sort((a, b) => a - b),
      ys = codes.map((a) => merc(city[a].lat))
    let start = 0,
      gap = -1
    xs.forEach((x, i) => {
      let d = (xs[i + 1] ?? xs[0] + 1) - x
      if (d > gap) {
        gap = d
        start = x + d
      }
    })
    const ymin = Math.min(...ys),
      ymax = Math.max(...ys),
      dx = 1 - gap,
      dy = ymax - ymin,
      small = w < 720,
      duo = codes.length === 2,
      welcome = get().guide === 'welcome' && duo && small && h > 505
    if (bounds) {
      const height = h - bounds.top - bounds.bottom
      // Leave the zoom rail and a finger's width clear of both endpoints.
      const k = clamp(
        Math.min(
          (w - bounds.right - 56) / Math.max(dx, 0.001),
          Math.max(62, height - 62) / Math.max(dy, 0.001),
        ),
        w,
        duo ? maxScale() : 36000,
      )
      fly(
        start + dx / 2 + bounds.right / 2 / k,
        (ymin + ymax) / 2 + (bounds.bottom - bounds.top) / 2 / k,
        k,
        fast,
      )
      return
    }
    // A launch or explicit camera command supersedes the old viewport.
    restore = undefined
    const k = Math.min(
      (small ? w * (duo ? 0.49 : codes.length < 8 ? 0.59 : 0.76) : w * 0.68) / Math.max(0.003, dx),
      (Math.max(h * (small ? 0.31 : 0.445), h - (small ? 410 : 290)) * (duo ? 0.73 : 0.94)) /
        Math.max(0.005, dy),
      62000,
    )
    fly(
      dx > 0.7 ? 0 : start + dx / 2 + (small ? 12 : duo ? -w * 0.07 : 0) / k,
      (ymin + ymax) / 2 +
        (welcome
          ? h < 630
            ? 91
            : h < 711
              ? 87
              : 117
          : small
            ? Math.max(45, Math.min(56, 230 - h * 0.24))
            : h * 0.012) /
          k,
      k,
      fast,
    )
  }
  function frameDraft(fast = false) {
    if (!draft) return
    const box = draft.frame()
    fit(box.codes, fast, box)
  }
  function resize() {
    const initial = !w
    w = canvas.clientWidth
    h = canvas.clientHeight
    dpr = Math.min(devicePixelRatio, 2)
    canvas.width = layer.width = w * dpr
    canvas.height = layer.height = h * dpr
    for (const ctx of [g, c]) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (draft) frameDraft(true)
    else if (initial || !drag) fit(undefined, true)
    else move(X, Y, z)
  }
  function round(x: number, y: number, r: number, color: string, line = 0, stroke = 'white') {
    g.beginPath()
    g.arc(x, y, r, 0, pi * 2)
    g.fillStyle = color
    g.fill()
    if (line) {
      g.strokeStyle = stroke
      g.lineWidth = line
      g.stroke()
    }
  }
  function shadow(n = 0) {
    g.shadowColor = '#12356646'
    g.shadowBlur = n * dpr
    g.shadowOffsetY = n * 0.34 * dpr
  }
  function label(txt: string, x: number, y: number, sz: number, style: string, color: string, halo = true) {
    g.font = `${style} ${sz}px "DM Sans Variable", sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    if (halo) {
      g.lineWidth = 3.5
      g.strokeStyle = '#ffffffdf'
      g.strokeText(txt, x, y)
    }
    g.fillStyle = color
    g.fillText(txt, x, y)
  }
  function drawLayer() {
    const s = get(),
      event = festival(s),
      passenger = journey(s),
      net = network(s),
      few = s.planes.length < 9,
      small = w < 720
    g.fillStyle = '#8ccde4'
    g.fillRect(0, 0, w, h)
    ready = paintAtlas(g, w, h, X * 360, unmerc(Y), z)
    if (ready) canvas.dataset.ready = '1'
    if (z < h * 1.26) {
      const top = h / 2 + (-0.5 - Y) * z,
        foot = top + z
      const ink = '#103961',
        sky = g.createLinearGradient(0, top, 0, foot)
      sky.addColorStop(0, ink)
      sky.addColorStop(0.26, '#1775aa00')
      sky.addColorStop(0.74, '#1775aa00')
      sky.addColorStop(1, ink)
      g.fillStyle = sky
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 180; i++) {
        const x = (i * 739.44) % w,
          y = (i * 471.54) % h
        const edge = Math.min(y - top, foot - y)
        if (edge < z * 0.13) {
          g.fillStyle = i % 4 ? '#d0ecff52' : '#f8ffffac'
          g.fillRect(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2)
        }
      }
    }
    hits = []
    arcs = []
    if (mode === 3 && !draft) {
      const dark = g.createLinearGradient(0, 0, w, h)
      dark.addColorStop(0, '#0a214390')
      dark.addColorStop(1, '#062355bb')
      g.fillStyle = dark
      g.fillRect(0, 0, w, h)
    }
    if (z > 10500) {
      for (const [t, lon, lat, angle] of [
        ['P A C I F I C   O C E A N', -124.2, 34.3, 0.17],
        ['N E V A D A', -116.6, 38.7, 0],
        ['C A L I F O R N I A', -118.98, 36.48, 0.78],
        ['A R I Z O N A', -112, 34.6, 0],
        ['O R E G O N', -120.6, 43.8, 0],
        ['U T A H', -111.6, 39, 0],
        ['I D A H O', -114.1, 44, 0],
      ] as const) {
        if (small && t[0] === 'P' && w / 2 + wrap(lon / 360 - X) * z < 60) continue
        g.save()
        g.translate(w / 2 + wrap(lon / 360 - X) * z, h / 2 + (merc(lat) - Y) * z)
        g.rotate(angle)
        label(t, 0, 0, small ? 10 : 13, '800', t[0] === 'P' ? '#225c8988' : '#685c4282', false)
        g.restore()
      }
    }
    if (draft) {
      hits = draft.draw(g, w, h, z, xy)
      dirty = false
      return
    }
    const focus = s.planes.find((p) => p.id === selected)
    const sorted = s.planes.filter((p) => p.a).sort((a, b) => Number(a === focus) - Number(b === focus))
    for (const p of sorted) {
      const A = xy(p.a),
        B = xy(p.b),
        dx = wrap((B.x - A.x) / z) * z,
        dy = B.y - A.y
      const k = (dy >= 0 ? 1 : -1) * 0.19,
        ox = -dy * k,
        oy = dx * k,
        q = stats(s, p)
      for (const shift of [0, z, -z]) {
        const x = A.x + shift,
          y = A.y
        if (
          Math.min(x, x + dx) + Math.min(0, ox) > w + 36 ||
          Math.max(x, x + dx) + Math.max(0, ox) < -36 ||
          Math.min(y, y + dy) + Math.min(0, oy) > h + 36 ||
          Math.max(y, y + dy) + Math.max(0, oy) < -36
        )
          continue
        const arc = { x, y, dx, dy, ox, oy, p, air: q.air, duration: q.duration }
        arcs.push(arc)
        const heavy = p === focus || few,
          weight = heavy ? (small ? 3.5 : 4.5) : s.planes.length < 45 ? 2 : 1.3
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + dx / 2 + 2 * ox, y + dy / 2 + 2 * oy, x + dx, y + dy)
        g.lineCap = 'round'
        g.globalAlpha = heavy ? 1 : s.planes.length > 85 ? (z < 1000 ? 0.19 : 0.36) : 0.64
        g.strokeStyle = '#ffffffbf'
        g.lineWidth = weight + 2
        g.stroke()
        g.strokeStyle =
          mode === 2 ? (q.net < 0 ? '#e14435' : q.rate > 6000 ? '#008363' : '#df9510') : (p.paint ?? s.color)
        g.lineWidth = weight
        g.stroke()
        if (passenger?.planeId === p.id) {
          g.globalAlpha = 1
          g.setLineDash([6, 10])
          g.lineWidth = 4
          g.strokeStyle = cast[passenger.index].bag
          g.stroke()
          g.setLineDash([])
        }
        g.globalAlpha = 1
      }
    }
    // Markers have priority over secondary places and labels, with their own hit boxes.
    const ordered = cities.slice().sort((a, b) => {
      const score = (code: string) =>
        (focus?.a === code || focus?.b === code ? 1e6 : 0) +
        (net.use[code] || 0) * 1000 +
        (s.hubs[code] || 0) * 100 +
        city[code].size
      return score(b.code) - score(a.code)
    })
    const occupied: Hit[] = small
      ? [
          { x: w / 2, y: 33, w: w / 2, h: 33 },
          ...(s.guide === 'welcome' ? [] : [{ x: w / 2, y: 94, w: w / 2, h: 31 }]),
          { x: w - 27, y: h * 0.44, w: 27, h: h * 0.15 },
        ]
      : []
    function overlaps(x: number, y: number, a: number, b: number) {
      return occupied.some((l) => Math.abs(x - l.x) < l.w + a && Math.abs(y - l.y) < l.h + b)
    }
    for (const A of ordered) {
      const code = A.code,
        { x, y } = xy(code)
      if (x < 0 || x > w || y < 0 || y > h) continue
      const hub = s.hubs[code] || 0,
        active = !!net.use[code] || hub > 0,
        relevant = focus?.a === code || focus?.b === code,
        major = active && (few || relevant || hub >= 2 || z > 22000)
      if (
        !active &&
        ((small && x > w - 60 && y > h * 0.25 && y < h * 0.56) ||
          z < 2000 ||
          (z < 7000 && A.size < 4) ||
          (z < 18000 && A.size < 2) ||
          (z < 30000 && A.size < 2 && small))
      )
        continue
      if ((!relevant || z < 1800) && overlaps(x, y, active ? 7 : 20, active ? 8 : 23)) continue
      const tiny = z < 1200 && s.planes.length >= 9,
        dark = mode === 3,
        rad = major ? (hub ? (tiny ? 9 : 14) : tiny ? 6 : 10) : active ? (tiny ? 3.5 : 6) : 5
      if (active && major) {
        shadow(9)
        round(x, y, rad, s.color, 3.3)
        shadow()
        if (hub) {
          g.save()
          g.translate(x, y)
          if (tiny) g.scale(0.65, 0.65)
          g.fillStyle = '#ffda51'
          g.fill(star)
          g.restore()
        } else round(x, y, 3.6, 'white')
      } else if (active) {
        round(x, y, rad, s.color, 2)
      } else {
        shadow(3)
        round(x, y, rad + 1, '#fff', 1.5, '#657889')
        shadow()
        round(x, y, rad * 0.54, '#637486')
      }
      if (mode === 1) {
        round(x, y, 6 + A.tour + A.biz, '#f46b214d', 1.5, '#ea6c13')
      }
      hits.push({ x, y, w: 16, h: 16, code })
      occupied.push({ x, y, w: rad + 5, h: rad + 5 })
      const short = active && !few && (!relevant || z < 5500),
        txt = short ? code : A.name
      if ((!major && active && z < 6000) || (tiny && z < 700 && !relevant)) continue
      const fs = major ? (small ? 14 : 17) : small ? 12 : 14
      g.font = `${major ? 800 : 700} ${fs}px "DM Sans Variable", sans-serif`
      const ww = g.measureText(txt).width / 2 + (major ? 12 : 3),
        hh = major ? fs / 2 + 7 : 9
      const dir = code === 'SFO' ? -1 : 1,
        places = [
          [dir * (ww + rad + 9), 0],
          [0, -rad - hh - 7],
          [0, rad + hh + 6],
          [-dir * (ww + rad + 8), 0],
        ]
      if (code === 'SFO' && small) places.unshift(y > 205 ? [0, -rad - hh - 7] : [ww + rad + 9, 0])
      if (code === 'LAX' && small)
        places.unshift(h < 630 || s.guide === 'welcome' ? [-ww - rad - 8, 0] : [0, rad + hh + 7])
      if (code === 'SAN') places.unshift([0, 22])
      for (const [ax, ay] of places) {
        const xx = x + ax,
          yy = y + ay
        if (
          xx < ww + 4 ||
          xx > w - ww - 4 ||
          yy < hh + 4 ||
          yy > h - hh - 4 ||
          overlaps(xx, yy, ww, hh) ||
          controls.some((r) => Math.abs(xx - r.x) < r.w + ww && Math.abs(yy - r.y) < r.h + hh)
        )
          continue
        if (major) {
          shadow(7)
          g.fillStyle = '#fff'
          g.beginPath()
          g.roundRect(xx - ww, yy - hh, ww * 2, hh * 2, 10)
          g.fill()
          shadow()
        }
        label(
          txt,
          xx,
          yy + 0.5,
          fs,
          major ? '800' : '700',
          major ? '#123263' : dark ? '#fff' : '#354e65',
          !major && !dark,
        )
        occupied.push({ x: xx, y: yy, w: ww + 3, h: hh + 4 })
        hits.push({ x: xx, y: yy, w: ww, h: hh + 3, code })
        break
      }
    }
    if (event) {
      const { x, y } = xy(event.code)
      const flag = { x: x + 13, y: y - 24, w: 27, h: 17, event: true }
      if (x > 0 && x < w && y > 0 && y < h) {
        shadow(7)
        g.beginPath()
        g.roundRect(flag.x - 23, flag.y - 12, 46, 24, 9)
        g.fillStyle = event.color
        g.fill()
        shadow()
        g.lineWidth = 2
        g.strokeStyle = 'white'
        g.stroke()
        label(event.code, flag.x, flag.y + 1, 13, '900', '#fff', false)
        hits.unshift(flag)
      }
    }
    dirty = false
  }
  function render(now: number) {
    frame = requestAnimationFrame(render)
    if (document.hidden || paused) return
    if (tween) {
      const t = clamp((now - tween.t) / 530, 0, 1),
        k = t * t * (3 - 2 * t),
        a = tween
      move(a.x + (a.tx - a.x) * k, a.y + (a.ty - a.y) * k, a.z * (a.tz / a.z) ** k)
      if (t === 1) tween = null
    }
    if (!dirty && ((draft && ready) || now - prev < (reduced ? 240 : 30))) return
    prev = now
    const s = get()
    const passenger = journey(s)
    const tracking = passenger?.planeId
    if (tracking !== lastTracked) {
      lastTracked = tracking
      dirty = true
    }
    if (dirty || !ready) drawLayer()
    c.drawImage(layer, 0, 0, w, h)
    planes = []
    if (draft) return
    const cells = new Set<string>()
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i],
        p = a.p,
        t = p.sec < a.air ? p.sec / a.air : 1,
        u = p.back ? 1 - t : t,
        { x, y } = pos(a, u),
        key = Math.floor(x / 40) + '/' + Math.floor(y / 40),
        sel = p.id === selected || p.id === tracking
      if (
        (!sel &&
          s.planes.length > 8 &&
          hits.some(
            (o) =>
              Math.abs(x - o.x) < (o.w === 16 ? 10 : o.w + 6) &&
              Math.abs(y - o.y) < (o.w === 16 ? 10 : o.h + 6),
          )) ||
        x < -40 ||
        x > w + 40 ||
        y < -40 ||
        y > h + 40 ||
        (cells.has(key) && p.id !== tracking)
      )
        continue
      cells.add(key)
      const angle =
        Math.atan2(a.dy + 4 * a.oy * (1 - 2 * u), a.dx + 4 * a.ox * (1 - 2 * u)) + pi / 2 + (p.back ? pi : 0)
      if (t === 1 && (s.planes.length < 7 || (sel && z > 1500))) {
        c.beginPath()
        c.arc(
          x,
          y,
          s.hubs[p.back ? p.a : p.b] ? 20 : 16,
          -Math.PI / 2,
          (Math.PI * 2 * (p.sec - a.air)) / (a.duration - a.air) - Math.PI / 2,
        )
        c.lineWidth = 3
        c.strokeStyle = '#ffb615'
        c.stroke()
      }
      const scale =
        (s.planes.length < 6 || (sel && z > 1800)
          ? w < 720
            ? 0.82
            : 1.05
          : s.planes.length < 30
            ? 0.56
            : 0.36) *
        (0.5 + 0.5 * clamp(Math.min(t, 1 - t) * 7, 0, 1))
      if (t === 1) continue
      planes.push({ x, y, w: Math.max(14, 24 * scale), h: Math.max(14, 24 * scale), id: p.id })
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(scale, scale)
      const piston = p.m === 8 || p.m === 9 || p.m === 10
      if (scale > 0.65 && !piston) {
        const trail = c.createLinearGradient(0, 7, 0, 80)
        trail.addColorStop(0, '#ffffffee')
        trail.addColorStop(1, '#ffffff00')
        c.fillStyle = trail
        c.fillRect(-13, 6, 3, 74)
        c.fillRect(10, 6, 3, 74)
      }
      c.lineJoin = 'round'
      c.fillStyle = 'white'
      c.shadowColor = '#0e335cbf'
      c.shadowBlur = 6 * dpr
      c.shadowOffsetY = 4 * dpr
      c.shadowOffsetX = 1 * dpr
      c.fill(piston ? single : jet)
      c.shadowColor = 'transparent'
      c.strokeStyle = '#193c72'
      c.lineWidth = 1.6
      c.stroke(piston ? single : jet)
      c.fillStyle = p.paint ?? s.color
      if (piston) {
        c.fill(trim)
        c.fillRect(-1.5, -20, 3, 3)
        c.fillStyle = '#193c72'
        c.fillRect(-9, -19, 18, 1.7)
        c.fillRect(-3, -12, 6, 3)
        c.fillRect(-2, -4, 4, 4)
        c.restore()
        continue
      }
      c.fill(
        new Path2D(
          'M-3 12 L3 12 L3 17 L10 22 L10 25 L0 22 L-10 25 L-10 22 L-3 17Z M-23 6 L-19 3 L-19 9 L-23 10 Z M23 6 L19 3 L19 9 L23 10Z',
        ),
      )
      c.fillStyle = '#142e50'
      c.fillRect(-2.5, -20, 5, 2.5)
      if (scale > 0.5) {
        c.fillStyle = '#b4d4f2'
        c.fill(new Path2D('M0 -16L3 -16L3 13L0 20ZM-22 7L-4 2V4L-22 9ZM22 7L4 2V4L22 9Z'))
        for (const side of [-1, 1]) {
          c.fillStyle = p.paint ?? s.color
          c.beginPath()
          c.roundRect(side * 11 - 2.3, -6, 4.6, 10, 1.7)
          c.fill()
          c.fillStyle = '#102f57'
          c.fillRect(side * 11 - 2, -5, 4, 1.5)
          for (let i = -14; i < 9; i += 3) c.fillRect(side * 2.6 - 0.4, i, 0.9, 1.5)
        }
      }
      c.restore()
    }
    if (s.links) {
      for (const code in s.hubs) {
        const n = connecting(s, code)
        if (!n) continue
        const { x, y } = xy(code)
        if (x < 0 || x > w || y < 0 || y > h) continue
        c.beginPath()
        c.arc(x, y, z < 1800 ? 11 : 19, 0, 2 * pi)
        c.strokeStyle = '#05ae9c'
        c.lineWidth = 3
        c.stroke()
      }
    }
    if (passenger && !passenger.paused) {
      const marker = passenger.aboard
        ? planes.find((h) => h.id === passenger.planeId)
        : xy(passenger.path[passenger.leg])
      if (marker) {
        const x = marker.x - 18,
          y = marker.y - 18
        c.save()
        c.translate(x, y)
        c.rotate(-0.26)
        c.beginPath()
        if (!passenger.index) {
          c.roundRect(-2, -15, 5, 10, 2)
          c.ellipse(0, -4, 6, 6, 0, 0, 2 * pi)
          c.ellipse(0, 6, 8, 8, 0, 0, 2 * pi)
        } else {
          c.roundRect(-4, -12, 8, 7, 2)
          c.roundRect(-9, -8, 18, 18, 4)
        }
        c.strokeStyle = 'white'
        c.lineWidth = 3
        c.stroke()
        c.fillStyle = cast[passenger.index].bag
        c.fill()
        c.fillStyle = '#fff4b0'
        c.fillRect(2, -8, 2, 18)
        c.restore()
      }
    }
    if (mode !== 3 && z > 4200) {
      const drift = reduced ? 0 : Math.sin(now / 37000) * 0.03
      ;[
        [0.05, 0.39, 0.22],
        [0.92, 0.21, 0.22],
        [0.77, 0.85, 0.21],
        [0.13, 0.74, 0.12],
        [0.65, 0.04, 0.14],
        [0.96, 0.67, 0.12],
        [0.24, 0.17, 0.12],
      ].forEach(([x, y, f], i) => {
        const im = cloud[i % 3]
        if (!im.naturalWidth) return
        const r = Math.max(w, 700) * f * (w < 720 ? 0.69 : 1)
        c.globalAlpha = 0.68
        c.drawImage(im, w * (x + drift) - r / 2, h * y - r / 4, r, r / 2)
      })
      c.globalAlpha = 1
    }
  }
  let drag = false,
    px = 0,
    py = 0,
    d = 0
  const pointers = new Map<number, PointerEvent>()
  function gesture() {
    const [a, b] = [...pointers.values()]
    return b
      ? [
          (a.clientX + b.clientX) / 2,
          (a.clientY + b.clientY) / 2,
          Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        ]
      : [a.clientX, a.clientY, 0]
  }
  canvas.onpointerdown = (e) => {
    tween = null
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    drag = pointers.size > 1
    ;[px, py, d] = gesture()
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    const [x, y, r] = gesture()
    if (!drag && Math.hypot(x - px, y - py) < 5) return
    drag = true
    const k = clamp(d ? (z * r) / d : z, w, maxScale())
    move(X + (px - w / 2) / z - (x - w / 2) / k, Y + (py - h / 2) / z - (y - h / 2) / k, k)
    px = x
    py = y
    d = r
  }
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    drag = true
    if (pointers.size) [px, py, d] = gesture()
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (pointers.size) [px, py, d] = gesture()
  }
  // Opening a sheet on pointerup lets a subsequent synthesized touch click
  // land on its backdrop, closing it again. Consume the completed click instead.
  canvas.onclick = (e) => {
    if (drag) return
    const x = e.clientX,
      y = e.clientY
    if (draft) {
      let closest = Infinity,
        code = ''
      for (const p of hits) {
        const dx = x - p.x,
          dy = y - p.y
        if (!p.code || Math.abs(dx) > p.w || Math.abs(dy) > p.h) continue
        const d = dx * dx + dy * dy
        if (d < closest) {
          closest = d
          code = p.code
        }
      }
      if (code) draft.tap(code)
      return
    }
    let hit = [...planes, ...hits].find((p) => Math.abs(x - p.x) < p.w && Math.abs(y - p.y) < p.h)
    if (!hit) {
      for (const a of arcs) {
        let n = Math.min(250, Math.ceil(Math.hypot(a.dx, a.dy) / 14))
        for (let i = 0; i <= n; i++) {
          const t = pos(a, i / n)
          if (Math.hypot(x - t.x, y - t.y) < 12) {
            hit = { x, y, w: 0, h: 0, id: a.p.id }
            break
          }
        }
        if (hit) break
      }
    }
    select(hit)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    tween = null
    const k = clamp(z * Math.exp(-e.deltaY * 0.0018), w, maxScale())
    move(X + (e.clientX - w / 2) * (1 / z - 1 / k), Y + (e.clientY - h / 2) * (1 / z - 1 / k), k)
  }
  const observer = new ResizeObserver(resize)
  resize()
  observer.observe(canvas)
  document.fonts.ready.then(() => (dirty = true))
  frame = requestAnimationFrame(render)
  return {
    plot(overlay: RouteOverlay) {
      restore = { x: X, y: Y, z }
      draft = overlay
      hits = []
      return () => {
        draft = undefined
        hits = []
        if (restore) fly(restore.x, restore.y, restore.z, true)
        restore = undefined
        dirty = true
      }
    },
    frameDraft,
    // A review has a shallower viewport. Frame the selected pair there,
    // then return to the user's pan and zoom when the sheet is lowered.
    previewDraft() {
      const viewport = { x: X, y: Y, z, w, h }
      frameDraft(true)
      return () => {
        if (!draft) return
        if (viewport.w === w && viewport.h === h) fly(viewport.x, viewport.y, viewport.z, true)
        else frameDraft(true)
      }
    },
    revealDraft() {
      if (!draft) return
      const { codes, top, bottom, right } = draft.frame()
      if (codes.length !== 2) return
      const points = codes.map(xy)
      if (
        points.some(({ x, y }) => x < 20 || x > w - right - 20 || y < top + 20 || y > h - bottom - 20) ||
        Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) < 45
      )
        frameDraft()
    },
    pause: (value: boolean) => {
      paused = value
    },
    fit,
    zoom: (n: number) => {
      if (!draft) return fly(X, Y, z * n)
      const { right, top, bottom } = draft.frame()
      const k = clamp(z * n, w, maxScale()),
        delta = (1 / z - 1 / k) / 2
      fly(X - right * delta, Y + (top - bottom) * delta, k)
    },
    highlight: (id: number) => {
      if (id !== selected) {
        selected = id
        dirty = true
      }
    },
    layer: (n: number) => {
      mode = n
      dirty = true
    },
    reserveLabels: (bounds: Hit[]) => {
      controls = bounds
      dirty = true
    },
    refresh: () => {
      dirty = true
    },
    destroy: () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    },
  }
}
