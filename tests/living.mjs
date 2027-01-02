// Touch the production game, not a demo UI. The only acceleration here is
// advancing the browser's clock; no purchases or rewards are injected.
import { chromium } from 'playwright'
import { land } from './first-flight.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = process.env.OUT || '/tmp/living-airline',
  url = process.env.BASE || 'http://localhost:8000/'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(4900)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const btn = (name) =>
  page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .tap()
async function shot(name) {
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page
    .locator('.sheet, .scroll, .menu, .listing, .live,nav')
    .evaluateAll((arr) => arr.filter((x) => x.scrollWidth > x.clientWidth + 3).map((x) => x.className))
  assert.deepEqual(overflow, [], name + ': ' + overflow.join())
  await page.screenshot({ path: `${out}/${name}.png` })
}
const saved = () =>
  page.evaluate(
    () =>
      ['airline-manager.a', 'airline-manager.b']
        .map((x) => JSON.parse(localStorage.getItem(x)))
        .filter(Boolean)
        .sort((x, y) => y.rev - x.rev)[0].game,
  )
// Simulate browser backgrounding without ever touching in-memory simulation state.
const away = async (sec) =>
  page.evaluate((sec) => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    sessionStorage.clock = Number(sessionStorage.clock || 0) + sec * 1000
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }, sec)
const close = () => btn('Close')
try {
  await page.addInitScript(() => {
    const real = Date.now
    Date.now = () => real() + Number(sessionStorage.clock || 0)
  })
  await page.goto(url)
  await page.waitForSelector('.approach-airfield')
  await shot('01-launch')
  await land(page)
  await page.getByLabel('Airline name').fill('Bluebell Air')
  await btn('Start at the gate')
  await btn('Network')
  await page.waitForSelector('canvas[data-ready]')
  await shot('02-map')
  await btn('Inspect flight')
  await page.locator('.window-seat').tap()
  await shot('03-traveler')
  await close()
  await away(33)
  await page.locator('.objective.compact.complete').tap()
  await btn('New route')
  await btn('Airport list')
  await page.getByLabel('Destination').selectOption('LAS')
  await btn(/Buy & launch/)
  await btn('Watch flight')
  await page.locator('.objective.compact.complete').tap()
  await btn('Visit SFO airport')
  await shot('04-sfo')
  // Touch the actual blue site marker in the cross-section. The other
  // development flows exercise the toolbar and keyboard-accessible controls.
  await page.touchscreen.tap(100, 524)
  await page.getByText('Fog Bell Café', { exact: true }).first().waitFor()
  assert.equal(await page.locator('.termWorld[inert]').getAttribute('data-airport'), 'SFO')
  await shot('05-cafe')
  await btn(/Build Fog Bell/)
  assert.equal((await saved()).port.lots.cafe.level, 1)
  await close()
  await btn('Back to map')
  await btn('Airline')
  await btn('Build')
  await page.locator('.termWorld[inert] canvas').waitFor()
  await page.touchscreen.tap(184, 94)
  await btn('Back to map')
  await page.reload()
  await btn('Network')
  await page.waitForSelector('canvas[data-ready]')
  await away(55)
  await away(55)
  await away(40)
  await btn('Activities')
  await shot('06-story-lead')
  await page.locator('.storyboard-map').tap()
  await shot('07-request')
  await btn('Book a seat')
  await shot('08-journey')
  assert.deepEqual((await saved()).story.active.path, ['LAX', 'SFO', 'LAS'])
  await page.reload()
  await btn('Network')
  await page.waitForSelector('canvas[data-ready]')
  assert.equal((await saved()).story.active.index, 0)
  let seen = false
  for (let n = 0; n < 30; n++) {
    const s = await saved()
    if (s.story.active?.leg === 1) {
      seen = true
      break
    }
    await away(5)
  }
  assert(seen)
  await btn('Visit SFO airport')
  await shot('09-handoff')
  // Mira's nameplate takes the clock's place while she waits to board.
  await page.touchscreen.tap(234, 391)
  await page.locator('.page-stories').waitFor()
  await shot('10-transfer')
  await away(300)
  await page.getByText('Welcome back').waitFor()
  await shot('11-report')
  assert.equal((await saved()).story.tickets.length, 1)
  await btn(/Mira Vale made it/)
  await shot('12-ticket')
  await btn('Make a postcard')
  const downloaded = page.waitForEvent('download')
  await btn('Save PNG')
  await (await downloaded).saveAs(out + '/postcard.png')
  await btn(/Requests/)
  await close()
  await btn('Back to map')
  await btn('Airline')
  await btn(/Route patches/)
  await shot('13-patch')
  await btn(/Collect patch/)
  await shot('14-award')
  assert((await saved()).patches.pin)
  await btn(/Collection/)
  await shot('15-gallery')
  await close()
  console.log('First journey, transfer, resume, café and patch OK')
  await away(3600)
  await close()
  // Mira's quartet and orchestra need more seats than a startup charter.
  await btn('New route')
  await btn('Airport list')
  await page.getByLabel('Aircraft', { exact: true }).selectOption('0')
  await page.getByLabel('Destination').selectOption('SAN')
  await btn(/Buy & launch/)
  await btn('Watch flight')
  for (let i = 1; i < 6; i++) {
    await btn('Activities')
    await page.locator('.storyboard-map').tap()
    await btn(/^Book /)
    await away(500)
    await close()
    const s = await saved()
    assert.equal(s.story.tickets.length, i + 1)
    await btn('Activities')
    await page.locator('.storyboard-map').tap()
    if (i === 2 || i === 5) await shot(`16-finale${i}`)
    await btn(/Requests/)
    await close()
  }
  const history = (await saved()).story.tickets.map((t) => t.index)
  assert.deepEqual(history, [0, 0, 0, 1, 1, 1])
  console.log('Finished arcs:', history)
  await btn('Airline')
  await shot('17-airline')
  await btn('Specialists')
  await shot('18-crew')
  await page.locator('.page-crew .btn').first().tap()
  assert.equal((await saved()).port.team.length, 1)
  await close()
  await btn('Routes')
  await btn(/Connecting flights/)
  await shot('19-links')
  await close()
  await btn('Airline')
  await page
    .locator('.menu')
    .filter({ hasText: /Neon Nights|Moonshot/ })
    .first()
    .tap()
  await shot('20-festival')
  await close()
  await shot('21-world')
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 20000 })
  await page.context().setOffline(true)
  await page.reload()
  await btn('Network')
  await page.waitForSelector('canvas[data-ready]')
  await btn('Visit SFO airport')
  await page.locator('.termWorld canvas').waitFor()
  await shot('22-offline')
  await page.touchscreen.tap(100, 524)
  await page.locator('.page-build').waitFor()
  await btn('Back')
  await page.locator('.termWorld canvas').waitFor()
  await btn('Build')
  assert((await saved()).port.lots.cafe.earned > 0)
  await close()
  await btn('Back to map')
  await btn('Activities')
  await page.locator('.event-chip').tap()
  await btn('Lend a plane for this event')
  await shot('23-loan')
  await btn(/^Lend to /)
  const loan = (await saved()).world.live.loan
  assert(loan)
  await page.reload()
  await btn('Network')
  await page.waitForSelector('canvas[data-ready]')
  await away(14400)
  await page.getByText('Welcome back').waitFor()
  await shot('24-festival-return')
  const returned = await saved()
  const p = returned.planes.find((x) => x.id === loan.id)
  assert.equal(p.a, loan.a)
  assert.equal(p.b, loan.b)
  assert(returned.world.last.returned)
  assert(returned.world.last.won)
  assert.deepEqual(errors, [])
  console.log(
    'Recruited, reviewed connections, played HQ offline and completed a festival loan through reload.',
  )
} catch (e) {
  console.log(errors, (await page.locator('body').innerText()).slice(-1000))
  await page.screenshot({ path: `${out}/fail.png` })
  throw e
} finally {
  await browser.close()
}
