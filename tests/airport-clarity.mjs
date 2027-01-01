// Repeat the same busy turn on phone and desktop. Tap screen coordinates
// from the captures, not coordinates computed by the drawing code.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { advance, preset } from '../src/engine.ts'
import { develop, expandPort } from '../src/port.ts'

const out = process.env.OUT || '/tmp/airport-clarity'
mkdirSync(out, { recursive: true })
const game = preset(18)
game.name = 'Bluebell Air'
game.color = '#dc2473'
for (const key of ['cafe', 'gift', 'vip', 'ops', 'hotel', 'hangar']) {
  if (!develop(game, key)) {
    assert(expandPort(game))
    assert(develop(game, key))
  }
}
advance(game, 4)
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const errors = []
try {
  for (const [width, height] of [
    [1252, 876],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      deviceScaleFactor: 1.5,
    })
    page.setDefaultTimeout(4500)
    page.on('pageerror', (e) => errors.push(e.message))
    const now = Date.now()
    await page.clock.install({ time: new Date(now) })
    await page.clock.pauseAt(new Date(now + 5000))
    await page.addInitScript((game) => {
      game.wall = Date.now()
      localStorage.setItem('airline-manager.a', JSON.stringify({ rev: 1, game }))
    }, game)
    await page.goto(process.env.BASE || 'http://localhost:8000/')
    await page.locator('.hq-entry').evaluate((el) => el.click())
    await page.evaluate(() => document.fonts.ready)
    await page.clock.runFor(330)
    const shot = (name) => page.screenshot({ path: `${out}/${width}-${name}.png`, scale: 'css' })
    await shot('turn')
    const check = async (x, y, name, title) => {
      await page.touchscreen.tap(x, y)
      const sheet = page.locator(`.page-${name}`)
      await sheet.waitFor()
      if (title) await sheet.getByText(title, { exact: true }).first().waitFor()
      await sheet.getByRole('button', { name: 'Close', exact: true }).evaluate((el) => el.click())
      await page.locator('.termWorld:not([inert]) canvas').waitFor()
    }
    if (width === 1252) {
      await check(639, 251, 'plane')
      await check(327, 392, 'routes')
      await check(290, 549, 'build', 'Fog Bell Café')
      await check(788, 712, 'links')
      await check(931, 318, 'festivals')
      await check(856, 472, 'traveler')
    } else {
      await check(190, 277, 'plane')
      await check(94, 397, 'routes')
      await check(65, 524, 'build', 'Fog Bell Café')
      await check(252, 662, 'links')
      await check(304, 330, 'festivals')
      await check(242, 457, 'traveler')
    }
    let pageTime = 0
    for (const seconds of [7, 11, 18, 22]) {
      await page.clock.runFor((seconds - pageTime) * 1000)
      pageTime = seconds
      await shot(`plus-${seconds}`)
    }
    console.log(`${width}×${height}: flight, board, café, transfers, event and traveler OK`)
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
