// Exercise actual painted labels and pointer gestures, not a planner test API.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch({ args: ['--no-sandbox'] }),
  url = process.env.BASE || 'http://localhost:8000/',
  dir = process.env.OUT || '/tmp/airline-route-map'
mkdirSync(dir, { recursive: true })
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [375, 667],
    [430, 932],
    [768, 1024],
    [1440, 900],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 700,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(6000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const btn = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).first()
    const tap = (name) => btn(name).tap()
    const save = () =>
      p.evaluate(
        () =>
          ['airline-manager.a', 'airline-manager.b']
            .map((k) => JSON.parse(localStorage.getItem(k)))
            .filter(Boolean)
            .sort((x, y) => y.rev - x.rev)[0].game,
      )
    const shot = async (name) => {
      await p.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
      await p.screenshot({ path: `${dir}/${width}-${name}.png` })
      assert.deepEqual(
        await p
          .locator('.plot-card,.plot-ends,.plot-bar,.page-plan,.scroll')
          .evaluateAll((items) =>
            items.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className),
          ),
        [],
      )
    }
    await p.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype,
        fill = proto.fillText,
        draw = proto.drawImage
      // The atlas is composited from a detached canvas. Only use text from
      // its latest frame so stale coordinates cannot make a regression pass.
      const labels = new WeakMap()
      proto.fillText = function (text, x, y, ...rest) {
        if (!labels.has(this.canvas)) labels.set(this.canvas, {})
        labels.get(this.canvas)[text] = [x, y]
        return fill.call(this, text, x, y, ...rest)
      }
      proto.drawImage = function (image, ...rest) {
        if (image instanceof HTMLCanvasElement && this.canvas.closest('main')) {
          window.pins = labels.get(image) || {}
          labels.delete(image)
        }
        return draw.call(this, image, ...rest)
      }
    })
    const pin = async (...names) => {
      const handle = await p.waitForFunction(
        (names) => names.map((name) => window.pins?.[name]).find(Boolean),
        names,
      )
      const [x, y] = await handle.jsonValue()
      assert(
        await p.evaluate(
          ([x, y]) => document.elementFromPoint(x, y) === document.querySelector('main canvas'),
          [x, y],
        ),
        names.join('/'),
      )
      await p.touchscreen.tap(x, y)
    }
    try {
      await p.goto(url)
      await tap('Skip')
      await tap('Network')
      await p.locator('canvas[data-ready]').waitFor()
      await p.evaluate(() => document.fonts.ready)
      await tap('New route')
      assert.equal(
        await p.locator('.sheet,select[aria-label=Origin],select[aria-label=Destination]').count(),
        0,
      )
      await shot('plan')
      if (width === 390) {
        await pin('LAS', 'Las Vegas')
        await btn(/Nevada · .* more mi/).waitFor()
        assert.equal(await btn(/Review/).count(), 0)
        await shot('locked')
        await tap(/Nevada · .* more mi/)
        await p.mouse.move(70, 240)
        await p.mouse.down()
        await p.mouse.move(147, 332, { steps: 6 })
        await p.mouse.up()
        await btn(/To · Pick/).waitFor()
        await tap('Zoom in')
        await tap('Zoom out')
        await tap('Fit route')
      }
      await tap('Close')
      await p.evaluate(() => {
        const real = Date.now.bind(Date)
        Object.defineProperty(document, 'hidden', { value: true, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
        Date.now = () => real() + 40000
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
      })
      await p.locator('.objective.compact.complete').tap()
      const before = await save()
      await tap('New route')
      await tap('Explore map')
      const cash = `$${before.cash.toLocaleString('en-US')}`
      assert.equal(await p.locator('.plot-title .balance').innerText(), `Cash ${cash}`)
      await pin('LAS', 'Las Vegas')
      await btn(/To LAS/).waitFor()
      await shot('vegas')
      await tap(/Review/)
      await shot('vegas-review')
      assert.equal(await p.locator('.sheet header .balance').innerText(), cash)
      await tap('Value')
      const rate = await p.locator('.ticket strong').innerText()
      await tap('Back')
      const summary = await p.locator('.plot-action span').innerText()
      assert.equal(rate, summary.split(' · ')[1])
      await tap(/From SFO/)
      await shot('origin')
      await pin('LAX', 'Los Angeles')
      await btn(/From LAX/).waitFor()
      await btn(/To LAS/).waitFor()
      await shot('pair')
      if (width === 390) {
        await p.setViewportSize({ width: 667, height: 375 })
        await shot('landscape')
        await p.setViewportSize({ width, height })
        await tap('Airport list')
        assert.equal(await p.getByLabel('Origin', { exact: true }).inputValue(), 'LAX')
        assert.equal(await p.getByLabel('Destination', { exact: true }).inputValue(), 'LAS')
        await p.keyboard.press('Escape')
        await btn(/To LAS/).waitFor()
      }
      assert.equal((await save()).planes.length, before.planes.length)
      await tap(/Review/)
      await shot('review')
      await tap(/Buy & launch/)
      await tap('Watch flight')
      const after = await save()
      assert.deepEqual(
        after.planes.map((p) => p.a + p.b),
        ['SFOLAX', 'LAXLAS'],
      )
      assert.equal(after.planes[1].paid, 8000)
      await p.reload()
      await tap('Network')
      await p.locator('canvas[data-ready]').waitFor()
      assert.equal((await save()).planes.length, 2)
      if (width === 390) {
        await tap('Routes')
        await tap(/Airports & hubs/)
        await tap(/LAX · Los Angeles/)
        await tap('Plan route from LAX')
        await btn(/From LAX/).waitFor()
        await tap('Back')
        await p.locator('.termWorld[data-airport=LAX]').waitFor()
        await tap('Close')
        await tap('Visit SFO airport')
        await p.locator('.termTitle').tap()
        await tap('Plan route from SFO')
        await pin('SAN', 'San Diego')
        await btn(/To SAN/).waitFor()
        await tap('Close')
        await tap('Back to map')
        assert.equal((await save()).planes.length, 2)
      }
      assert.deepEqual(errors, [])
      console.log(width, 'Plotted SFO–LAS, edited fare and origin, launched LAX–LAS, reopened save.')
    } catch (e) {
      console.log(width, errors, await p.evaluate(() => window.pins))
      await shot('fail')
      throw e
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
