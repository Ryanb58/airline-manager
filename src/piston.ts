// Shared side elevation for the two four-seaters. The wheel contact line is
// y=0, the nose is x=174 and the cabin sill is 21 units above the ramp.
export function drawPiston(
  ctx: CanvasRenderingContext2D,
  model: number,
  paint: string,
  blade: number,
  gear: boolean,
  open = false,
  registration = '',
) {
  const high = model === 8
  const ink = '#193451',
    white = '#fcfdff',
    silver = '#abc4dd'
  function shape(d: string, fill: string, edge = '') {
    const path = new Path2D(d)
    ctx.fillStyle = fill
    ctx.fill(path)
    if (edge) {
      ctx.strokeStyle = edge
      ctx.stroke(path)
    }
  }
  ctx.save()
  ctx.lineWidth = 1
  ctx.lineJoin = 'round'
  if (gear || high) {
    shape('M87-19L81-4H84L91-17 M154-19L157-4H160L158-20', ink)
    for (const x of [82, 158]) {
      ctx.beginPath()
      ctx.arc(x, -4, 4, 0, Math.PI * 2)
      ctx.fillStyle = ink
      ctx.fill()
      ctx.fillStyle = silver
      ctx.fillRect(x - 1, -5, 2, 2)
    }
  }
  shape('M10-31L3-65H17Q21-65 24-60L45-34Z', paint, ink)
  shape('M10-47L22-58L18-51L25-54L15-44Z', white)
  const body = high
    ? 'M4-35L74-39L94-50H132L148-34L169-32Q174-31 174-26V-21Q173-16 163-16H91L4-31Z'
    : 'M4-35L74-37Q111-64 148-34L169-32Q174-31 174-26V-21Q173-16 163-16H91L4-31Z'
  shape(body, white, ink)
  shape('M5-34L90-25Q137-19 174-28V-21Q173-16 163-16H91L5-31Z', paint)
  shape('M35-30Q131-15 170-25Q140-15 35-30', white)
  shape('M7-35L31-33L20-29H0Z', silver, ink)
  shape(high ? 'M85-35L96-47H130L144-34Z' : 'M84-34Q111-58 144-34Z', ink)
  shape('M105-48H107V-33H105Z M127-48H129L133-33H131Z', white)
  shape('M111-43L123-44L111-38Z M133-40L140-35H135Z', '#6998bc')
  shape('M154-29H157L156-25H153Z M159-29H162L161-25H158Z', ink)
  if (open) shape('M109-43H126L129-21H109Z', ink, silver)
  else shape('M110-31H116V-29H110Z', ink)
  if (registration) {
    ctx.fillStyle = ink
    ctx.font = 'bold 7px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(registration, 69, -33, 29)
  }
  if (high) {
    shape('M82-45L98-17H101L85-45Z', silver, ink)
    shape('M95-51H131L98-44H65Z', white, ink)
    shape('M65-44L76-47H107L98-44Z', paint)
  } else {
    shape('M87-23H119L97-7H69Z', '#e3eff9', '#6584a4')
    shape('M74-10H101L97-7H69Z', paint)
  }
  ctx.fillStyle = ink
  ctx.fillRect(175, -25 - Math.abs(blade), 2, 2 * Math.abs(blade))
  ctx.fillStyle = paint
  ctx.fillRect(173, -28, 7, 6)
  ctx.restore()
}
