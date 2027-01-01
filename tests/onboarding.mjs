import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = 'http://localhost:8000/'
try {
  for (const width of [390, 320, 1440, 440]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : width > 500 ? 900 : 844 },
      hasTouch: true,
      isMobile: width < 600,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(4500)
    const btn = (name) =>
      page
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    const dialog = page.locator('dialog[open]')
    const capture = async (suffix) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `/tmp/airline-manager-${width}-${suffix}.png` })
      assert(
        await dialog.evaluate(
          (el) => el.scrollWidth === el.clientWidth && el.scrollHeight === el.clientHeight,
        ),
      )
    }
    const save = () =>
      page.evaluate(
        () =>
          ['airline-manager.a', 'airline-manager.b']
            .map((k) => JSON.parse(localStorage.getItem(k)))
            .filter(Boolean)
            .sort((a, b) => b.rev - a.rev)[0].game,
      )
    await page.goto(url)
    await page.locator('#welcome-title').waitFor()
    assert.equal(await page.locator('.install-offer').count(), 0)
    await dialog.waitFor()
    await page.locator('canvas[data-ready]').waitFor()
    await capture('intro')
    await btn('Set up my airline')
    const field = page.getByLabel('Airline name')
    const first = await field.inputValue()
    assert(first.trim() && first.length <= 21)
    await btn('Refresh suggestion')
    const rerolled = await field.inputValue()
    assert(rerolled && rerolled !== first && rerolled.length <= 21)
    await btn('Back')
    await btn('Set up my airline')
    assert.equal(await field.inputValue(), rerolled)
    await page.getByLabel('Airline name').fill('   ')
    assert(await page.getByText('Go to map').isDisabled())
    await page.getByLabel('Airline name').fill('Sunset Air')
    await btn('Coral')
    await capture('paint')
    await btn('Back')
    await btn('Set up my airline')
    await btn('Go to map')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal((await save()).name, 'Sunset Air')
    assert.equal((await save()).color, '#e14338')
    await page.reload()
    await page.locator('.first-tip').waitFor()
    assert.equal(await dialog.count(), 0)
    await page.locator('canvas[data-ready]').waitFor()
    await page.screenshot({ path: `/tmp/airline-manager-${width}-tip.png` })
    await btn('Airline')
    await btn(/How to play/)
    await btn('Replay welcome')
    await btn('Set up my airline')
    assert.equal(await field.inputValue(), 'Sunset Air')
    await btn('Refresh suggestion')
    await btn('Teal')
    await btn('Skip')
    assert.equal((await save()).name, 'Sunset Air')
    assert.equal((await save()).color, '#e14338')
    await page.goto(url + '#welcome')
    await dialog.waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    const settings = async () => {
      await btn('Airline')
      await btn(/Settings & saves/)
    }
    await settings()
    await btn('Reset game')
    await capture('reset')
    assert.match(await dialog.innerText(), /Sunset Air/)
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancel')
    await btn('Cancel')
    assert.equal((await save()).name, 'Sunset Air')
    assert.equal(await page.evaluate(() => localStorage.getItem('airline-manager.backup')), null)
    await btn('Reset game')
    await btn('Start over')
    await page.getByText('Welcome aboard!', { exact: true }).waitFor()
    await page.reload()
    await dialog.waitFor()
    const reset = await save()
    assert.equal(reset.guide, 'welcome')
    assert.equal(reset.cash, 32500)
    assert.equal(reset.color, '#1762ee')
    assert.equal(reset.flights, 0)
    assert.deepEqual(
      reset.planes.map((p) => [p.a, p.b]),
      [['SFO', 'LAX']],
    )
    await btn('Skip')
    await settings()
    await btn('Restore backup')
    await btn('Load save')
    await page.locator('.sheet').waitFor({ state: 'hidden' })
    assert.equal((await save()).name, 'Sunset Air')
    assert.equal((await save()).color, '#e14338')
    await page.close()
    console.log(width, 'setup, back, skip, reopen, escape, reset, persistence and restore passed')
  }
  const p = await browser.newPage()
  await p.goto(url)
  await p.getByText('Skip', { exact: true }).click()
  await p.reload()
  await p.locator('nav').waitFor()
  assert.equal(await p.locator('dialog[open],.first-tip').count(), 0)
  console.log('Skip on arrival persists')
  await p.goto(url + '#welcome')
  await p.getByRole('button', { name: 'Set up my airline' }).click()
  await p.getByRole('button', { name: 'Go to map' }).click()
  await p.evaluate(() => {
    const now = Date.now.bind(Date)
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Date.now = () => now() + 40000
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.locator('.first-tip.ready').click()
  await p.getByRole('button', { name: /Open a second route/ }).click()
  await p.getByRole('button', { name: /Best return ·/ }).click()
  await p.getByRole('button', { name: /Review/ }).click()
  await p.getByRole('button', { name: /Buy & launch/ }).click()
  await p.getByRole('button', { name: 'Watch flight' }).click()
  assert.equal(await p.locator('.first-tip').count(), 0)
  await p.reload()
  await p.getByText('Claim $12,000', { exact: true }).waitFor()
  assert.equal(await p.locator('dialog[open],.first-tip').count(), 0)
  console.log('Guided grant, second route and graduation passed')
  const airline = p.getByRole('button', { name: 'Airline', exact: true })
  const offline = p.getByRole('button', { name: 'Play offline', exact: true })
  await airline.click()
  await offline.click()
  const offer = p.locator('dialog.install-offer[open]')
  await offer.getByRole('button', { name: 'Not now' }).click()
  await offer.waitFor({ state: 'hidden' })
  await p.reload()
  await airline.click()
  await p.getByRole('button', { name: /Settings & saves/ }).waitFor()
  assert.equal(await offline.count(), 0)
  console.log('Second-route offline offer opens on request and stays dismissed')
} finally {
  await browser.close()
}
