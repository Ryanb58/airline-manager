import { chromium } from 'playwright'
let b = await chromium.launch({ args: ['--no-sandbox'] })
let p = await b.newPage()
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
for (let [width, height] of [
  [1440, 900],
  [390, 844],
  [360, 680],
]) {
  await p.setViewportSize({ width, height })
  await p.goto('http://localhost:5173')
  await p.waitForTimeout(850)
  await p.screenshot({ path: '/tmp/sky' + width + '.png' })
}
await b.close()
