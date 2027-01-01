// Supply a separate checkout of the release to compare, with its dependencies.
// This never reads or writes the player's saved game.
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import * as current from '../src/engine'
import { parseSave } from '../src/store'

if (!process.argv[2]) throw new Error('Usage: tsx scripts/compare-saves.ts /path/to/84eea05')
const baseline: typeof current = await import(pathToFileURL(resolve(process.argv[2], 'src/engine.ts')).href)

function measure(engine: typeof current, fixture: current.Game) {
  const s = structuredClone(fixture)
  s.auto = true
  engine.advance(s, 1800)
  function advance(count: number, dt: number) {
    const start = performance.now()
    for (let i = 0; i < count; i++) engine.advance(s, dt)
    return +((performance.now() - start) / count).toFixed(3)
  }
  const times = {
    tick: advance(400, 0.05),
    h8: advance(3, 28800),
    d90: advance(1, 90 * 86400),
  }
  if (engine === current) parseSave(JSON.stringify(s))
  return times
}

const results = []
for (const fleet of [1, 18, 260, 300]) {
  const before = baseline.preset(fleet)
  const text = JSON.stringify(before)
  const migrated = parseSave(text)
  const { edition, ...rest } = migrated
  assert.equal(edition, 1)
  assert.deepEqual(rest, JSON.parse(text))
  const result = {
    fleet,
    bytes: Buffer.byteLength(text),
    base: measure(baseline, before),
    live: measure(current, migrated),
  }
  console.log(result)
  results.push(result)
}
writeFileSync(
  new URL('../evidence/living/compatibility.json', import.meta.url),
  JSON.stringify(results, null, 2) + '\n',
)
