import { describe, expect, it } from 'vitest'
import { cities, city, usState } from '../src/cities'
import { parseSave } from '../src/store'
import {
  advance, assign, batch, blocked, buy, capacity, claim, distance, events, expand,
  fit, fresh, goal, hangar, hubPrice, kitPrice, limits, models, network, offer,
  openRoute, opportunities, period, preset, price, quote, redeem, resume, retire,
  size, snapshot, stats, thresholds, tier, traffic, trafficGoals, windowSec,
  claimStates, expandedAirport, stateGoal, stateTargets, type Fare, type Game,
} from '../src/engine'

const day = 86_400

function airline(rank = 0): Game {
  return { ...fresh(), miles: 1200000000, cash: 1e14, flights: thresholds[rank], pax: trafficGoals[rank] }
}

// A rejected action must not even consume an ID, reset a flight, or discover a city.
function denied(s: Game, action: () => unknown) {
  const before = structuredClone(s)
  expect(action()).toBeFalsy()
  expect(s).toStrictEqual(before)
}

describe('the first session', () => {
  it('introduces terminal controls on the second route and keeps them after collection', () => {
    const s = fresh()
    expect(expandedAirport(s)).toBe(false)
    advance(s, 30)
    expect(claim(s)).toBe(true)
    expect(expandedAirport(s)).toBe(false)
    s.cash = 100000
    expect(openRoute(s, 8, 'SFO', 'LAS', 1)).toBeTruthy()
    expect(expandedAirport(s)).toBe(true)
    expect(claim(s)).toBe(true)
    s.planes.pop()
    expect(expandedAirport(s)).toBe(true)
  })

  it('counts distinct states, pays once across reloads and leaves the main grant available', () => {
    const s = fresh()
    advance(s, 30)
    s.visited.push('SJU', 'LHR', 'RNO', 'LAS')
    expect(stateGoal(s).states).toEqual(new Set(['CA', 'NV']))
    denied(s, () => claimStates(s))
    s.visited.push('SEA')
    const balance = s.cash
    expect(claimStates(s)).toBe(true)
    const restored = parseSave(JSON.stringify(s))
    expect(restored.cash).toBe(balance + 15000)
    denied(restored, () => claimStates(restored))
    expect(claim(restored)).toBe(true)
    expect(restored.cash).toBe(balance + 21000)
  })

  it('covers every US state airport and makes every state challenge attainable', () => {
    const s = fresh()
    s.visited = cities.filter(c => c.country === 'United States' && c.code !== 'SJU').map(c => c.code)
    expect(Object.keys(usState).sort()).toEqual(s.visited.sort())
    for (const target of stateTargets) {
      expect(stateGoal(s).next).toEqual(target)
      expect(claimStates(s)).toBe(true)
    }
    denied(s, () => claimStates(s))
  })
  it('pays the advertised net once, turns around, and finances a second service within a minute', () => {
    const s = fresh(), p = s.planes[0]
    expect(s.planes).toHaveLength(1)
    expect(tier(s)).toBe(0)
    denied(s, () => claim(s))
    denied(s, () => buy(s, 0))
    const q = stats(s, p), remaining = q.duration - p.sec, initial = s.cash
    expect(remaining).toBeGreaterThan(0)
    expect(remaining).toBeLessThanOrEqual(60)
    expect(q.gross).toBe(q.pax * q.ticket + q.freight)
    expect(q.cost).toBe(q.crew + q.fuel + q.service + q.fees)
    expect(q.net).toBe(q.gross - q.cost)
    advance(s, remaining - 0.125)
    expect(s).toMatchObject({ flights: 0, cash: initial, gross: 0, cost: 0 })
    advance(s, 0.125)
    expect(p).toMatchObject({ sec: 0, back: false, flights: 1, earned: q.net })
    expect(s).toMatchObject({
      flights: 1, cash: initial + q.net, pax: q.pax, tons: q.tons, gross: q.gross, cost: q.cost,
    })
    const award = goal(s).reward
    expect(claim(s)).toBe(true)
    expect(s.cash).toBe(initial + q.net + award)
    denied(s, () => claim(s))
    const cost = price(s, 8), balance = s.cash
    expect(openRoute(s, 8, 'SFO', 'LAS', 1)).toBeDefined()
    expect(s.cash).toBe(balance - cost)
    expect(claim(s)).toBe(true)
    denied(s, () => claim(s))
    advance(s, q.duration)
    expect(p).toMatchObject({ sec: 0, back: true, flights: 2, earned: 2 * q.net })
    advance(s, 600)
    expect(tier(s)).toBeGreaterThan(0)
    expect(goal(s).ready).toBe(true)
  })

  it('does not pay an idle delivery or call it a second route', () => {
    const s = airline(), spare = buy(s, 0)!
    const parked = structuredClone(spare)
    advance(s, 3600)
    expect(spare).toStrictEqual(parked)
    expect(s.flights).toBe(s.planes[0].flights)
    expect(claim(s)).toBe(true)
    denied(s, () => claim(s))
    denied(s, () => retire(s, s.planes[0]))
  })
})

