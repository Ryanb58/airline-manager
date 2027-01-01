/**
 * Static Airline Manager relief atlas. A small overview covers the viewport while
 * regional sheets decode. Map units are fractions of one Web Mercator world.
 * See scripts/atlas.md for sources and offline generation.
 */
type Sheet = { image: HTMLImageElement; status: 'loading' | 'failed' | 'ready' }
const sheets = new Map<string, Sheet>()

function sheet(name: string) {
  let tile = sheets.get(name)
  if (!tile) {
    const image = new Image()
    const next: Sheet = {image, status: 'loading'}
    image.decoding = 'async'
    image.onload = () => {
      // Avoid synchronously decoding several 1Mpx sheets on the pinch frame.
      const ready = () => { next.status = 'ready' }
      if (image.decode) void image.decode().then(ready, ready)
      else ready()
    }
    image.onerror = () => { next.status = 'failed' }
    image.src = `/atlas/${name}.webp`
    tile = next
  }
  // Insertion order doubles as a tiny LRU.
  sheets.delete(name)
  sheets.set(name, tile)
  return tile
}

/** Return false until the visible tiles finish loading; caller can then
 * cache the rendered background until the next camera change. */
export function paintAtlas(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  lon: number, lat: number, scale: number
): boolean {
  if (!(width > 0 && height > 0 && scale > 0)) return true
  const dpr = ctx.getTransform().a
  const x = .5 + lon / 360
  const y = .5 - Math.asinh(Math.tan(lat * Math.PI / 180)) / (2 * Math.PI)
  const x0 = x - width / (2 * scale), x1 = x + width / (2 * scale)
  const y0 = y - height / (2 * scale), y1 = y + height / (2 * scale)
  // Snap both edges to the same device pixel: no interpolation cracks when
  // panning across a page boundary at a fractional pinch zoom.
  const px = (u: number) => Math.round(u * scale * dpr) / dpr
  function draw(image: HTMLImageElement, i: number, j: number, n: number) {
    const left = px(i / n - x0), top = px(j / n - y0)
    const right = px((i+1) / n - x0), bottom = px((j+1) / n - y0)
    ctx.drawImage(image, left, top, right-left, bottom-top)
  }
  let pending = false, missing = false
  const pages: [HTMLImageElement, number, number, number][] = []
  function page(name: string, i: number, j: number, n: number) {
    const {image, status} = sheet(name)
    if (status === 'ready') pages.push([image, i, j, n])
    else {
      missing = true
      if (status === 'loading') pending = true
    }
  }
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'low'
  const world = sheet('world')

  // Limit concurrent sheets in unusually wide desktop or high-DPI views.
  // Only request the best resolution needed; the overview is the fallback.
  const zoom = scale * dpr
  for (const n of [16, 4]) {
    if (zoom <= (n === 16 ? 4600 : 1400)) continue
    const left = Math.floor(x0*n), right = Math.ceil(x1*n)
    const top = Math.max(0, Math.floor(y0*n)), bottom = Math.min(n, Math.ceil(y1*n))
    if ((right-left) * (bottom-top) > 16) continue
    const detail = n === 16 && zoom >= 15500 &&
      (Math.ceil(x1*32)-Math.floor(x0*32)) * (Math.ceil(y1*32)-Math.floor(y0*32)) <= 16
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const col = ((i % n) + n) % n
        if (detail && col >= 2 && col <= 3 && j >= 5 && j <= 6) {
          // The home region has an additional 32k-equivalent relief plate.
          for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
            const u = 2*i+a, v = 2*j+b
            if (u+1 > x0*32 && u < x1*32 && v+1 > y0*32 && v < y1*32)
              page(`h${2*col+a}-${v}`, u, v, 32)
          }
        } else page(`${n === 16 ? '' : 'm'}${col}-${j}`, i, j, n)
      }
    }
    break
  }
  // Do not magnify the world overview behind every fully loaded frame.
  // Across a zoom threshold reuse any adjacent resolution still in memory;
  // this avoids a flash of coarse artwork while new sheets are decoding.
  if (missing || pages.length === 0) {
    if (world.status === 'loading') pending = true
    if (world.status === 'ready') {
      for (let i = Math.floor(x0); i < Math.ceil(x1); i++) draw(world.image, i, 0, 1)
    }
    if (missing) {
      for (const [name, tile] of sheets) {
        if (tile.status !== 'ready' || name === 'world') continue
        if (pages.some(([image]) => image === tile.image)) continue
        const n = name.startsWith('m') ? 4 : name.startsWith('h') ? 32 : 16
        const [col, j] = name.replace(/^[mh]/, '').split('-').map(Number)
        if (j+1 <= y0*n || j >= y1*n) continue
        const i = col + n * Math.floor(x0 - col/n)
        if (i+1 > x0*n) draw(tile.image, i, j, n)
        if (i+n < x1*n) draw(tile.image, i+n, j, n)
      }
    }
  }
  for (const args of pages) draw(...args)
  ctx.restore()
  while (sheets.size > 18) sheets.delete(sheets.keys().next().value!)
  return !pending
}
