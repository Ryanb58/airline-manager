// Executable play policies, not a second implementation of the economy.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {cities, city} from '../src/cities'
import {
  advance, batch, best, blocked, capacity, claim, distance, expand, fit, fresh, goal, hubPrice, kitPrice,
  catalog, licensed, limits, models, network, offer, openRoute, opportunities, period, price, quote, ranks,
  redeem, retire, stats, thresholds, tier, traffic, trafficGoals, type Fare, type Plane
} from '../src/engine'

const day = 86400
const checks = [600,3600,28800,day,7*day,30*day,90*day]
const labels = ['10m','1h','8h','1d','7d','30d','90d']
// Hour offsets on an awake day. The first zero is replaced by a paced first visit.
const profiles = {
  casual:       {hours:[0,10],                 actions:4, reserve:.10, bulk:3, kit:.12, hub:.12},
  active:       {hours:[0,1,3,5,8,10,13,16],  actions:5, reserve:.05, bulk:5, kit:.16, hub:.15},
  'once/day':   {hours:[0],                    actions:7, reserve:.05, bulk:5, kit:.10, hub:.10},
  aggressive:   {hours:[0,2,5,8,12,16],        actions:5, reserve:0,   bulk:10,kit:.03, hub:.08},
  conservative: {hours:[0,7,14],               actions:3, reserve:.50, bulk:2, kit:.20, hub:.15},
  efficiency:   {hours:[0,4,8,12,16],          actions:5, reserve:.15, bulk:4, kit:.26, hub:.16},
  poor:         {hours:[0,9],                  actions:4, reserve:0,   bulk:1, kit:.30, hub:.20},
}
type Policy = keyof typeof profiles
const seed = 20261231
const landed = (p:Plane)=>p.flights>0 && p.start!==p.flights
const cash = (n:number) => '$'+Math.round(n).toLocaleString('en-US')
const output: string[] = []
const line = (text='') => output.push(text)
const row = (...cells:(string|number)[]) => line(`| ${cells.join(' | ')} |`)
function header(...labels:string[]) {
  row(...labels)
  row(...labels.map(()=>'---'))
}
function simulate(name:Policy) {
  const cfg = profiles[name]
  const poor = name==='poor', efficient = name==='efficiency', aggressive = name==='aggressive'
  let state = seed
  const rand = () => (state = (Math.imul(1664525,state)+1013904223) >>> 0)/2**32
  const pick = <T>(xs:T[], n=xs.length) => xs[Math.floor(rand()*Math.min(xs.length,n))]
  const s = fresh(), initial = s.cash
  let awards = 0, investment = 0, decisions = 0, visits = 1, idleVisits = 0
  let firstRoute = 0, full = 0, peak = 0, lastGrowth = 0, firstInternational = 0, atlas = 0
  const counts = {goal:0,auto:0,sign:0,redeem:0,hub:0,kit:0,route:0,batch:0,swap:0,reroute:0}
  type Action = keyof typeof counts
  // For atlas collectors, try a specific missing airport, near one of three
  // known fields. A large jet can't serve every destination.
  function discover(budget:number,left:number,net:ReturnType<typeof network>): Action|undefined {
    const known = new Set(s.visited)
    const target = pick(cities.filter(c=>!known.has(c.code)))
    if (!target) return
    const b = target.code
    const nearby = s.visited.map(a=>({a,km:distance(a,b)})).sort((x,y)=>x.km-y.km)
    for (const {a} of nearby.slice(0,3)) {
      for (const m of catalog) {
        if (!licensed(s,m)) continue
        if (blocked(s,m,a,b,net)) continue
        const q = best(s,m,a,b)
        if (q.net<=0) continue
        const free = s.planes.length<limits[tier(s)]
        const spare = s.planes.find(p=>p.m===m && landed(p))
        if (!free && spare && openRoute(s,m,a,b,q.fare,spare)) return 'reroute'
        if (price(s,m)>budget) continue
        if (!free) {
          const old = s.planes.find(p=>landed(p) && p.m!==m)
          if (left<2 || !old || !retire(s,old)) continue
        }
        assert(openRoute(s,m,a,b,q.fare))
        return free ? 'route' : 'swap'
      }
    }
  }
  // Examine at most three origin/model menus; no all-pairs optimization.
  function plan(budget:number, left:number, net:ReturnType<typeof network>): Action|undefined {
    const free = limits[tier(s)]-s.planes.length
    const discovery = goal(s).link==='plan' && s.visited.length<cities.length
    if (discovery && (name==='active'||efficient) && s.visited.length>=75 && rand()<.36) {
      const action = discover(budget,left,net)
      if (action) return action
    }
    const origins = s.visited.filter(a=>(net.use[a]||0)<capacity(s,a))
    if (!origins.length) return
    const available = catalog.filter(m=>licensed(s,m) && price(s,m)<=budget)
    if (!available.length) return
    const strongest = available.at(-1)!
    let m = strongest
    if (poor) m = pick(available)
    else if (rand() < (name==='conservative' ? .55 : .18)) m = available.at(-2) ?? strongest
    const known = new Set(s.visited)
    const sampleOrigin = () => {
      const a = pick(origins), b = pick(origins)
      return !poor && city[b].size>city[a].size ? b : a
    }
    const replace = !free && left>=2 && !poor &&
      s.planes.some(p=>price(s,p.m)<price(s,strongest) && landed(p))
    const explore = discovery && !free && (!replace || rand()<.25)
    if (!free && !replace && !explore) return
    let choice: {a:string,b:string,m:number,f:Fare,score:number,count:number}|undefined
    for (let i=0;i<3;i++) {
      const a = sampleOrigin()
      // Regional planes can reach airfields too small for a flagship.
      if (i>0) m = discovery && i===2 ? available.findLast(j=>models[j].rank<=1)! : available.at(-1-i) ?? available[0]
      if (!free && !s.planes.some(p=>landed(p) && (explore?p.m===m:price(s,p.m)<price(s,m)))) continue
      if (explore && !cities.some(c=>!known.has(c.code) && !blocked(s,m,a,c.code,net))) continue
      const menu = opportunities(s,m,a)
      const legal = poor ? menu : menu.filter(q=>q.net>0)
      if (!legal.length) continue
      const newCities = legal.filter(q=>!known.has(q.b))
      if (explore && !newCities.length) continue
      const seek = explore || (!poor && discovery && newCities.length && rand()<.75)
      const q = pick(seek ? newCities : legal, poor ? legal.length : efficient ? 2 : 6)
      const f = poor ? pick<Fare>([0,1,2]) : q.fare
      // As in the planner, a nonpositive fare is disabled; don't sell the old plane for it.
      if (poor && quote(s,m,a,q.b,f).net<=0) continue
      const score = efficient ? q.rate/price(s,m)**.20 : q.rate
      // Dispatch is one order, not one decision per aircraft.
      const want = aggressive || rand()<.46 || period(s)===4
      const count = want && tier(s)>=3 ? Math.min(cfg.bulk,free,
        capacity(s,a)-(net.use[a]||0),Math.floor(budget/price(s,m)),legal.length) : 1
      if (!choice || score>choice.score) choice = {a,b:q.b,m,f,score,count}
      if (!efficient || explore) break
    }
    if (!choice) return
    const {a,b,m:model,f,count} = choice
    if (count>1 && batch(s,model,a,count)) return 'batch'
    if (explore) {
      const p = s.planes.find(p=>p.m===model && landed(p))
      if (p && openRoute(s,model,a,b,f,p)) return 'reroute'
      return
    }
    if (!free) {
      const old = s.planes.filter(p=>price(s,p.m)<price(s,model) && landed(p)).sort((x,y)=>price(s,x.m)-price(s,y.m))[0]
      if (!old || !retire(s,old)) return
    }
    assert(openRoute(s,model,a,b,f))
    return free ? 'route' : 'swap'
  }
  function decide(left:number): Action|undefined {
    if ((!poor || rand()<.42) && claim(s)) return 'goal'
    if (!poor && tier(s)>=2 && !s.auto) { s.auto=true; return 'auto' }
    if (redeem(s)) return 'redeem'
    const budget = Math.floor(s.cash*(s.planes.length===1 ? 1 : 1-cfg.reserve))
    const net = network(s)
    const byTraffic = (a:string,b:string)=>(net.use[b]||0)-(net.use[a]||0)
    if (!s.contract && !poor && rand()<(aggressive ? .04 : .13)) {
      const a = Object.keys(net.use).sort(byTraffic)[0]
      s.contract = offer(s,a)
      return 'sign'
    }
    function hub(freshOnly=false): Action|undefined {
      const sites = s.visited.filter(a=>(!freshOnly || !s.hubs[a]) && hubPrice(s,a)<=budget)
      if (!sites.length) return
      const a = poor ? pick(sites) : pick(sites.sort(byTraffic),5)
      if (expand(s,a)) return 'hub'
    }
    function kit(): Action|undefined {
      const eligible = s.planes.filter(p=>!p.kit && kitPrice(p.m)<=budget)
      if (!eligible.length) return
      const p = efficient ? eligible.sort((x,y)=>price(s,x.m)-price(s,y.m))[0] : pick(eligible)
      if (fit(s,p)) return 'kit'
    }
    if (!poor && goal(s).link==='hubs' && goal(s).reward) {
      const action = hub(true)
      if (action) return action
    }
    if (s.planes.length>1 || poor) {
      const roll = rand()
      const action = roll<cfg.kit ? kit() : roll<cfg.kit+cfg.hub ? hub() : undefined
      if (action) return action
    }
    return plan(budget,left,net) ?? kit() ?? hub()
  }
  function session(budget:number) {
    for (let left=budget;left>0;left--) {
      const before = s.cash, planes = s.planes.length
      const action = decide(left)
      if (!action) break
      counts[action]++
      if (action==='goal' || action==='redeem') awards+=s.cash-before
      else investment+=before-s.cash
      const cost = action==='swap' ? 2 : 1
      decisions+=cost
      left-=cost-1
      if (s.planes.length>planes) {
        firstRoute ||= s.t
        lastGrowth = s.t
      }
      if (!firstInternational && s.planes.some(p=>city[p.a].country!==city[p.b].country)) firstInternational=s.t
      if (s.planes.length===limits.at(-1)) full ||= s.t
      if (s.visited.length===cities.length) atlas ||= s.t
      assert(s.cash>=0 && Number.isSafeInteger(s.cash))
      assert(s.planes.length<=limits[tier(s)] && !s.unlock)
    }
  }
  const intro = [35,53,92,145,225,310,420,545]
  const introCount = poor ? 4 : ['casual','once/day'].includes(name) ? 5 : intro.length
  const timeline = new Map<number,number>()
  for (const sec of intro.slice(0,introCount)) timeline.set(sec,1)
  for (let d=0;d<=90;d++) for (const hour of cfg.hours) {
    const t = d*day+hour*3600
    if (t && t<=checks.at(-1)!) timeline.set(t,cfg.actions)
  }
  line(`\n## ${name}\n`)
  header('Time','Rank','Flights','Traffic','Fleet / limit','Cities','Regions','Hubs','Kits','Goals','Jobs','Actions','Op. net/min','Cash','Net invested','Miles')
  let previousNet = 0, previousTime = 0
  for (const t of [...new Set([...checks,...timeline.keys()])].sort((a,b)=>a-b)) {
    advance(s,t-s.t)
    peak = Math.max(peak,s.cash)
    const budget = timeline.get(t)
    if (budget) {
      const before = decisions
      session(budget)
      if (t>=3600) { visits++; if (decisions===before) idleVisits++ }
    }
    const net = s.gross-s.cost
    assert.equal(s.cash,initial+awards+net-investment,`${name} cash ledger at ${t}s`)
    if (!checks.includes(t)) continue
    const rate = (net-previousNet)*60/(t-previousTime)
    previousTime=t
    previousNet=net
    const netState = network(s)
    assert.equal(netState.pairs.size,s.planes.length*2)
    for (const [a,used] of Object.entries(netState.use)) assert(used<=capacity(s,a))
    assert(s.flights>=s.planes.reduce((sum,p)=>sum+p.flights,0))
    row(labels[checks.indexOf(t)],ranks[tier(s)],s.flights,traffic(s),`${s.planes.length} / ${limits[tier(s)]}`,
      s.visited.length,new Set(s.visited.map(a=>city[a].region)).size,Object.keys(s.hubs).length,
      s.planes.filter(p=>p.kit).length,s.goal,s.jobs,decisions,cash(rate),cash(s.cash),cash(investment),s.miles)
  }
  const mix = models.map((_,m)=>s.planes.filter(p=>p.m===m).length)
  line(`\n${visits} visits (${idleVisits} without actions); second service ${firstRoute ? firstRoute+'s' : 'not reached'}; `+
    `first cross-border service ${firstInternational ? Math.round(firstInternational/60)+'m' : 'never'}; `+
    `atlas complete: ${atlas ? (atlas/day).toFixed(2)+'d' : 'no'}; `+
    `first at ${limits.at(-1)}: ${full ? (full/day).toFixed(2)+'d' : 'never'}; last fleet growth ${(lastGrowth/day).toFixed(2)}d.`)
  line(`\nFinal mix, catalog order: ${mix.join(' / ')}. Actions: `+
    Object.entries(counts).map(([action,n])=>`${action} ${n}`).join(', ')+'.')
  line(`\nPassengers ${s.pax.toLocaleString('en-US')}, freight ${s.tons.toLocaleString('en-US')} t. Operating revenue ${cash(s.gross)}, operating costs ${cash(s.cost)}, awards ${cash(awards)}, peak pre-visit/checkpoint cash ${cash(peak)}.`)
}

