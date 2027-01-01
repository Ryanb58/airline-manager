// Run with node --import tsx tests/campus.mjs. This is a test fixture, not a
// developer menu. Earn exhibits, traffic, wins and promotions via the engine.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preset, retire, opportunities, openRoute, advance } from '../src/engine.ts'
import { recruit, site, develop, expandPort, projects, level } from '../src/port.ts'
import { parseSave } from '../src/store.ts'
import { collectPatch, patches } from '../src/patches.ts'
const out = process.env.OUT || '/tmp/campus',
  url = process.env.BASE || 'http://localhost:8000/'
mkdirSync(out, { recursive: true })
const state = preset(300)
state.cash = 16e12
state.name = 'Bluebell Air'
state.auto = true
assert.equal(state.planes.length, 300)
for (const m of [1, 2]) {
  assert(
    retire(
      state,
      state.planes.findLast((p) => p.m === 3),
    ),
  )
  const q = opportunities(state, m, 'SFO')[0]
  assert(openRoute(state, m, 'SFO', q.b, q.fare))
}
advance(state, 900)
for (const p of projects) {
  if (p.key === 'tower') advance(state, 900)
  for (const _ of p.prices) {
    if (!develop(state, p.key)) {
      assert(expandPort(state), p.key + JSON.stringify([site(state, p), Object.keys(state.port.archive)]))
      assert(develop(state, p.key))
    }
  }
  assert.equal(level(state, p.key), p.prices.length, p.key)
}
for (let i = 0; i < 10; i++) assert(recruit(state, i))
advance(state, 86400)
assert(collectPatch(state, patches[0].id))
console.log(
  'Pioneer',
  state.planes.length,
  'aircraft',
  state.visited.length,
  'cities',
  state.world.cups,
  'wins',
  state.links.completed,
  'through passengers',
)
parseSave(JSON.stringify(state))
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const errors = []
for (const [width, height] of [
  [390, 844],
  [320, 568],
  [375, 667],
  [430, 932],
  [768, 1024],
  [1440, 900],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 700,
    hasTouch: true,
    deviceScaleFactor: width === 390 ? 2 : 1,
    reducedMotion: width === 390 ? 'no-preference' : 'reduce',
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first()
  const btn = (name) => button(name).tap(),
    close = () => btn('Close')
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    if (width === 390)
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect.getTiming().iterations === 1 && a.effect.getTiming().duration <= 550)
            .map((a) => a.finished.catch(() => {})),
        ),
      )
    const overflow = await page
      .locator('.sheet,.scroll,.live,.menu,.termBar,.termBottom,nav,.listing')
      .evaluateAll((arr) => arr.filter((x) => x.scrollWidth > x.clientWidth + 3).map((x) => x.className))
    if (overflow.length) errors.push(`${width} ${name} overflow ${overflow}`)
    await page.screenshot({ path: `${out}/${width}-${name}.png` })
  }
  try {
    await page.addInitScript((state) => {
      if (localStorage.getItem('airline-manager.a')) return
      state.wall = Date.now()
      localStorage.setItem('airline-manager.a', JSON.stringify({ rev: 1, game: state }))
    }, state)
    await page.goto(url)
    await page.waitForSelector('canvas[data-ready]')
    await shot('01-map')
    await btn('Visit SFO airport')
    await page.locator('.termWorld canvas').waitFor()
    await shot('02-hub')
    if (width === 390) {
      const ms = await page.evaluate(async () => {
        const t = performance.now()
        for (let i = 0; i < 80; i++) await new Promise(requestAnimationFrame)
        return (performance.now() - t) / 80
      })
      console.log('80 rAF interval ms', ms)
      await shot('03-apron')
      await page.setViewportSize({ width: 844, height: 390 })
      await page.locator('.termWorld').evaluate((el) => (el.scrollTop = 250))
      await shot('04-landscape')
      const scene = await page.locator('.termWorld').boundingBox()
      for (const bar of ['.termBar', '.termBottom']) {
        const controls = await page.locator(bar).boundingBox()
        assert(controls.y + controls.height <= scene.y, `${bar} overlaps the scrolling airport`)
      }
      await page.setViewportSize({ width, height })
    }
    await btn('Build')
    await btn('Campus')
    await btn(/Air museum/)
    await shot('05-museum')
    await btn(/Global tower/)
    await shot('06-tower')
    await close()
    await btn('Back to map')
    await btn('Airline')
    await shot('07-office')
    await btn(/^Specialists 10/)
    await btn('Carlos Núñez')
    await btn(/Promote to/)
    await shot('08-crew')
    await close()
    await btn('Routes')
    await btn(/Connecting flights/)
    await page.getByLabel('Transfer hub').selectOption('SFO')
    await btn('Feeders')
    await shot('09-plan')
    await btn(/Apply Feeders/)
    await close()
    await btn('Airline')
    await btn(/Rival airlines/)
    await shot('10-rival')
    await page
      .locator('.fe-picker button')
      .nth(state.world.cups.findIndex((n) => n >= 3))
      .tap()
    await btn(/Sign alliance/)
    await btn(/^Acquire /)
    await shot('11-treaty')
    await btn(/^Confirm/)
    await close()
    await btn('Airline')
    await btn(/Air parade/)
    await shot('12-parade')
    await btn(/^Commission /)
    await btn(/^Spend /)
    await btn('Watch at SFO')
    await shot('13-sky')
    await btn('Back to map')
    await shot('14-airshow')
    await page.reload()
    await page.waitForSelector('.pr-sky .pr-art')
    await btn('Visit SFO airport')
    await btn('Build')
    await btn('Campus')
    await btn(/Research lab/)
    await shot('15-lab')
    console.log('Passed', width, height)
  } catch (e) {
    console.error((await page.locator('body').innerText()).slice(-750))
    await page.screenshot({ path: `${out}/fail.png` })
    throw e
  } finally {
    await page.close()
  }
  if (process.env.QUICK) break
}
await browser.close()
assert.deepEqual(errors, [])
