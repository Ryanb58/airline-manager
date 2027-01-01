// Run in the old worktree with --baseline to freeze a comparison, then run in
// the current tree without flags. Both runs call the real simulation.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { cities, city } from '../src/cities'
import {
  advance,
  batch,
  best,
  blocked,
  capacity,
  claim,
  expand,
  fit,
  fresh,
  goal,
  hire,
  hubPrice,
  kitPrice,
  limits,
  models,
  network,
  offer,
  openRoute,
  opportunities,
  price,
  ranks,
  redeem,
  resume,
  retire,
  schedule,
  snapshot,
  stats,
  tier,
  type Game,
  type Plane,
} from '../src/engine'
import { parseSave } from '../src/store'
import { accessible, reach } from '../src/reach'
import { progress, stamp, tours } from '../src/tours'

const baseline = process.argv.includes('--baseline')
// The historical comparison build predates separate model IDs and licenses.
const aircraft = models.map((_, m) => m).sort((a, b) => models[a].price - models[b].price)
const license = (m: number) => models[m].rank ?? m
assert(
  !baseline || !('edition' in fresh()),
  'Freeze the baseline in the 84eea05 checkout, not the current build',
)
const port = baseline ? undefined : await import('../src/port')
const links = baseline ? undefined : await import('../src/links')
const world = baseline ? undefined : await import('../src/festivals')
const parade = baseline ? undefined : await import('../src/parade')
const stories = baseline ? undefined : await import('../src/stories')
const day = 86400
const checkpoints = {
  '5m': 300,
  '30m': 1800,
  '2h': 7200,
  '1d': day,
  '7d': 7 * day,
  '30d': 30 * day,
  '90d': 90 * day,
}
const labels = Object.keys(checkpoints)
const times = Object.values(checkpoints)
const policies = [
  'Casual',
  'Optimizer',
  'Regional',
  'Long-haul',
  'Cargo',
  'Developer',
  'Explorer',
  'Balanced',
] as const
type Policy = (typeof policies)[number]
const keys = 'cafe gift vip bags hotel hangar cargo deck intl ops academy lab museum tower'.split(' ')
const assets = (s: Game) => keys.reduce((n, k) => n + (port?.level(s, k) ?? 0), 0)
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
const operating = (s: Game) => s.gross - s.cost
const landed = (p: Plane) => p.flights > (p.start ?? 0)

// An actual appointment, not a purchase whenever a checkpoint occurs.
function calendar(name: Policy) {
  const casual = name === 'Casual',
    active = name === 'Optimizer'
  const plan = new Map<number, number>()
  const intro = [35, 53, 92, 145, 225, 310, 420, 545]
  for (const t of intro.slice(0, casual ? 5 : 8)) plan.set(t, 1)
  const hours = casual ? [0, 10] : active ? [0, 1, 2, 4, 7, 10, 13, 16] : [0, 4, 10, 16]
  if (!casual) plan.set(1800, 5)
  for (let d = 0; d <= 90; d++)
    for (const h of hours) {
      const t = d * day + h * 3600
      if (t && t <= times.at(-1)!) plan.set(t, casual ? 4 : active ? 6 : 5)
    }
  return plan
}

