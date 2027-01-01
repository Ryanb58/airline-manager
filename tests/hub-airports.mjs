import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preset } from '../src/engine.ts'

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const url = process.env.BASE || 'http://localhost:8000/'
const errors = []
try {
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [1280, 800],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => errors.push(e.message))
    const state = preset(18)
    await page.addInitScript((game) => {
      if (localStorage.getItem('airline-manager.a')) return
      game.wall = Date.now()
      localStorage.setItem('airline-manager.a', JSON.stringify({ rev: 1, game }))
    }, state)
    const tap = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).tap()
    const nav = () => page.locator('nav [aria-current]').innerText()
    await page.goto(url)
    assert.equal(await nav(), 'Network')
    await tap('Airport')
    await tap('Hubs')
    await tap(/^LAX · Los Angeles/)
    await tap('Flights')
    const local = state.planes.filter((p) => p.a === 'LAX' || p.b === 'LAX')
    const flights = page.locator('.gate-list button:not(.soft)')
    assert.equal(await flights.count(), local.length)
    for (const row of await flights.allInnerTexts()) assert.match(row, /LAX/)
    await page.locator('.gate-list select').first().selectOption('all')
    assert.equal(await flights.count(), state.planes.length)
    await tap('Gates')
    await tap('Build')
    assert.equal(await page.getByText('Campus', { exact: true }).count(), 0)
    await tap(/^Build LAX Café/)
    await tap('Close')
    assert.equal(await nav(), 'Airport')
    if (width < 940) {
      await tap('LAX Terminal')
      await page.locator('.termWorld[data-airport=LAX] canvas').waitFor()
      assert.equal(await nav(), 'Airport')
      await tap('Airport')
    }
    await tap('Hubs')
    await tap(/^SFO · San Francisco/)
    await tap('Build')
    await page.getByRole('button', { name: /^Build Fog Bell/ }).waitFor()
    await tap('Close')
    await tap('Airline')
    await tap(/Settings & saves/)
    await page.getByLabel('Start screen').selectOption('apron')
    await page.reload()
    assert.equal(await nav(), 'Airport')
    await tap('Hubs')
    await tap(/^LAX · Los Angeles/)
    await tap('Build')
    await page.getByRole('button', { name: /^Upgrade to level 2/ }).waitFor()
    await tap('Close')
    await tap('Network')
    assert.equal(await nav(), 'Network')
    await page.close()
    console.log(width, 'local flights, network switch, independent development, navigation and reload passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