describe('fleet transactions', () => {
  it('enforces unlocked models, budget and hangar, including repeated taps', () => {
    const s = airline()
    for (const m of [-1, 0.5, 1, models.length, NaN, Infinity]) denied(s, () => buy(s, m))
    denied(s, () => openRoute(s, 1, 'SFO', 'RNO', 1))
    s.cash = price(s, 0) - 1
    denied(s, () => openRoute(s, 0, 'SFO', 'RNO', 1))
    s.cash++
    expect(buy(s, 0)?.id).toBe(2)
    expect(s.cash).toBe(0)
    s.cash = 1e14
    while (s.planes.length < limits[0]) expect(buy(s, 0)).toBeDefined()
    expect(hangar(s)).toBe(false)
    denied(s, () => buy(s, 0))
    denied(s, () => openRoute(s, 0, 'SFO', 'LAS', 1))
  })

  it('resells at 65% of actual sale price, once, never the last working plane', () => {
    const s = airline()
    s.t = 4 * windowSec
    const paid = Math.round(models[0].price * 0.9), initial = s.cash
    const p = buy(s, 0)!
    expect(p.paid).toBe(paid)
    expect(s.cash).toBe(initial - paid)
    s.t += windowSec
    expect(retire(s, p)).toBe(true)
    expect(s.cash).toBe(initial - paid + Math.floor(paid * 0.65))
    denied(s, () => retire(s, p))
    denied(s, () => retire(s, s.planes[0]))
    expect(buy(s, 0)!.id).toBeGreaterThan(p.id)
  })

  it('charges once for an efficiency kit and reduces fuel and service, not capacity', () => {
    const s = fresh(), p = s.planes[0], q = stats(s, p)
    s.cash = kitPrice(p.m) - 1
    denied(s, () => fit(s, p))
    s.cash++
    denied(s, () => fit(s, { ...p }))
    expect(fit(s, p)).toBe(true)
    expect(s.cash).toBe(0)
    const improved = stats(s, p)
    expect(improved.fuel).toBeLessThan(q.fuel)
    expect(improved.service).toBeLessThan(q.service)
    expect(improved.gross).toBe(q.gross)
    s.cash = 1e14
    denied(s, () => fit(s, p))
  })
})