function replay(name: Policy) {
  const s = fresh(),
    initial = s.cash,
    visits = calendar(name)
  const active = name === 'Optimizer',
    regional = name === 'Regional',
    cargo = name === 'Cargo'
  const developer = name === 'Developer',
    long = name === 'Long-haul',
    explorer = name === 'Explorer'
  const bulk = active ? 10 : name === 'Casual' ? 3 : 5
  let decisions = 0,
    idle = 0,
    firstSpend = 0,
    second = 0,
    improvement = 0,
    business = 0,
    lastGrowth = 0,
    full = 0
  let awards = 0,
    invested = 0,
    beforeNet = 0,
    beforeTime = 0,
    maxGap = 0,
    lastSpend = 0,
    lastClaim = 0
  let seed = 20261231
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
  const checks = []

  // Preserve completed circuits while seeking a first postcard in each region.
  function circuit(budget: number) {
    if (stories && !s.story?.active) {
      for (let i = 0; i < stories.cast.length; i++) {
        const ticket = stories.options(s, i)[0]
        if (ticket && stories.book(s, ticket)) return 'trip'
      }
    }
    for (const [i, tour] of tours.entries()) {
      if (stamp(s, i)) return 'postcard'
      if (s.album?.[i] || !tour.stops.every((b) => accessible(s, b))) continue
      for (const leg of progress(s, i).legs) {
        if (leg.plane) continue
        let { a, b } = leg
        if (!s.visited.includes(a)) [a, b] = [b, a]
        for (const m of aircraft) {
          if (license(m) > tier(s)) continue
          if (price(s, m) > budget || blocked(s, m, a, b)) continue
          if (openRoute(s, m, a, b, best(s, m, a, b).fare)) return 'route'
        }
      }
    }
  }

  // Sample the real recommendation menus. Filled hangars can replace a
  // weaker type for two decisions, but never liquidate Bluebell.
  function route(left: number, budget: number, net: ReturnType<typeof network>) {
    const free = limits[tier(s)] - s.planes.length
    const rank = tier(s)
    const freighter = cargo && rank >= 4
    const types = aircraft.filter(
      (m) =>
        license(m) <= rank &&
        price(s, m) <= budget &&
        (!regional || license(m) <= 2) &&
        (!freighter || m === 4) &&
        (m !== 4 || cargo || active),
    )
    if (!types.length) return
    const old =
      !free && left > 1
        ? s.planes
            .filter((p) => p.id !== 1 && landed(p) && !explorer)
            .sort((a, b) => price(s, a.m) - price(s, b.m))[0]
        : undefined
    if (!free && (!old || price(s, old.m) >= price(s, types.at(-1)!))) return
    const known = new Set(s.visited)
    const origins = s.visited
      .filter((a) => (net.use[a] || 0) < capacity(s, a))
      .map((a) => ({
        a,
        weight: rand() * 5 + (explorer ? 0 : city[a].size) + (developer && a === 'SFO' ? 10 : 0),
      }))
      .sort((a, b) => b.weight - a.weight)
    // Seed a new circuit when possible. Otherwise prefer new cities over repeat visits.
    const wish = explorer
      ? tours.find((t, i) => !s.album?.[i] && t.stops.every((b) => accessible(s, b)))
      : undefined
    const seek = explorer || (goal(s).link === 'plan' && rand() < 0.7)
    let choice: { a: string; b: string; m: number; f: Plane['fare']; score: number; n: number } | undefined
    for (const m of types.reverse()) {
      if (old && price(s, m) <= price(s, old.m)) break
      for (const { a } of origins.slice(0, explorer ? 8 : active ? 4 : 3)) {
        const menu = opportunities(s, m, a)
        const legal = (km: number) => !regional || km <= 1600
        for (const q of menu) {
          if (q.net <= 0 || !legal(q.km)) continue
          let score = q.rate
          if (active && free) score /= price(s, m) ** 0.15
          if (long) score *= q.km * (q.km >= 6000 ? 2 : 1)
          if (seek && !known.has(q.b)) score *= explorer ? 1000 : 1.25
          if (wish?.stops.includes(q.b) && !known.has(q.b)) score *= 100
          if (choice && choice.score >= score) continue
          let n = 1
          if (!explorer && rank >= 3 && q === menu[0]) {
            const max = Math.min(
              bulk,
              free,
              capacity(s, a) - (net.use[a] || 0),
              Math.floor(budget / price(s, m)),
            )
            while (
              n < max &&
              menu[n]?.net > 0 &&
              legal(menu[n].km) &&
              (!long || license(m) < 5 || menu[n].km >= 6000)
            )
              n++
          }
          choice = { a, b: q.b, m, f: q.fare, score, n }
        }
      }
      if (choice && !active && !explorer) break
    }
    if (!choice) return
    const { a, b, m, f, n } = choice
    if (n > 1) {
      assert(batch(s, m, a, n))
      return 'batch'
    }
    if (old) assert(retire(s, old))
    assert(openRoute(s, m, a, b, f))
    return old ? 'swap' : 'route'
  }

  function decide(left: number) {
    if (claim(s)) return 'goal'
    if (tier(s) >= 2 && !s.auto) {
      s.auto = true
      return 'auto'
    }
    if (redeem(s)) return 'redeem'
    const net = network(s)
    // Everyone follows the same second-route tutorial.
    if (s.planes.length === 1 && openRoute(s, 0, 'SFO', 'LAS', best(s, 0, 'SFO', 'LAS').fare)) return 'route'
    const budget = Math.floor(s.cash * 0.95)
    if (explorer) {
      const action = circuit(budget)
      if (action) return action
    }
    const busy = (a: string, b: string) => (net.use[b] || 0) - (net.use[a] || 0)
    function hub(newOnly = false) {
      const a = s.visited.filter((a) => (!newOnly || !s.hubs[a]) && hubPrice(s, a) <= budget).sort(busy)[0]
      if (a && expand(s, a)) return 'hub'
    }
    function kit() {
      const p = s.planes.find((p) => !p.kit && kitPrice(p.m) <= budget)
      if (p && fit(s, p)) return 'kit'
    }
    function develop() {
      if (!port) return
      if (parade && tier(s) >= 6 && s.cash > 50e9) {
        for (const [i, w] of parade.works.entries())
          if (w.price <= s.cash * 0.6 && parade.commission(s, i)) return 'parade'
      }
      if ((regional || cargo) && port.specialize(s, regional ? 2 : 1)) return 'research'
      const order = cargo ? ['cargo', ...keys] : keys
      for (const key of [...order].sort((a, b) => port.level(s, a) - port.level(s, b))) {
        if (port.develop(s, key)) return 'build'
      }
      if (port.expandPort(s)) return 'build'
      for (const [i] of port.specialists.entries())
        if (port.promote(s, i) || port.recruit(s, i)) return 'crew'
      if (world && tier(s) >= 6) {
        for (const [i] of world.carriers.entries()) if (world.acquire(s, i)) return 'acquire'
        for (const [i, c] of world.carriers.entries())
          if (c.price <= budget && world.partner(s, i)) return 'partner'
      }
    }
    if (goal(s).link === 'hubs' && goal(s).reward) {
      const action = hub(true)
      if (action) return action
    }
    const roll = rand()
    if (!s.contract && roll > 0.93) {
      s.contract = offer(s, Object.keys(net.use).sort(busy)[0])
      return 'sign'
    }
    if (roll < (developer ? 0.6 : active ? 0.1 : 0.22)) {
      const action = develop() ?? hub()
      if (action) return action
    }
    if (roll > 0.8) {
      const action = kit()
      if (action) return action
    }
    return route(left, budget, net) ?? develop() ?? kit() ?? hub()
  }

  const schedule = [...new Set([...times, ...visits.keys()])].sort((x, y) => x - y)
  for (const t of schedule) {
    // Production settlement without synthetic chart ticks in the new engine.
    // Historical advance ignores its third argument. All other controls use
    // normal traces, including the split-resume test.
    advance(s, t - s.t, false)
    const prior = decisions
    for (let left = visits.get(t) ?? 0; left > 0; left--) {
      const cash = s.cash,
        size = s.planes.length
      const action = decide(left)
      if (!action) break
      if (action === 'goal' || action === 'redeem') {
        awards += s.cash - cash
        lastClaim = t
      } else invested += cash - s.cash
      decisions++
      if (action === 'swap') {
        left--
        decisions++
      }
      if (cash > s.cash) {
        firstSpend ||= t
        maxGap = Math.max(maxGap, t - lastSpend)
        lastSpend = t
      }
      if (s.planes.length > size) {
        second ||= t
        lastGrowth = t
      }
      if (action === 'hub' || action === 'build') improvement ||= t
      if (action === 'build') business ||= t
      if (s.planes.length === limits.at(-1)) full ||= t
      assert(Number.isSafeInteger(s.cash) && s.cash >= 0)
    }
    if (t >= 1800 && visits.has(t) && decisions === prior) idle++
    assert.equal(s.cash, initial + operating(s) + awards - invested, `${name} cash mismatch at ${t}`)
    assert(!s.unlock && s.planes.length <= limits[tier(s)])
    if (!times.includes(t)) continue
    parseSave(JSON.stringify(s))
    const net = network(s)
    assert.equal(net.pairs.size, s.planes.length * 2)
    for (const [a, n] of Object.entries(net.use)) assert(n <= capacity(s, a))
    checks.push({
      rank: tier(s),
      fleet: s.planes.length,
      cities: s.visited.length,
      zone: reach(s) + 1,
      hubs: sum(Object.values(s.hubs)),
      buildings: assets(s),
      decisions,
      rate: Math.round(((operating(s) - beforeNet) * 60) / (t - beforeTime)),
      cash: s.cash,
      invested,
      transfers: links?.transfers(s) ?? 0,
      sales: port?.sales(s) ?? 0,
    })
    beforeNet = operating(s)
    beforeTime = t
  }
  const mix = models.map((_, m) => s.planes.filter((p) => p.m === m).length)
  return {
    checks,
    firstSpend,
    second,
    improvement,
    business,
    lastGrowth,
    full,
    idle,
    maxGap: Math.max(maxGap, s.t - lastSpend),
    lastClaim,
    mix,
    tons: s.tons,
    pax: s.pax,
    postcards: s.album?.filter(Boolean).length ?? 0,
    awards,
    goals: s.goal,
    people: port?.headcount(s) ?? 0,
    wins: world?.wins(s) ?? 0,
    takeovers: world?.acquired(s) ?? 0,
    stories: stories?.completed(s) ?? 0,
    bonuses: s.world?.bonus ?? 0,
    exhibits: port?.exhibited(s) ?? 0,
  }
}

