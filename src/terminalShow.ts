import { stats, type Game } from './engine'
import { turnaround } from './ground'
import { city } from './cities'
import type { Go } from './ui'
import { level } from './port'
import { cast, journey, complexion } from './stories'
import { travelerLook } from './traveler'
import { festival } from './festivals'
import { connecting } from './links'
import { brushes, ink, midnight, white, gold, coral, sea, cycle, clamp, type Campus } from './terminalArt'
import { actors } from './terminalActors'

const campusKeys = ['cargo', 'museum', 'hangar', 'academy', 'lab', 'ops', 'hotel', 'tower']
const keys = [...campusKeys, 'deck', 'intl', 'bags', 'cafe', 'gift', 'vip']
// Signed time relative to this airport's next departure. At sec=0 a leg is
// airborne; turnaround belongs to its inbound leg, not the return flight.
export function movements(s: Game, code = 'SFO') {
  return s.planes
    .filter((p) => p.a && p.b && (p.a === code || p.b === code))
    .map((p) => {
      const { air, turn, duration, pax, tons, net } = stats(s, p)
      const inbound = (p.back ? p.a : p.b) === code,
        dest = p.a === code ? p.b : p.a
      const dep = net > 0 ? (inbound ? 1 : 2) * duration - p.sec : Infinity
      return { p, dep, eta: dep - turn, air, pax, tons, turn, net, dest, inbound }
    })
    .sort((a, b) => a.dep - b.dep || a.p.id - b.p.id)
}

