import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = process.env.BASE || 'http://localhost:8000/'
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [440, 932],
    [1440, 900],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 800,
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(4800)
    const btn = (name) =>
      p
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    async function shot(id) {
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: `/tmp/tower-${width}-${id}.png` })
      assert(
        await p.locator('.scroll').evaluateAll((xs) => xs.every((x) => x.scrollWidth <= x.clientWidth + 1)),
      )
    }
    await p.goto(url)
    await btn('Skip')
    await btn('Network')
    await p.locator('canvas[data-ready]').waitFor()
    await shot('map')
    await btn('Activities')
    await btn(/World levels/)
    await shot('reach')
    await btn(/Nevada/)
    await btn(/LAS.*Las Vegas/)
    await p.getByText(/World level 2/).waitFor()
    await btn('Close')
    await btn('New route')
    await btn('Airport list')
    await p.locator('[aria-label=Destination]').selectOption('LAS')
    assert(await p.getByText('World level 2').isDisabled())
    await btn('Close')
    await btn('Control tower')
    await shot('fresh')
    await btn('Close')
    await p.evaluate(() => {
      const real = Date.now.bind(Date)
      Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Date.now = () => real() + 3600000
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await btn(/New markets unlocked/)
    await shot('unlocks')
    await btn('Close')
    await btn('Airline')
    await btn(/Live operations/)
    await shot('data')
    await btn('Passengers')
    await btn('24h')
    await p.getByLabel('Inspect chart').focus()
    await p.keyboard.press('Home')
    assert.equal(await p.locator('.tower-values b').innerText(), '0')
    await p.locator('.tower-sky').click()
    await shot('badges')
    await btn('Close')
    await p.reload()
    await btn('Network')
    await btn('Control tower')
    await p.getByLabel('Inspect chart').waitFor()
    assert.deepEqual(errors, [])
    await p.close()
    console.log(width, 'levels, locks, offline earnings, chart, badges and reload passed')
  }
} finally {
  await browser.close()
}