// Independent capital experiments. Unlock territory and fleet slots here ONLY;
// physical limits, prices and settlement remain enforced by the production APIs.
function lab(cash = 192_000_000) {
  const s = fresh()
  s.unlock = true
  s.cash = cash
  s.auto = true
  s.planes = []
  s.visited = cities.map((c) => c.code)
  return s
}

function runDay(s: Game) {
  const cash = s.cash
  advance(s, day)
  assert.equal(s.cash - cash, operating(s))
  return operating(s) - (s.world?.bonus ?? 0)
}

function markets() {
  const common = lab()
  const net = network(common)
  // Greedy static order keeps the same investment cap across the six networks.
  function market(m: number) {
    const pairs = []
    for (const [i, a] of common.visited.entries())
      for (const b of common.visited.slice(i + 1)) {
        if (blocked(common, m, a, b, net)) continue
        const { rate, fare, km } = best(common, m, a, b)
        if (rate > 0 && (m !== 2 || km <= 1600) && (m !== 5 || km >= 6000))
          pairs.push({ a, b, m, rate, fare })
      }
    return pairs.sort((x, y) => y.rate - x.rate)
  }
  const pools = new Map([2, 3, 4, 5].map((m) => [m, market(m)]))
  const policies: Record<string, number[][]> = {
    Direct: [[3, 26]],
    Spokes: [[3, 26]],
    Regional: [[2, 220]],
    International: [[5, 1]],
    Cargo: [[4, 6]],
    Mixed: [
      [4, 3],
      [3, 8],
      [2, 44],
    ],
  }
  return Object.entries(policies).map(([name, plan]) => {
    const s = lab(),
      initial = s.cash
    const centers = ['SFO', 'LAX', 'SEA']
    const connected = new Set<string>()
    for (const [m, count] of plan) {
      let remaining = count
      for (const q of pools.get(m)!) {
        const { a, b, fare } = q
        if (name === 'Direct' && (connected.has(a) || connected.has(b))) continue
        if (name === 'Spokes' && centers.includes(a) === centers.includes(b)) continue
        if (!openRoute(s, m, a, b, fare)) continue
        connected.add(a)
        connected.add(b)
        if (!--remaining) break
      }
      assert.equal(remaining, 0, `${name} unfilled order: ${models[m].name}`)
    }
    const paid = initial - s.cash,
      net = runDay(s)
    return {
      name,
      paid,
      net,
      slots: s.planes.length,
      transfers: links?.transfers(s) ?? 0,
      income: links?.connectionIncome(s) ?? 0,
    }
  })
}

