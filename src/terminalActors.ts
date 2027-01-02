import { brushes, ink, midnight, white, gold, coral, cycle, sea } from './terminalArt'
import { drawPiston } from './piston'

export type Look = { color: string; bag: string; skin: string; hair: string }
export function actors(c: CanvasRenderingContext2D, b: ReturnType<typeof brushes>) {
  const { rect, dot, path, line, text, grad, place, end, shadow, box } = b
  function wheels(x: number, y: number) {
    dot(x, y, 5, ink)
    dot(x, y, 2.7, '#8aa5b9')
    dot(x, y, 1.3, white)
  }
  function plane(
    x: number,
    y: number,
    k: number,
    m: number,
    paint: string,
    id: number,
    t: number,
    climb: number,
    airborne = false,
  ) {
    place(x, y, k)
    c.rotate(-climb)
    c.scale([0.85, 0.92, 1, 1.04, 1.06, 1.16, 1.21, 1.18, 0.62, 0.64, 0.78, 0.88][m], 1)
    if (m === 8 || m === 9) {
      c.scale(1.2, 1)
      c.translate(-87, 0)
      drawPiston(
        c,
        m,
        paint,
        19 * Math.cos(14 * t),
        !airborne && Math.abs(climb) < 0.17,
        false,
        id ? 'AM' + String(id).padStart(3, '0') : '',
      )
      end()
      return
    }
    const prop = m < 2 || m >= 8,
      single = m === 10,
      halo = m === 7
    if (!airborne && Math.abs(climb) < 0.17) {
      for (const a of [-5, 76]) {
        rect(a - 2, -17, 4, 14, '#475b7a')
        rect(a, -10, 2, 6, white)
        wheels(a, -4)
        if (!prop && a < 0) wheels(a - 8, -4)
      }
    }
    // stabilizer, swept rear wing, and navigation lights
    path('M9-34L-49-59H-66L-30-33', grad(-59, 24, white, '#87aad1'))
    path('M-66-59h7l-4-7h-5', paint)
    path('M-47-29L-114-70Q-110-74-95-72L-11-34', paint)
    path('M-114-70L-77-36L-52-34L-98-67', '#0b1e492d')
    path('M-96-59l13 4-8-1 3 5-3-1z', white)
    dot(-111, -70, 1.6, cycle(t, 1) > 0.6 ? coral : white)
    const body = halo
      ? 'M117-20Q57-43 25-43L-119-34Q-87-15 14-15Z'
      : 'M-112-34Q-116-38-109-39L47-45Q70-46 82-35Q104-29 104-23Q104-11 63-11H-24Q-78-14-112-34Z'
    path(body, grad(-45, 36, '#e9f5fc', '#fffef6', '#f3faff', '#adc9de', '#7091b3'))
    path(body, '#264b7038', 1)
    c.save()
    c.clip(new Path2D(body))
    path('M-129-48Q-74-49-45-27Q-23-19 107-19V-6H-129', paint)
    path('M-100-20H112V-10H-100', grad(-23, 14, '#10285900', '#0d244c66'))
    path('M-75-39Q-56-38-36-24Q-59-33-77-34', gold)
    if (!halo) {
      path('M66-39H88L92-32L72-31Z', midnight)
      line(74, -39, 77, -32, white, 2)
    }
    if (m !== 4) {
      const windows = m === 10 ? 5 : prop ? 10 : 17
      for (let i = 0; i < windows; i++) {
        const X = single ? 34 - i * 15 : -39 + i * (prop ? 9 : 5)
        rect(X, -33, prop ? 4 : 3.2, 5, midnight, 1.4)
        rect(X + 0.6, -33, 1, 3, '#416795')
      }
    }
    if (m === 6) for (let i = 0; i < 13; i++) rect(-19 + i * 5, -40, 3, 4, ink, 1.3)
    if (m === 4) text('C A R G O', -6, -27, 10, ink)
    rect(51, -37, 8, 16, '#92adc5', 2)
    rect(52, -36, 6, 14, '#f1f5f7', 2)
    rect(53, -34, 4, 5, ink, 1)
    if (id && m !== 6) text('AM' + String(id).padStart(3, '0'), 21, -35.5, 6.6, ink)
    end()
    path('M-74-33L-116-29Q-121-27-108-26L-55-29', grad(-33, 7, white, '#84acd3'))
    path('M18-24L-63-2L-91-4L-30-26', grad(-25, 24, '#a8bacf', '#edf9ff', '#97aecd'))
    path('M-91-4l-6-11 7 1 15 12', paint)
    line(-36, -20, -82, -6, '#b6c7dc')
    if (single) {
      const h = 18 * Math.cos(14 * t)
      line(107, -24 - h, 107, -24 + h, midnight, 3)
      dot(107, -24 - h, 2, gold)
      dot(107, -24 + h, 2, gold)
      dot(107, -24, 5, paint)
    } else if (!halo) {
      place(-15, -17, prop ? 0.79 : 1)
      path('M-22 1Q-15-8-2-8H16V11H3Q-16 9-22 1', paint)
      path('M-22 1Q-15-8-2-8H16V11H3Q-16 9-22 1', grad(-8, 20, '#ffffff84', '#ffffff12', '#0a265a8c'))
      dot(16, 1.5, 5, '#d8e3ec', 10)
      dot(17, 1, 3.5, ink, 8)
      dot(17, 1, 1.5, white, 3)
      if (prop) {
        const u = 18 * Math.cos(12 * t)
        line(20, 1 - u, 20, 1 + u, ink, 2.5)
        dot(20, 1 - u, 1.7, gold)
        dot(20, 1 + u, 1.7, gold)
        dot(21, 1, 5, '#304e7860', 18)
        dot(22, 1, 3, ink)
      }
      end()
    }
    end()
  }
  function bag(x: number, y: number, col: string, k = 1, caseNo = -1) {
    place(x, y, k)
    shadow(0, 0, 10, 1.7)
    if (caseNo === 0) {
      path('M-2-31Q0-36 5-32L6-23C17-17 8-16 11-10Q14 0 4 0Q-6 1-5-10Q-2-15-5-18Q-6-21-2-24Z', '#8f1d37')
      dot(2, -7, 7, col, 8)
      dot(2, -18, 6, col, 5)
      rect(-1, -33, 6, 25, col, 2)
      rect(0, -31, 1.7, 25, '#ff92a2', 1)
      dot(5, -15, 1, gold)
      dot(5, -11, 1, gold)
    } else {
      const r = caseNo === 5 ? 7 : 3
      rect(-3, -22, 2, 10, ink)
      rect(1, -22, 2, 10, ink)
      rect(-4, -23, 8, 2, ink)
      dot(-5, -2, 1.8, ink)
      dot(5, -2, 1.8, ink)
      box(-8, -19, 16, 16, col, r)
      rect(-6, -17, 2, 12, '#fff7', 1)
      rect(3, -17, 3, 13, '#112f4e32', 1)
      rect(0, -17, 4, 6, white, 1)
      rect(0, -14, 4, 1, gold)
    }
    end()
  }
  function person(
    x: number,
    y: number,
    k: number,
    i: number,
    look: Look,
    t: number,
    walk: boolean,
    staff = false,
    baggage = false,
    story = -1,
  ) {
    place(x, y, k, Math.abs(k))
    const { skin, hair, color } = look,
      hat = i % 4 === 0,
      wave = cycle(t + i * 4, 19) < 2,
      blink = cycle(t * 1.5 + i * 2.6, 6) < 0.19
    const stride = walk ? Math.sin(10 * t + i) : 0
    shadow(0, 0, 13, 2.6)
    for (const a of [-1, 1]) {
      const u = a * (4 + stride * 4)
      line(a * 3, -13, u, -3, midnight, 5)
      rect(u - 2, -5, 8, 5, ink, 2)
      rect(u - 1, -1, 7, 1, white)
    }
    c.translate(0, -Math.abs(stride) * 1.8 + Math.cos(t * 3 + i) * 0.8)
    if (i % 2 && !staff) box(-11, -26, 8, 15, look.bag, 3)
    const hand = wave ? 12 + Math.sin(t * 11) * 2 : 10 - 4 * stride
    line(4, -23, hand, wave ? -32 : -13, color, 5)
    dot(hand, wave ? -32 : -13, 3.3, skin)
    box(-8, -28, 17, 18, color, 6)
    rect(3, -24, 2, 10, '#fff6', 1)
    path('M-4-26L2-21L7-26', white)
    if (staff) {
      rect(-8, -18, 17, 3, gold)
      rect(2, -24, 2, 9, ink)
    }
    if (baggage) {
      line(-11, -15, -19, -17, ink, 2)
      bag(-21, 0, look.bag, 0.83, story)
    }
    line(-6, -22, baggage ? -11 : -7 + stride * 4, -15, color, 6)
    dot(baggage ? -11 : -7 + stride * 4, -14, 3, skin)
    place(0, -38)
    c.rotate(Math.cos(i + 2 * t) * 0.05)
    dot(0, -1, 14.6, hair, 14)
    if (!staff && i % 4 === 3) dot(-10, -12, 7, hair)
    rect(-11, -10, 25, 23, skin, 10)
    dot(-10, 4, 4, skin)
    path('M-12 3Q-18-15 1-15Q13-14 14-7Q8-6 4-9Q0-4-6-3L-7 3Z', hair)
    if (i % 3 === 1 && !staff) {
      for (let a = -9; a < 12; a += 5) dot(a, -9, 5, hair)
    }
    for (const a of [0, 10]) {
      dot(a + 1, 1, 1.55, ink, blink ? 0.4 : 2.5)
      if (!blink) dot(a + 0.6, 0, 0.6, white)
      if (i % 5 === 2) {
        dot(a, 2, 5, ink, 5)
        dot(a, 2, 3.8, '#4f809e')
        line(a - 2, 2, a + 1, -1, '#94c9dd', 1.5)
      }
    }
    if (i % 5 === 2) line(4, 2, 6, 2, ink, 1.5)
    path('M3 7Q6 10 8 6', '#6d3033', 1.3)
    dot(-4, 6, 3, '#df554755', 1.8)
    if (hat || staff) {
      const tone = staff ? midnight : look.bag
      path('M-14-6Q-12-21 1-19Q13-18 14-7Z', tone)
      rect(-14, -10, 28, 4, staff ? gold : '#fff4', 1)
      box(-4, -7, 22, 4, tone)
      if (staff) dot(2, -13, 2.3, gold)
    }
    end()
    end()
  }
  function truck(x: number, y: number, k: number, kind: number, t: number) {
    place(x, y, k, Math.abs(k))
    shadow(0, 2, 44, 3)
    box(-35, -12, 70, 9, '#465b70')
    box(11, -25, 20, 19, white)
    box(18, -14, 20, 8, white)
    rect(14, -23, 15, 9, '#40617c', 2)
    dot(19, -18, 3, '#fdb577')
    line(18, -22, 23, -15, '#fff6', 2)
    rect(11, -13, 26, 4, kind === 1 ? coral : gold)
    dot(19, -26, 2, cycle(t, 1) > 0.5 ? gold : '#ff761a')
    if (kind === 1) {
      box(-37, -27, 48, 19, white, 7)
      rect(-37, -21, 48, 6, coral)
      line(-33, -24, 7, -24, '#e3eef2', 2)
      place(-12, -16, Math.sign(k), 1)
      text('FUEL', 0, 0, 6, white)
      end()
    } else if (kind === 2) {
      box(-37, -27, 48, 22, '#e8a243')
      for (let i = 0; i < 4; i++) rect(-34 + i * 12, -25, 6, 10, midnight, 2)
    } else {
      for (let i = 0; i < 3; i++) bag(-29 + i * 15, -9, [coral, '#419ed7', gold][i], 0.85)
      rect(-39, -12, 50, 6, '#fff4ce')
    }
    for (const a of [-25, -10, 26]) wheels(a, -4)
    end()
  }
  function cab(x: number, y: number, k: number, tone: string) {
    place(x, y, k, Math.abs(k))
    shadow(0, 0, 50, 4)
    box(-49, -22, 97, 19, tone, 7)
    rect(-34, -36, 53, 24, tone, 10)
    path('M-27-32H13L29-21H-35Z', tone)
    rect(-25, -32, 16, 10, ink, 2)
    path('M-6-32H12L21-22H-6Z', midnight)
    rect(-47, -18, 91, 3, '#fff8')
    rect(-47, -9, 92, 4, '#13294a26')
    box(-45, -8, 12, 4, white)
    box(-48, -20, 7, 6, coral)
    box(36, -19, 10, 6, white)
    wheels(-27, -5)
    wheels(27, -5)
    if (tone === gold) {
      box(-14, -42, 19, 7, midnight)
      text('TAXI', -4, -37, 6, white)
    } else {
      rect(-19, -40, 22, 3, midnight)
      box(-17, -48, 18, 9, coral)
    }
    end()
  }
  return { plane, truck, bag, person, cab }
}
