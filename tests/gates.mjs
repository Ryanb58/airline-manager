import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = process.env.BASE || 'http://localhost:8000/'
const errors = []
async function open(width, height, lab = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: width < 600,
    reducedMotion: width < 600 ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.clock.install()
  await p.goto(url + (lab ? '#lab' : ''))
  const tap = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).tap()
  const saved = () =>
    p.evaluate(
      () =>
        ['airline-manager.a', 'airline-manager.b']
          .map((key) => JSON.parse(localStorage.getItem(key)))
          .filter(Boolean)
          .sort((a, b) => b.rev - a.rev)[0].game,
    )
  await tap(lab ? 'Late game' : 'Skip')
  if (lab) await tap('Ground operations')
  if (width >= 940) {
    await p.locator('.gate-picture').waitFor()
    await p.locator('.termWorld canvas').waitFor()
    return { p, tap, saved }
  }
  await p.locator('.gate-picture canvas').waitFor()
  assert(
    await p
      .locator('.gate-picture canvas')
      .evaluate(
        (c) =>
          getComputedStyle(c).opacity === '1' && c.getContext('2d').getImageData(5, 5, 1, 1).data[2] > 100,
      ),
  )
  return { p, tap, saved }
}

try {
  const { p, tap, saved } = await open(375, 667)
  const shuttle = p.getByRole('button', { name: 'Drive shuttle to gate A1' })
  await shuttle.tap()
  await shuttle.getByText(/Try again/).waitFor()
  await p.clock.fastForward(11000)
  assert.equal(await p.locator('.bank-strip strong').innerText(), '$0')
  await shuttle.getByText(/Try again/).waitFor()
  assert.equal((await saved()).planes[0].turn?.starts.arrival, undefined)
  const touch = await p.context().newCDPSession(p)
  const box = await shuttle.boundingBox()
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  })
  await p.waitForFunction(() => document.querySelector('.ramp-control.aligned'))
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.locator('.crew-caption').waitFor()
  assert.match(await p.locator('.bank-strip strong').innerText(), /^\$[1-9]/)
  assert.equal(await p.locator('.gate-work button').count(), 0)
  const crew = await p.locator('.gate-picture canvas').boundingBox()
  await p.clock.fastForward(20000)
  assert.deepEqual(await p.locator('.gate-picture canvas').boundingBox(), crew)
  await shuttle.focus()
  await p.keyboard.down('Space')
  await p.waitForFunction(() => document.querySelector('.ramp-control.aligned'))
  await p.keyboard.up('Space')
  await shuttle.waitFor({ state: 'hidden' })
  await p.clock.fastForward(10000)
  const throttle = p.getByRole('button', { name: 'Take off', exact: true })
  await throttle.waitFor()
  assert.deepEqual(await p.locator('.gate-picture canvas').boundingBox(), crew)
  await throttle.focus()
  await p.keyboard.down('Space')
  await p.waitForFunction(() => document.querySelector('.ramp-control.aligned'))
  await p.keyboard.up('Space')
  const assisted = (await saved()).planes[0].turn
  assert(assisted.tips > 0 && assisted.rotation >= 10)
  await p.clock.fastForward(2100)
  const hire = p.locator('.gate-desk .objective').filter({ hasText: 'Hire Sofia' })
  await hire.waitFor()
  assert((await hire.boundingBox()).y < 600)
  assert.match(await p.locator('.gate-earned').innerText(), /gate bonus paid/)
  await hire.tap()
  await tap(/^Hire Sofia/)
  await p.locator('.gate-desk .objective.complete').tap()
  const first = await saved()
  assert.equal(first.ground.assisted, 1)
  assert.equal(first.ground.hires[0], 1)
  await p.reload()
  await p.locator('.airport-home').waitFor()
  await p.getByText(/Sofia is driving/).waitFor()
  await p.clock.fastForward(70000)
  await p
    .locator('.ramp-job h3')
    .getByText(/Boarding/)
    .waitFor()
  assert.equal((await saved()).ground.earned, first.ground.earned)
  await p.close()
  console.log('Mobile: stable scene, untimed retry, boarding, takeoff, grant, crew and reload passed')

  const idle = await open(390, 844)
  await idle.tap('Network')
  await idle.p.clock.fastForward(32000)
  await idle.p.reload()
  await idle.p.clock.fastForward(30000)
  await idle.p.locator('.ramp-control').waitFor()
  assert.equal((await idle.saved()).flights, 0)
  await idle.p.close()

  const late = await open(1366, 900, true)
  await late.tap('Ground crew')
  for (const name of ['Sofia', 'Leo', 'Ava', 'Otis', 'Nia', 'Eli'])
    await late.tap(new RegExp(`^Hire ${name}`))
  await late.tap(/^Passenger jets/)
  assert.equal((await late.saved()).ground.equipment, 1)
  await late.tap('Flights')
  const issues = late.p.getByRole('button', { name: /^Send backup to/ })
  assert((await issues.count()) > 1)
  await issues.first().tap()
  await late.p.getByText(/Backup ready in/).waitFor()
  assert(await issues.last().isDisabled())
  assert.equal((await late.saved()).ground.rescues, 1)
  assert.deepEqual(errors, [])
  console.log('Desktop: full staffing, equipment, shared reserve contention passed')
} finally {
  await browser.close()
}
