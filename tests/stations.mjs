import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ args: ['--no-sandbox'] })
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(3800)
    const btn = (name) =>
      p
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    const url = process.env.BASE || 'http://localhost:8000/'
    await p.goto(url)
    await btn('Skip')
    await btn('Network')
    await p.locator('canvas[data-ready]').waitFor()
    await btn('Notifications')
    assert.doesNotMatch(await p.locator('.page-notifications').innerText(), /VIP at/)
    await btn('Close')
    await p.goto(url + '#lab')
    await p.reload()
    await btn('Mid game')
    await btn('Notifications')
    assert.match(await p.locator('.page-notifications').innerText(), /VIP at SFO/)
    await btn('Briefing')
    await btn(/VIP at SFO/)
    await btn(/Host VIP/)
    await p.locator('.station summary').click()
    await p.getByText('Meridian Air').waitFor()
    await p.locator('.station').screenshot({ path: `/tmp/station-${width}.png` })
    await btn('Claim extra gate')
    await btn(/Hire manager/)
    await btn(/Promote to rank 2/)
    await btn(/Promote to rank 3/)
    assert(
      await p.locator('.scroll').evaluateAll((xs) => xs.every((x) => x.scrollWidth <= x.clientWidth + 1)),
    )
    await p.goto(url)
    await p.reload()
    await btn('Notifications')
    await btn('Briefing')
    await btn(/Airport gate race/)
    await btn(/SFO · San Francisco/)
    await p.getByText('Rank 3', { exact: true }).waitFor()
    await p.getByText('Extra gate secured').waitFor()
    assert.deepEqual(errors, [])
    await p.close()
    console.log(width, 'station loop passed')
  }
} finally {
  await b.close()
}