function catalog() {
  return 'SAN DEN ORD JFK MIA HKG DXB SYD'.split(' ').map((b, m) => {
    const s = lab(20e9)
    assert(openRoute(s, m, 'SFO', b, best(s, m, 'SFO', b).fare))
    const copy = structuredClone(s)
    assert(fit(copy, copy.planes[0]))
    const net = runDay(s)
    return { b, net, saving: runDay(copy) - net, paid: s.planes[0].paid, kit: kitPrice(m) }
  })
}

// Upgrade one building at a time, not the entire campus. Test the marginal
// value of each successive tier on exactly the same schedules and fares.
function businesses() {
  if (!port) return []
  const control = lab(1e12)
  const spokes = 'LAS DEN ORD JFK MIA HKG DXB SYD'.split(' ')
  spokes.forEach((b, m) => assert(openRoute(control, m, 'SFO', b, best(control, m, 'SFO', b).fare)))
  const base = runDay(structuredClone(control))
  const result = []
  for (const item of port.projects) {
    if (item.group === 2 && item.key !== 'museum') continue
    const test = structuredClone(control)
    let prior = base
    for (const [i, paid] of item.prices.entries()) {
      const cash = test.cash
      assert(port.develop(test, item.key))
      assert.equal(cash - test.cash, paid)
      const net = runDay(structuredClone(test))
      result.push({ building: item.name, tier: i + 1, paid, lift: net - prior })
      prior = net
    }
  }
  return result
}

