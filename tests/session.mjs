import { chromium } from 'playwright'
import { land } from './first-flight.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ args: ['--no-sandbox'] }),
  url = process.env.BASE || 'http://localhost:8000/',
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
  p = await ctx.newPage()
let start = Date.now(),
  log = []
function record(e) {
  console.log(e)
  log.push([Math.round((Date.now() - start) / 100) / 10, e])
}
const btn = (name) =>
    p
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click({ timeout: 3500 }),
  close = () => btn('Close')
const save = () =>
  p.evaluate(
    () =>
      ['airline-manager.a', 'airline-manager.b']
        .map((x) => JSON.parse(localStorage.getItem(x)))
        .filter(Boolean)
        .sort((x, y) => y.rev - x.rev)[0].game,
  )
p.on('pageerror', (e) => record('ERROR ' + e.message))
p.setDefaultTimeout(4000)
try {
  await p.goto(url)
  await land(p)
  await btn('Start at the gate')
  await btn('Network')
  await p.locator('canvas[data-ready]').waitFor()
  await p.waitForTimeout(360)
  record('Fresh flight on map')
  await p.screenshot({ path: 'evidence/first-flight.png' })
  await btn('New route')
  await btn('Airport list')
  await p.getByText(/Need .* more/).waitFor()
  await p.locator('[aria-label=Destination]').selectOption('LAS')
  assert(await p.locator('.sheet').getByText('World level 2').isDisabled())
  record('Previewed LAS; Nevada locked until first flight')
  const grant=p.locator('.sheet').getByRole('button', {name:/Claim .* grant/})
  await grant.waitFor({ timeout: 37000 })
  record('First flight paid, grant offered')
  await grant.click()
  await btn(/Buy & launch/)
  await btn('Watch flight')
  assert.equal((await save()).planes.length, 2)
  record('Opened SFO–LAS')
  await p.reload()
  await btn('Network')
  assert((await save()).visited.includes('LAS'))
  await btn('Notifications')
  await btn('Briefing')
  await btn('Accept contract')
  await close()
  record('Reload preserved service; contract signed')
  const other = await ctx.newPage()
  await other.goto(url)
  await other.getByText('Airline already open').waitFor()
  await other.close()
  record('Simultaneous second writer blocked')
  const preHidden=await save()
  await p.evaluate(()=>{
    const wall = Date.now.bind(Date)
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Date.now=()=>wall()+82000
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.getByText('Welcome back').waitFor()
  assert((await save()).flights>preHidden.flights)
  record('Synthetic hidden → visible transition settled 82 seconds')
  await p.goto('about:blank')
  for (const sec of [152, 3732, 33972, 120372, 725172]) {
    const q = await ctx.newPage()
    await q.addInitScript((sec) => {
      const d = Date.now.bind(Date)
      Date.now = () => d() + sec * 1000
    }, sec)
    await q.goto(url)
    await q.getByText('Welcome back').waitFor()
    const state = await q.evaluate(
      () =>
        ['airline-manager.a', 'airline-manager.b']
          .map((x) => JSON.parse(localStorage.getItem(x)))
          .sort((x, y) => y.rev - x.rev)[0].game,
    )
    assert(state.cash > 0)
    record(
      `Clock offset +${sec}s: ${state.flights} cumulative flights, $${state.cash}, contract ${state.contract.done}/${state.contract.target}`,
    )
    if (sec === 33972) await q.waitForTimeout(550)
    if (sec === 33972) await q.screenshot({ path: 'evidence/return.png' })
    await q.reload()
    await q.locator('nav').waitFor()
    assert.equal(await q.getByText('Welcome back').count(), 0)
    await q.close()
  }
} catch (e) {
  await p.screenshot({ path: '/tmp/session-fail.png' })
  throw e
} finally {
  writeFileSync('evidence/session.json', JSON.stringify(log, null, 2))
  await browser.close()
}
