import { stats, tier, type Game } from './engine'
import { finalApproachSeconds, outbound, station, takeoffSeconds, turnaround } from './ground'
import { city } from './cities'
import type { Go } from './ui'
import { level, terminal } from './port'
import { cast, journey, complexion } from './stories'
import { travelerLook } from './traveler'
import { festival } from './festivals'
import { connecting } from './links'
import { brushes, ink, midnight, white, gold, coral, sea, cycle, clamp, type Campus } from './terminalArt'
import { actors } from './terminalActors'
import { campusHeight, campusKeys, shops, terminalLayout, concourseTraffic } from './terminalLayout'

const keys = [...campusKeys, 'deck', 'intl', 'bags', ...shops]
// Signed time relative to this airport's next departure. At sec=0 a leg is
// airborne; turnaround belongs to its inbound leg, not the return flight.
export function movements(s: Game, code = 'SFO') {
  return s.planes
    .filter((p) => p.a && p.b && (p.a === code || p.b === code))
    .map((p) => {
      const { air, turn, duration, pax, tons, net } = stats(s, p)
      const inbound = station(p) === code,
        dest = p.a === code ? p.b : p.a
      const dep = net > 0 ? (inbound ? 1 : 2) * duration - p.sec : Infinity
      const eta = inbound && net > 0 ? air - p.sec : dep - turn
      return { p, dep, eta, air, pax, tons, turn, net, dest, inbound }
    })
    .sort((a, b) => a.dep - b.dep || a.p.id - b.p.id)
}

export function terminalFocus(
  flights: ReturnType<typeof movements>,
  story: ReturnType<typeof journey>,
  selectedPlane?: number,
) {
  const service = flights.filter((f) => f.inbound && f.eta <= finalApproachSeconds(f.air))
  // A selected flight owns the center lane even while other turns are underway.
  const candidates = selectedPlane === undefined ? flights : flights.filter((f) => f.p.id === selectedPlane)
  const runway = candidates.filter((f) => !f.inbound && f.p.sec < takeoffSeconds(f.air))
  const departure = runway.find((f) => story?.aboard && story.planeId === f.p.id) ?? runway[0]
  const parked = selectedPlane === undefined ? service : service.filter((f) => f.p.id === selectedPlane)
  const focus =
    story?.aboard && departure?.p.id === story.planeId
      ? undefined
      : (parked.find((f) => f.p.id === story?.planeId && (story.aboard || story.takeoff <= f.turn)) ??
        parked.find((f) => f.pax) ??
        parked[0])
  const away =
    focus || departure
      ? undefined
      : (candidates.find((f) => f.p.id === story?.planeId && story.aboard) ??
        candidates.find((f) => f.air > f.p.sec))
  const gate = focus ?? departure ?? away ?? candidates[0]
  return { gate, focus, departure, away, service }
}