// Frozen fresh-save scenario. One resume from a save vs frequent checkpoints,
// with a real manager order queued and an optional two-flight booking.
function absences() {
  const s = fresh()
  advance(s, 60)
  assert(claim(s))
  assert(openRoute(s, 0, 'SFO', 'LAS', 2))
  assert(claim(s))
  advance(s, 1800)
  if (port) assert(port.develop(s, 'cafe'))
  if (stories) assert(stories.book(s, stories.options(s, 0)[0]))
  assert(hire(s))
  assert(schedule(s, 'LAX', 1, ['SAN'], 0))
  const initial = JSON.stringify(s)
  return [300, 3600, 28800, day, 7 * day].map((seconds) => {
    const whole = parseSave(initial),
      split = parseSave(initial)
    const before = resume(whole, s.wall + seconds * 1000)
    assert.deepEqual(before, snapshot(s))
    for (let t = 0; t < seconds; t += 137) resume(split, s.wall + Math.min(t + 137, seconds) * 1000)
    const plain = (x: Game) => ({ ...parseSave(JSON.stringify(x)), trace: undefined })
    assert.deepEqual(plain(whole), plain(split), `split resume at ${seconds}s`)
    assert.equal(whole.cash, s.cash + operating(whole) - operating(s) - whole.dispatch!.spent)
    return {
      seconds,
      flights: whole.flights - s.flights,
      net: operating(whole) - operating(s),
      opened: whole.dispatch?.opened ?? 0,
      manager: snapshot(whole).manager,
      tickets: stories?.completed(whole) ?? 0,
      transfers: (links?.transfers(whole) ?? 0) - (links?.transfers(s) ?? 0),
      wins: (world?.wins(whole) ?? 0) - (world?.wins(s) ?? 0),
    }
  })
}

const start = fresh(),
  landing = stats(start, start.planes[0]).duration - start.planes[0].sec
