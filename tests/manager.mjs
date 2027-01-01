import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = process.env.BASE || 'http://localhost:8000/'
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [440, 930],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(4200)
    const btn = (name) =>
      page
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    const save = () =>
      page.evaluate(
        () =>
          ['airline-manager.a', 'airline-manager.b']
            .map((k) => JSON.parse(localStorage.getItem(k)))
            .filter(Boolean)
            .sort((a, b) => b.rev - a.rev)[0].game,
      )
    async function shot(label) {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `/tmp/piper-${width}-${label}.png` })
      assert.equal(
        await page.locator('.scroll').evaluateAll((xs) => xs.some((x) => x.scrollWidth > x.clientWidth + 1)),
        false,
      )
    }
    async function lab() {
      await page.goto(url + '#lab')
      await page.reload()
      await page.getByText('Flight lab').waitFor()
    }
    await page.goto(url)
    await btn('Skip')
    await btn('Network')
    await page.locator('canvas[data-ready]').waitFor()
    await shot('world')
    await btn('Manager')
    await shot('new')
    assert(await page.getByRole('button', { name: /Need .* more/ }).isDisabled())
    await btn('Close')
    await btn('Routes')
    await shot('picks')
    const b = await page.locator('.pick').first().innerText()
    await page.locator('.pick').first().click()
    await page.getByRole('dialog', { name: 'Review route' }).waitFor()
    assert(b.includes(await page.locator('.page-plan .ticket h2').last().innerText()))
    await btn('Close')
    await lab()
    // Earn the day-one demonstrator and Piper's salary on a single charter.
    for (let i = 0; i < 7; i++) await btn('+1 hour')
    await btn('Close')
    await btn('Fleet')
    await btn('Buy')
    await shot('market')
    await btn(/Buy demo/)
    await btn('Close')
    await btn('Fleet')
    await shot('fleet')
    await btn(/Idle$/)
    assert.equal(await page.locator('.listing').count(), 1)
    await btn(/Assign idle planes with/)
    await shot('hire')
    await btn(/Hire Piper/)
    await shot('idle')
    assert((await save()).manager)
    await btn(/Assign 1 idle/)
    assert((await save()).planes.every((p) => p.a))
    await btn('Close')
    await btn('Manager')
    await page.getByLabel('New aircraft').selectOption('1')
    await page.getByRole('combobox', { name: 'Routes' }).selectOption('2')
    await shot('order')
    await btn(/Authorize up/)
    await shot('active')
    await btn('Cancel remaining order')
    assert(!(await save()).order)
    await btn(/Authorize up/)
    const before = await save()
    assert(before.order)
    await page.goto(url)
    await page.reload()
    await btn('Network')
    await page.locator('canvas[data-ready]').waitFor()
    await page.evaluate(() => {
      const now = Date.now.bind(Date)
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Date.now = () => now() + 7200000
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.getByText('Welcome back').waitFor()
    await shot('report')
    const after = await save()
    assert(after.planes.length === before.planes.length + before.order.stops.length)
    assert.equal(after.dispatch.opened, before.order.stops.length)
    await btn('Back to the skies')
    await lab()
    await btn('+1 week')
    await btn('Close')
    await btn('Manager')
    await btn(/Renew contract/)
    assert.equal((await save()).manager.years, 2)
    assert.deepEqual(errors, [])
    await page.close()
    console.log(
      'Passed',
      width,
      'hire, assignments, suggestions, orders, cancellation, offline settlement, renewal',
    )
  }
} finally {
  await browser.close()
}