describe('routes, infrastructure and dispatch', () => {
  it.each([
    ['SFO', 'SFO'], ['SFO', 'LAX'], ['LAX', 'SFO'], ['LAS', 'LAX'],
    ['SFO', 'JFK'], ['SFO', '???'], ['SFO', 'constructor'], ['SFO', '__proto__'],
  ])('refuses invalid, duplicate or unreachable %s–%s before buying', (a, b) => {
    const s = airline()
    denied(s, () => openRoute(s, 0, a, b, 1))
  })

  it('requires a legal fare and the actual owned plane, and locks rerouting until one leg completes', () => {
    const s = airline(1), p = buy(s, 0)!, balance = s.cash
    denied(s, () => assign(s, { ...p }, 'SFO', 'RNO', 1))
    denied(s, () => openRoute(s, 1, 'SFO', 'RNO', 1, p))
    denied(s, () => openRoute(s, 0, 'SFO', 'RNO', 3 as Fare))
    expect(openRoute(s, 0, 'SFO', 'RNO', 2, p)).toBe(p)
    expect(s.cash).toBe(balance)
    denied(s, () => assign(s, p, 'RNO', 'LAS', 1))
    advance(s, stats(s, p).duration)
    const earned = p.earned
    expect(assign(s, p, 'RNO', 'LAS', 1)).toBe(true)
    expect(p).toMatchObject({ flights: 1, earned, sec: 0, back: false, fare: 1 })
    expect(network(s).use.RNO).toBe(1)
    expect(network(s).pairs.has('RNOSFO')).toBe(false)
    denied(s, () => assign(s, p, 'LAS', 'SAN', 1))
  })

  it('counts gates on both ends, allows replacement at capacity, and upgrades a tiny runway', () => {
    const s = airline(2)
    denied(s, () => expand(s, 'SBA'))
    denied(s, () => openRoute(s, 2, 'SFO', 'SBA', 1))
    const p = openRoute(s, 0, 'SFO', 'SBA', 1)!
    expect(openRoute(s, 0, 'LAX', 'SBA', 1)).toBeDefined()
    expect(capacity(s, 'SBA')).toBe(2)
    expect(blocked(s, 0, 'SBA', 'SAN')).toBe('No gates')
    advance(s, stats(s, p).duration)
    expect(assign(s, p, 'SBA', 'SAN', 1)).toBe(true)
    denied(s, () => openRoute(s, 0, 'SFO', 'SBA', 1))
    s.cash = hubPrice(s, 'SBA') - 1
    denied(s, () => expand(s, 'SBA'))
    s.cash++
    expect(expand(s, 'SBA')).toBe(true)
    expect(s.cash).toBe(0)
    expect(size(s, 'SBA')).toBe(2)
    expect(capacity(s, 'SBA')).toBe(6)
    s.cash = 1e14
    expect(openRoute(s, 2, 'SFO', 'SBA', 1)).toBeDefined()
    for (let level = 2; level <= 5; level++) {
      const due = hubPrice(s, 'SBA'), cash = s.cash
      expect(expand(s, 'SBA')).toBe(true)
      expect(s.cash).toBe(cash - due)
    }
    expect(size(s, 'SBA')).toBe(4)
    denied(s, () => expand(s, 'SBA'))
  })

  it('rejects an entire dispatch if even one unit is infeasible', () => {
    const early = airline(2)
    denied(early, () => batch(early, 0, 'SFO', 1))
    const s = airline(3)
    for (const n of [-1, 0, 1.5, NaN, 11]) denied(s, () => batch(s, 0, 'SFO', n))
    denied(s, () => batch(s, 4, 'SFO', 2))
    denied(s, () => batch(s, 0, 'LAX', capacity(s, 'LAX')))
    denied(s, () => batch(s, 0, 'PDX', 1))
    s.cash = 3 * price(s, 0) - 1
    denied(s, () => batch(s, 0, 'SFO', 3))
    s.cash++
    const plan = opportunities(s, 0, 'SFO').slice(0, 3)
    expect(batch(s, 0, 'SFO', 3)).toBe(true)
    expect(s.cash).toBe(0)
    expect(s.planes.slice(1).map(p => [p.a, p.b, p.fare]))
      .toEqual(plan.map(q => ['SFO', q.b, q.fare]))
    expect(new Set(s.visited).size).toBe(5)
  })

  it('rejects unknown dispatch origins without throwing', () => {
    const s = airline(3)
    denied(s, () => batch(s, 0, '???', 1))
  })

  it('blocks discovery farming through routes that would be suspended at launch', () => {
    const s = airline(4)
    s.visited.push('BZN')
    expect(quote(s, 4, 'BZN', 'CUZ').net).toBeLessThan(0)
    denied(s, () => openRoute(s, 4, 'BZN', 'CUZ', 1))
    const spare = buy(s, 4)!
    denied(s, () => assign(s, spare, 'BZN', 'CUZ', 1))
  })

  it('never dispatches a partial order when there are enough gates but not enough usable destinations', () => {
    const s = airline(3)
    s.visited.push('CUZ')
    expect(capacity(s, 'CUZ')).toBeGreaterThanOrEqual(3)
    expect(opportunities(s, 0, 'CUZ')).toHaveLength(2)
    denied(s, () => batch(s, 0, 'CUZ', 3))
  })
})

