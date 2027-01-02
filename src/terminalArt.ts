import { campusHeight, campusKeys, shops, type terminalLayout } from './terminalLayout'
import { city } from './cities'

// Coordinates in the cross section, in points. The airport extends past both
// edges of the drawing. Daylight, furniture and buildings are a cached layer.
export type Campus = Record<string, number>
export type Paint = string | CanvasGradient
export const ink = '#172f50',
  midnight = '#183659',
  white = '#fffef2',
  gold = '#ffc346',
  coral = '#fa6550',
  sea = '#009a94'
export const cycle = (x: number, n: number) => ((x % n) + n) % n
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export function brushes(c: CanvasRenderingContext2D) {
  const rect = (x: number, y: number, w: number, h: number, color: Paint, r: number | number[] = 0) => {
    c.fillStyle = color
    if (!r) c.fillRect(x, y, w, h)
    else {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fill()
    }
  }
  const dot = (x: number, y: number, r: number, color: Paint, h = r) => {
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  const path = (d: string, color: Paint, w = 0) => {
    const p = new Path2D(d)
    if (w) {
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke(p)
    } else {
      c.fillStyle = color
      c.fill(p)
    }
  }
  const line = (x: number, y: number, u: number, v: number, color: Paint, w = 1) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    color: Paint = ink,
    align: CanvasTextAlign = 'center',
    max?: number,
  ) => {
    c.font = `900 ${size}px "DM Sans Variable",sans-serif`
    c.textAlign = align
    c.fillStyle = color
    c.fillText(s, x, y, max || 1000)
  }
  const grad = (y: number, h: number, ...colors: string[]) => {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  const place = (x: number, y: number, k = 1, ky = k) => {
    c.save()
    c.translate(x, y)
    c.scale(k, ky)
  }
  const end = () => c.restore()
  const shadow = (x: number, y: number, r: number, h = 3) => dot(x, y, r, '#17355b30', h)
  const box = (x: number, y: number, w: number, h: number, color: Paint, r = 2) => {
    rect(x, y + 2, w, h, '#182c5339', r)
    rect(x, y, w, h, color, r)
    rect(x, y, w, Math.min(h / 3, 2), '#ffffff62', r)
    rect(x, y + h - 2, w, 2, '#0b294d32', r)
  }
  const cloud = (x: number, y: number, k: number) => {
    place(x, y, k)
    dot(0, 1, 43, '#fff9e4a0', 4)
    for (const [a, r] of [
      [-21, 9],
      [-9, 17],
      [7, 13],
      [18, 7],
    ])
      dot(a, 0, r, white)
    rect(-32, -3, 65, 8, white, 4)
    end()
  }
  const plant = (x: number, y: number, k = 1) => {
    place(x, y, k)
    shadow(0, 0, 18)
    for (let j = 0; j < 5; j++) {
      place(0, -14, 0.78 + (j % 3) * 0.15)
      c.rotate((j - 2) * 0.49)
      path('M0 1Q-15-12 1-35Q14-9 0 1', ['#378989', '#4aab8f', '#72c68c'][j % 3])
      line(0, 0, 1, -24, '#f0ffc875')
      end()
    }
    box(-10, -19, 20, 19, grad(-18, 17, '#f9f3df', '#c1cad6'), 5)
    box(-12, -21, 24, 5, white)
    end()
  }
  const bench = (x: number, y: number, count: number, tone = '#6199bd') => {
    place(x, y)
    shadow(count * 12, 0, count * 13, 3)
    rect(0, -9, count * 24, 3, '#507b97')
    for (let i = 0; i < count; i++) {
      const a = i * 24
      box(a + 2, -27, 21, 17, tone, 4)
      box(a + 2, -13, 22, 6, tone)
      if (i === 0 || i === count - 1) rect(a + 10, -7, 3, 7, '#507b97')
    }
    end()
  }
  function skyline() {
    for (let i = 0; i < 13; i++) {
      const h = 8 + ((7 * i) % 19),
        x = 209 + i * 17
      rect(x, 131 - h, 18, h, '#78b1c7')
      rect(x, 131 - h, 7, h, '#a0cdd9')
    }
    path('M270 134L280 76L289 134M311 133Q311 66 321 66Q331 66 331 134', '#6aa5c7')
    path('M270 134L280 76L279 134M311 133Q311 66 321 66L319 133', '#b2dce6')
  }
  function bridge() {
    path('M-50 115Q10 110 48 70Q93 145 154 84Q176 111 243 119', '#d45346', 2)
    path('M-50 115Q10 111 59 71Q104 143 161 84Q178 111 245 119', '#ec8062', 1.4)
    for (let i = 0; i < 10; i++) {
      const t = i / 10
      line(48 + 106 * t, 70 + 150 * t * (1 - t) + 14 * t, 48 + 106 * t, 119, '#b85b51', 0.8)
    }
    for (const [x, y, k] of [
      [48, 70, 1],
      [154, 84, 0.69],
    ]) {
      place(x, y, k)
      for (const a of [0, 11]) {
        rect(a - 3, -4, 6, 75, '#a74242')
        rect(a - 3, -4, 3, 75, '#ff8059')
        rect(a - 4, 64, 8, 9, '#884d48')
      }
      for (let j = 0; j < 6; j++) {
        rect(1, 2 + 10 * j, 10, 4, '#b54436')
        rect(1, 2 + 10 * j, 9, 2, '#ff8059')
      }
      end()
    }
    path('M-28 115L239 119L239 122L-29 120', '#ae4341')
    line(-28, 114, 239, 118, '#ff9964', 2)
  }
  const windows = (x: number, y: number, w: number, h: number, cols: number, rows: number) => {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        rect(
          x + (i * w) / cols,
          y + (j * h) / rows,
          w / cols - 2,
          h / rows - 2,
          (i + 3 * j) % 7 === 0 ? '#ffe8a4' : '#6094b1',
          1,
        )
  }
  function tower() {
    path('M27 170L32 78H44L50 170', '#f2f7ed')
    path('M39 78H44L50 170H40', '#749ab7')
    rect(37, 53, 2, 22, ink)
    rect(46, 60, 1, 18, ink)
    dot(38, 52, 2, coral)
    rect(28, 69, 20, 11, midnight)
    box(14, 73, 48, 6, white)
    path('M15 78H61L56 93H20Z', '#29618a')
    path('M17 79H34L25 91H20Z', '#65c4da')
    for (let i = 0; i < 5; i++) line(21 + i * 8, 78, 22 + i * 8, 91, '#cee8f3', 1.6)
    box(18, 90, 40, 5, white)
    box(23, 94, 30, 4, '#ec644e')
    rect(36, 100, 3, 58, '#315b87')
  }
  function campus(l: Campus, { campus: centers, spread }: ReturnType<typeof terminalLayout>) {
    // Eight tiny nameplates read as a second departures board on phones.
    // Use the buildings' silhouettes and emblems when the two banks meet.
    const compact = spread < 85 && campusKeys.filter((key) => l[key]).length > 3
    for (let i = 0; i < campusKeys.length; i++) {
      const key = campusKeys[i],
        v = l[key]
      if (!v) continue
      const x = centers[i] - 21,
        h = campusHeight(i, v),
        y = 171 - h
      place(x, y)
      const tone = ['#ffb637', '#ec7851', '#328bda', '#34769f', '#19b9ab', '#1762ee', '#eb6953', gold][i]
      if (i === 7) {
        rect(7, 6, 28, h, '#e1f9fb', 6)
        box(15, -14, 13, 18, gold)
        rect(20, -25, 2, 15, midnight)
        dot(21, -26, 2, coral)
      }
      if (i === 2 || i === 1) {
        dot(21, 6, 21, white, 12)
        dot(21, 6, 17, tone, 9)
      }
      if (i === 4) {
        dot(20, 0, 14, '#edfaff')
        for (let a = 0; a < 3; a++) line(14 + a * 6, -11, 14 + a * 6, 0, '#aad2db', 2)
      }
      box(0, 2, 42, h - 2, '#edf5ed')
      rect(34, 4, 8, h - 5, '#a2bfcd')
      rect(0, 0, 42, 4, tone, 2)
      if (i >= 3) windows(4, 17, 36, h - 18, 2, Math.ceil((h - 18) / 10))
      else {
        rect(3, 10, 35, h - 10, compact ? '#426987' : '#26476e')
        for (let j = 0; j < 3; j++) rect(4, 9 + j * 3, 33, 2, '#7cb2c4')
      }
      if (i === 0)
        for (let j = 0; j < v + 2; j++) box(6 * j, h - 8 - (j % 2) * 5, 8, 12, ['#f09d40', coral][j % 2])
      if (i === 1) {
        line(3, h - 8, 36, h - 8, gold, 2)
        dot(20, h - 10, 5, coral)
        dot(20, h - 11, 2, white)
      }
      if (!compact) {
        rect(0, 4, 42, 11, '#335777', 2)
        text(['CARGO', 'MUSEUM', 'TECH', 'PILOTS', 'R & D', 'OPS', 'HOTEL', 'HQ'][i], 21, 12, 8, white)
      } else if (i === 2) {
        path('M9 31L18 26V21Q21 15 24 21V26L33 31V33L21 30L9 33Z', white)
      } else if (i === 3) {
        path('M6 7H36L30 12H12Z', '#5883a1')
        dot(21, 10, 5, gold)
      } else if (i === 5) {
        rect(4, 6, 34, 8, '#5987a7', 3)
        line(30, 0, 30, -10, '#537e9d', 2)
        dot(30, -10, 2, coral)
      } else if (i >= 4) {
        text(i === 6 ? 'HOTEL' : i === 7 ? 'HQ' : 'R&D', 21, 13, 8, '#355777')
      }
      end()
    }
  }
  function counter(tone: string, v: number) {
    shadow(0, 535, 51)
    rect(-47, 510, 94, 25, tone, 4)
    rect(-47, 511, 94, 21, '#ffffff20', 4)
    rect(-49, 507, 98, 6, '#fff6df', 3)
    for (let j = 0; j < v; j++) dot((j - (v - 1) / 2) * 9, 523, 2.6, gold)
  }
  function shop(center: number, i: number, v: number, code: string) {
    place(center, 0)
    if (!v) {
      // An undeveloped bay is still part of the waiting lounge.
      if (i === 1) {
        rect(-44, 459, 88, 54, white, 4)
        rect(-41, 462, 82, 48, grad(462, 48, '#4097bd', '#62cacc', '#ffdc84'), 2)
        dot(20, 481, 10, '#ffdd8c')
        path('M-41 503Q-19 474 0 495T41 493V510H-41', '#168e94')
        path('M-41 506Q-18 488 0 501T41 498V510H-41', '#2e6a8c')
        text('F L Y', -19, 481, 12, white)
        bench(-36, 538, 3)
      } else if (!i) {
        box(-37, 470, 46, 67, '#ed7a61', 5)
        rect(-32, 476, 28, 40, '#804357', 3)
        for (let j = 0; j < 3; j++)
          for (let a = 0; a < 3; a++)
            rect(-29 + a * 8, 480 + j * 12, 5, 8, [gold, '#75d1bf', white][(a + j) % 3], 2)
        rect(0, 488, 5, 7, ink)
        rect(-30, 524, 26, 7, midnight, 3)
        plant(30, 538, 0.9)
      } else {
        bench(-49, 538, 3, '#67aca8')
        plant(37, 539, 1.15)
        text('Lounge', -14, 489, 13, '#647b8a')
      }
    } else {
      const tone = [sea, '#de5a55', '#56407a'][i]
      rect(-54, 453, 108, 83, ['#a05736', '#ec9855', '#564174'][i], 9)
      rect(-49, 460, 98, 73, ['#cc854d', '#ffcb85', '#42305f'][i], 6)
      if (i === 0) {
        // One striped awning is enough to distinguish the café from the gift shop.
        for (let j = 0; j < 8; j++)
          rect(-56 + 14 * j, 454, 14, 15, j % 2 ? '#fff5dc' : '#51b7a5', [0, 0, 7, 7])
        rect(9, 484, 33, 22, '#b34638', 4)
        rect(13, 491, 25, 12, midnight, 2)
        rect(19, 496, 9, 7, white, 2)
        for (let j = 0; j < v; j++) rect(11 + j * 10, 478, 8, 6, white, 2)
      } else if (i === 1) {
        for (let j = 0; j < v; j++) {
          const x = 26 + (j % 2 ? 9 : -5),
            y = 507 - 11 * j
          rect(x - 10, y - 11, 21, 11, j % 2 ? '#e7545a' : '#219e96', 2)
          rect(x - 2, y - 11, 4, 11, '#fff3cd')
          line(x - 4, y - 15, x, y - 11, white, 3)
          line(x + 4, y - 15, x, y - 11, white, 3)
        }
      } else {
        bench(-38, 537, 2, '#bb83ae')
        plant(31, 537, 0.86)
        for (let j = 0; j < v; j++) {
          line(12 + j * 13, 473, 12 + j * 13, 484, gold)
          dot(12 + j * 13, 485, 4, '#fff2a7')
        }
      }
      rect(-46, 451, 92, 23, tone, 7)
      text(
        [code === 'SFO' ? 'FOG BELL' : `${code} CAFÉ`, 'GIFTS', 'VIP CLUB'][i],
        0,
        467,
        13,
        i === 2 ? '#ffe194' : white,
      )
    }
    end()
  }
  function floor(y: number, left: number, width: number) {
    rect(left, y, width, 56, grad(y, 56, '#b8cdd8', '#f0f5f4', '#d3e3ea'))
    for (let i = Math.floor(left / 96) * 96; i < left + width; i += 96)
      line(i, y, i + (i - 195) * 0.12, y + 55, '#4579961c')
  }
  function slab(y: number, left: number, w: number) {
    rect(left, y, w, 9, '#f8fbf6')
    rect(left, y + 5, w, 6, '#6989a2')
    rect(left, y + 11, w, 10, grad(y + 11, 10, '#27456f30', '#27456f00'))
  }
  function airfield(
    l: Campus,
    layout: ReturnType<typeof terminalLayout>,
    left: number,
    w: number,
    top: number,
    h: number,
    code: string,
  ) {
    // The bay recedes behind the runway. Leave open sky around the aircraft.
    rect(left, top, w, h, grad(-75, 226, '#47adf3', '#9ee3fe', '#fff1cc'))
    dot(150, 78, 38, '#fff6c33d')
    dot(150, 78, 24, '#fffcd9')
    for (let x = Math.floor(left / 780) * 780; x < left + w; x += 780) {
      place(x, 0)
      path('M0 116Q95 62 185 118Q280 77 396 108T585 104Q677 71 780 116V140H0', '#a3ced1')
      path('M0 123Q100 76 206 133Q336 79 480 119Q590 76 780 123V140H0', '#82beba')
      end()
    }
    if (code === 'SFO') {
      rect(left, 130, w, 34, grad(130, 34, '#50b6cb', '#8fe3dc'))
      for (let i = 0; i < w / 18; i++)
        rect(left + cycle(i * 151, w), 134 + ((7 * i) % 21), (i % 16) + 5, 1, '#fff6')
      c.globalAlpha = 0.78
      skyline()
      place(39, 0)
      bridge()
      end()
    } else {
      // A stable local skyline, with taller buildings in business markets.
      const { lat, biz } = city[code]
      const warm = Math.abs(lat) < 36
      rect(left, 130, w, 34, warm ? '#f1d29f' : '#8fc6a9')
      for (let i = Math.floor(left / 21); i * 21 < left + w; i++) {
        const height = 14 + Math.floor(cycle(i * 27 + lat, 20 + biz * 4))
        const x = i * 21
        rect(x, 148 - height, 18, height, warm ? '#cb9981' : '#759fb2', 2)
        for (let y = 153 - height; y < 145; y += 6) rect(x + 3, y, 12, 2, '#ffffff66')
        dot(x + 5, 151, 6, warm ? '#909d67' : '#559c90')
      }
      rect(164, 132, 62, 24, midnight, 6)
      text(code, 195, 149, 15, white)
    }
    c.globalAlpha = 1
    rect(left, 158, w, 14, '#77b88b')
    rect(left, 161, w, 11, '#9bcb93')
    place(layout.tower, 170, 0.86)
    c.translate(-38, -170)
    tower()
    end()
    campus(l, layout)
    // A single runway and an open apron, with a stand line on either side.
    rect(left, 172, w, 127, grad(172, 125, '#afc3d2', '#e0e9eb', '#c0d1de'))
    rect(left, 173, w, 16, '#748ba4')
    rect(left, 189, w, 1, white)
    for (let i = Math.floor(left / 95) * 95; i < left + w; i += 95) {
      rect(i, 180, 38, 2, '#f3f5f7')
      dot(i, 190, 1.6, gold)
      line(i, 193, i + (i - 195) * 0.22, 290, '#69859c23')
    }
    rect(left, 231, w, 1, '#69859c21')
    for (const dir of [-1, 1]) {
      place(195, 0, dir, 1)
      path('M86 240H137Q163 240 172 229L184 214Q192 204 217 204H365', '#f4c463', 2.5)
      rect(123, 232, 2.5, 16, '#f4c463')
      end()
    }
  }
  function scenery(
    l: Campus,
    layout: ReturnType<typeof terminalLayout>,
    left: number,
    w: number,
    top: number,
    h: number,
    code: string,
  ) {
    airfield(l, layout, left, w, top, h, code)
    const { spread, gate } = layout
    // One continuous glass wall. Concentrate furniture near the gate and
    // leave quiet stretches instead of repeating an entire terminal bay.
    rect(left, 290, w, 107, grad(300, 90, '#73bcdc', '#cbeef2', '#fff2cd'))
    for (let i = Math.floor(left / 112) * 112; i < left + w; i += 112) {
      place(i, 0)
      path('M43 300H80L37 390H0Z', '#ffffff26')
      rect(0, 300, 4, 90, '#6d9db4')
      rect(0, 300, 2, 90, '#eafaff')
      end()
    }
    floor(387, left, w)
    rect(left, 384, w, 5, '#88adbe')
    slab(291, left, w)
    if (spread > 52) {
      bench(138, 400, 4)
      plant(113, 402)
    }
    if (spread > 112) {
      bench(layout.board - 195, 400, 3)
      plant(layout.board - 104, 401, 1.25)
      bench(gate + 103, 400, 3)
      plant(gate + 77, 401, 1.16)
    }
    // Boarding door. Its sign, sliding panels, desk and targets are live.
    rect(gate - 41, 319, 82, 85, l.intl ? '#145372' : '#4079ab', 8)
    rect(gate - 34, 330, 68, 74, grad(330, 74, '#1c4c73', '#567a96'))
    // Warm concourse with recessed shop fronts and a few pendant lights.
    rect(left, 432, w, 111, grad(440, 90, '#ffe7bd', '#fff5db', '#eedbc1'))
    floor(527, left, w)
    slab(432, left, w)
    for (const dir of [-1, 1]) {
      const x = 195 + dir * (65 + spread / 2)
      if (spread > 32) {
        line(x, 443, x, 468, '#9c8878', 1.6)
        dot(x, 471, 16, '#fffbd296')
        dot(x, 471, 7, white)
        rect(x - 4, 464, 8, 4, '#b48d55', 2)
      }
      if (spread > 96) {
        const edge = 195 + dir * (260 + spread)
        bench(edge - 36, 538, 3, '#68afab')
        plant(edge + dir * 57, 539, 1.27)
      }
    }
    layout.shops.forEach((center, i) => shop(center, i, l[shops[i]], code))
    rect(left, 571, w, 108, grad(578, 89, '#a1c3d4', '#c7dfe4', '#e3eef1'))
    floor(633, left, w)
    slab(571, left, w)
    rect(left, 678, w, top + h - 677, grad(678, 82, '#405f7a', '#284760'))
    slab(678, left, w)
  }
  // A stylized local terminal, not a copy of the HQ or a claim about
  // the real airport's architecture.
  function outstation(left: number, w: number, top: number, h: number, code: string, name: string) {
    rect(left, top, w, h, grad(0, 153, '#59aeea', '#97dcf4', '#fff0ca'))
    dot(313, 70, 30, '#fff5c7')
    for (let x = Math.floor(left / 390) * 390; x < left + w; x += 390) {
      place(x, 0)
      cloud(33, 88, 0.61)
      cloud(225, 51, 0.86)
      path('M-2 131Q23 114 56 120Q115 82 173 125Q260 84 295 115Q342 105 392 131V153H-2', '#94b7c0')
      path('M-2 137Q37 122 67 129Q181 113 216 136Q297 111 350 129Q376 127 392 137V158H-2', '#78ac8d')
      end()
    }
    rect(left, 145, w, 37, '#9bc28e')
    rect(left, 160, w, 21, '#748ba4')
    for (let x = Math.floor(left / 95) * 95; x < left + w; x += 95) {
      rect(x, 170, 38, 2, white)
      dot(x, 181, 1.4, gold)
    }
    rect(left, 182, w, 76, grad(182, 76, '#afc3d2', '#e0e9eb', '#c0d1de'))
    path('M-80 204H62Q87 204 99 219L110 232H135M255 232H280L291 219Q303 204 328 204H470', '#f4c463', 2.5)
    // Wide roof, glazed concourse, departure board and boarding doors.
    rect(left, 254, w, 138, grad(254, 138, '#73bcdc', '#cbeef2', '#fff2cd'))
    for (let x = Math.floor(left / 112) * 112; x < left + w; x += 112) {
      rect(x, 260, 4, 124, '#6d9db4')
      place(x, 0)
      path('M60 260H95L37 387H2Z', '#ffffff26')
      end()
    }
    slab(249, left, w)
    rect(30, 273, 190, 88, '#163652', 8)
    box(273, 282, 86, 104, '#eff6e4', 6)
    rect(281, 306, 70, 80, grad(306, 80, '#275476', '#8eb9ca'), 3)
    rect(315, 306, 3, 80, white)
    text('BOARDING', 316, 298, 11)
    floor(387, left, w)
    rect(left, 419, w, Math.max(0, top + h - 419), grad(419, 100, '#bbd6dd', '#83b9b2'))
    slab(409, left, w)
    if (w > 640) bench(-89, 398, 3)
    plant(249, 397, 0.85)
    rect(29, 100, 231, 35, midnight, 8)
    text(code, 41, 122, 16, gold, 'left')
    text(name, 91, 122, 14, white, 'left', 155)
  }
  return {
    rect,
    dot,
    path,
    line,
    text,
    grad,
    place,
    end,
    shadow,
    box,
    cloud,
    airfield,
    scenery,
    outstation,
    plant,
    counter,
  }
}