advance(start, landing)
assert.equal(start.flights, 1)
if (process.argv.includes('--probe')) {
  console.table(markets())
  console.table(catalog())
  console.table(businesses())
  console.table(absences())
  process.exit(0)
}
const records = policies.map((name) => {
  console.error(`${baseline ? 'Before' : 'After'} · ${name}`)
  const result = replay(name)
  console.error(`  ${result.mix.join('/')} · ${result.checks.at(-1)?.rate}/min`)
  return result
})
const run = { landing, firstNet: operating(start), records, markets: markets(), catalog: catalog() }
const fixture = new URL('../evidence/gauntlet-before.json', import.meta.url)
if (baseline) {
  writeFileSync(fixture, JSON.stringify(run) + '\n')
  process.exit(0)
}

const old: typeof run = JSON.parse(readFileSync(fixture, 'utf8'))
const report: string[] = []
const line = (text = '') => report.push(text)
const row = (...cells: (number | string)[]) => line(`| ${cells.join(' | ')} |`)
const table = (...heads: string[]) => {
  line()
  row(...heads)
  row(...heads.map(() => '---'))
}
const print = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 })
const money = (n: number) => (n < 0 ? '−$' : '$') + print.format(Math.abs(n))
const format = (n: number) => n.toLocaleString('en-US')
const duration = (t: number) =>
  !t
    ? '—'
    : t < 300
      ? t + 's'
      : t < 3600
        ? (t / 60).toFixed(1) + 'm'
        : t < day
          ? (t / 3600).toFixed(1) + 'h'
          : (t / day).toFixed(2) + 'd'
const pair = (a: number | string, b: number | string) => (a === b ? String(a) : `${a} → ${b}`)
const relative = (a: number, b: number) => `${b >= a ? '+' : ''}${(100 * (b / a - 1)).toFixed(1)}%`
const payback = (paid: number, net: number) =>
  net > 0 ? duration(Math.round((paid * day) / net)) : 'no gain'