type Target = { x: number; y: number; w: number; h: number; open: () => void; priority: number }
export function animateTerminal(canvas: HTMLCanvasElement, s: Game, go: Go, code = 'SFO', active = true) {
  const c = canvas.getContext('2d', { alpha: false })!,
    b = brushes(c),
    { plane, bag, truck, person, cab } = actors(c, b)
  const { place, end, rect, dot, path, line, shadow, box, text, cloud } = b
  const bg = document.createElement('canvas'),
    ground = bg.getContext('2d', { alpha: false })!
  const people = Array.from({ length: 16 }, (_, i) => travelerLook(i))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const targets: Target[] = []
  const interactive = active && code === 'SFO'
  function hit(x: number, y: number, w: number, h: number, open: () => void, priority = 1) {
    if (interactive) targets.push({ x, y, w, h, open, priority })
  }
  const build = (key: string) => () => go('build', { code: key }),
    links = () => go('links', { code: 'SFO' }),
    crew = () => go('crew'),
    stories = () => go('stories')
  let scale = 1,
    left = 0,
    top = 0,
    w = 390,
    h = 750,
    cache = '',
    last = -Infinity
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    // The CSS reserves a strip for the sheet. Frame the subject in the
    // exposed space while the same canvas continues painting beneath it.
    const style = getComputedStyle(canvas.parentElement!),
      openWidth = width - parseFloat(style.paddingRight),
      openHeight = height - parseFloat(style.paddingBottom),
      sceneHeight = code === 'SFO' ? 740 : 515
    scale = Math.min(openWidth / 390, height / sceneHeight)
    // Keep the dollhouse readable on wide screens and in landscape. Extend
    // its halls and the runway beyond the feature gates on both sides.
    w = width / scale
    h = height / scale
    left = (390 - openWidth / scale) / 2
    top = -(h - sceneHeight) * 0.58
    if (openHeight < height) {
      const center = code === 'SFO' ? 248 : 212
      top = Math.max(14, center - openHeight / (2 * scale))
    }
    const ratio = Math.min(devicePixelRatio || 1, 2.5, 1750 / width, 2150 / height)
    canvas.width = bg.width = Math.ceil(width * ratio)
    canvas.height = bg.height = Math.ceil(height * ratio)
    c.setTransform(
      canvas.width / w,
      0,
      0,
      canvas.height / h,
      (-left * canvas.width) / w,
      (-top * canvas.height) / h,
    )
    ground.setTransform(c.getTransform())
    c.lineJoin = c.lineCap = ground.lineJoin = ground.lineCap = 'round'
    cache = ''
    last = -Infinity
  }
  function pointer(e: MouseEvent) {
    const bounds = canvas.getBoundingClientRect(),
      x = left + (e.clientX - bounds.left) / scale,
      y = top + (e.clientY - bounds.top) / scale
    let best = Infinity,
      choice: Target | undefined
    for (const a of targets) {
      const dx = Math.abs(x - a.x),
        dy = Math.abs(y - a.y)
      if (dx > Math.max(18, a.w / 2) || dy > Math.max(18, a.h / 2)) continue
      const d = Math.hypot(dx, dy) - a.priority * 1000
      if (d < best) {
        choice = a
        best = d
      }
    }
    choice?.open()
  }
  function restoreBackdrop() {
    c.save()
    c.resetTransform()
    c.drawImage(bg, 0, 0)
    end()
  }
  function outstation() {
    if (!cache) {
      brushes(ground).outstation(left, w, top, h, code, city[code]?.name ?? code)
      cache = code
    }
    restoreBackdrop()
    const t = reduced.matches ? 1 : s.t,
      roster = movements(s, code),
      flights = roster.filter((f) => f.net > 0)
    cloud(left + cycle(t * 3 + 30, w + 140) - 70, 72, 0.6)
    for (const [i, { p, eta, dep }] of flights
      .filter((f) => f.inbound && f.eta < 5)
      .slice(0, 2)
      .entries()) {
      const u = clamp(1 - eta / 5),
        x = 120 + i * 158 - (1 - u) * 180 + 25 * clamp(1 - dep / 2),
        y = 229 - (1 - u) * 83
      if (eta <= 0) shadow(x, y, 56, 4)
      plane(x, y, 0.59, p.m, p.paint || s.color, p.id, t, (u - 1) * 0.15)
    }
    const leaving = flights.find((f) => !f.inbound && f.p.sec < Math.min(7, f.air * 0.68))
    if (leaving) {
      const { p, air } = leaving,
        u = p.sec / Math.min(7, air * 0.68)
      plane(166 + u * u * 335, 177 - 106 * u, 0.63 - 0.22 * u, p.m, p.paint || s.color, p.id, t, 0.25 * u)
    }
    text('DEPARTURES', 45, 298, 11, gold, 'left')
    if (!roster.length) text('No scheduled flights', 45, 315, 11, white, 'left')
    roster.slice(0, 3).forEach(({ p, dest, dep, eta }, i) => {
      const y = 316 + i * 16
      rect(44, y - 11, 164, 14, '#2a455d')
      text(`AM ${p.id}`, 49, y, 10, white, 'left')
      text(dest, 124, y, 11, gold)
      text(
        !Number.isFinite(dep) ? 'Paused' : dep < 2 ? 'Taxi' : eta < 0 ? 'At gate' : `${Math.ceil(dep)}s`,
        202,
        y,
        10,
        '#b9eee3',
        'right',
      )
    })
  }
  function paint() {
    if (code !== 'SFO') return outstation()
    const l: Campus = { hub: s.hubs.SFO || 1, wing: s.port?.wing ?? 0 },
      roster = movements(s),
      flights = roster.filter((f) => f.net > 0),
      story = journey(s),
      cross = connecting(s, 'SFO'),
      event = festival(s)
    const t = reduced.matches ? 1 : s.t,
      active = flights.filter((f) => f.pax),
      pax = active.reduce((a, f) => a + f.pax, 0),
      crowd = Math.min(10, Math.ceil(Math.sqrt(pax / 3.5)))
    for (const key of keys) l[key] = level(s, key)
    const version = Object.values(l).join(',')
    if (cache !== version) {
      brushes(ground).scenery(l, left, w, top, h)
      cache = version
    }
    restoreBackdrop()
    targets.length = 0
    function traveler(
      x: number,
      y: number,
      k: number,
      i: number,
      walk = false,
      luggage = false,
      id?: number,
    ) {
      const who = cycle(i, 16)
      person(x, y, k, who, people[who], t, walk, false, luggage)
      hit(
        x,
        y - 24 * Math.abs(k),
        30 * Math.abs(k),
        51 * Math.abs(k),
        () => go('traveler', { id: who, m: id, code: 'SFO' }),
        3,
      )
    }
    function worker(x: number, y: number, k: number, i = 0, walk = false) {
      person(x, y, k, i, { ...people[i], color: i % 2 ? coral : '#1762ee' }, t, walk, true)
      hit(x, y - 25 * Math.abs(k), 29, 50 * Math.abs(k), crew, 3)
    }
    function plaque(
      x: number,
      y: number,
      width: number,
      title: string,
      tone = midnight,
      light = white,
      size = 10,
    ) {
      box(x - width / 2, y - 10, width, 19, tone, 5)
      text(title, x, y + 3, size, light, 'center', width - 6)
    }
    function badge(x: number, y: number, s: string) {
      dot(x, y, 10, white)
      dot(x, y, 8, '#1762ee')
      text(s, x, y + 4, 14, white)
    }
    // Bay, sailboat, wingbeats, windsock and the occasional balloon
    cloud(left + cycle(t * 4 + 38, w + 170) - 85, 54, 0.72)
    cloud(left + cycle(t * 2 + 284, w + 170) - 85, 26, 0.5)
    place((campusKeys.some((key) => l[key]) ? -215 : 78) + cycle(t * 6, 162), 150)
    path('M-13-4H14L8 0H-10Z', '#416888')
    path('M-10-6H0V-24Z', white)
    path('M2-6H10L2-22Z', coral)
    line(-5, 1, -27, 1, white)
    end()
    for (let i = 0; i < 3; i++) {
      place(left + cycle(t * 12 + 187 + i * 19, w), 70 + 9 * i + 5 * Math.cos(t + i))
      const a = 4 * Math.cos(t * 5 + i)
      path(`M-6 ${a}Q-3-3 0 2Q3-3 6 ${a}`, white, 2)
      end()
    }
    const balloon = cycle(t + 60, 139)
    if (balloon < 24) {
      const x = left - 20 + ((w + 40) * balloon) / 24
      place(x, 76 + 8 * Math.cos(t))
      line(-12, 2, 0, 25, ink)
      line(12, 2, 0, 25, ink)
      box(-4, 20, 8, 6, '#9d6037')
      dot(0, 0, 15, coral, 16)
      dot(0, 0, 9, white, 16)
      dot(0, 0, 4, gold, 16)
      end()
      hit(x, 76, 35, 44, stories)
    }
    dot(38, 52, 2, cycle(t, 1) > 0.45 ? coral : white)
    hit(37, 89, 45, 100, () => go('airport', { code: 'SFO' }), 0)
    if (!l.tower) {
      line(368, 152, 368, 111, ink, 2)
      place(368, 112)
      c.rotate(Math.sin(5 * t) * 0.12)
      path('M0-6L-33-1V3L0 6Z', white)
      for (let i = 0; i < 3; i++) rect(-7 - i * 11, -5 + i, 6, 10 - i * 2, coral)
      end()
    }
    for (let i = 0; i < 8; i++) {
      const key = campusKeys[i]
      if (l[key]) hit(39 + i * 46, 150, 44, i === 7 ? 142 : 65, build(key))
    }
    if (l.museum) text(String(Object.keys(s.port!.archive).length), 85, 167, 11, gold)
    // Long apron; side gates use real movement data too. Pairs stay in
    // their own stands while the gate closest to departure is in focus.
    const service = flights.filter((f) => f.eta < 6 && f.inbound)
    const gate =
      service.find((f) => f.p.id === story?.planeId && (story.aboard || story.takeoff <= f.turn)) ||
      service.find((f) => f.pax) ||
      active[0] ||
      flights[0]
    if (gate && service.includes(gate)) service.unshift(...service.splice(service.indexOf(gate), 1))
    const runway = flights.filter((f) => !f.inbound && f.p.sec < Math.min(7, f.air * 0.68))
    const openPlane = (id: number) => () => go('plane', { id })
    for (let i = 0; i < Math.max(1, Math.floor((w - 390) / 340) + 1); i++)
      for (const dir of [-1, 1]) {
        const x = 195 + dir * (364 + 340 * i)
        if (x < left - 145 || x > left + w + 145) continue
        const q = service[2 * i + (dir > 0 ? 4 : 3)]
        if (q && q.eta < 0) {
          shadow(x, 245, 105, 9)
          plane(x, 245, 1, q.p.m, q.p.paint || s.color, q.p.id, t, 0)
          hit(x, 223, 200, 62, openPlane(q.p.id))
        } else {
          line(x - 102, 240, x + 102, 240, gold, 3)
          box(x - 42, 138, 84, 33, '#bdcbd5')
          rect(x - 40, 146, 80, 25, midnight)
          text('S F O', x, 161, 14, white)
        }
        truck(x + Math.sin(t * 0.5) * 70, 260, -0.85, 2, t)
      }
    for (const [i, q] of service.slice(1, 3).entries()) {
      const u = clamp(1 - q.eta / 6),
        x = 65 + i * 252 - 145 * (1 - u),
        y = 193 - 69 * (1 - u)
      if (u === 1) shadow(x, y, 55)
      plane(x, y, 0.46, q.p.m, q.p.paint || s.color, q.p.id, t, (1 - u) * -0.19)
      hit(x, y - 12, 90, 42, openPlane(q.p.id), 2)
    }
    function storyMark(x: number, y: number) {
      if (!story) return
      const st = cast[story.index]
      const a = Math.max(55, Math.min(335, x))
      plaque(a, y, 86, st.name, ink, gold, 12)
      bag(a - 42, y + 8, st.bag, 0.68, story.index)
      hit(a, y, 103, 26, stories, 5)
    }
    if (!service.length && !runway.length) {
      // Between turns, show the actual flight above the bay. Don't substitute
      // an invented airline service when the only plane is out of town.
      const away =
        flights.find((f) => f.p.id === story?.planeId && story.aboard) ?? flights.find((f) => f.air > f.p.sec)
      if (away) {
        const d = away.inbound ? -1 : 1,
          u = clamp(away.p.sec / away.air),
          x = 195 + d * (u - 0.5) * 230,
          y = top * 0.72 + 112
        place(x, y, d, 1)
        plane(0, 0, 0.65, away.p.m, away.p.paint || s.color, 0, t, 0.02, true)
        end()
        hit(x, y - 20, 126, 52, openPlane(away.p.id))
        if (story?.planeId === away.p.id && story.aboard) storyMark(x, y + 9)
      }
      if (l.museum) {
        shadow(268, 234, 65, 5)
        plane(266, 234, 0.65, 0, coral, 0, t, 0)
        plaque(268, 248, 107, 'Air museum', midnight, gold)
        hit(268, 225, 127, 64, build('museum'))
      }
      if (flights.length) {
        const x = 81 + Math.sin(t * 0.29) * 20
        truck(x, 251, 1, 2, t)
        worker(158, 251, 0.77, 1)
        line(168, 229, 171, 215 + Math.sin(t * 3) * 4, coral, 3)
        hit(x, 235, 74, 28, crew)
        const q = away ?? flights[0],
          label = away
            ? `${q.inbound ? q.dest : 'SFO'} → ${q.inbound ? 'SFO' : q.dest} · ${Math.ceil(q.air - q.p.sec)}s`
            : `At ${q.dest} · ${Math.ceil(q.air + q.turn - q.p.sec)}s`
        plaque(112, 201, 155, label, midnight, white, 12)
        hit(112, 201, 155, 22, openPlane(q.p.id))
      } else {
        plaque(195, 232, 164, 'Plan a flight  →', ink, gold, 13)
        hit(195, 232, 160, 40, () => go('plan', { code: 'SFO' }))
      }
    }
    const focus = service[0]
    if (focus) {
      const { eta, p } = focus,
        turn = turnaround(s, p),
        progress = clamp(1 - eta / 6),
        push = turn.push.progress,
        x = 187 - (1 - progress) * 324 + 38 * push,
        y = 242 - 84 * (1 - progress),
        k = 0.55 + progress * 0.5
      const fuel = turn.services[2]
      const fueling = fuel.running
      if (eta <= 0) shadow(x, y, 104, 7)
      plane(x, y, k, p.m, p.paint || s.color, p.id, t, -0.23 * (1 - progress))
      hit(x, y - 26, 220 * k, 60 * k, openPlane(p.id), 2)
      if (fueling) {
        path('M90 246Q132 265 179 228', ink, 4)
        path('M90 246Q132 265 179 228', '#6c89a1', 1.5)
        worker(140, 256, 0.46, 1)
        const fuelX = 78 - 165 * (1 - clamp(5 * Math.min(fuel.progress, 1 - fuel.progress)))
        truck(fuelX, 256, -0.95, 1, t)
        hit(fuelX, 242, 72, 32, () => go('gates', { id: p.id }), 3)
      }
      if (eta < 0) {
        plaque(
          x + 26,
          256,
          110,
          `${focus.dest} · ${fueling ? 'Refueling' : turn.phase === 'board' ? 'Boarding' : push ? 'Taxiing' : 'At gate'}`,
        )
        hit(x + 26, 255, 110, 22, () => go('gates', { id: p.id }), 2)
      }
      if (story?.planeId === p.id && story.aboard) storyMark(x, y - 51)
    }
    for (const [i, q] of runway.slice(0, 2).entries()) {
      const u = q.p.sec / Math.min(7, q.air * 0.68),
        x = 225 + u * u * (w * 0.5 + 180),
        y = (focus ? 181 : 242) - u * 144 - i * 26,
        k = (focus || i ? 0.65 : 1.05) - u * 0.45
      if (u < 0.35) shadow(x, focus ? 181 : 242, 96, 6)
      plane(x, y, k, q.p.m, q.p.paint || s.color, q.p.id, t, 0.245 * clamp(u * 3))
      hit(x, y - 21, 200 * k, 70 * k, openPlane(q.p.id), 2)
      if (story?.planeId === q.p.id && story.aboard) storyMark(x, y - 55)
    }
    const carts = Math.min(4, flights.length * 2)
    for (let i = 0; i < carts; i++) {
      const x = left + cycle(t * 51 + ((w + 102) * (i + 0.5)) / carts, w + 102) - 51
      truck(x, 286, 0.79, i % 2 ? 2 : 0, t)
      hit(x, 275, 58, 27, crew, 2)
    }
    if (l.deck) {
      box(1, 280, 100, 9, midnight)
      for (let i = 0; i < l.deck + 1; i++) traveler(16 + i * 21, 278, 0.56, i + 5)
      rect(0, 267, 100, 13, '#aeebf391')
      line(0, 266, 102, 266, white, 2)
      hit(50, 270, 100, 35, build('deck'), 4)
    }
    if (l.wing) {
      for (let j = 0; j < l.wing; j++) {
        const a = 378 - j * 21
        line(a, 292, a, 266, ink, 1.6)
        place(a, 268)
        c.rotate(0.1 * Math.sin(t * 4 + j))
        path('M0 0L-18 4L0 10Z', j % 2 ? gold : '#1762ee')
        end()
      }
      hit(345, 277, 80, 32, () => go('build'))
    }
    if (event && (event.code === 'SFO' || flights.some((q) => q.dest === event.code))) {
      plaque(191, 280, 145, event.code + ' · ' + event.title, coral, white, 12)
      hit(191, 280, 145, 24, () => go('festivals'), 4)
    }
    // The split-flap departure board always shows the next actual departure
    // (including turnaround at the far end, if it hasn't returned yet).
    const boardCount = Math.min(3, roster.length),
      height = 23 + Math.max(1, boardCount) * 14
    line(32, 303, 32, 315, ink, 4)
    line(134, 303, 134, 315, ink, 4)
    box(12, 310, 159, height, '#102d46', 6)
    text('DEPARTURES', 22, 324, 11, gold, 'left')
    text('SFO', 161, 324, 11, white, 'right')
    if (!boardCount) text('Open a route  →', 91, 340, 12, white)
    roster.slice(0, 3).forEach((f, i) => {
      const y = 340 + i * 14
      const turn = f.eta < 0 ? turnaround(s, f.p) : undefined
      rect(18, y - 12, 147, 13, '#2a455d')
      text('AM ' + f.p.id, 22, y - 2, 10, white, 'left')
      text(f.dest, 74, y - 2, 11, gold)
      text(
        f.net <= 0
          ? 'Paused'
          : turn?.push.running
            ? 'Taxi'
            : turn?.phase === 'board'
              ? f.pax
                ? 'Boarding'
                : 'Loading'
              : Math.ceil(f.dep) + 's',
        160,
        y - 2,
        11,
        f.net <= 0 ? coral : '#73f9dd',
        'right',
      )
    })
    hit(91, 310 + height / 2, 160, height, () => go(roster.length ? 'routes' : 'market'), 2)
    dot(212, 330, 19, midnight)
    dot(212, 330, 16, white)
    for (let i = 0; i < 12; i++)
      dot(212 + 13 * Math.cos((i * Math.PI) / 6), 330 + 13 * Math.sin((i * Math.PI) / 6), 1, midnight)
    line(212, 330, 206, 324, midnight, 2)
    line(212, 330, 221, 327, midnight, 2)
    line(212, 330, 212 + 13 * Math.sin(t / 10), 330 - 13 * Math.cos(t / 10), coral, 1.6)
    hit(212, 330, 42, 42, () => go('routes'))
    const atGate = gate && gate.eta < 0 && gate.pax ? turnaround(s, gate.p) : undefined
    const boarding = atGate?.phase === 'board'
    const door = boarding ? 4 : 32
    for (let j = 0; j < 2; j++) {
      const a = j ? 368 - door : 302
      box(a, 337, door, 67, '#7bc2d5')
      line(a, 398, a + door, 358, '#ffffec66', 4)
    }
    if (gate) plaque(335, 350, 60, gate.dest, midnight, white, 13)
    hit(333, 357, 101, 97, l.intl ? build('intl') : gate ? openPlane(gate.p.id) : () => go('market'))
    worker(274, 402, -0.85)
    box(249, 384, 48, 19, '#2361a7')
    box(247, 379, 52, 7, white)
    text('SFO', 273, 398, 12, white)
    if (s.desks?.SFO?.gate) plaque(259, 326, 43, 'VIP', gold, ink, 11)
    if (s.port?.team.length) {
      plaque(261, 326, 45, `★ ${s.port.team.length}`, gold, ink, 12)
      hit(261, 326, 45, 27, crew, 4)
    }
    // Queue to the focused plane, coalescing on approach, dispersing at
    // boarding. Only passengers on real passenger routes appear here.
    if (gate?.pax && gate.eta < 13) {
      const count = Math.min(8, 2 + Math.floor(Math.sqrt(gate.pax / 14)))
      for (let i = count - 1; i >= 0; i--) {
        const join = clamp(1 - (gate.eta + 1.25 * i) / 12),
          portion = atGate
            ? (atGate.boarded + (boarding ? atGate.group * atGate.progress : 0)) / gate.pax
            : 0,
          leave = clamp(portion * count - i)
        if (leave >= 1 || join === 0) continue
        const x = (284 - i * 36) * join - 30 * (1 - join) + leave * (62 + 36 * i)
        traveler(x, 423 - 15 * leave, 0.89, i, join < 1 || leave > 0, i % 2 === 0, gate.p.id)
      }
    }
    if (cross) {
      plaque(62, 419, 104, `↗ ${cross} connecting`, '#007a79', white, 11)
      hit(62, 419, 110, 24, links, 4)
    }
    if (story && !story.aboard && story.path[story.leg] === 'SFO') {
      const i = story.index,
        move = clamp(1 - story.takeoff / 5),
        x = 161 + 168 * move
      person(x, 430, 1, i + 1, { ...cast[i], ...complexion(i) }, t, move > 0, false, true, i)
      storyMark(Math.max(220, x), 365)
      hit(x - 9, 401, 63, 58, stories, 5)
    }
    // Shop floor. Loose through traffic mixes with people who actually
    // slow down to order, leave with coffee, or linger in front of a display.
    const shops = ['cafe', 'gift', 'vip']
    for (let i = 0; i < 3; i++) {
      const key = shops[i],
        v = l[key],
        center = 65 + 130 * i
      hit(center, 500, 116, 95, build(key))
      if (v) {
        if (i === 2) {
          if (pax) traveler(center - 13, 536, -0.85, 15)
        } else {
          worker(center, 527, 0.8, i + 1)
          box(center - 12, 509, 24, 26, i === 1 ? '#e43f51' : '#ac5d31')
          rect(center - 14, 509, 28, 6, '#fff6dc')
          for (let j = 0; j < v; j++) dot(center + (j - (v - 1) * 0.5) * 9, 526, 3, gold)
        }
        if (!i) {
          for (let j = 0; j < 2; j++)
            line(30 + j * 8, 501, 31 + j * 8 + 2 * Math.sin(5 * t), 491 + Math.cos(t * 3), '#fff9', 2)
        }
      } else badge(center + 35, 464, '+')
    }
    for (let i = 0; i < crowd; i++) {
      const u = cycle(t + (i * 23) / crowd, 23),
        shop = i % 3,
        x = 65 + shop * 130,
        wait = l[shops[shop]] && u > 9 && u < 14,
        dir = i % 2 && l[shops[shop]] ? -1 : 1
      const pos = l[shops[shop]]
        ? x + dir * (u < 9 ? u - 9 : u > 14 ? u - 14 : 0) * 49
        : 195 + (dir * (u - 11.5) * (w + 94)) / 23
      if (pos < left - 45 || pos > left + w + 45) continue
      const k = dir * (0.86 + (i % 3) * 0.06),
        y = wait ? 549 : 555 + (i % 2) * 11
      traveler(pos, y, k, 8 + i, !wait, !wait && i % 3 !== 0, active[i % active.length]?.p.id)
      if (shop === 0 && l.cafe && u >= 14) {
        box(pos + 12 * dir, y - 21, 9, 10, sea)
        box(pos + 12 * dir, y - 22, 11, 3, white)
      }
      if (u > 9 && u < 13 && !l[shops[shop]]) {
        const by = y - 66,
          idx = cycle(8 + i, 16)
        box(pos - 15, by - 10, 30, 18, white, 8)
        dot(pos + 3, by + 9, 3, white)
        for (let j = -1; j <= 1; j++) dot(pos + j * 6, by - 1 + Math.sin(t * 7 + j), 1.9, '#145fea')
        hit(
          pos,
          by,
          32,
          22,
          () => go('traveler', { id: idx, m: active[i % active.length]?.p.id, code: 'SFO' }),
          4,
        )
      }
    }
    if (!gate || gate.eta >= 13 || w > 490)
      for (let i = 0; i < Math.min(crowd, 5); i++) {
        const x = left + cycle(t * 26 + 143 + (i * (w + 130)) / 4, w + 130) - 65
        if (x > 260 && x < 394) continue
        traveler(x, 427, 0.91, 4 + i, true, i % 2 === 0, active[i % active.length]?.p.id)
      }
    if (cross) {
      const x = left + w + 40 - cycle(46 * t, w + 90)
      traveler(x, 564, -0.97, 14, true, true)
      badge(x, 502, '↗')
      hit(x, 502, 32, 26, links, 5)
    }
    // Baggage belt and arrivals level
    const luggage = Math.min(19, Math.ceil(crowd * 1.85) + Math.min(4, flights.length)),
      belt = l.bags
    box(left, 635, w, 28, midnight)
    for (let i = 0; i <= w / 17 + 1; i++)
      rect(left - 17 + cycle(t * (19 + 6 * belt), 17) + i * 17, 638, 15, 12, '#5e839e', 3)
    for (let i = 0; i < luggage; i++) {
      const x = left - 18 + cycle(t * (19 + belt * 6) + ((w + 36) * (i + 0.5)) / luggage, w + 36)
      if (pax) bag(x, 643, people[i % 16].bag, 1.1)
      else box(x - 9, 624, 19, 18, '#eca53c')
    }
    box(left, 651, w, 9, belt ? gold : '#8094a9')
    if (belt) {
      for (let i = 0; i < belt; i++) {
        const x = 280 + 34 * i
        box(x - 12, 598, 27, 55, '#154c77')
        rect(x - 8, 607, 19, 11, '#56ecca')
        line(x - 10, 631, x + 12, 631, '#ff5858', 2)
      }
    }
    hit(195, 642, w, 58, build('bags'))
    plaque(82, 604, 125, belt ? 'BAGGAGE  ·  ' + belt : 'BAGGAGE CLAIM', gold, ink, 12)
    hit(82, 605, 125, 33, build('bags'))
    if (cross || l.ops) {
      plaque(214, 604, 109, 'TRANSFERS  →', '#006f76', white, 12)
      hit(214, 603, 109, 34, links, 4)
    }
    worker(350, 675, -1.12, 3)
    if (pax && crowd > 2) traveler(82 + Math.sin(t * 0.4) * 63, 676, -1.07, 7, true, true, active[0].p.id)
    if (pax && crowd > 4) traveler(215, 677, 1.1, 6, false, false, active[1]?.p.id)
    // Earned decorations above the lamp rail. Rare stowaway on the belt.
    s.story?.tickets.slice(-10).forEach(({ index }, i) => {
      const x = 18 + i * 14
      path(`M${x} 433h12v16l-6-4-6 4`, cast[index].bag)
    })
    if (cycle(t, 96) < 15) {
      place(390 - cycle(t, 96) * 28, 642)
      dot(0, -6, 11, '#f3a841', 7)
      dot(-7, -15, 7, '#f3a841')
      path('M-14-15V-26L-8-21L-2-26V-15', '#f3a841')
      dot(-10, -16, 1, ink)
      dot(-4, -16, 1, ink)
      path('M8-5Q18-6 15-19', '#f3a841', 4)
      end()
    }
    const cars = Math.min(Math.floor(w / 110), 1 + crowd)
    for (let i = 0; i < cars; i++) {
      const x = left + w + 58 - cycle(65 * t + ((w + 116) * i) / cars, w + 116)
      cab(x, 738, -0.88, [gold, white, coral][i % 3])
      hit(
        x,
        716,
        82,
        38,
        pax ? () => go('traveler', { id: (i + 12) % 16, code: 'SFO' }) : () => go('airport', { code: 'SFO' }),
      )
    }
  }
  let request = 0,
    renderedTime = -1
  function frame(now: number) {
    // Follow the engine rather than rerasterizing an unchanged frame at
    // display refresh speed, especially on high-refresh phones.
    if (!document.hidden && (s.t !== renderedTime || !cache) && now - last >= (reduced.matches ? 900 : 32)) {
      last = now
      renderedTime = s.t
      paint()
    }
    request = requestAnimationFrame(frame)
  }
  resize()
  frame(performance.now())
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  if (interactive) canvas.addEventListener('click', pointer)
  return () => {
    cancelAnimationFrame(request)
    observer.disconnect()
    canvas.removeEventListener('click', pointer)
  }
}
