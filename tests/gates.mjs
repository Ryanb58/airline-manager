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
  await tap('Meet flight at SFO')
  await tap('Stage fuel truck')
  // Use the saved simulation time so startup and rendering time don't count twice.
  await p.clock.fastForward(Math.round(7300 - (await saved()).t * 1000))
  await tap(/^Clean/)
  await p.clock.fastForward(3200)
  await tap('Escort guests')
  await p.clock.fastForward(3200)
  await tap('Request taxi clearance')
  await p.clock.fastForward(2100)
  const grant = p.locator('.gate-grant')
  await grant.waitFor()
  assert((await grant.boundingBox()).y < 600)
  assert.match(await p.locator('.gate-earned').innerText(), /\$120 gate bonus paid/)
  await grant.tap()
  assert((await saved()).t < 29)
  await tap('Teams')
  await tap(/^Hire Sofia/)
  const first = await saved()
  assert.equal(first.ground.assisted, 1)
  assert.equal(first.ground.hires[0], 1)
  await p.reload()
  await p.locator('.airport-home').waitFor()
  await p.getByText('Stage fuel truck').waitFor()
  assert.equal((await saved()).ground.earned, 120)
  await p.close()
  console.log('Mobile: five manual jobs, early departure, grant, crew and reload passed')

  const late = await open(1366, 900, true)
  await late.tap('Teams')
  for (const name of ['Sofia', 'Leo', 'Ava', 'Otis', 'Nia', 'Eli'])
    await late.tap(new RegExp(`^Hire ${name}`))
  await late.tap(/^Passenger jets/)
  assert.equal((await late.saved()).ground.equipment, 1)
  await late.tap('Flights')
  const issues = late.p.locator('.gate-list button').filter({ hasText: 'Fuel delay' })
  assert((await issues.count()) > 1)
  await issues.last().tap()
  await late.tap(/^Send backup/)
  await late.tap('Flights')
  await issues.last().tap()
  assert(await late.p.getByRole('button', { name: /^Busy/ }).isDisabled())
  assert.equal((await late.saved()).ground.rescues, 1)
  assert.deepEqual(errors, [])
  console.log('Desktop: full staffing, equipment, shared reserve contention passed')
} finally {
  await browser.close()
}
