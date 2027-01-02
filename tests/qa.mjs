import { chromium } from 'playwright'
import { land } from './first-flight.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = process.env.BASE || 'http://localhost:8000/'
const results = { screens: 0, errors: [], overflow: [], metrics: [] }
const folder = process.env.OUT || '/tmp/airline-manager-audit'
mkdirSync(folder, { recursive: true })
async function audit(width, height) {
  const ctx = await browser.newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width, height },
      reducedMotion: 'reduce',
    }),
    p = await ctx.newPage()
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => results.errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') results.errors.push(m.text().slice(0, 170))
  })
  const btn = (name) =>
      p
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click(),
    close = () => btn('Close'),
    snap = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(90)
      let issue = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.scroll, .sheet, .menu, .listing, .live, nav, .network-actions, #activities',
          ),
        ]
          .filter((x) => x.scrollWidth > x.clientWidth + 2)
          .map((x) => [x.className, x.scrollWidth, x.clientWidth]),
      )
      if (issue.length) results.overflow.push({ width, name, issue })
      await p.screenshot({ path: `${folder}/${width}-${name}.png` })
      results.screens++
    }
  async function lab() {
    await p.goto(url + '#lab')
    await p.reload()
    await p.getByText('Flight lab').waitFor()
  }
  await p.goto(url)
  await p.locator('#welcome-title').waitFor()
  await p.locator('.approach-airfield').waitFor()
  assert.equal(await p.locator('.install-offer').count(), 0)
  await snap('00-welcome')
  await land(p)
  await snap('00a-setup')
  await btn('Start at the gate')
  await snap('00b-airport')
  assert.deepEqual(await p.locator('nav button').allTextContents(), [
    'Airport',
    'Network',
    'Fleet',
    'Airline',
  ])
  await btn('Network')
  await p.locator('canvas[data-ready]').waitFor()
  await p.locator('nav').waitFor()
  assert.equal(await p.locator('nav [aria-current="page"]').innerText(), 'Network')
  await p.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 18000 })
  await snap('01-world')
  const activities = p.getByRole('region', { name: 'Activities', includeHidden: true })
  assert(await activities.isHidden())
  await btn('Activities')
  await activities.getByRole('button', { name: /World levels/ }).waitFor()
  await snap('01a-activities')
  await close()
  await activities.waitFor({ state: 'hidden' })
  if (width === 390) {
    const client = await ctx.newCDPSession(p)
    results.install = await client.send('Page.getInstallabilityErrors')
    results.cache = await p.evaluate(
      async () => (await (await caches.open((await caches.keys())[0])).keys()).length,
    )
    await ctx.setOffline(true)
    await p.reload()
    await btn('Network')
    await p.locator('nav').waitFor()
    assert(await p.evaluate(async () => (await fetch('/atlas/world.webp')).ok))
    results.offline = true
  }
  await btn('New route')
  await snap('02-plan')
  await close()
  await btn('Fleet')
  await snap('03-fleet')
  await p.locator('.listing').first().click()
  await snap('04-aircraft')
  await close()
  await btn('Routes')
  await snap('05-routes')
  await btn(/Airports & hubs/)
  await snap('06-hubs')
  await btn(/SFO · San Francisco/)
  await snap('07-airport')
  await close()
  await btn('Fleet')
  await btn('Buy')
  await snap('08-market')
  await p.locator('.product').nth(1).click()
  await snap('09-model')
  await close()
  await btn('Airline')
  await snap('10-airline')
  await p.locator('.airline').click()
  await snap('11-identity')
  await p.locator('.colors button').nth(2).click()
  await p.locator('.sheet input').fill('Test Flight')
  await btn('Save identity')
  await p.reload()
  await btn('Network')
  await p.getByText('Test Flight', { exact: true }).waitFor({ state: 'attached' })
  await btn('Airline')
  await btn(/Settings & saves/)
  await snap('12-settings')
  await btn(/Install Airline Manager/)
  await p.locator('dialog.install-offer[open]').waitFor()
  await snap('12a-install')
  await btn('Not now')
  await btn(/Create backup/)
  await btn(/Restore backup/)
  await snap('13-restore')
  await close()
  await btn('Airline')
  await btn(/World passport/)
  await snap('14-passport')
  await btn(/Postcard tours/)
  await snap('31-postcard')
  await close()
  await btn('Airline')
  await btn(/Milestones/)
  await snap('15-goal')
  await close()
  await btn('Airline')
  await btn(/How to play/)
  await snap('16-help')
  await close()
  await btn('Map layers')
  await snap('17-layers')
  await btn(/Market demand/)
  await snap('18-demand')
  await btn(/Demand · larger/)
  await btn('Notifications')
  await snap('18a-notifications')
  await btn('Briefing')
  await snap('19-news')
  await btn('Accept contract')
  await close()
  await p.locator('.money').click()
  await snap('20-books')
  await close()
  await lab()
  await snap('21-lab')
  await btn('+1 hour')
  await close()
  await btn('Notifications')
  await btn('Briefing')
  await btn(/Collect /)
  await close()
  await btn('Fleet')
  await btn('Buy')
  await p.locator('.product').first().click()
  await btn(/Buy aircraft/)
  await snap('22-delivery')
  await btn('Assign route')
  await btn(/Best return ·/)
  await btn(/Review/)
  await snap('23-assign')
  await btn('Open route')
  await btn('Inspect flight')
  await btn(/Install eco kit/)
  await btn(/Retire ·/)
  await snap('24-retire')
  await btn(/Sell for/)
  await lab()
  await btn('Mid game')
  await p.locator('.sheet').waitFor({ state: 'hidden' })
  await p.waitForTimeout(380)
  await snap('25-mid')
  await btn('New route')
  await btn('Airport list')
  await snap('26-dispatch')
  await close()
  await btn('Routes')
  await snap('27-midroutes')
  await close()
  await lab()
  await btn('Late game')
  await p.locator('.sheet').waitFor({ state: 'hidden' })
  await p.waitForTimeout(400)
  await snap('28-late')
  await btn('Fleet')
  await snap('29-latefleet')
  await close()
  await p.goto(url)
  await p.reload()
  await p.waitForSelector('.money')
  await p.locator('canvas[data-ready]').waitFor()
  await snap('30-latereload')
  assert(
    (await p.locator('.brand').innerText()).includes('License 8') ||
      (await p
        .locator('.brand')
        .textContent()
        .then((t) => t.includes('License 8'))),
  )
  console.log('Audited', width, results.screens)
  await ctx.close()
}
try {
  for (const [w, h] of [
    [390, 844],
    [360, 680],
    [440, 932],
    [320, 568],
  ])
    await audit(w, h)
  assert.deepEqual(results.errors, [])
  assert.deepEqual(results.overflow, [])
} catch (e) {
  for (const ctx of browser.contexts())
    for (const p of ctx.pages()) {
      console.log((await p.locator('body').innerText()).slice(0, 1200))
      await p.screenshot({ path: '/tmp/failed.png' })
    }
  throw e
} finally {
  console.log(JSON.stringify(results))
  writeFileSync('evidence/audit.json', JSON.stringify(results, null, 2))
  await browser.close()
}