line('# Airline Manager · economy replay\n')
line(`Generated by \`npm run sim\` · RNG seed ${seed} per policy · ${cities.length} airports. See [method](../docs/planning/ECONOMY.md).`)
line('\nPost-visit snapshots. Traffic = passengers + 6 × freight tonnes. Op. net/min = actual operating profit since the previous checkpoint, per elapsed minute. Net invested = cumulative purchases less resale; awards excluded. Cities and regions are cumulative. Swap counts as two actions.')

// Directed connectivity test with unoccupied gates, unmodified runways, all models.
const empty = {use:{},pairs:new Set<string>()}
const probe = fresh()
probe.unlock=true // Isolate physical reachability from mileage progression.
const remaining = new Set(cities.map(c=>c.code).filter(a=>!probe.visited.includes(a)))
for (const a of probe.visited) {
  for (const b of remaining) {
    if (models.some((_,m)=>!blocked(probe,m,a,b,empty))) {
      probe.visited.push(b)
      remaining.delete(b)
    }
  }
}
assert(!remaining.size,`Disconnected airports: ${[...remaining].join(', ')}`)
const starter = fresh()
const firstFlight = stats(starter,starter.planes[0]).duration-starter.planes[0].sec
const startCash = starter.cash
advance(starter,firstFlight)
assert.equal(starter.flights,1)
line(`\nFirst SFO–LAX landing: ${firstFlight}s, ${cash(starter.cash-startCash)} operating net before claiming. `+
  `All ${probe.visited.length} airports reachable by range and runway in an empty-gate search.\n`)
