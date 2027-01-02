import { useLayoutEffect, useRef } from 'react'
import type { Motion } from './RampControl'
import { drawPiston } from './piston'

type GateProps = {
  model: number
  registration: string
  color: string
  code: string
  dest: string
  gate: number
  phase: 'approach' | 'unload' | 'service' | 'board' | 'depart' | 'done'
  progress: number
  climb?: number
  services: number[]
  total: number
  boarded: number
  group: number
  cargo: boolean
  issue: boolean
  motion?: Motion
  distance: number
  level: number
  riders: number
  parked: boolean
  auto: boolean
  vip: boolean
  shops: number
}

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const mix = (a: number, b: number, n: number) => a + (b - a) * n
const ink = '#203956',
  white = '#fffefa',
  gold = '#ffbf36',
  metal = '#829eb9'

// The ramp is painted at one logical resolution, including the sloping edges.
function paint(ctx: CanvasRenderingContext2D, f: GateProps, t: number, reduced: boolean, elapsed: number) {
  const { phase, model, color, cargo, total, boarded, group } = f
  const p = f.progress
  const arriving = phase === 'approach',
    leaving = phase === 'depart'
  const open = phase === 'unload' || phase === 'service' || phase === 'board'
  const taxi = arriving || (leaving && (p > 0 || !!f.motion?.throttle))
  function r(x: number, y: number, w: number, h: number, c: string) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function line(x: number, y: number, u: number, v: number, c: string, size = 1) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y))
    for (let i = 0; i <= n; i++) r(mix(x, u, i / n), mix(y, v, i / n), 1, size, c)
  }
  // A quadrilateral between two horizontal spans, with pixel-stepped edges.
  function band(y: number, h: number, a: number, b: number, u: number, v: number, c: string) {
    for (let i = 0; i < h; i++) {
      const k = i / Math.max(1, h - 1)
      const x = Math.round(mix(a, u, k))
      r(x, y + i, Math.round(mix(b, v, k)) - x, 1, c)
    }
  }
  function text(s: string, x: number, y: number, c: string, size: number, max: number) {
    ctx.fillStyle = c
    ctx.font = `bold ${size}px monospace`
    ctx.fillText(s, x, y, max)
  }
  function wheel(x: number, y: number) {
    r(x - 3, y - 2, 7, 5, ink)
    r(x - 2, y - 3, 5, 7, ink)
    r(x - 1, y - 1, 3, 3, metal)
    r(x - 1, y - 1, 2, 1, white)
  }
  function backdrop() {
    const sky = ctx.createLinearGradient(0, 0, 0, 46)
    sky.addColorStop(0, '#52bef5')
    sky.addColorStop(0.72, '#b2f1ff')
    sky.addColorStop(1, '#ffedbc')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 320, 54)
    for (const [w, h] of [
      [26, 10],
      [22, 18],
      [18, 22],
      [10, 26],
    ])
      r(253 - w / 2, 18 - h / 2, w, h, '#fff5aa')
    r(244, 22, 18, 4, '#ffdc76')
    r(248, 26, 10, 4, '#ffdc76')
    for (const [start, y, rate] of [
      [40, 8, 1],
      [179, 3, 1.4],
      [283, 19, 2],
      [7, 26, 1.6],
    ]) {
      const x = ((start + 65 + t * rate) % 396) - 65
      r(x, y + 9, 51, 3, '#d8f7ff')
      r(x + 5, y + 6, 40, 4, white)
      r(x + 13, y + 3, 25, 4, white)
      r(x + 19, y, 13, 4, white)
      r(x + 38, y + 4, 5, 4, white)
      r(x - 6, y + 9, 61, 1, white)
    }
    for (const [x, y] of [
      [84, 29],
      [218, 28],
      [149, 13],
      [175, 23],
      [304, 28],
    ]) {
      const h = 51 - y
      band(y, h, x - 3, x + 3, x - h * 2, x + h * 2, '#89bbdd')
      band(y, h, x, x + 3, x - 11, x + h * 2, '#71a4ce')
      band(y, 10, x - 3, x + 3, x - 20, x + 20, '#f4feff')
      band(y + 7, 7, x - 14, x - 4, x - 26, x - 25, '#f4feff')
      band(y + 7, 6, x - 3, x + 9, x + 2, x + 3, '#d3f4ff')
    }
    for (let x = 0; x < 320; x++) {
      const y = 38 + Math.sin(x * 0.05) * 4 + Math.cos(x * 0.12) * 2
      r(x, y, 1, 14, '#5eabb6')
    }
    for (let i = 0; i < 19; i++) {
      const x = 183 + i * 8,
        h = 6 + ((i * 7) % 13)
      r(x, 50 - h, 7, h, '#5a90ac')
      r(x, 50 - h, 2, h, '#94c7d1')
      for (let j = 3; j < h; j += 4) r(x + 3, 50 - h + j, 3, 1, '#b3e2e5')
    }
    r(0, 47, 320, 8, '#40bccc')
    for (let i = 0; i < 28; i++) r(((i * 53 + t * 3) % 330) - 10, 48 + (i % 5), 4 + (i % 9), 1, '#9feced')
    const airport = f.climb === undefined ? f.code : f.dest
    if (airport === 'SFO') {
      for (const x of [63, 118]) {
        r(x, 19, 4, 32, '#b24441')
        r(x, 19, 2, 30, '#ff7350')
        r(x - 1, 18, 6, 2, '#ef533b')
        r(x - 2, 49, 8, 2, '#536f87')
      }
      for (let x = 25; x < 160; x++) {
        const k = (x - 65) / 55
        const y = k < 0 || k > 1 ? 20 + Math.min(Math.abs(k), Math.abs(k - 1)) * 37 : 20 + 65 * k * (1 - k)
        r(x, y, 1, 2, '#e65b43')
        if (x % 5 === 0) r(x, y, 1, 44 - y, '#c46352')
      }
      r(24, 43, 136, 3, '#ac433b')
      r(24, 43, 136, 1, '#ff8451')
    } else {
      // Give the two ends of the first route distinct silhouettes.
      const coast = ['LAX', 'SAN', 'MIA', 'HNL', 'SJD', 'CUN'].includes(airport)
      for (let i = 0; i < 9; i++) {
        const x = 50 + i * 12,
          h = 10 + ((i * 13 + airport.charCodeAt(0)) % 17)
        r(x, 48 - h, 11, h, '#648eb1')
        r(x, 48 - h, 3, h, '#8fc7dd')
        for (let y = 50 - h; y < 47; y += 4) r(x + 4, y, 6, 1, '#aeddef')
      }
      if (coast) {
        for (const [x, y] of [
          [48, 23],
          [61, 29],
          [135, 26],
          [270, 21],
          [294, 31],
        ]) {
          line(x, 51, x - 3, y, '#805e5b', 3)
          for (const side of [-1, 1]) {
            band(y - 4, 6, x - 3 + side * 6, x - 1 + side * 6, x - 4, x, '#24866d')
            line(x - 3, y, x - 3 + side * 10, y - 1, '#216c64', 3)
            line(x - 3 + side * 10, y - 1, x - 3 + side * 13, y + 3, '#216c64', 2)
          }
        }
      }
    }
    const fly = ((t * 9 + 142) % 390) - 35,
      alt = 19 - Math.round(fly * 0.048)
    r(fly, alt, 23, 3, white)
    r(fly + 21, alt + 1, 5, 2, white)
    r(fly, alt - 4, 4, 6, color)
    band(alt - 3, 4, fly + 6, fly + 10, fly + 11, fly + 16, '#e7f9ff')
    r(fly + 19, alt, 3, 1, ink)
    r(0, 53, 320, 7, '#84c76f')
    r(0, 56, 320, 5, '#69859e')
    for (let i = 0; i < 17; i++) r(i * 20, 58, 10, 1, white)
    // Radar mast and glazed control room.
    r(13, 25, 14, 42, '#e6f4f4')
    r(13, 25, 5, 42, metal)
    r(19, 25, 2, 42, '#b2cbdc')
    r(19, 5, 2, 13, ink)
    r(18, 4, 4, 2, '#ff5349')
    r(9, 12, 22, 5, white)
    band(16, 14, 3, 37, 9, 31, ink)
    band(18, 8, 5, 35, 8, 32, '#3186ad')
    for (let i = 10; i < 33; i += 6) line(i, 18, i + (i < 18 ? 1 : -1), 25, '#90e6fa')
    r(2, 15, 36, 2, '#f7ffff')
    r(8, 27, 24, 2, '#dce8e9')
    for (let y = 35; y < 60; y += 8) r(22, y, 4, 4, '#437195')
    r(0, 61, 320, 72, '#b5cadb')
    r(0, 61, 320, 3, '#e3edf1')
    for (const y of [71, 85, 104, 126]) r(0, y, 320, 1, '#9eb7cd')
    for (let x = 0; x < 340; x += 48) line(x, 64, x + (x - 160) * 0.27, 131, '#9eb7cd')
    r(0, 98, 320, 2, '#ffca48')
    r(0, 113, 320, 2, white)
    r(0, 126, 320, 2, white)
    for (let x = 2; x < 320; x += 18) r(x, 120, 10, 1, white)
    for (let x = 279; x < 320; x += 8) line(x, 126, x + 16, 114, white, 2)
  }

  function crate(x: number, y: number, i: number) {
    r(x - 6, y - 11, 13, 12, '#96512e')
    r(x - 5, y - 10, 11, 9, '#f69e47')
    r(x - 5, y - 10, 11, 2, '#ffd88c')
    r(x - 1, y - 10, 3, 10, '#ac6032')
    r(x + 2, y - 7, 3, 3, i % 2 ? white : '#91f0eb')
  }
  function person(x: number, y: number, i: number, walking = false, worker = false, left = false) {
    const hair = ['#53313b', '#232c4a', '#ae5931', '#ffba52'][i % 4]
    const skin = ['#ffca96', '#cc8258', '#935538', '#ffdaae', '#e7a070'][i % 5]
    const shirt = worker
      ? '#ff781e'
      : ['#f45260', '#2572dc', '#ffb41e', '#8056db', '#00a796', '#ff719f', '#fcf9ed'][i % 7]
    const step = walking ? Math.round(Math.sin(t * 15 + i)) : 0
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    if (left) ctx.scale(-1, 1)
    r(-4, 0, 10, 2, '#33426544')
    r(-3, -5, 2, 5 + step, ink)
    r(1, -5, 2, 5 - step, ink)
    r(-3, -1 + step, 3, 1, ink)
    r(1, -1 - step, 3, 1, ink)
    ctx.translate(0, walking ? -Math.abs(step) : Math.round(Math.sin(t * 2 + i * 3) * 0.55))
    r(-3, -10, 6, 6, shirt)
    r(-4, -9, 1, 4, shirt)
    r(-4, -6, 2, 2, skin)
    r(3, -8, 1, 3, skin)
    r(-3, -5, 6, 1, '#25295533')
    r(-3, -15, 7, 6, skin)
    r(-3, -16, 6, 2, hair)
    r(-4, -15, 3, 5, hair)
    r(-4, -15, 8, 2, hair)
    r(-2, -16, 4, 1, '#ffffff44')
    r(2, -12, 1, 2, ink)
    if (worker) {
      r(-4, -17, 8, 3, gold)
      r(-4, -15, 10, 1, '#ffe88b')
      r(-3, -7, 6, 1, '#fffcab')
      if (taxi || phase === 'done') {
        const up = Math.round(Math.sin(t * 5) * 2)
        line(3, -8, 6, -12 + up, gold, 2)
        line(6, -12 + up, 7, -17 + up, '#ff491f', 2)
      }
    } else if (i % 3 === 0) {
      r(-6, -8, 2, 5, ink)
      r(-8, -6, 5, 6, ink)
      r(-7, -5, 3, 4, '#55cbca')
    } else if (i % 3 === 1) r(-5, -10, 3, 6, '#843d50')
    ctx.restore()
  }

  // Keep the sill and wheel contact points fixed for every aircraft size.
  const width = [204, 219, 227, 238, 246, 250, 258, 254, 162, 174, 188, 197][model] ?? 210
  const piston = model === 8 || model === 9
  const tail = 157 - width / 2,
    nose = tail + width,
    door = nose - (piston ? Math.round((width * 55) / 174) : cargo ? 57 : 44)
  const single = piston || model === 10
  const prop = single || model === 11 || model < 2
  const high = [1, 4, 8, 10].includes(model)
  const jumbo = model === 6,
    swift = model === 7
  const top = jumbo ? 51 : cargo ? 55 : single ? 65 : 60
  const floor = 86,
    ground = 107
  const occupied =
    arriving || leaving
      ? 1
      : phase === 'unload'
        ? 1 - p
        : phase === 'board'
          ? (boarded + p * group) / Math.max(1, total)
          : 0
  function plane() {
    const dx = leaving ? 28 * p : arriving ? -Math.min(72, tail + 10) * (1 - p) : 0
    ctx.save()
    // The push job is the runway roll. Lift off when the engine starts the next leg.
    if (f.climb !== undefined && !reduced) {
      const lift = f.climb
      ctx.translate(185 + 52 * lift, 102 - 54 * lift)
      ctx.rotate(-0.22 * Math.sin(Math.PI * lift))
      ctx.scale(1 - lift * 0.44, 1 - lift * 0.44)
      ctx.translate(-157, -102)
    } else if (!reduced) ctx.translate(Math.round(dx), 0)
    if (arriving && (f.climb === undefined || reduced)) {
      // Descend onto the ramp as the real arrival clock counts down.
      const approach = reduced ? 0.5 : 1 - p
      ctx.translate(157, 107 - Math.round(approach * 54))
      ctx.scale(1 - approach * 0.44, 1 - approach * 0.44)
      ctx.translate(-157, -107)
    } else if (!leaving && !arriving) {
      r(tail + 8, 101, width - 10, 4, '#6986a4')
      r(tail + 28, 105, width - 58, 2, '#93acc2')
    }
    if (piston) {
      ctx.translate(tail, ground)
      ctx.scale(width / 174, 1)
      const gear = !arriving || p > 0 || (f.climb !== undefined && f.climb < 0.2)
      drawPiston(ctx, model, color, taxi && !reduced ? 19 * Math.cos(31 * t) : 19, gear, open, f.registration)
      ctx.restore()
      return
    }
    for (const x of [137, nose - 27]) {
      r(x - 2, 89, 4, 12, ink)
      r(x, 90, 1, 9, white)
      wheel(x, 100)
      if (x === 137 && !single) wheel(x + 7, 100)
    }
    const tip = top - (single ? 24 : 29)
    band(tip, top - tip + 10, tail + 2, tail + 19, tail + 16, tail + 61, ink)
    band(tip + 1, top - tip + 8, tail + 4, tail + 18, tail + 17, tail + 59, color)
    band(tip + 4, 4, tail + 5, tail + 22, tail + 6, tail + 26, gold)
    for (let i = 0; i < 3; i++)
      band(
        tip + 11 + i * 4,
        3,
        tail + 15 + i * 3,
        tail + 23 + i * 4,
        tail + 12 + i * 3,
        tail + 21 + i * 4,
        white,
      )
    if (model === 1 || model === 2) r(tail - 4, tip, 32, 3, '#b5cee0')
    const wing = high ? top + 1 : 84
    if (!single) {
      band(top - 12, 20, 108, 124, 148, 181, '#7494b7')
      band(top - 12, 4, 108, 124, 115, 132, white)
    }
    // Compound profile: long taper at the rear, rounded nose and tinted belly.
    const shell = (dy: number, c: string) => {
      band(top + dy, 7, tail + 39, nose - 36, tail + 9, nose - 20, c)
      band(top + 7 + dy, 10, tail + 7, nose - 19, tail + 10, nose - (single ? 12 : 6), c)
      band(top + 17 + dy, 85 - top - 17, tail + 11, nose - (single ? 11 : 5), tail + 29, nose, c)
      band(85 + dy, 8, tail + 31, nose, tail + 57, nose - 19, c)
    }
    shell(2, ink)
    shell(0, white)
    band(81, 5, tail + 28, nose - 12, tail + 34, nose - 1, '#d4e6f5')
    band(86, 7, tail + 34, nose - 2, tail + 57, nose - 19, '#92afcd')
    band(top - 2, 9, tail + 15, tail + 45, tail + 9, tail + 46, color)
    band(top + 7, 5, tail + 7, tail + 46, tail + 9, tail + 35, color)
    band(top + 12, 84 - top - 12, tail + 9, tail + 35, tail + 29, tail + 68, color)
    band(84, 5, tail + 29, nose - 2, tail + 45, nose - 10, color)
    r(tail + 48, 89, width - 63, 1, gold)
    band(top + 5, 9, nose - 35, nose - 24, nose - 32, nose - 11, ink)
    band(top + 6, 3, nose - 33, nose - 24, nose - 32, nose - 20, '#4698bf')
    line(nose - 25, top + 5, nose - 22, top + 13, white)
    r(nose - 39, top + 6, 4, 8, ink)
    r(nose - 39, top + 6, 4, 2, '#62b9d9')
    r(nose - 6, 82, 4, 2, '#ffdf65')
    if (!cargo) {
      const windows = [9, 13, 14, 16, 0, 18, 19, 15, 3, 3, 5, 7][model] || 8
      const span = door - tail - 72,
        w = Math.min(10, Math.floor(span / windows) - 2)
      for (let i = 0; i < windows; i++) {
        const x = door - 9 - w - (i * span) / windows
        for (const y of jumbo ? [57, 70] : [71]) {
          r(x - 1, y - 1, w + 2, 10, '#b4cede')
          r(x, y, w, 8, ink)
          r(x, y, w, 2, '#4986ad')
          if (i < Math.round(occupied * windows)) {
            r(x, y + 1, w, 6, '#ffb942')
            r(x, y + 1, w, 3, '#ffec99')
            r(x + 1, y + 5, Math.max(1, w - 2), 3, '#a56142')
          }
        }
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = door - 32 - i * 16
        r(x, 65, 15, 17, metal)
        r(x + 1, 66, 13, 15, '#deedf5')
        if (i < Math.round(occupied * 6)) crate(x + 7, 79, i)
      }
    }
    const dw = cargo ? 24 : 12
    r(door - dw / 2 - 1, 66, dw + 2, 21, metal)
    r(door - dw / 2, 67, dw, 19, open ? ink : white)
    if (open) r(door - dw / 2, 84, dw, 2, gold)
    else r(door - 3, 70, 6, 7, ink)
    if (!reduced && t % 1.5 < 0.25) r(167, top - 3, 4, 3, '#ff442e')
    const tipX = swift ? tail + 9 : high ? 101 : 83
    const end = high ? wing + 7 : 106
    if (high) line(115, end, 146, 91, ink, 2)
    band(wing, end - wing + 3, 135, swift ? 193 : 175, tipX, tipX + 26, '#557393')
    band(wing, end - wing, 135, swift ? 193 : 175, tipX, tipX + 27, '#d7e7f2')
    line(135, wing, tipX, end - 1, white, 2)
    r(tipX, end - 2, 24, 3, color)
    r(tipX, end - 2, 4, 2, '#ff5546')
    const hubX = single ? nose + 1 : 179,
      hubY = single ? 83 : high ? 78 : 93
    if (!single) {
      r(149, wing + 4, 17, 8, metal)
      r(146, hubY - 6, 31, 14, ink)
      r(143, hubY - 4, 36, 10, ink)
      r(145, hubY - 4, 30, 9, color)
      r(148, hubY - 6, 26, 12, color)
      r(148, hubY - 5, 25, 2, '#ffffff77')
      r(148, hubY + 3, 25, 3, '#12295766')
      r(172, hubY - 6, 6, 13, '#c6dae6')
      r(175, hubY - 4, 4, 9, ink)
    }
    if (prop) {
      const h = taxi && !reduced ? Math.round(15 * Math.cos(31 * t)) : 15
      line(hubX - 1, hubY - h, hubX + 1, hubY + h, ink, 2)
      line(hubX, hubY - h, hubX + 2, hubY + h, ink, 2)
      for (const s of [-1, 1]) r(hubX + s - 1, hubY + s * h, 3, 3, gold)
      r(hubX - 3, hubY - 2, 8, 5, metal)
      r(hubX - 2, hubY - 2, 6, 2, white)
    }
    ctx.restore()
  }
  function stairs() {
    r(door - 5, floor, 12, 3, ink)
    r(door - 5, floor, 12, 1, white)
    if (single) {
      for (let i = 1; i <= 3; i++) {
        r(door + i * 6, floor + i * 5, 9, 3, ink)
        r(door + i * 6, floor + i * 5, 9, 1, white)
      }
      return
    }
    if (cargo) {
      line(door + 4, floor, door + 37, ground, ink, 5)
      line(door + 4, floor, door + 37, ground, metal, 2)
    } else {
      for (let i = 0; i < 8; i++) {
        const x = door + 5 + i * 4,
          y = floor + i * 3
        r(x, y, 6, 5, ink)
        r(x, y, 6, 3, '#b1c8df')
        r(x, y, 6, 1, white)
        if (i % 3 === 0) r(x, y - 7, 1, 7, metal)
      }
      line(door + 4, floor - 8, door + 37, ground - 6, '#ff9f13', 2)
    }
    r(door + 32, ground + 3, 10, 3, ink)
  }
  function vehicle(type: number, progress: number) {
    const delay = type === 2 && f.issue
    if (!delay && (!progress || progress >= 1)) return
    const travel = reduced ? 0 : 1 - clamp(Math.min(progress, 1 - progress) * 4)
    const x = delay ? 270 : Math.round([31, 89, 149][type] + (type === 2 ? 180 : -150) * travel)
    const y = type === 2 ? 118 : 122
    const paint = ['#34baca', '#ff8837', '#118d79'][type]
    ctx.save()
    ctx.translate(x, y)
    if (type === 2) {
      if (!delay && !travel) {
        line(10, -13, -1, -22, ink, 2)
        line(-1, -22, 0, -27, ink, 2)
      }
      ctx.translate(42, 0)
      ctx.scale(-1, 1)
    }
    r(-3, 2, 47, 3, '#46527055')
    r(0, -6, 42, 7, ink)
    r(28, -16, 11, 13, gold)
    r(38, -10, 5, 8, gold)
    r(30, -14, 8, 7, ink)
    r(31, -13, 6, 3, '#68c8e8')
    r(41, -6, 2, 3, white)
    r(30, -18, 4, 2, t % 1 < 0.5 ? '#ff9523' : '#ef4820')
    if (type === 2) {
      r(3, -18, 21, 15, white)
      r(0, -15, 27, 9, white)
      r(8, -20, 9, 2, ink)
      r(0, -11, 27, 5, paint)
      r(11, -13, 5, 6, ink)
      r(12, -15, 3, 3, ink)
    } else {
      const lift = type === 1 && !travel ? 9 : 0
      line(2, -4, 22, -6 - lift, ink, 2)
      line(22, -4, 2, -6 - lift, ink, 2)
      r(0, -22 - lift, 27, 17, paint)
      r(0, -21 - lift, 27, 2, white)
      r(0, -8 - lift, 27, 2, '#19407044')
      if (type === 1) {
        r(7, -14 - lift, 14, 3, white)
        r(10, -16 - lift, 8, 2, white)
        r(13, -18 - lift, 2, 2, white)
        r(6, -10 - lift, 16, 1, white)
      } else {
        for (const u of [8, 18]) {
          r(u - 3, -13, 7, 1, white)
          r(u, -16, 1, 7, white)
          r(u - 1, -14, 3, 3, white)
        }
      }
    }
    for (const u of [5, 19, 35]) wheel(u, 0)
    if (delay) {
      r(7, -35, 13, 12, '#eb4434')
      r(9, -37, 9, 16, '#eb4434')
      r(12, -35, 3, 7, white)
      r(12, -27, 3, 3, white)
    }
    ctx.restore()
  }
  function terminal() {
    r(0, 130, 320, 30, '#ffe7c8')
    r(0, 130, 320, 3, '#fdfaf0')
    for (let i = 0; i < 16; i++) line(i * 23, 132, i * 23 - 4, 160, '#e8ccad')
    r(0, 145, 320, 1, '#e8ccad')
    r(0, 157, 320, 1, '#e8ccad')
    for (const [x, w] of [
      [0, 234],
      [294, 26],
    ]) {
      r(x, 124, w, 16, '#69c5e2ae')
      r(x, 124, w, 2, white)
      r(x, 138, w, 3, '#547791')
      for (let u = x + 5; u < x + w; u += 24) {
        r(u, 125, 2, 13, white)
        line(u - 2, 126, u - 9, 136, '#ffffff77', 2)
      }
    }
    r(0, 119, 70, 5, ink)
    r(0, 124, 66, 23, '#7e9cb5')
    r(0, 124, 62, 23, '#e3f5f6')
    r(5, 124, 54, 17, ink)
    r(7, 126, 20, 13, gold)
    text(`A${f.gate}`, 9, 136, ink, 11, 17)
    text(f.dest, 31, 136, white, 11, 25)
    person(49, 155, 1)
    r(22, 144, 39, 12, '#318fa7')
    r(21, 143, 41, 3, white)
    r(24, 154, 35, 2, ink)
    r(30, 139, 11, 6, ink)
    r(31, 140, 9, 3, '#74d6ef')
    for (const u of [73, 308]) {
      r(u - 6, 148, 12, 9, '#c36a40')
      r(u - 5, 148, 8, 8, '#f69958')
      r(u - 7, 147, 14, 3, '#ffbd78')
      r(u - 2, 131, 4, 16, '#167959')
      r(u - 7, 135, 6, 10, '#13ac79')
      r(u, 137, 8, 8, '#24865c')
      r(u + 3, 134, 5, 6, '#57cc67')
      r(u - 7, 135, 2, 6, '#83df79')
      r(u - 3, 140, 6, 7, '#19956a')
    }
    if (!cargo)
      for (let x = 89; x < 162; x += 16) {
        r(x + 2, 150, 2, 6, ink)
        r(x + 11, 150, 2, 6, ink)
        r(x, 140, 14, 12, ink)
        r(x, 139, 14, 9, '#237eb3')
        r(x, 139, 14, 2, '#65caf0')
        r(x, 148, 14, 2, '#50b2e1')
      }
    const moving = phase === 'board' ? Math.ceil(group * p) : 0
    const remaining = leaving || phase === 'done' ? 0 : Math.max(0, total - boarded - moving)
    for (let i = 0; i < Math.min(remaining, 10); i++) {
      const x = 231 - i * 15
      if (cargo) crate(x, 154, i)
      else person(x, 154, i + boarded + moving + f.gate)
    }
    person(280, 152, 3, true, true, true)
    r(268, 146, 17, 11, '#4e7694')
    r(267, 144, 19, 3, white)
    r(270, 141, 8, 4, ink)
    r(269, 148, 15, 6, '#91c5d8')
    r(269, 148, 2, 6, '#b7e4ef')
  }
  function transfer(fromCart = false, progress = p) {
    const unload = phase === 'unload'
    const count = Math.min(7, unload ? total : group)
    for (let j = 0; j < count; j++) {
      const i = unload ? count - j - 1 : j
      const k = progress * (1 + (count - 1) * 0.16) - i * 0.16
      if (k <= 0 || k >= 1) continue
      const d = unload ? k : 1 - k
      const a = clamp(d / 0.45),
        b = clamp((d - 0.45) / 0.55)
      const step = single ? 24 : 37
      const x = door + step * a + ((fromCart ? 225 : unload ? 328 : 247) - door - step) * b
      const y = floor + (ground - floor) * a + (fromCart ? 34 : 45) * b
      if (cargo) crate(x, y, i)
      else person(x, y, i + boarded + f.gate, true, false, !unload)
    }
  }
  function runway() {
    const power = f.motion?.throttle ?? 0
    const scroll = reduced ? 0 : power ** 2 * 410 + p * 920
    r(0, 75, 320, 85, '#4b637c')
    for (const y of [79, 123]) r(0, y, 320, 3, white)
    for (let x = -(scroll % 62); x < 320; x += 62) {
      r(x, 108, 31, 3, white)
      r(x + 6, 74, 4, 3, gold)
      r(x + 6, 125, 4, 3, gold)
    }
    plane()
    if (p > 0) return
    r(0, 129, 320, 31, ink)
    r(12, 139, 296, 11, '#809ab7')
    r(175, 139, 118, 11, gold)
    r(201, 137, 66, 15, '#19bc83')
    r(221, 137, 26, 15, '#a2ffe4')
    r(232, 134, 3, 21, ink)
    const cursor = 12 + power * 296
    r(cursor - 4, 134, 8, 21, '#122543')
    r(cursor - 2, 135, 4, 19, white)
  }
  function apron() {
    const automated = !reduced && f.auto && (phase === 'board' || phase === 'unload')
    const pos = f.motion?.position ?? (automated ? 1 - (1 - clamp(p * 3)) ** 2 : 1)
    const cam = reduced ? 0 : Math.max(0, f.distance - 190) * (1 - pos)
    const x = reduced ? 35 + pos * 190 : 225 - (1 - pos) * f.distance + cam
    ctx.save()
    ctx.translate(Math.round(cam), 0)
    if (cam > 0) {
      for (let i = 0; i < 3; i++) {
        const u = -330 + i * 104
        r(u, 63, 95, 43, '#7394b6')
        r(u + 4, 69, 88, 37, ink)
        r(u, 60, 95, 6, white)
        r(u + 4, 71, 88, 6, '#add5eb')
        text(i >= 3 - f.shops ? 'AIRPORT CAFÉ' : 'HANGAR', u + 9, 94, white, 10, 78)
      }
      ctx.save()
      ctx.translate(-165, 0)
      vehicle(2, 0.5)
      ctx.restore()
    }
    plane()
    if (open) stairs()
    const sign = `A${f.gate} · ${f.dest}`
    r(188, 20, 77, 20, ink)
    r(190, 22, 73, 16, '#ffcf47')
    text(sign, 194, 34, ink, 12, 65)
    band(40, 6, 219, 232, 225, 226, ink)
    ctx.restore()
    r(0, 121, 320, 39, '#506984')
    r(0, 121, 320, 2, white)
    for (let u = (cam % 32) - 32; u < 320; u += 32) r(u, 148, 16, 2, white)
    const bay = 225 + cam
    const half = (reduced ? 190 : f.distance) * 0.115
    r(bay - half, 122, 2 * half, 38, '#14956e')
    r(bay - half, 122, 3, 38, '#adffdd')
    r(bay + half - 3, 122, 3, 38, '#adffdd')
    r(bay - 2, 122, 4, 38, '#84f6cb')
    if (bay > 318) text(`A${f.gate} >`, 267, 138, white, 12, 50)
    const size = [37, 40, 51, 65, 84, 96][f.level]
    const paint = [gold, '#73e4ad', '#fff9ec', '#6ad3ff', '#ff9751', '#e8f7ff'][f.level]
    const left = x - size / 2
    const waiting = f.motion || !open ? 0 : automated ? clamp((p - 1 / 3) * 1.5) : p
    const boardedNow = phase === 'board' ? 1 - waiting : waiting
    const seats = Math.min(f.riders, Math.floor(size / 11))
    if (f.motion && phase === 'unload') {
      for (let i = 0; i < seats; i++) person(bay + 12 + i * 10, 119, i + f.gate, false, false, true)
    }
    r(left - 1, 142, size + 3, 6, ink)
    r(left, 125, size, 19, ink)
    r(left + 2, 126, size - 4, 16, '#c7efff')
    for (let i = 0; i < seats; i++) {
      const sx = left + 7 + i * 10
      if (i < Math.round(boardedNow * seats)) {
        const load = f.motion && !reduced ? clamp((elapsed + pos * 4 - i * 0.06) * 2) : 1
        person(sx + (1 - load) * (49 + i * 5), 144 - (1 - load) * 26, i + f.gate + boarded, load < 1)
        if (f.vip && !i) r(sx - 4, 127, 9, 3, '#e84464')
      }
    }
    r(left - 2, 123, size + 3, 3, paint)
    r(left, 138, size + 3, 7, paint)
    r(left + size - 2, 130, 3, 10, ink)
    r(left + size, 140, 4, 3, white)
    if (f.level >= 4) r(x - 3, 124, 6, 21, ink)
    wheel(left + 6, 146)
    wheel(left + size - 5, 146)
    if (f.motion) {
      const stop = x + (f.motion.stop - pos) * (reduced ? 190 : f.distance)
      const aligned = Math.abs(f.motion.stop - 1) <= 0.115
      if (aligned) {
        r(bay - half, 121, half * 2, 2, white)
        r(bay - half, 158, half * 2, 2, white)
      }
      band(151, 7, stop - 6, stop + 7, stop, stop + 1, white)
    } else if (!reduced && open && waiting > 0) transfer(true, waiting)
  }
  backdrop()
  if (leaving) return runway()
  if (f.motion || (f.parked && !cargo && phase !== 'service')) return apron()
  if (phase !== 'done') plane()
  if (open) stairs()
  for (const x of [51, 193, 290]) {
    r(x - 4, 110, 9, 2, '#b44528')
    band(103, 7, x - 1, x + 2, x - 3, x + 4, '#ff6825')
    r(x - 2, 106, 5, 2, white)
  }
  person(66, 115, 3, false, true, true)
  if (phase === 'service') {
    for (let i = 0; i < 3; i++) vehicle(i, f.services[i])
    const bags = f.services[3]
    if (bags > 0 && bags < 1) {
      const x = reduced ? 210 : Math.round(210 + 116 * (1 - clamp(Math.min(bags, 1 - bags) * 4)))
      r(x, 117, 47, 4, ink)
      r(x, 116, 46, 2, gold)
      for (const n of [4, 25, 39]) wheel(x + n, 121)
      for (let i = 0; i < 3; i++) {
        const u = x + i * 10
        r(u + 2, 105, 5, 5, ink)
        r(u, 107, 9, 9, ['#ef5862', '#3483bd', '#ffd351'][i])
        r(u + 2, 107, 2, 9, '#ffffff66')
      }
      r(x + 32, 108, 13, 9, gold)
      r(x + 34, 104, 9, 7, ink)
      r(x + 35, 105, 7, 4, '#74d6ef')
    }
  }
  terminal()
  if (!reduced && (phase === 'board' || phase === 'unload') && p > 0) transfer()
}

