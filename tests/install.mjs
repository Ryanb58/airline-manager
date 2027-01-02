import { chromium, devices } from 'playwright'
import assert from 'node:assert/strict'
const url = process.env.BASE || 'http://localhost:8000/'
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const errors = []
async function open(options = {}, setup) {
  const page = await browser.newPage({ ...options, reducedMotion: 'reduce', deviceScaleFactor: 1 })
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => errors.push(e.message))
  if (setup) await page.addInitScript(setup)
  await page.goto(url)
  await page.locator('.termWorld canvas').waitFor()
  await page.locator('#welcome-title').waitFor()
  assert.equal(await page.locator('.install-offer').count(), 0)
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await settings(page)
  return page
}
async function settings(page) {
  await page.getByRole('button', { name: 'Airline', exact: true }).click()
  await page.getByRole('button', { name: /Settings & saves/ }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Play offline' }).count(), 0)
  await page.getByRole('button', { name: /Settings & saves/ }).click()
  await page.getByText('Local saves').waitFor()
}
async function offer(page) {
  await page.getByRole('button', { name: /Install Airline Manager/ }).click()
  const dialog = page.locator('dialog.install-offer[open]')
  await dialog.waitFor()
  return dialog
}
try {
  for (const [device, options, text] of [
    ['iphone', devices['iPhone 13'], 'Open as Web App'],
    [
      'android',
      { ...devices['Pixel 5'], viewport: { width: 320, height: 568 } },
      'Install and create shortcut',
    ],
    ['desktop', { viewport: { width: 1280, height: 820 } }, 'Install page as app'],
  ]) {
    const page = await open(options, () => {
      // Deterministic manual fallback even in Chromium builds with native install APIs.
      Object.defineProperty(navigator, 'install', { value: undefined })
      window.addEventListener('beforeinstallprompt', (e) => {
        e.stopImmediatePropagation()
        e.preventDefault()
      })
    })
    const dialog = await offer(page)
    const btn = (name) => dialog.getByRole('button', { name }).click()
    async function capture(stage) {
      await dialog.waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `/tmp/airline-manager-${device}-${stage}.png` })
      assert(
        await dialog.evaluate(
          (el) => el.clientWidth === el.scrollWidth && el.scrollHeight === el.clientHeight,
        ),
      )
    }
    await capture('install')
    assert.equal(await page.locator('dialog[open]').count(), 1)
    await btn(device === 'desktop' ? 'Install Airline Manager' : 'Add to Home Screen')
    await dialog.getByText(text).waitFor()
    await capture('how')
    await btn('Got it')
    await dialog.waitFor({ state: 'hidden' })
    await page.reload()
    await settings(page)
    assert.equal(await dialog.count(), 0)
    await offer(page)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await page.getByText('Local saves').waitFor()
    if (device === 'desktop') {
      const session = await page.context().newCDPSession(page)
      assert.deepEqual((await session.send('Page.getInstallabilityErrors')).installabilityErrors, [])
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 18000 })
      await page.context().setOffline(true)
      await page.reload()
      await page.locator('.airport-home .ramp-control, .airport-home .gate-action').first().waitFor()
      assert.equal(await dialog.count(), 0)
      for (const path of ['/favicon.svg', '/favicon.ico', '/icon-32.png'])
        assert(
          await page.evaluate(async (path) => {
            const res = await fetch(path)
            return res.ok && res.headers.get('content-type').startsWith('image/')
          }, path),
        )
    }
    await page.close()
    console.log(device, 'manual install guide, dismissal, settings replay passed')
  }
  for (const mode of ['standalone', 'ios']) {
    const page = await open(
      {},
      mode === 'ios'
        ? () => Object.defineProperty(navigator, 'standalone', { value: true })
        : () => {
            const mq = window.matchMedia.bind(window)
            window.matchMedia = (q) => (q.includes('display-mode: standalone') ? { matches: true } : mq(q))
          },
    )
    await page.getByText(/Airline Manager is running as an app/).waitFor()
    assert.equal(await page.getByRole('button', { name: /Install Airline Manager/ }).count(), 0)
    assert.equal(await page.locator('.install-offer').count(), 0)
    await page.close()
  }
  for (const response of ['accepted', 'dismissed', 'appinstalled', 'navigator']) {
    const page = await open({}, () =>
      window.addEventListener('beforeinstallprompt', (e) => {
        if (e.isTrusted) {
          e.preventDefault()
          e.stopImmediatePropagation()
        }
      }),
    )
    const dialog = await offer(page)
    await page.evaluate((response) => {
      window.count = 0
      const prompt = () => {
        window.count++
        return Promise.resolve()
      }
      if (response === 'appinstalled') window.dispatchEvent(new Event('appinstalled'))
      else if (response === 'navigator') Object.defineProperty(navigator, 'install', { value: prompt })
      else
        window.dispatchEvent(
          Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
            prompt,
            userChoice: Promise.resolve({ outcome: response }),
          }),
        )
    }, response)
    if (response !== 'appinstalled')
      await dialog.getByRole('button', { name: 'Install Airline Manager' }).click()
    await dialog.waitFor({ state: 'hidden' })
    await page.getByText('Local saves').waitFor()
    assert.equal(await page.evaluate(() => window.count), response === 'appinstalled' ? 0 : 1)
    await page.close()
  }
  console.log('Standalone suppression, offline favicons, installability and simulated native events passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
