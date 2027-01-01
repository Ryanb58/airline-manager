import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ args: ['--no-sandbox'] }),
  url = process.env.BASE || 'http://localhost:8000/',
  metrics = []
for (const [width, height, dpr] of [
  [390, 844, 2],
  [1440, 900, 1],
]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
  page.setDefaultTimeout(6000)
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage
    window.framesDrawn = 0
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (this.canvas.isConnected && args[0] instanceof HTMLCanvasElement) window.framesDrawn++
      return draw.apply(this, args)
    }
  })
  const start = Date.now()
  await page.goto(url)
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.getByRole('button', { name: 'Network', exact: true }).click()
  await page.waitForSelector('canvas[data-ready]')
  const ms = Date.now() - start
  for (const [stage, num] of [
    ['early', 1],
    ['middle', 18],
    ['late', 260],
  ]) {
    if (num !== 1) {
      await page.goto(url + '#lab')
      await page.reload()
      await page.getByText(num === 18 ? 'Mid game' : 'Late game', { exact: true }).click()
      await page.locator('.sheet').waitFor({ state: 'hidden' })
      await page.waitForTimeout(2800)
    } else await page.waitForTimeout(920)
    await page.screenshot({ path: `evidence/${stage}${width > 700 ? '-wide' : ''}.png` })
    const perf = await page.evaluate(async () => {
      const times = [],
        begin = performance.now()
      let last = begin
      window.framesDrawn = 0
      await new Promise((resolve) => {
        function cb(t) {
          times.push(t - last)
          last = t
          t < begin + 1600 ? requestAnimationFrame(cb) : resolve()
        }
        requestAnimationFrame(cb)
      })
      const round = (n) => Math.round(n * 10) / 10
      return {
        browserFps: round((1000 * times.length) / (last - begin)),
        mapFps: round((1000 * window.framesDrawn) / (last - begin)),
        p95FrameMs: round(times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)]),
      }
    })
    const before = Date.now()
    await page.getByRole('button', { name: 'Fleet', exact: true }).click()
    await page.locator('.listing').first().waitFor()
    const fleetMs = Date.now() - before
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForTimeout(200)
    const item = { width, height, dpr, stage, aircraft: num, ...perf, fleetMs, firstMapMs: ms }
    console.log(item)
    metrics.push(item)
  }
  await page.close()
}
writeFileSync('evidence/performance.json', JSON.stringify(metrics, null, 2))
await browser.close()