export function GateScene(props: GateProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef(props)
  const render = useRef<() => void>(() => {})
  useLayoutEffect(() => {
    target.current = props
    render.current()
  }, [props])
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d', { alpha: false })
    if (!ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const started = performance.now()
    let frame = 0,
      last = 0,
      shown = target.current
    function draw(now: number) {
      const f = target.current,
        still = motion.matches
      // Smooth only within the same action. Gate changes and group resets snap.
      const k =
        still || f.gate !== shown.gate || f.phase !== shown.phase || f.boarded !== shown.boarded
          ? 1
          : clamp((now - last) / 110)
      const smooth = (a: number, b: number) => (b === 0 || b === 1 ? b : mix(a, b, k))
      shown = {
        ...f,
        progress: smooth(shown.progress, f.progress),
        services: f.services.map((v, i) => smooth(shown.services[i], v)),
      }
      paint(ctx!, shown, still ? 0 : now / 1000, still, (now - started) / 1000)
      last = now
    }
    function tick(now: number) {
      if (now - last >= 1000 / 24) draw(now)
      frame = requestAnimationFrame(tick)
    }
    function start() {
      cancelAnimationFrame(frame)
      draw(performance.now())
      if (!motion.matches) frame = requestAnimationFrame(tick)
    }
    render.current = () => {
      if (motion.matches) draw(performance.now())
    }
    motion.addEventListener('change', start)
    start()
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener('change', start)
      render.current = () => {}
    }
  }, [])
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`Gate A${props.gate} at ${props.code} · ${props.phase} · next departure to ${props.dest}`}
      width={320}
      height={160}
      style={{ display: 'block', width: '100%', height: 'auto', imageRendering: 'pixelated' }}
    />
  )
}