describe('markets, contracts and progression', () => {
  it('applies all six market effects, and automatic pricing maximizes net without replacing manual fares', () => {
    const s = airline(3), p = openRoute(s, 3, 'SFO', 'RNO', 0)!
    const quotes = events.map((_, ev) => quote(s, p.m, p.a, p.b, 1, false, ev))
    const [tour, trade, fuel, summit, sale, festival] = quotes
    expect(tour.ticket).toBeGreaterThan(sale.ticket)
    expect(trade.freight).toBeGreaterThan(sale.freight)
    expect(fuel.fuel).toBeLessThan(sale.fuel)
    expect(summit.ticket).toBeGreaterThan(sale.ticket)
    expect(festival.pax).toBeGreaterThan(sale.pax)
    s.auto = true
    for (const [ev] of quotes.entries()) {
      s.t = ev * windowSec
      const profits = ([0, 1, 2] as const).map(f => quote(s, p.m, p.a, p.b, f).net)
      expect(stats(s, p).net).toBe(Math.max(...profits))
    }
    s.auto = false
    expect(stats(s, p).fare).toBe(0)
  })

  it('counts both directions at the job airport, excludes unrelated flights, and redeems only once', () => {
    const s = airline()
    denied(s, () => redeem(s))
    const job = s.contract = offer(s, 'LAX')
    const p = s.planes[0], duration = stats(s, p).duration
    expect(openRoute(s, 0, 'SFO', 'RNO', 1)).toBeDefined()
    advance(s, duration * (job.target - 1) - p.sec)
    expect(s.flights).toBeGreaterThanOrEqual(job.target)
    expect(job.done).toBe(job.target - 1)
    denied(s, () => redeem(s))
    advance(s, day)
    expect(job.done).toBe(job.target)
    const balance = s.cash
    expect(redeem(s)).toBe(true)
    expect(s).toMatchObject({ cash: balance + job.reward, jobs: 1, contract: null })
    denied(s, () => redeem(s))
  })

  it('requires both traffic and flights at every promotion, including freight equivalents', () => {
    for (let rank = 1; rank < thresholds.length; rank++) {
      const s = airline(rank)
      expect(tier(s)).toBe(rank)
      s.flights--
      expect(tier(s)).toBe(rank - 1)
      s.flights++
      if (s.pax > 0) {
        s.pax -= 6
        expect(tier(s)).toBe(rank - 1)
        s.tons++
        expect(traffic(s)).toBe(trafficGoals[rank])
        expect(tier(s)).toBe(rank)
      }
    }
  })

  it('pays the final discovery award once and leaves the completed network playable', () => {
    const s = airline(7)
    s.goal = 14
    s.visited = cities.slice(0, -1).map(c => c.code)
    denied(s, () => claim(s))
    s.visited.push(cities.at(-1)!.code)
    const total = s.cash + goal(s).reward
    expect(claim(s)).toBe(true)
    expect(s.cash).toBe(total)
    denied(s, () => claim(s))
    advance(s, 60)
    expect(s.cash).toBeGreaterThan(total)
  })
})

