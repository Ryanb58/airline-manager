import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  }),
  p = await ctx.newPage(),
  url = process.env.BASE || 'http://localhost:8000/',
  log = [],
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(4600)
const btn = (name) =>
    p
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click(),
  close = () => btn('Close'),
  record = (msg) => {
    log.push(msg)
    console.log(msg)
  }
const state = () =>
  p.evaluate(
    () =>
      ['airline-manager.a', 'airline-manager.b']
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .filter(Boolean)
        .sort((a, b) => b.rev - a.rev)[0].game,
  )
const wait = async () => {
  await p.locator('canvas[data-ready]').waitFor()
  await p.waitForTimeout(540)
}
async function lab() {
  await p.goto(url + '#lab')
  await p.reload()
  await p.getByText('Flight lab').waitFor()
}
async function settings() {
  await btn('Airline')
  await btn(/Settings & saves/)
}
async function shot(name) {
  await p.waitForTimeout(400)
  await p.screenshot({ path: `evidence/${name}.png` })
}
try {
  await p.goto(url)
  await btn('Skip')
  await btn('Network')
  await wait()
  await p.touchscreen.tap(88, 265)
  await p.getByRole('dialog', { name: 'Airport' }).waitFor()
  await close()
  await p.mouse.move(185, 383)
  await p.mouse.wheel(0, -340)
  await btn('Fit network')
  record('Tapped airport, zoomed and recentered')
  await lab()
  await btn('+1 hour')
  await btn('+1 hour')
  await btn('+1 hour')
  await close()
  await btn('New route')
  await btn('Airport list')
  await p.getByLabel('Aircraft', { exact: true }).selectOption('0')
  await p.getByLabel('Destination').selectOption('LAS')
  await btn(/Buy & launch/)
  await btn('Watch flight')
  await btn('New route')
  await btn('Airport list')
  await p.getByLabel('Aircraft', { exact: true }).selectOption('0')
  await p.getByLabel('Origin').selectOption('LAS')
  await p.getByLabel('Destination').selectOption('LAX')
  await btn(/Buy & launch/)
  await btn('Watch flight')
  record('Purchased two Pipits and opened three-leg circuit')
  await lab()
  await btn('+1 hour')
  await close()
  await btn('Airline')
  await btn(/World passport/)
  await btn(/Postcard tours/)
  await shot('tours')
  await btn('Collect Postcard')
  assert.equal((await state()).album[0], 1)
  await btn(/Try your/)
  await btn('Paint #C23B61')
  await btn('Save identity')
  assert.equal((await state()).color, '#C23B61')
  record('Awarded and applied Sunset rose livery')
  await settings()
  await btn(/Create backup/)
  const [dl] = await Promise.all([p.waitForEvent('download'), btn('Export save')])
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not-json') })
  await p.getByText(/Invalid or incompatible/).waitFor()
  await p.locator('input[type=file]').setInputFiles(await dl.path())
  await btn('Load save')
  await p.locator('.sheet').waitFor({ state: 'hidden' })
  assert.equal((await state()).color, '#C23B61')
  record('Export, reject malformed import, load valid save')
  await lab()
  await btn('Mid game')
  await p.locator('.sheet').waitFor({ state: 'hidden' })
  await wait()
  await shot('regional')
  await btn('Routes')
  await p.getByRole('switch').click()
  assert.equal((await state()).auto, true)
  await close()
  await btn('New route')
  await btn('Airport list')
  await p.locator('select').last().selectOption('2')
  await btn(/Dispatch fleet/)
  assert.equal((await state()).planes.length, 20)
  record('Smart fares and batch dispatch, 18 → 20')
  await btn('Fleet')
  await p.getByText(/Refit 20/).click()
  await btn(/Fit eco kits/)
  assert((await state()).planes.every((x) => x.kit))
  await close()
  record('Fleet-wide eco kit retrofit')
  await btn('Routes')
  await btn(/Airports & hubs/)
  await btn(/SFO · San Francisco/)
  await btn(/Expand hub/)
  assert.equal((await state()).hubs.SFO, 3)
  record('Expanded SFO to level 3')
  await close()
  await lab()
  await btn('Late game')
  await p.locator('.sheet').waitFor({ state: 'hidden' })
  await wait()
  await shot('empire')
  await btn('Fleet')
  await p.locator('input[type=search]').fill('AM 260')
  await p.locator('.listing').first().click()
  await btn('Locate')
  await wait()
  await shot('focused')
  record('260-plane load, search and camera focus')
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors, (await p.locator('body').innerText()).slice(-1000))
  await p.screenshot({ path: '/tmp/flows-failed.png' })
  throw e
} finally {
  writeFileSync('evidence/workflows.json', JSON.stringify({ log, errors }, null, 2))
  await browser.close()
}