header('Rank','Minimum flights','Minimum traffic','Fleet limit')
ranks.forEach((rank,i)=>row(rank,thresholds[i],trafficGoals[i],limits[i]))
for (const name of Object.keys(profiles) as Policy[]) simulate(name)

line('\n## Catalog diagnostics\n')
line('Highest recommended initial SFO rate per model, held at the quoted fare across all events for 24h. Static full-price payback, not a progression trajectory. Last column counts negative standard-fare pairs among compatible airport pairs in the initial infrastructure, at event 4 (no operating bonus).\n')
header('Model','To','Fare index','Mean net/min','Payback (h)','Kit payback (h)','Loss pairs / eligible')
for (const [m,model] of models.entries()) {
  const s = fresh()
  s.unlock=true
  const q = opportunities(s,m,'SFO')[0]
  const daily = (kit:boolean) => {
    const test = fresh()
    Object.assign(test.planes[0],{m,b:q.b,kit,fare:q.fare,sec:0})
    advance(test,day)
    return test.gross-test.cost
  }
  const net = daily(false), saving = daily(true)-net
  let losses = 0, count = 0

  s.visited = cities.map(c=>c.code)
  for (let i=0;i<cities.length;i++) {
    const a = cities[i].code
    for (let j=i+1;j<cities.length;j++) {
      const b = cities[j].code
      if (blocked(s,m,a,b,empty)) continue
      count++
      if (quote(s,m,a,b,1,false,4).net<0) losses++
    }
  }
  row(model.name,q.b,q.fare,cash(net/1440),(24*model.price/net).toFixed(2),
    saving>0 ? (24*kitPrice(m)/saving).toFixed(2) : 'never',`${losses} / ${count}`)
}
const report = output.join('\n')+'\n'
writeFileSync(new URL('../evidence/economy.md',import.meta.url),report)
process.stdout.write(report)