line('# Airline Manager · economic gauntlet')
line()
line(
  '**Before → after** compares commit `84eea05` with the current simulation. A single value means unchanged at the displayed precision. Each column comes from a play policy or an engine experiment, not player telemetry.',
)
line()
line(
  `SFO–LAX first landing: **${pair(duration(old.landing), duration(run.landing))}**, ${pair(money(old.firstNet), money(run.firstNet))} before the grant. The visits below schedule the grant at 35s and try the first purchase at 53s; this is not measured human reaction time.`,
)
line()
line('## Investment and growth')
table(
  'Policy',
  'First spend',
  'Plane 2',
  'Airport upgrade',
  'New: HQ build',
  'Last fleet growth',
  'Max spend gap',
  'Idle returns',
)
records.forEach((r, i) => {
  const a = old.records[i]
  row(
    policies[i],
    pair(duration(a.firstSpend), duration(r.firstSpend)),
    pair(duration(a.second), duration(r.second)),
    pair(duration(a.improvement), duration(r.improvement)),
    duration(r.business),
    pair(duration(a.lastGrowth), duration(r.lastGrowth)),
    pair(duration(a.maxGap), duration(r.maxGap)),
    pair(a.idle, r.idle),
  )
})
line()
line(
  'Airport upgrade = any hub expansion or HQ construction. Spending gaps include time to first and since last net purchase, not free decisions. Idle = return at 30m or later with no chosen action. These are cadence-sensitive, not mandatory waits.',
)
table('Day 90', 'Fleet', 'Cities', 'Net/min, days 30–90', 'Change', 'Cash', 'Net invested')
records.forEach((r, i) => {
  const a = old.records[i].checks.at(-1)!,
    b = r.checks.at(-1)!
  row(
    policies[i],
    pair(a.fleet, b.fleet),
    pair(a.cities, b.cities),
    pair(money(a.rate), money(b.rate)),
    relative(a.rate, b.rate),
    pair(money(a.cash), money(b.cash)),
    pair(money(a.invested), money(b.invested)),
  )
})
table(
  'After 90d',
  'Fleet, catalog order',
  'Museum types',
  'Freight (t)',
  'Crew',
  'Stories',
  'Postcards',
  'Event wins',
  'Takeovers',
  'Transfer pax',
  'Port sales',
)
records.forEach((r, i) => {
  const b = r.checks.at(-1)!
  row(
    policies[i],
    r.mix.join(' / '),
    r.exhibits,
    print.format(r.tons),
    r.people,
    r.stories,
    r.postcards,
    r.wins,
    r.takeovers,
    print.format(b.transfers),
    money(b.sales),
  )
})
line()
line('## Matched budgets · 24 hours')
line()
line(
  'Separate sandbox: full map and hangar unlocked, empty fleet, starter SFO hub only, $192M each, auto pricing, no kits or construction. Buy compatible pairs in descending opening rate. Compare per slot as well as total: 220 Swifts require Pioneer room, while a single wide-body does not. Lab net excludes festival prize checks (not demand boosts).',
)
table('Network', 'Slots', 'Paid', 'Net/day', 'Net/min per slot', 'New: transfers', 'New: link revenue')
run.markets.forEach((b, i) => {
  const a = old.markets[i]
  row(
    b.name,
    b.slots,
    pair(money(a.paid), money(b.paid)),
    pair(money(a.net), money(b.net)),
    pair(money(a.net / 1440 / a.slots), money(b.net / 1440 / b.slots)),
    format(b.transfers),
    money(b.income),
  )
})
const advantage = (x: typeof run) => relative(x.markets[0].net, x.markets[1].net)
line()
line(
  `Spokes vs direct: **${pair(advantage(old), advantage(run))}**. Both use 26 Merlins. Direct has disjoint endpoints; spokes uses SFO, LAX and SEA as centers (only SFO developed). Route quality differs; link revenue is already in net. Regional = Swift ≤1,600 km, international = Albatross ≥6,000 km, cargo = Osprey, mixed = 3 Ospreys + 8 Merlins + 44 regional Swifts.`,
)
line()
line('## Marginal returns · 24-hour controls')
line()
line(
  'One service each, from SFO, auto fares, list price and no other upgrades. Kit savings compare clones of that same route. Payback extrapolates a full day, excluding financing, resale and opportunity cost.',
)
line()
line(
  `Tuning: the original Albatross on SFO–HKG earned ${money(old.catalog[5].net)} per day against ${money(old.catalog[4].net)} for a much cheaper Osprey on SFO–MIA. With +10% Albatross passenger fares, SFO–HKG earns ${money(run.catalog[5].net)} (${relative(old.catalog[5].net, run.catalog[5].net)}). These are useful per-slot comparisons, not identical markets.`,
)
table('Type', 'To', 'Net/min', 'Plane payback', 'Kit saves/day', 'Kit payback')
run.catalog.forEach((b, i) => {
  const a = old.catalog[i]
  row(
    models[i].name,
    b.b,
    pair(money(a.net / 1440), money(b.net / 1440)),
    pair(payback(a.paid, a.net), payback(b.paid, b.net)),
    pair(money(a.saving), money(b.saving)),
    pair(payback(a.kit, a.saving), payback(b.kit, b.saving)),
  )
})
line()
line(
  'One new building at a time on the eight services above together, LAS replacing SAN. Each row compares with the previous tier; includes changes in throughput, shops and connections. Mature traffic is not the opening café’s customer base. The museum also unlocks exhibits; utility buildings and land are not priced here.',
)
line()
line(
  'Tuning: the first transfer model shifted bookings enough that the first international hall **lost $17.38M/day** in this test. The third tier added just $160/day. The follow-up pass added nine percentage points of SFO transfer yield per tier. This is a regression scenario, not a guarantee that every route mix benefits.',
)
table('Project', 'Tier', 'Cost', 'Increment/day', 'Simple payback')
for (const x of businesses()) row(x.building, x.tier, money(x.paid), money(x.lift), payback(x.paid, x.lift))
line()
line('## Offline control')
line()
line(
  'One saved 31-minute airline with SFO–LAX and SFO–LAS, a café, a booked journey and a manager order for LAX–SAN. Each independent resume matched 137-second increments after import, excluding the sampled chart. The pre-return snapshot, dispatch spending and cash reconciliation are asserted. Net excludes purchases; the 7-day manager term begins immediately before departure.',
)
table('Away', 'Flights', 'Net', 'Transfers', 'Event wins', 'Tickets', 'Orders filled', 'Manager on return')
for (const x of absences())
  row(
    duration(x.seconds),
    format(x.flights),
    money(x.net),
    format(x.transfers),
    x.wins,
    x.tickets,
    x.opened,
    x.manager ? 'active' : 'expired',
  )