type Target = { x: number; y: number; w: number; h: number; open: () => void; priority: number }
export function animateTerminal(
  canvas: HTMLCanvasElement,
  s: Game,
  go: Go,
  code = 'SFO',
  active = true,
  selectedPlane?: number,
) {
  const c = canvas.getContext('2d', { alpha: false })!,
    b = brushes(c),
    { plane, bag, truck, person, cab } = actors(c, b)
  const { place, end, rect, dot, path, line, shadow, box, text, cloud, counter } = b
  const bg = document.createElement('canvas'),
    ground = bg.getContext('2d', { alpha: false })!
  const people = Array.from({ length: 16 }, (_, i) => travelerLook(i))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const targets: Target[] = []
  const hub = !!s.hubs[code]
  const interactive = active && hub
  function hit(x: number, y: number, w: number, h: number, open: () => void, priority = 1) {
    if (interactive) targets.push({ x, y, w, h, open, priority })
  }
  const build = (key: string) => () => go('build', { code: key, hub: code }),
    links = () => go('links', { code }),
    crew = () => (tier(s) >= 2 ? go('crew') : go('apron', { hub: code, teams: true })),
    stories = () => go('stories')
  let scale = 1,
    left = 0,
    top = 0,
    w = 390,
    h = 750,
    layout = terminalLayout(390),
    cache = '',
    last = -Infinity
  let visible = false
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    visible = !!(width && height)
    if (!visible) return
    // The CSS reserves a strip for the sheet. Frame the subject in the
    // exposed space while the same canvas continues painting beneath it.
    const style = getComputedStyle(canvas.parentElement!),
      openWidth = width - parseFloat(style.paddingRight),
      openHeight = height - parseFloat(style.paddingBottom),
      sceneHeight = hub ? 740 : 515
    scale = Math.min(openWidth / 390, height / sceneHeight)
    if (!hub) scale = Math.min(scale, openHeight / 280)
    // Keep the dollhouse readable on wide screens and in landscape. Extend
    // its halls and the runway beyond the feature gates on both sides.
    w = width / scale
    h = height / scale
    layout = terminalLayout(openWidth / scale)
    left = (390 - openWidth / scale) / 2
    top = -(h - sceneHeight) * 0.58
    if (openHeight < height) {
      // Let the phone sheet meet the roof, not a cut-off row of heads.
      // The smaller outstation can also fit its departure board.
      top = (hub ? 294 : 370) - openHeight / scale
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
    const arriving = flights.filter((f) => f.inbound && f.eta <= finalApproachSeconds(f.air)).slice(0, 2)
    for (const [i, { p, eta, dep, air }] of arriving.entries()) {
      const u = clamp(1 - eta / finalApproachSeconds(air)),
        x = (arriving.length === 1 ? 195 : 100 + i * 182) - (1 - u) * 250 + 15 * clamp(1 - dep / 2),
        y = 229 - (1 - u) * 42
      if (i && u < 1) continue
      if (eta <= 0) shadow(x, y, 56, 4)
      plane(x, y, 0.59, p.m, p.paint || s.color, p.id, t, (u - 1) * 0.15)
    }
    const leaving = flights.find((f) => !f.inbound && f.p.sec < takeoffSeconds(f.air))
    if (leaving && !arriving.length) {
      const { p, air } = leaving,
        u = p.sec / takeoffSeconds(air)
      plane(179 + u * u * 335, 225 - 113 * u, 0.63 - 0.22 * u, p.m, p.paint || s.color, p.id, t, 0.25 * u)
    }
    text('DEPARTURES', 45, 298, 11, gold, 'left')
    if (!roster.length) text('No scheduled flights', 45, 315, 11, white, 'left')
    roster.slice(0, 3).forEach(({ p, dest, dep, eta }, i) => {
      const y = 316 + i * 16
      text(`AM ${p.id}`, 45, y, 10, '#c0d9e7', 'left', 48)
      text(dest, 124, y, 11, white)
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
    if (!hub) return outstation()
    const l: Campus = { wing: terminal(s, code)?.wing ?? 0 },
      roster = movements(s, code),
      flights = roster.filter((f) => f.net > 0),
      story = journey(s),
      cross = connecting(s, code),
      event = festival(s)
    const t = reduced.matches ? 1 : s.t,
      active = flights.filter((f) => f.pax),
      pax = active.reduce((a, f) => a + f.pax, 0),
      crowd = Math.min(9, Math.ceil(Math.sqrt(pax / 10))),
      { spread, gate: doorX, board, tower, claim, transfers } = layout
    for (const key of keys) l[key] = level(s, key, code)
    const version = Object.values(l).join(',')
    if (cache !== version) {
      brushes(ground).scenery(l, layout, left, w, top, h, code)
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
        () => go('traveler', { id: who, m: id, code }),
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
      rect(x - width / 2, y - 11, width, 22, tone, 7)
      text(title, x, y + 4, size, light, 'center', width - 10)
    }
    // Ambient motion stays in the sky, above the campus signs.
    cloud(left + cycle(t * 3 + 43, w + 150) - 75, 55 + top * 0.6, 0.9)
    if (spread > 50) cloud(left + cycle(t * 2 + 0.7 * w, w + 150) - 75, 34 + top * 0.6, 0.62)
    if (code === 'SFO' && (spread > 96 || !campusKeys.some((key) => l[key]))) {
      place((spread > 96 ? left + 30 : 115) + cycle(t * 4, 95), 152)
      path('M-13-4H14L8 0H-10Z', '#416888')
      path('M-10-6H0V-24Z', white)
      path('M2-6H10L2-22Z', coral)
      line(-5, 1, -27, 1, white)
      end()
    }
    const balloon = cycle(t + 60, 139)
    if (balloon < 24 && s.parade?.flying == null && (top < -30 || spread > 96)) {
      const x = left - 20 + ((w + 40) * balloon) / 24
      const y = 66 + top * 0.65 + 6 * Math.cos(t)
      place(x, y)
      line(-12, 2, 0, 25, ink)
      line(12, 2, 0, 25, ink)
      box(-4, 20, 8, 6, '#9d6037')
      dot(0, 0, 15, coral, 16)
      dot(0, 0, 9, white, 16)
      dot(0, 0, 4, gold, 16)
      end()
      hit(x, y, 35, 44, stories)
    }
    dot(tower, 68.5, 2, cycle(t, 1) > 0.45 ? coral : white)
    hit(tower, 118, 45, 100, () => go('airport', { code }), 0)
    if (!l.tower) {
      const wind = 371 + spread * 1.8
      line(wind, 163, wind, 122, '#507c91', 2)
      place(wind, 123)
      c.rotate(Math.sin(5 * t) * 0.12)
      path('M0-6L-33-1V3L0 6Z', white)
      for (let i = 0; i < 3; i++) rect(-7 - i * 11, -5 + i, 6, 10 - i * 2, coral)
      end()
    }
    for (let i = 0; i < campusKeys.length; i++) {
      const key = campusKeys[i]
      if (l[key]) {
        const height = campusHeight(i, l[key])
        hit(layout.campus[i], 171 - height / 2, 44, height, build(key))
      }
    }
    if (l.museum) text(String(Object.keys(s.port!.archive).length), layout.campus[1], 167, 11, gold)
    const { gate, focus, departure, away, service } = terminalFocus(flights, story, selectedPlane)
    const openPlane = (id: number) => () => go('plane', { id })
    if (spread >= 100 && !departure && (!focus || focus.eta <= 0)) {
      for (const [i, q] of service
        .filter((f) => f !== focus && f.eta <= 0)
        .slice(0, 2)
        .entries()) {
        const x = 195 + (i ? 1 : -1) * (235 + spread)
        shadow(x, 230, 73, 5)
        plane(x, 230, 0.7, q.p.m, q.p.paint || s.color, q.p.id, t, 0)
        hit(x, 210, 160, 50, openPlane(q.p.id))
      }
    }
    function storyMark(x: number, y: number) {
      if (!story) return
      const st = cast[story.index]
      const a = Math.max(55 - spread, Math.min(335 + spread, x))
      plaque(a, y, 86, st.name, ink, gold, 12)
      bag(a - 42, y + 8, st.bag, 0.68, story.index)
      hit(a, y, 103, 26, stories, 5)
    }
    // Reserve one row for flight information. No passing vehicles, flags
    // or second row of badges between the aircraft and the departures hall.
    const localEvent = event && (event.code === code || flights.some((q) => q.dest === event.code))
    const statusX = localEvent ? Math.min(195, (l.deck ? 152 : 110) + spread) : 195
    function status(label: string, open: () => void) {
      const width = Math.min(147, 40 + label.length * 6.4)
      plaque(statusX, 270, width, label, midnight, white, 12)
      hit(statusX, 270, width, 26, open, 3)
    }
    if (localEvent) {
      const x = 304 + spread
      rect(x - 74, 259, 148, 22, '#fffaf0', 8)
      dot(x - 62, 270, 4, coral)
      text(`${event.code} · ${event.title}`, x + 5, 274, 11, ink, 'center', 121)
      hit(x, 270, 148, 25, () => go('festivals'), 4)
    }
    if (l.deck) {
      const x = 10 - spread
      const width = 39 + 13 * (l.deck - 1)
      for (let i = 0; i <= l.deck; i++) traveler(x + 10 + i * 15, 286, 0.46, i + 5)
      rect(x, 277, width, 12, '#8fdef592')
      line(x, 276, x + width, 276, white, 2)
      rect(x - 2, 287, width + 4, 4, '#527897')
      hit(x + width / 2, 277, width, 31, build('deck'), 4)
    }
    if (!focus && !departure) {
      // Between turns, show the real flight above the bay, not an invented
      // service on the ground. A parked exhibit is a separate museum target.
      if (away) {
        const d = away.inbound ? -1 : 1,
          u = clamp(away.p.sec / away.air),
          x = 195 + d * (u - 0.5) * (166 + 2 * spread),
          y = top * 0.8 + 122
        place(x, y, d, 1)
        plane(0, 0, 0.78, away.p.m, away.p.paint || s.color, 0, t, 0.05, true)
        end()
        hit(x, y - 20, 156, 52, openPlane(away.p.id), 2)
        if (story?.planeId === away.p.id && story.aboard) storyMark(x, y + 15)
      }
      if (l.museum) {
        const x = 280 + spread
        shadow(x, 242, 65, 5)
        plane(x, 242, 0.65, 0, coral, 0, t, 0)
        hit(x, 222, 127, 55, build('museum'))
      }
      if (gate) {
        const x = 84 + Math.sin(t * 0.29) * 27 - spread
        truck(x, 243, 0.91, 0, t)
        worker(165 - spread, 244, 0.68, 1)
        line(174 - spread, 226, 177 - spread, 211 + Math.sin(t * 3) * 4, coral, 3)
        hit(x, 231, 74, 28, crew)
      }
      // Network selections can be entirely outside this hub. Report the
      // actual leg without placing a remote aircraft on the local runway.
      const p = gate?.p ?? s.planes.find((p) => p.id === selectedPlane)
      if (p) {
        const q = stats(s, p)
        const label =
          p.sec < q.air
            ? `${outbound(p)} → ${station(p)} · ${Math.ceil(q.air - p.sec)}s`
            : `At ${station(p)} · ${s.founder && turnaround(s, p, q).nextInput?.available ? 'Your turn' : Math.ceil(q.duration - p.sec) + 's'}`
        status(label, openPlane(p.id))
      } else status('Plan a flight  →', () => go('plan', { code }))
    }
    if (focus) {
      const { eta, p } = focus,
        turn = turnaround(s, p),
        progress = clamp(1 - eta / finalApproachSeconds(focus.air)),
        push = turn.push.progress,
        x = 195 - (1 - progress) * 324 + 38 * push,
        y = 244 - 84 * (1 - progress),
        k = 0.55 + progress * 0.5
      const fuel = turn.services[2]
      const fueling = fuel.running
      if (eta <= 0) shadow(x, y, 104, 7)
      plane(x, y, k, p.m, p.paint || s.color, p.id, t, -0.23 * (1 - progress))
      hit(x, y - 26, 220 * k, 60 * k, openPlane(p.id), 2)
      if (fueling) {
        path('M65 243Q132 268 179 231', ink, 3)
        worker(110, 255, 0.48, 1)
        const fuelX = 58 - 165 * (1 - clamp(5 * Math.min(fuel.progress, 1 - fuel.progress)))
        truck(fuelX, 251, -0.86, 1, t)
        hit(fuelX, 238, 66, 27, () => go('apron', { id: p.id, hub: code }), 3)
      }
      const activity = fueling
        ? 'Refueling'
        : turn.phase === 'board'
          ? turn.cargo
            ? 'Loading'
            : 'Boarding'
          : turn.phase === 'depart'
            ? push
              ? 'Taxiing'
              : 'Runway'
            : turn.phase === 'unload'
              ? 'Unloading'
              : 'At gate'
      status(eta > 0 ? `Landing from ${focus.dest}` : `To ${focus.dest} · ${activity}`, () =>
        go('apron', { id: p.id, hub: code }),
      )
      if (story?.planeId === p.id && story.aboard) storyMark(x + 32, y - 67)
    } else if (departure) {
      const q = departure,
        u = q.p.sec / takeoffSeconds(q.air),
        x = 233 + u * u * (w * 0.5 + 180),
        y = 244 - u * 144,
        k = 1.05 - u * 0.45
      if (u < 0.35) shadow(x, 244, 96, 6)
      plane(x, y, k, q.p.m, q.p.paint || s.color, q.p.id, t, 0.245 * clamp(u * 3))
      hit(x, y - 25, 200 * k, 70 * k, openPlane(q.p.id), 2)
      status(`Takeoff to ${q.dest}`, openPlane(q.p.id))
      if (story?.planeId === q.p.id && story.aboard) storyMark(x, y - 68)
    }
    // Departures and the boarding door share one clear sign line.
    const boardCount = Math.min(3, roster.length),
      height = 24 + Math.max(1, boardCount) * 14
    place(board, 308)
    for (const x of [-56, 56]) line(x, -6, x, 2, '#4d6981', 3)
    rect(-82, 0, 164, height, '#163652', 7)
    text('DEPARTURES', -71, 15, 11, gold, 'left')
    if (!boardCount) text('Open a route  →', 0, 31, 12, white)
    roster.slice(0, 3).forEach((f, i) => {
      const y = 30 + i * 14
      const turn = f.eta <= 0 ? turnaround(s, f.p) : undefined
      text('AM ' + f.p.id, -71, y, 10, '#c0d9e7', 'left', 44)
      text(f.dest, -8, y, 11, white)
      text(
        f.net <= 0
          ? 'Paused'
          : s.founder && turn?.nextInput?.available
            ? 'Your turn'
            : turn?.push.running
              ? 'Taxi'
              : turn?.phase === 'board'
                ? f.pax
                  ? 'Boarding'
                  : 'Loading'
                : Math.ceil(f.dep) + 's',
        72,
        y,
        11,
        f.net <= 0 ? '#ffac91' : '#8df1d9',
        'right',
      )
    })
    end()
    hit(board, 308 + height / 2, 164, height, () => go(roster.length ? 'routes' : 'market'), 2)
    const waiting = story && !story.aboard && story.path[story.leg] === code
    if (waiting) {
      // Swap the clock for the passenger sign. Even on a narrow screen the
      // entire case and name fit between the board and the gate agent.
      storyMark(234, 331)
    } else {
      const clock = 210
      dot(clock, 328, 17, '#4b7691')
      dot(clock, 328, 15, white)
      for (let i = 0; i < 4; i++)
        dot(clock + 12 * Math.cos((i * Math.PI) / 2), 328 + 12 * Math.sin((i * Math.PI) / 2), 1, midnight)
      line(clock, 328, clock - 6, 322, midnight, 2)
      line(clock, 328, clock + 9, 325, midnight, 2)
      line(clock, 328, clock + 12 * Math.sin(t / 10), 328 - 12 * Math.cos(t / 10), coral, 1.5)
      hit(clock, 328, 42, 42, () => go('routes'))
    }
    const atGate = gate && gate.eta <= 0 && gate.pax ? turnaround(s, gate.p) : undefined
    const boarding = atGate?.phase === 'board'
    const door = boarding ? 4 : 33
    place(doorX, 0)
    for (const a of [-33, 33 - door]) {
      rect(a, 333, door, 70, '#81bdd1')
      line(a, 398, a + door, 358, '#ffffec55', 3)
    }
    const gateName = gate ? 'A' + (s.planes.indexOf(gate.p) + 1) : l.intl ? 'B' + l.intl : 'A' + s.hubs[code]
    rect(-48, 309, 96, 27, midnight, 6)
    rect(-48, 309, 37, 27, gold, [6, 0, 0, 6])
    text(gateName, -30, l.intl ? 323 : 327, 15, ink)
    text(gate?.dest ?? 'Gate', 18, 327, 15, white)
    if (l.intl) text('INTL', -30, 332, 8, ink)
    end()
    hit(doorX, 357, 96, 97, l.intl ? build('intl') : gate ? openPlane(gate.p.id) : () => go('market'))
    const desk = doorX - 70
    worker(desk, 398, -0.78)
    rect(desk - 24, 379, 48, 23, '#3673a6', 3)
    rect(desk - 26, 377, 52, 5, white, 2)
    if (s.port?.team.length) text(`★ ${s.port.team.length}`, desk, 396, 11, gold)
    else if (s.desks?.[code]?.gate) text('VIP', desk, 396, 11, gold)
    hit(desk, 391, 48, 24, crew, 3)
    // Keep a whole lane for the named traveler and their case at handoff.
    // In a normal boarding queue everyone moves together, one case apart.
    if (waiting) {
      const i = story.index,
        move = clamp(1 - story.takeoff / 5),
        x = 217 + (doorX - 217) * move
      person(x, 429, 1, i + 1, { ...cast[i], ...complexion(i) }, t, move > 0, false, true, i)
      hit(x - 9, 400, 63, 58, stories, 5)
    } else if (gate?.pax && gate.eta < 13) {
      const count = Math.min(3 + Math.floor(spread / 65), 1 + Math.ceil(Math.sqrt(gate.pax / 36))),
        join = clamp(1 - gate.eta / 13),
        leave = atGate ? (atGate.boarded + (boarding ? atGate.group * atGate.progress : 0)) / gate.pax : 0,
        head = left - 30 + (doorX - 80 - left) * join + (110 + (count - 1) * 54) * leave
      for (let i = 0; i < count; i++) {
        const x = head - i * 54
        if (x < left - 30 || x > doorX) continue
        traveler(
          x,
          426 - 13 * clamp((x - doorX + 50) / 50),
          0.84,
          i,
          join < 1 || leave > 0,
          i % 2 === 0,
          gate.p.id,
        )
      }
    } else {
      const count = Math.min(crowd, 1 + Math.floor(w / 275))
      for (let i = 0; i < count; i++) {
        const x = left - 40 + cycle(t * 22 + 143 + (i * (w + 80)) / count, w + 80)
        if (Math.abs(x - desk) > 33)
          traveler(x, 426, 0.84, 4 + i, true, i % 2 === 0, active[i % active.length].p.id)
      }
    }
    // The strolling lane sits below the shopkeepers, not through their faces.
    const stops: number[] = []
    for (const [i, key] of shops.entries()) {
      const v = l[key],
        center = layout.shops[i]
      hit(center, 495, 116, 91, build(key))
      if (v) {
        stops.push(center + 15)
        if (i === 2) {
          if (pax) traveler(center - 17, 531, -0.78, 15)
        } else {
          worker(center - 17, 520, 0.73, i + 1)
          place(center, 0)
          counter(i ? '#cf5450' : '#a9613d', v)
          if (!i)
            for (let j = 0; j < 2; j++)
              line(21 + j * 5, 495, 22 + j * 5 + Math.sin(t * 4), 490 + Math.cos(t * 3), '#fffa', 1.5)
          end()
        }
      } else {
        dot(center + 35, 464, 12, white)
        dot(center + 35, 464, 10, '#1762ee')
        text('+', center + 35, 469, 17, white)
      }
    }
    const shoppers = concourseTraffic(w, crowd, stops, t)
    for (const [i, { x, walking }] of shoppers.entries()) {
      const y = 560 + (i % 2) * 5
      traveler(
        x,
        y,
        0.83 + (i % 3) * 0.035,
        8 + i,
        walking,
        walking && i % 2 === 0,
        active[i % active.length].p.id,
      )
      if (l.cafe && x >= layout.shops[0] + 15 && x < layout.shops[0] + 88) {
        rect(x + 7, y - 21, 8, 10, sea, 2)
        rect(x + 6, y - 22, 10, 3, white, 2)
      }
    }
    // A single transfer sign owns the live count, out of the walking lane.
    const belt = l.bags
    plaque(claim, 602, 119, belt ? `Baggage · ${belt}` : 'Baggage claim', midnight, white, 12)
    hit(claim, 602, 119, 32, build('bags'))
    if (cross || level(s, 'ops')) {
      plaque(transfers, 602, 141, cross ? `${cross} connecting  →` : 'Transfers  →', '#087d7f', white, 12)
      hit(transfers, 602, 141, 32, links, 4)
    }
    rect(left, 642, w, 16, '#3d607c')
    rect(left, 642, w, 5, '#7393a6')
    rect(left, 657, w, 3, belt ? '#f1c369' : '#90a8b4')
    // Clumps of different sizes with empty belt between them. A rare cat
    // occupies a case slot instead of traveling through somebody's bag.
    const luggage = Math.min(Math.floor(w / 96), crowd + Math.min(3, flights.length))
    for (let i = 0; i < luggage; i++) {
      const x =
        left -
        20 +
        cycle(t * (19 + 6 * belt) + ((w + 40) * (i + 0.5 + 0.31 * Math.sin(4 * i))) / luggage, w + 40)
      if (i === 0 && cycle(t, 96) < 15) {
        place(x, 644, 0.93)
        dot(0, -6, 11, '#f3a841', 7)
        dot(-7, -15, 7, '#f3a841')
        path('M-14-15V-26L-8-21L-2-26V-15', '#f3a841')
        dot(-10, -16, 1, ink)
        dot(-4, -16, 1, ink)
        path('M8-5Q18-6 15-19', '#f3a841', 4)
        end()
      } else if (pax) bag(x, 644, people[i % 16].bag, 1)
      else box(x - 9, 625, 19, 18, '#eca53c')
    }
    hit(195, 642, w, 49, build('bags'))
    worker(350 + spread * 1.5, 671, -0.92, 3)
    if (pax && crowd > 1)
      traveler(claim + Math.sin(t * 0.32) * (65 + spread), 671, -0.91, 7, true, true, active[0].p.id)
    // Earned pennants are a single detail along the concourse ceiling.
    s.story?.tickets.slice(-10).forEach(({ index }, i) => {
      const x = 18 + i * 11 - spread
      path(`M${x} 432h9v12l-4.5-3-4.5 3`, cast[index].bag)
    })
    if (l.wing) {
      for (let i = 0; i < l.wing; i++) {
        const x = 362 + spread - i * 12
        path(`M${x} 432h10v12l-5-3-5 3`, i % 2 ? gold : '#287fd4')
      }
      hit(doorX + 13, 438, 57, 20, () => go('build', { hub: code }))
    }
    // Keep the curb clear around the story and crew controls. On short
    // screens there is only room for traffic at the edges of the scene.
    const fullLane = top + h - 727 >= 59 / scale
    const cars = fullLane ? 1 : Math.min(Math.floor(w / 400), 1 + crowd)
    for (let i = 0; i < cars; i++) {
      const x = left + w + 58 - cycle(39 * t + ((w + 116) * i) / cars, w + 116)
      const opacity = fullLane ? 1 : clamp((Math.abs(x - 195) - 230 / scale - 42) / 60)
      if (!opacity) continue
      c.globalAlpha = opacity
      cab(x, 727, -0.7, i % 2 ? white : gold)
      c.globalAlpha = 1
      if (opacity < 0.5) continue
      hit(
        x,
        712,
        78,
        36,
        pax ? () => go('traveler', { id: (i + 12) % 16, code }) : () => go('airport', { code }),
      )
    }
  }
  let request = 0,
    renderedTime = -1
  function frame(now: number) {
    // Follow the engine rather than rerasterizing an unchanged frame at
    // display refresh speed, especially on high-refresh phones.
    if (
      visible &&
      !document.hidden &&
      (s.t !== renderedTime || !cache) &&
      now - last >= (reduced.matches ? 900 : 32)
    ) {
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
