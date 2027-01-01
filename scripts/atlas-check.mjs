// Standalone atlas coverage checks. Requires the project's Playwright Chromium.
import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import ts from 'typescript'

const dir = new URL('../public/atlas/', import.meta.url)
const assets = new Set(await readdir(dir))
const expected = ['world.webp']
for (const [level, x0, y0, n] of [['', 0, 0, 16], ['m', 0, 0, 4], ['h', 4, 10, 4]]) {
  for (let x=x0; x<x0+n; x++) for (let y=y0; y<y0+n; y++) expected.push(`${level}${x}-${y}.webp`)
}
for (const file of expected) assert(assets.has(file), `Missing atlas sheet: ${file}`)
const src = await readFile(new URL('../src/atlas.ts', import.meta.url), 'utf8')
const script = ts.transpileModule(src, {
  compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS}
}).outputText
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const failures = []
  await page.route('**/*', async route => {
    const url = route.request().url()
    if (url === 'https://atlas.invalid/') {
      return route.fulfill({contentType: 'text/html', body: '<!doctype html><canvas></canvas>'})
    }
    const name = url.slice('https://atlas.invalid/atlas/'.length)
    if (assets.has(name)) {
      return route.fulfill({contentType: 'image/webp', body: await readFile(new URL(name, dir))})
    }
    failures.push(url)
    return route.abort()
  })
  await page.goto('https://atlas.invalid/')
  await page.addScriptTag({content: `const exports = {}; ${script}`})
  for (const camera of [
    [390,844,-120.1,35,17500,2], [1366,800,-120.1,35,23345,1],
    [760,550,180,20,2750,1.5], [1350,820,-18,22,1350,1],
    [960,600,6,47,7904,1], [500,500,140,33,9266.7,1.5],
    [760,500,-180,-16,12345,1], [760,500,-180,-76,6808,1],
    [1300,820,-90,32,23500,1], [800,600,-115,55.5,15800,1],
  ]) {
    await page.evaluate(async ([w,h,lon,lat,z,dpr]) => {
      const canvas = document.querySelector('canvas')
      canvas.width = w*dpr
      canvas.height = h*dpr
      const ctx = canvas.getContext('2d')
      ctx.scale(dpr,dpr)
      for (let frame=0; frame<180; frame++) {
        ctx.clearRect(0,0,w,h)
        if (exports.paintAtlas(ctx,w,h,lon,lat,z)) {
          const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data
          for (let k=3; k<pixels.length; k+=4) {
            if (pixels[k] !== 255) throw Error(`Uncovered pixel at ${lon},${lat}, scale ${z}`)
          }
          return
        }
        await new Promise(requestAnimationFrame)
      }
      throw Error(`Timed out at ${lon},${lat}, scale ${z}`)
    }, camera)
  }
  assert.deepEqual(failures, [])
  console.log(`${expected.length} sheets present; ten atlas camera checks passed.`)
} finally {
  await browser.close()
}