line()
line('## Checkpoint ledger')
line()
line(
  'Post-visit. Level = unlocked geographic band; cities = ever connected. Hubs = total levels including inherited SFO. HQ = building levels after only. Actions are cumulative. Net/min = actual change in (gross − cost) per elapsed minute since previous row, including passive sales and event payouts, not goal/contract claims. At every stop, opening cash + net + claims − purchases net of resale must equal the balance. Checkpoints also validate saves, hangar limits, gates and unique pairs.',
)
records.forEach((r, i) => {
  line()
  line(`### ${policies[i]}`)
  table('Age', 'License', 'Fleet', 'Level', 'Cities', 'Hubs', 'HQ', 'Actions', 'Net/min', 'Cash')
  r.checks.forEach((b, j) => {
    const a = old.records[i].checks[j]
    row(
      labels[j],
      pair(ranks[a.rank], ranks[b.rank]),
      pair(a.fleet, b.fleet),
      pair(a.zone, b.zone),
      pair(a.cities, b.cities),
      pair(a.hubs, b.hubs),
      b.buildings,
      pair(a.decisions, b.decisions),
      pair(money(a.rate), money(b.rate)),
      pair(money(a.cash), money(b.cash)),
    )
  })
})
line(`
## Reproduce

- Run \`./node_modules/.bin/node --import tsx scripts/gauntlet.ts\` from the current checkout. \`--probe\` runs only the lab and absence checks without writing evidence.
- To refresh the historical fixture, check out \`84eea05\` in a separate worktree with dependencies. Copy the current script there, run the same command there with \`--baseline\`, and copy \`evidence/gauntlet-before.json\` back. Do not run the old policies against a new engine.
- Eight independent \`fresh()\` saves, seed 20261231 per policy for economic decisions. No unlock override outside the labs. Intro decisions at 35, 53, 92, 145, 225, 310, 420, 545 seconds (casual stops after five); then a 30m visit except casual. Casual returns at daily hour 0/10 with 4 decisions; optimizer 0/1/2/4/7/10/13/16 with 6; others 0/4/10/16 with 5. Day zero’s first visit replaces hour zero. Batch = one action, swap = two, no extra visits at checkpoints.
- All claim, use smart pricing from National, keep the starter, and may sign contracts, fit kits and invest in hubs. New opportunities compete for those same actions: development, crew and eventually partner acquisitions. Developer weights SFO and prioritizes construction on 60% of discretionary rolls vs 10% optimizer and 22% others. Optimizer compares sampled menus across affordable types, discounting rate by price^0.15 with spare slots; not a global solver.
- Regional buys only the first three types on ≤1,600 km routes. Cargo buys only freighters from Continental. Long-haul weights rates by route length, doubled from 6,000 km. Explorer favors new cities, attempts the six circuits, books stories and avoids substitutions and batches. Balanced favors the strongest affordable passenger type with occasional development and retrofits.
- From Global, a development visit can commission a qualifying air parade if its price is at most 60% of cash and the player has over $50B. Only the new 90-day replays suppress optional chart sampling; the settlement engine still splits at markets and feature unlocks. The labs and offline control run with the chart sampler enabled.
- These are heuristic paths, not optimal networks or tests of retention. A changed purchase can alter all later choices. A high bank balance may reflect finite fleet slots, missed opportunities, or lack of a suitable sink. The simulation does not estimate time spent navigating or account for every optional activity.`)
writeFileSync(new URL('../evidence/gauntlet.md', import.meta.url), report.join('\n') + '\n')
