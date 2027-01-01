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
  const rect = (x: number, y: number, w: number, h: number, color: Paint, r = 0) => {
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
    for (let j = 0; j < 9; j++) {
      place(0, -17, 0.8 + (j % 3) * 0.13)
      c.rotate((j - 4) * 0.29)
      path('M0 1Q-13-12 1-33Q12-9 0 1', ['#005b68', '#11826a', '#7ac958', '#15a974'][j % 4])
      line(0, 0, 1, -26, '#f0ffc85e')
      end()
    }
    box(-10, -19, 20, 19, grad(-18, 17, '#f9f3df', '#c1cad6'), 5)
    box(-12, -21, 24, 5, white)
    end()
  }
  const bench = (x: number, y: number, count: number, tone = '#447fba') => {
    place(x, y)
    shadow(count * 12, 0, count * 13, 3)
    rect(0, -9, count * 24, 4, midnight)
    for (let i = 0; i < count; i++) {
      const a = i * 24
      box(a + 2, -27, 21, 17, tone, 4)
      box(a + 2, -13, 22, 6, tone)
      rect(a, -17, 3, 10, '#7694af')
      rect(a + 4, -7, 3, 7, ink)
    }
    end()
  }
  function skyline() {
    for (let i = -20; i <= 20; i++) {
      const h = 14 + cycle(i * 51, 17) + cycle(i * 89, 15)
      const x = 321 + i * 12
      rect(x, 132 - h, 13, h, '#94c6da')
      rect(x, 133 - h, 5, h, '#bae4e8')
    }
    for (let i = 0; i < 10; i++) {
      const h = 13 + ((7 * i) % 19),
        x = 244 + i * 17
      rect(x, 131 - h, 15, h, '#5697b9')
      rect(x, 131 - h, 8, h, '#7fb3cc')
      for (let j = 4; j < h; j += 5) rect(x + 1, 130 - h + j, 12, 1, '#dbeedf91')
    }
    path('M270 134L280 76L289 134M311 133Q311 66 321 66Q331 66 331 134', '#6aa5c7')
    path('M270 134L280 76L279 134M311 133Q311 66 321 66L319 133', '#b2dce6')
    for (let i = 76; i < 122; i += 4) rect(314, i, 13, 1, '#fff6')
  }
  function bridge() {
    path('M-50 115Q10 110 48 70Q93 145 154 84Q176 111 243 119', '#d45346', 2)
    path('M-50 115Q10 111 59 71Q104 143 161 84Q178 111 245 119', '#ec8062', 1.4)
    for (let i = 0; i < 19; i++) {
      const t = i / 19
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
          (i + 3 * j) % 7 === 0 ? '#ffdb73' : '#2e6693',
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
  function campus(l: Campus) {
    for (let i = 0; i < 8; i++) {
      const key = ['cargo', 'museum', 'hangar', 'academy', 'lab', 'ops', 'hotel', 'tower'][i],
        v = l[key]
      if (!v) continue
      const x = 18 + i * 46,
        h = [25, 28, 30, 32, 27, 37, 48, 72][i] + 6 * v,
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
      box(-1, 0, 44, 5, tone)
      if (i >= 3) windows(3, 6, 37, h - 8, 4, Math.floor((h - 6) / 8))
      else {
        rect(3, 10, 35, h - 10, '#26476e')
        for (let j = 0; j < 3; j++) rect(4, 9 + j * 3, 33, 2, '#7cb2c4')
      }
      if (i === 0)
        for (let j = 0; j < v + 2; j++) box(6 * j, h - 8 - (j % 2) * 5, 8, 12, ['#f09d40', coral][j % 2])
      if (i === 1) {
        line(3, h - 8, 36, h - 8, gold, 2)
        dot(20, h - 10, 5, coral)
        dot(20, h - 11, 2, white)
      }
      rect(1, 4, 40, 10, ink, 2)
      text(['CARGO', 'MUSEUM', 'TECH', 'PILOTS', 'R & D', 'OPS', 'HOTEL', 'HQ'][i], 21, 12, 8, white)
      end()
    }
  }
  function marquee(x: number, y: number, w: number, color: string) {
    for (let i = 0; i < 10; i++) {
      const a = x + (i * w) / 10
      rect(a, y, w / 10 + 0.3, 16, i % 2 ? white : color)
      dot(a + w / 20, y + 15, w / 20, i % 2 ? '#f3e5d1' : color, 5)
      rect(a, y + 8, w / 10, 5, '#44214d13')
    }
  }
  function counter(x: number, y: number, col: string, v: number) {
    place(x, y)
    shadow(0, 1, 52)
    box(-45, -26, 90, 26, col)
    for (let i = -40; i < 40; i += 7) rect(i, -24, 2, 24, '#06153924')
    box(-49, -29, 98, 6, '#fff4d2')
    box(24, -40, 18, 11, midnight)
    rect(27, -38, 12, 4, '#59e2de')
    for (let i = 0; i < v; i++) dot(i * 9 - (v - 1) * 4, -13, 3, gold)
    end()
  }
  function shop(i: number, v: number, l: Campus) {
    const center = 65 + i * 130
    place(center, 0)
    if (!v) {
      if (i === 1) {
        // mural
        box(-45, 466, 90, 51, '#fff8e5')
        rect(-42, 469, 84, 45, grad(469, 45, '#138bbd', '#53c8d8', '#ffdc84'))
        dot(23, 482, 10, gold)
        path('M-42 507Q-19 478 0 499T42 497V514H-42', '#018183')
        path('M-42 507Q-18 492 0 505T42 502V514H-42', '#185480')
        text('F L Y', -18, 484, 13, white)
        text('CALIFORNIA', 0, 511, 7, white)
        bench(-47, 541, 4)
      } else if (!i) {
        box(-32, 473, 46, 67, '#eb6351', 4)
        rect(-28, 478, 28, 43, ink)
        for (let j = 0; j < 4; j++)
          for (let a = 0; a < 4; a++)
            box(-26 + a * 6, 480 + j * 10, 4, 8, [gold, coral, '#15bbb6', white][(a + j) % 4])
        rect(4, 488, 7, 7, ink)
        box(-22, 526, 24, 8, ink)
        plant(35, 542)
      } else {
        bench(-35, 541, 3)
        plant(44, 540)
        box(-29, 473, 58, 30, ink)
        text('LOUNGE', 0, 486, 10, white)
        text('site available', 0, 496, 7, gold)
      }
    } else {
      const tone = [sea, '#ee5d56', '#804692'][i]
      rect(-59, 447, 118, 88, ['#be743e', '#f9b864', '#3b487d'][i])
      rect(-59, 465, 118, 70, '#2319403c')
      if (i !== 2) marquee(-59, 447, 118, tone)
      else {
        for (let j = -55; j < 59; j += 8) rect(j, 447, 3, 84, '#48355f')
        dot(0, 462, 39, '#ffc63e1a')
      }
      box(-44, 452, 88, 23, i === 2 ? '#3b285a' : tone, 7)
      text(['FOG BELL', 'GIFTS', 'VIP CLUB'][i], 0, 468, 14, i === 2 ? gold : white)
      if (!i) {
        box(-49, 478, 44, 25, '#4c342e')
        for (let j = 0; j < 3; j++) {
          line(-44, 483 + j * 7, -25 + j * 3, 483 + j * 7, white, 1.5)
          dot(-11, 483 + j * 7, 1.5, gold)
        }
        box(13, 481, 36, 21, coral)
        rect(17, 491, 27, 10, midnight)
        for (let j = 0; j < 2 + v; j++) box(15 + j * 7, 476, 6, 6, white)
        counter(0, 539, '#ae6030', v)
        for (let a = 0; a < v; a++) {
          dot(-32 + 8 * a, 507, 5, white, 4)
          rect(-36 + 8 * a, 502, 8, 4, white)
        }
      }
      if (i === 1) {
        for (let j = 0; j <= v; j++)
          for (let a = 0; a < 2; a++) {
            const x = 30 - a * 74,
              y = 478 + 7 * j
            rect(x, y + 6, 22, 3, '#924131')
            for (let q = 0; q < 4; q++) box(x + q * 6, y, 5, 6, [sea, white, coral, '#2578c6'][(q + j) % 4])
          }
        counter(0, 539, '#e43f51', v)
        for (let j = 0; j < 2 * v; j++) box(-43 + j * 8, 501 - (j % 2) * 3, 8, 10, [gold, sea][j % 2])
      }
      if (i === 2) {
        bench(-45, 541, 3, '#aa77af')
        plant(39, 540)
        for (let j = 0; j < v; j++) {
          line(-37 + j * 28, 477, -37 + j * 28, 492, gold)
          dot(-37 + j * 28, 495, 4, '#fff2a7')
        }
      }
    }
    if (!l.intl) rect(-65, 453, 3, 86, '#668cad49')
    end()
  }
  function floor(y: number, left: number, width: number) {
    rect(left, y, width, 55, grad(y, 55, '#95b2c8', '#e5edf2', '#b8ccdb'))
    for (let i = Math.floor(left / 30) * 30; i < left + width; i += 30)
      line(i, y, i + (i - 195) * 0.12, y + 55, '#45799638')
    for (let i = 3; i < 55; i += 12) rect(left, y + i, width, 1, '#4579962e')
  }
  function slab(y: number, left: number, w: number) {
    rect(left, y, w, 18, grad(y, 18, '#eef3eb', '#7c9fbc', '#324e77', '#162f53'))
    rect(left, y + 4, w, 3, '#46729b')
    for (let i = Math.floor(left / 90) * 90; i < left + w; i += 90) box(i + 20, y + 11, 49, 4, '#fff4bb')
  }
  function scenery(l: Campus, left: number, w: number, top: number, h: number) {
    // sky, foothills and the bay
    rect(left, top, w, h, grad(-70, 220, '#319def', '#81ddff', '#fff5cb'))
    dot(106, 69, 40, '#fff6c345')
    dot(106, 69, 24, '#fffcd9')
    for (let i = Math.floor(left / 390); i < 1 - left / 390; i++) {
      place(i * 390, 0)
      cloud(6, 88, 0.9)
      cloud(248, 72, 0.68)
      cloud(393, 67, 1.2)
      if (i) cloud(132, 18, 1.3)
      for (let j = 0; j < 2; j++) {
        place(0, j * 12)
        path('M-40 122Q27 56 98 108Q141 71 225 112Q286 75 338 91L420 101V145H-40', j ? '#67b6ae' : '#8ac5cc')
        end()
      }
      end()
    }
    rect(left, 130, w, 37, grad(130, 37, '#34b0c8', '#68e0df', '#219fc4'))
    for (let i = 0; i < w / 4; i++)
      rect(left + cycle(i * 151, w), 132 + (i % 27), (i % 13) + 1, 1, i % 3 ? '#fff7' : '#087d9e67')
    skyline()
    bridge()
    rect(left, 161, w, 25, '#7ab460')
    for (let i = 0; i < w / 6; i++) {
      const x = left + i * 6
      dot(x, 163, 7 + (i % 6), i % 2 ? '#459470' : '#398573')
      dot(x, 159, 6, '#73bd72')
    }
    tower()
    campus(l)
    // runway, apron and service road
    rect(left, 172, w, 126, grad(172, 120, '#bccdd8', '#d9e3e4', '#acbbd0'))
    rect(left, 174, w, 18, '#63758f')
    rect(left, 175, w, 1, white)
    rect(left, 189, w, 1, white)
    for (let i = Math.floor(left / 60) * 60; i < left + w; i += 60) {
      rect(i, 182, 28, 2, white)
      dot(i, 191, 1.5, gold)
      line(i, 196, i + (i - 195) * 0.26, 273, '#6a8ba548')
    }
    for (let j = 0; j < 4; j++) rect(left, 201 + 19 * j, w, 1, '#69839e42')
    path('M-20 201H95Q130 201 140 219L150 234Q162 251 198 251H410', gold, 3)
    rect(278, 234, 3, 33, gold)
    for (const [x, y] of [
      [15, 250],
      [359, 228],
      [373, 256],
      [78, 216],
    ]) {
      shadow(x, y, 6, 1.5)
      path(`M${x - 4} ${y}l4 -12l4 12`, coral)
      rect(x - 2, y - 6, 4, 3, white)
      rect(x - 5, y - 1, 10, 2, ink)
    }
    rect(left, 273, w, 28, '#74849a')
    rect(left, 271, w, 2, white)
    for (let i = left; i < left + w; i += 34) rect(i, 282, 17, 2, white)
    // Departure level
    rect(left, 291, w, 300, grad(300, 210, '#2e84af', '#b5ecf3', '#f4f2de'))
    floor(387, left, w)
    floor(527, left, w)
    for (let i = Math.floor(left / 50) * 50; i < left + w; i += 50) {
      place(i, 0)
      path('M0 306H17L-14 387H-31M25 306H31L0 387H-6', '#fff4')
      rect(0, 303, 5, 85, '#4a7499')
      rect(0, 303, 2, 85, white)
      end()
    }
    rect(left, 363, w, 3, '#7ea6bd')
    rect(left, 387, w, 4, '#7293b1')
    slab(290, left, w)
    slab(433, left, w)
    for (let i = Math.floor(left / 130); i < Math.ceil((left + w) / 130); i++) {
      if (i < 0 || i > 2) {
        const x = i * 130
        bench(x + 10, 402, 3)
        plant(x + 101, 403)
        bench(x + 25, 545, 4, '#328e8a')
        plant(x + 12, 546)
        if (i % 2) {
          box(x + 29, 466, 76, 44, midnight)
          rect(x + 32, 469, 70, 38, grad(469, 38, '#ffae68', '#ffed91'))
          dot(x + 82, 481, 8, white)
          place(x + 32, 469)
          path('M0 32L16 17L28 31L40 15L64 38H0', '#008580')
          path('M14 38L44 28L46 32L70 26V38', ink)
          end()
        } else {
          box(x + 28, 468, 85, 23, midnight)
          text('ARRIVALS', x + 70, 484, 12, gold)
          line(x + 50, 307, x + 50, 321, ink, 3)
          box(x + 14, 318, 74, 25, gold)
          text('S F O', x + 50, 335, 16, ink)
        }
      }
    }
    bench(33, 400, 4)
    plant(12, 402, 1.23)
    plant(148, 400, 0.84)
    bench(174, 395, 2)
    for (let i = 0; i < 3; i++) shop(i, l[['cafe', 'gift', 'vip'][i]], l)
    for (let j = 0; j <= 3; j++) {
      const a = j * 130 - 5
      box(a, 451, 10, 87, '#8aacc3')
      rect(a + 2, 453, 3, 84, '#eafaef')
    }
    // Gate arch
    const blue = l.intl ? '#044c72' : '#1360b9'
    box(290, 315, 91, 90, blue, 10)
    rect(299, 327, 73, 81, '#173858')
    rect(302, 330, 67, 78, grad(330, 78, '#1c4c73', '#436387'))
    line(315, 292, 315, 317, midnight, 4)
    line(355, 292, 355, 317, midnight, 4)
    box(283, 309, 103, 27, l.intl ? '#053a60' : gold, 5)
    text(l.intl ? 'INTL   B' + l.intl : 'GATE   A' + l.hub, 335, 328, 17, l.intl ? gold : ink)
    box(250, 382, 46, 25, blue)
    box(247, 378, 52, 7, white)
    box(254, 365, 20, 14, ink)
    rect(257, 367, 14, 7, '#49749d')
    rect(257, 392, 31, 3, gold)
    rect(left, 578, w, top + h - 578, grad(578, 140, '#345c7f', '#6184a3', '#c5dae6'))
    for (let i = Math.floor(left / 60) * 60; i < left + w; i += 60) {
      rect(i, 581, 4, 69, '#345879')
      rect(i, 581, 1, 69, '#7197b3')
    }
    floor(632, left, w)
    slab(572, left, w)
    slab(680, left, w)
    rect(left, 696, w, top + h - 695, '#465d79')
    for (let i = Math.floor(left / 72) * 72; i < left + w; i += 72) {
      rect(i, 696, 67, 6, gold)
      rect(i, 743, 30, 3, '#d1d9e5')
      if (i % 144 === 0) plant(i + 20, 785, 1.14)
    }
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
    rect(left, 145, w, 37, '#829761')
    rect(left, 155, w, 27, '#5a7088')
    rect(left, 157, w, 1, white)
    rect(left, 179, w, 1, white)
    for (let x = Math.floor(left / 52) * 52; x < left + w; x += 52) {
      rect(x, 167, 28, 2, white)
      dot(x, 183, 1.4, gold)
    }
    rect(left, 187, w, 71, grad(187, 71, '#cad8dd', '#a3b6c6'))
    rect(left, 221, w, 1, '#6c869963')
    path('M5 233H76Q93 233 105 219L125 196H279Q296 196 309 219L327 233H386', '#ffd579', 2.5)
    for (const x of [107, 279]) {
      line(x, 216, x, 243, '#f9dc79', 2)
      line(x - 9, 242, x + 9, 242, '#f9dc79', 2)
    }
    // Wide roof, glazed concourse, departure board and boarding doors.
    rect(left, 254, w, 138, grad(254, 138, '#5d93b0', '#bbddee', '#e5ebdd'))
    for (let x = Math.floor(left / 64) * 64; x < left + w; x += 64) {
      rect(x, 260, 5, 124, '#4f718e')
      place(x, 0)
      path('M46 274H57L21 376H8Z', '#ffffff29')
      end()
    }
    box(left, 247, w, 17, '#e9f5f6')
    box(30, 273, 190, 88, '#102d46', 8)
    box(273, 282, 86, 104, '#eff6e4', 6)
    rect(281, 306, 70, 80, grad(306, 80, '#275476', '#8eb9ca'), 3)
    rect(315, 306, 3, 80, white)
    text('BOARDING', 316, 298, 11)
    rect(left, 387, w, 20, '#beced1')
    box(left, 404, w, 14, '#7d9bb0')
    rect(left, 419, w, Math.max(0, top + h - 419), '#536c84')
    for (let x = Math.floor(left / 72) * 72; x < left + w; x += 72) {
      rect(x, 448, 26, 2, '#b3c8d5')
      if (x % 144 === 0) plant(x + 12, 482, 0.74)
    }
    box(29, 100, 231, 35, midnight, 8)
    text(code, 41, 122, 16, gold, 'left')
    text(name, 91, 122, 14, white, 'left', 155)
  }
  return { rect, dot, path, line, text, grad, place, end, shadow, box, cloud, scenery, outstation, plant }
}