describe('simulation clock and offline accounting', () => {
  it('takes a pre-resume snapshot, retains fractional seconds and never repays the same interval', () => {
    const s = fresh(), now = s.wall + 90_375, before = snapshot(s)
    expect(resume(s, now)).toEqual(before)
    expect(s.t).toBe(90.375)
    const after = structuredClone(s)
    for (const stamp of [now, now - 60_000, now]) resume(s, stamp)
    expect(s).toStrictEqual(after)
    resume(s, now + 625)
    expect(s.t).toBe(91)
  })

  it('does not duplicate a day of income when a rolled-back clock is corrected', () => {
    const s = fresh(), now = s.wall
    resume(s, now - day * 1000)
    resume(s, now)
    expect(s.t).toBe(0)
    expect(s.flights).toBe(0)
  })

  it('ignores invalid elapsed times and non-finite wall readings', () => {
    const s = fresh(), before = structuredClone(s)
    for (const dt of [0, -1, NaN, Infinity, -Infinity]) advance(s, dt)
    for (const now of [NaN, -Infinity, Infinity]) resume(s, now)
    expect(s).toStrictEqual(before)
  })

  it('bounds extreme absences and consumes the full timestamp only once', () => {
    const s = fresh(), now = s.wall + 1000 * day * 1000
    resume(s, now)
    expect(s.t).toBe(366 * day)
    expect(s.wall).toBe(now)
    resume(s, now)
    expect(s.t).toBe(366 * day)
  })

  it('settles a leg ending exactly at a market boundary at the closing rate, then switches', () => {
    const s = fresh(), p = s.planes[0], first = stats(s, p)
    s.t = windowSec - (first.duration - p.sec)
    advance(s, first.duration - p.sec)
    expect(period(s)).toBe(1)
    expect(p.earned).toBe(first.net)
    const second = stats(s, p)
    expect(second.net).not.toBe(first.net)
    advance(s, second.duration)
    expect(p.earned).toBe(first.net + second.net)
  })

  it('reconciles a full offline day with the individual landing ledger, including the partial last leg', () => {
    const s = fresh(), opening = s.cash, p = s.planes[0]
    const duration = stats(s, p).duration
    const ledger = { gross: 0, cost: 0, pax: 0, tons: 0, flights: 0 }
    const elapsed = day + 4.5
    let next = duration - p.sec
    for (; next <= elapsed; next += duration) {
      const event = (Math.ceil(next / windowSec) - 1) % events.length
      const leg = quote(s, p.m, p.a, p.b, p.fare, p.kit, event)
      ledger.flights++
      ledger.gross += leg.gross
      ledger.cost += leg.cost
      ledger.pax += leg.pax
      ledger.tons += leg.tons
    }
    resume(s, s.wall + elapsed * 1000)
    expect(s).toMatchObject({ ...ledger, cash: opening + ledger.gross - ledger.cost })
    expect(p.sec).toBe(elapsed + duration - next)
    expect(p.back).toBe(ledger.flights % 2 === 0)
  })

  it.each([60, 8 * 3600, day, 7 * day])('matches staggered ticks across %i seconds, including auto fares, idle planes and jobs', seconds => {
    const s = airline(5)
    s.auto = true
    s.contract = offer(s, 'SFO')
    fit(s, s.planes[0])
    openRoute(s, 3, 'SFO', 'RNO', 0)
    openRoute(s, 4, 'SFO', 'JFK', 1)
    buy(s, 1)
    expect(s.planes).toHaveLength(4)
    advance(s, windowSec - 17.25)
    const online = structuredClone(s)
    advance(s, seconds)
    const tick = seconds === 60 ? 1 / 16 : 37.125
    for (let left = seconds; left > 0; left -= tick) advance(online, Math.min(left, tick))
    expect(s).toStrictEqual(online)
  })

  it('suspends loss-making freight when the market changes, independently of update frequency', () => {
    const s = airline(4)
    s.visited.push('LAS')
    s.t = 2 * windowSec - 45
    const p = openRoute(s, 4, 'LAS', 'SNA', 1)!
    const q = stats(s, p)
    expect(q.net).toBeGreaterThan(0)
    expect(q.pax).toBe(0)
    expect(q.gross).toBe(q.freight)
    s.cash = 0
    const online = structuredClone(s)
    advance(s, 300)
    for (let i = 0; i < 300; i++) advance(online, 1)
    expect(stats(s, p).net).toBeLessThan(0)
    expect(p).toMatchObject({ flights: 1, earned: q.net, sec: 45 - q.duration })
    expect(s.cash).toBe(s.gross - s.cost)
    expect(s).toStrictEqual(online)
    advance(s, 5 * windowSec)
    expect(p.flights).toBeGreaterThan(1)
  })
})

it('scales to 260 working aircraft: measure setup, live ticks and offline settlement', () => {
  const start = performance.now(), s = preset(260), setup = performance.now() - start
  const { use, pairs } = network(s)
  expect(s.planes).toHaveLength(260)
  expect(new Set(s.planes.map(p => p.id)).size).toBe(260)
  expect(pairs.size).toBe(520)
  expect(s.visited.length).toBeGreaterThan(100)
  for (const [code, gates] of Object.entries(use)) expect(gates).toBeLessThanOrEqual(capacity(s, code))
  for (const p of s.planes) {
    expect(Object.hasOwn(city, p.b)).toBe(true)
    expect(distance(p.a, p.b)).toBeLessThanOrEqual(models[p.m].range)
    expect(Math.min(size(s, p.a), size(s, p.b))).toBeGreaterThanOrEqual(models[p.m].runway)
  }
  s.auto = true
  const before = snapshot(s), balance = s.cash
  const t0 = performance.now()
  for (let i = 0; i < 120; i++) advance(s, 0.25)
  const t1 = performance.now()
  advance(s, 8 * 3600)
  const t2 = performance.now()
  advance(s, 90 * day)
  const t3 = performance.now()
  console.info(`260 planes: setup ${setup.toFixed(1)} ms; mean tick ${((t1 - t0) / 120).toFixed(3)} ms; 8h ${(t2 - t1).toFixed(2)} ms; 90d ${(t3 - t2).toFixed(1)} ms`)
  expect(s.cash).toBe(balance + s.gross - before.gross - (s.cost - before.cost))
  expect(s.flights - before.flights).toBeGreaterThan(1_000_000)
  expect([s.cash, s.flights, s.cost, s.gross, s.tons, s.pax].every(Number.isSafeInteger)).toBe(true)
  expect(s.planes.every(p => p.sec >= 0 && p.sec < stats(s, p).duration)).toBe(true)
}, 10_000)
