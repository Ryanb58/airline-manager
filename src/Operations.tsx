import { Station } from './Station'
import { groundSeconds } from './ground'
import { Headquarters, WindowSeat, StoryRow, EventRow, ConnectionRow, TailShop } from './Discover'
import { planeLinks, forecastLinks } from './links'
import { journey } from './stories'
import { festival } from './festivals'
import { competition, localMarket } from './stations'
import { useEffect, useMemo, useState } from 'react'
import { RouteMap, type PlannerMode } from './RouteMap'
import { Sheet } from './Sheet'
import type { createWorld } from './world'
import {
  ArrowRight,
  Map as MapIcon,
  ChevronRight,
  Search,
  LockKeyhole,
  MapPin,
  Plane as Jet,
  Route,
  Plus,
  Warehouse,
  LocateFixed,
  Star,
} from 'lucide-react'
import { city, cities, usState } from './cities'
import { accessible, zone, reach, legMiles } from './reach'
import {
  models,
  aircraftLabel,
  catalog,
  defaultModel,
  licensed,
  stats,
  batch,
  tier,
  limits,
  hangar,
  openRoute,
  network,
  capacity,
  size,
  expand,
  hubPrice,
  kitPrice,
  fit,
  buy,
  retire,
  quote,
  best,
  opportunities,
  Fare,
  fares,
  Plane,
  price,
  period,
  blocked,
  goal,
  milestones,
  claim,
  distance,
} from './engine'
import {
  useUI,
  Segment,
  Menu,
  Toggle,
  Breakdown,
  Line,
  Flight,
  Spend,
  tag,
  money,
  num,
  short,
  income,
  time,
  Bar,
} from './ui'
import { Aircraft } from './Aircraft'
import { Exchange, Manager, Suggestions } from './Dispatch'
function Art({ m, hero = false, paint }: { m: number; hero?: boolean; paint?: string }) {
  const { s } = useUI()
  return (
    <div className={hero ? 'illustration' : 'art'}>
      <Aircraft color={paint ?? s.color} model={m} />
    </div>
  )
}
function SearchBox({
  search,
  set,
  hint,
  autoFocus,
}: {
  search: string
  set: (s: string) => void
  hint: string
  autoFocus?: boolean
}) {
  return (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        aria-label={hint}
        autoFocus={autoFocus}
        value={search}
        onChange={(e) => set(e.target.value)}
        placeholder={hint}
      />
    </label>
  )
}
function searchable(text: string) {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
function matchesAirport(code: string, query: string) {
  const c = city[code]
  return searchable(`${c.name} ${c.country} ${code}`).includes(query)
}

function DestinationSearch({
  a,
  m,
  options,
  reason,
  select,
}: {
  a: string
  m: number
  options: ReturnType<typeof opportunities>
  reason: (code: string) => string
  select: (code: string) => void
}) {
  const [text, set] = useState('')
  const query = searchable(text)
  const available = options.filter((x) => matchesAirport(x.b, query))
  const unavailable = query
    ? cities.filter((c) => c.code !== a && matchesAirport(c.code, query) && reason(c.code))
    : []
  return (
    <div className="stack">
      <SearchBox autoFocus search={text} set={set} hint="City, code or country" />
      <small role="status">
        {city[a].name} ({a}) · {models[m].name} · {available.length} available
      </small>
      <div>
        {available.map(({ b, rate }) => (
          <Menu
            key={b}
            title={`${city[b].name} · ${b}`}
            sub={`${usState[b] ? `${usState[b]}, ` : ''}${city[b].country} · ${income(rate)}/min estimated`}
            click={() => select(b)}
          />
        ))}
        {unavailable.map((c) => (
          <div className="listing" key={c.code}>
            <LockKeyhole size={18} />
            <span>
              {c.name} · {c.code}
              <small>{reason(c.code)}</small>
            </span>
          </div>
        ))}
        {!available.length && !unavailable.length && (
          <p>
            {query
              ? 'No matching destinations. Try a different city, airport code or country.'
              : 'Try another departure airport or aircraft.'}
          </p>
        )}
      </div>
    </div>
  )
}
function Market() {
  const { s, go } = useUI()
  return (
    <div className="stack">
      <Line label="Hangar space">
        {s.planes.length} / {limits[tier(s)]} aircraft
      </Line>
      <Exchange />
      {catalog.map((i) => {
        const M = models[i],
          locked = !licensed(s, i)
        return (
          <button key={i} className="product" onClick={() => go('model', { m: i })}>
            <Art m={i} />
            <div>
              <small>
                {M.maker} · {M.kind}
              </small>
              <h3>{M.name}</h3>
              <p>
                {M.seats ? M.seats + ' seats' : M.cargo + ' t cargo'} · {num(M.range)} km
              </p>
              <span className={locked ? 'badge' : 'badge blue'}>
                {locked ? (
                  <>
                    <LockKeyhole size={13} />
                    License {M.rank + 1}
                  </>
                ) : (
                  money(price(s, i))
                )}
              </span>
            </div>
            <ChevronRight size={17} />
          </button>
        )
      })}
    </div>
  )
}
function Model({ m }: { m: number }) {
  const { s, go, change } = useUI(),
    M = models[m],
    locked = !licensed(s, m)
  return (
    <div className="stack">
      <Art hero m={m} />
      <div>
        <small>
          {M.maker} · {M.kind}
        </small>
        <h2>{M.name}</h2>
        <p>{M.desc}</p>
      </div>
      <div className="metrics">
        <span>
          <b>{M.seats}</b>Seats
        </span>
        <span>
          <b>{M.cargo} t</b>Cargo
        </span>
        <span>
          <b>{num(M.range)}</b>Range · km
        </span>
      </div>
      <div className="ledger">
        <Line label="Cruise speed">{num(M.speed)} km/h</Line>
        <Line label="Required runway">Class {M.runway}+</Line>
        <Line label="Fuel / km">${M.fuel.toFixed(2)}</Line>
        <Line label="Base maintenance">{money(M.service)}</Line>
        <Line label={`Turnaround · ${M.reliability}% reliability`}>
          {time(groundSeconds(s, m, M.turn + 100 - M.reliability) + 4)}–
          {time(groundSeconds(s, m, M.turn + 100 - M.reliability) + 12)}
        </Line>
      </div>
      {locked ? (
        <button className="soft" onClick={() => go('goal')}>
          <LockKeyhole />
          License {M.rank + 1} · {money(price(s, m))}
        </button>
      ) : (
        <>
          <Spend
            cost={price(s, m)}
            title="Buy aircraft"
            blocked={!hangar(s) ? 'Hangar full' : ''}
            doIt={() => {
              const p = buy(s, m)
              if (p) {
                change('Aircraft delivered!', true)
                go('delivery', { id: p.id })
              }
            }}
          />
          <button className="soft" onClick={() => go('plan', { m })}>
            Preview routes
          </button>
        </>
      )}
    </div>
  )
}
function Delivery({ p }: { p: Plane }) {
  const { s, go, home, v, change } = useUI()
  const [collected, setCollected] = useState(0)
  const g = goal(s)
  const milestone = !!p.a && s.goal === 1 && g.ready && g.current === g.target
  const upcoming = milestone
    ? milestones(s)
        .slice(s.goal + 1)
        .find((item) => !item.ready)
    : undefined
  const returnToAirport = p.a && (v.hub || collected || (s.goal <= 1 && s.planes.length === 2))
  return (
    <div className="stack center delivery">
      <div className="rays">
        <Art hero m={p.m} paint={p.paint} />
      </div>
      <span className="badge blue">{tag(p)} · Cleared for service</span>
      <h2>{milestone || collected ? 'Two routes flying!' : `Welcome, ${models[p.m].name}!`}</h2>
      <p>
        {p.a ? `Now connecting ${city[p.a].name} and ${city[p.b].name}.` : 'Choose a route to start earning.'}
      </p>
      {milestone && <p>Terminal shops unlocked!{upcoming && ` Next goal · ${upcoming.title}`}</p>}
      {milestone && (
        <button
          className="btn"
          onClick={() => {
            if (s.goal !== 1 || !claim(s)) return
            setCollected(g.reward)
            change(`${money(g.reward)} deposited`, true)
          }}
        >
          Collect {money(g.reward)}
        </button>
      )}
      {collected > 0 && (
        <div className="hint" role="status">
          <b className="green">{money(collected)} collected</b>
          <p>
            Next: {g.title} · {num(g.current)} / {num(g.target)}
          </p>
        </div>
      )}
      {returnToAirport && !milestone && (
        <button
          className="btn"
          onClick={() => go('apron', { id: p.id, hub: v.hub, network: ![p.a, p.b].includes(v.hub ?? 'SFO') })}
        >
          Back to airport <ArrowRight />
        </button>
      )}
      <button
        className={returnToAirport || milestone ? 'soft' : 'btn'}
        onClick={() => (p.a ? home(p) : go('plan', { id: p.id }))}
      >
        {p.a ? 'Watch flight' : 'Assign route'}
        <ArrowRight />
      </button>
      <button className="plain" onClick={() => go('plane', { id: p.id })}>
        Name aircraft
      </button>
    </div>
  )
}
export function Planner({
  world,
  deep,
  dismiss,
}: {
  world: ReturnType<typeof createWorld>
  deep: boolean
  dismiss: () => void
}) {
  const { s, v, go, home, change, notify } = useUI(),
    parked = s.planes.filter((p) => !p.a),
    fixed = s.planes.find((p) => v.id === p.id),
    net = network(s),
    title = fixed?.a ? 'Reroute' : 'New route'
  // A suggestion, story or event with both airports already specified is
  // ready for review. A blank itinerary always begins on the atlas.
  const [mode, setMode] = useState<PlannerMode>(v.b ? 'review' : 'to')
  const onMap = mode === 'from' || mode === 'to'
  useEffect(() => {
    if (onMap) return
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setMode(mode === 'search' ? 'list' : 'to')
      setBatch(1)
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [onMap, mode])
  const [pick, setPick] = useState(
      fixed?.id ?? (v.m !== undefined ? -v.m : (parked[0]?.id ?? -defaultModel(s))),
    ),
    [a, setA] = useState(
      v.code || fixed?.a || s.visited.find((c) => (net.use[c] || 0) < capacity(s, c)) || 'SFO',
    ),
    [chosen, setChosen] = useState(v.b || ''),
    [fare, setFare] = useState<Fare | undefined>(),
    [batchSize, setBatch] = useState(1),
    [filter, setFilter] = useState(0)
  const p = pick > 0 ? s.planes.find((x) => x.id === pick) : undefined,
    m = p?.m ?? -pick,
    M = models[m],
    cost = p ? 0 : price(s, m),
    r = tier(s),
    atCap = !hangar(s) && !p
  const opts = useMemo(
    () => opportunities(s, m, a, p),
    [s, m, a, p, period(s), s.planes.length, s.hubs[a], s.desks?.[a]?.gate, reach(s)],
  )
  const locked = useMemo(
    () =>
      cities
        .filter((c) => !accessible(s, c.code) && blocked(s, m, a, c.code, net, p).startsWith('World level'))
        .sort((x, y) => zone[x.code].index - zone[y.code].index),
    [s, m, a, p, s.planes.length, reach(s)],
  )
  const list = opts.filter((x) => filter === 0 || !s.visited.includes(x.b)),
    b = chosen || (mode === 'list' ? list[0]?.b : '') || '',
    error = b ? blocked(s, m, a, b, net, p) : '',
    q = b
      ? s.auto || fare === undefined
        ? best(s, m, a, b, p?.kit)
        : quote(s, m, a, b, fare, p?.kit)
      : undefined
  const max = Math.min(
      10,
      opts.filter((x) => x.net > 0).length,
      capacity(s, a) - (net.use[a] || 0),
      limits[r] - s.planes.length,
    ),
    group = batchSize > 1,
    plans = opts.slice(0, batchSize),
    sum = plans.reduce((n, x) => n + x.rate, 0)
  const reset = () => {
    setFare(undefined)
    setChosen('')
    setBatch(1)
  }
  function submit() {
    const follow = (plane: Plane) => {
      if (v.hub) go('apron', { hub: v.hub, id: plane.id, network: ![plane.a, plane.b].includes(v.hub) })
      else home(plane)
    }
    if (group) {
      if (batch(s, m, a, batchSize)) {
        change(`${batchSize} services launched`, true)
        follow(s.planes.at(-1)!)
      } else notify('Dispatch unavailable')
      return
    }
    if (!q) return
    const openingSecond = s.goal === 1 && !g.ready && !p?.a
    const plane = openRoute(s, m, a, b, q.fare, p)
    if (!plane) {
      notify('Check route availability')
      return
    }
    change(`${a} → ${b} opened`, true)
    if (!p || (openingSecond && goal(s).ready)) go('delivery', { id: plane.id })
    else follow(plane)
  }
  const shortfall = s.cash < cost * batchSize,
    g = goal(s)
  const extra = useMemo(
    () => q && !error && !group && r >= 2 && q.net > 0 && forecastLinks(s, m, a, b, q.fare, p),
    [s, m, a, b, q?.fare, p, period(s), s.planes.length, s.hubs[a], s.hubs[b], s.auto, error, group, r],
  )
  const event = festival(s)
  const aircraft = (
    <select
      aria-label="Aircraft"
      value={pick}
      disabled={!!fixed}
      onChange={(e) => {
        setPick(+e.target.value)
        setFare(undefined)
        setBatch(1)
      }}
    >
      {(fixed ? [fixed] : parked).map((x) => (
        <option value={x.id} key={x.id}>
          {tag(x)} · {aircraftLabel(x.m)}
        </option>
      ))}
      {!fixed &&
        catalog
          .filter((i) => licensed(s, i))
          .map((i) => (
            <option value={-i} key={`buy-${i}`}>
              Buy {aircraftLabel(i)} · {money(price(s, i))} · {models[i].maker}
            </option>
          ))}
    </select>
  )
  function editMap() {
    setBatch(1)
    setMode('to')
  }
  function chooseB(code: string) {
    setChosen(code)
    setFare(undefined)
    setFilter(0)
  }
  return (
    <>
      <RouteMap
        world={world}
        title={title}
        deep={deep}
        dismiss={dismiss}
        mode={mode}
        setMode={setMode}
        a={a}
        b={b}
        m={m}
        plane={p}
        chooseA={(code) => {
          if (code !== a) {
            setA(code)
            setFare(undefined)
            if (code === b) setChosen('')
            setFilter(0)
          }
          editMap()
        }}
        chooseB={chooseB}
        options={opts}
        error={error}
        q={q}
        aircraft={aircraft}
      />
      {mode === 'search' && (
        <Sheet
          key="search"
          title="Find a destination"
          onBack={() => setMode('list')}
          collapse={() => setMode('list')}
          dismiss={dismiss}
        >
          <DestinationSearch
            a={a}
            m={m}
            options={opts}
            reason={(code) => {
              const why = blocked(s, m, a, code, net, p)
              if (why.startsWith('World level'))
                return `${num(zone[code].miles - s.miles)} more miles to unlock`
              if (why === 'Out of range')
                return `Needs ${num(distance(a, code))} km range · plane flies ${num(M.range)} km`
              return why
            }}
            select={(code) => {
              chooseB(code)
              setMode('list')
            }}
          />
        </Sheet>
      )}
      {(mode === 'list' || mode === 'review') && (
        <Sheet
          key={mode}
          title={mode === 'review' ? 'Review route' : title}
          onBack={editMap}
          dismiss={dismiss}
          collapse={editMap}
        >
          <div className="stack">
            <div className="row">
              <div className="art small">
                <Aircraft model={m} color={p?.paint ?? s.color} />
              </div>
              <label className="grow">
                Aircraft
                {aircraft}
              </label>
            </div>
            {mode === 'list' && (
              <div className="row">
                <label className="grow city-select">
                  From
                  <span>
                    {a} · {city[a].name}
                  </span>
                  <select
                    aria-label="Origin"
                    value={a}
                    onChange={(e) => {
                      setA(e.target.value)
                      reset()
                    }}
                  >
                    {s.visited.map((c) => (
                      <option key={c} value={c}>
                        {c} · {city[c].name}
                        {net.use[c] >= capacity(s, c) ? ' (full)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                {!group && (
                  <label className="grow city-select">
                    To<span>{b ? `${b} · ${city[b].name}` : 'None'}</span>
                    <select
                      aria-label="Destination"
                      value={b}
                      onChange={(e) => {
                        setChosen(e.target.value)
                        setFare(undefined)
                      }}
                    >
                      {!b && <option value="">Choose destination</option>}
                      {error && (
                        <option value={b}>
                          {b} · {city[b].name}
                        </option>
                      )}
                      {list.map((x) => (
                        <option key={x.b} value={x.b}>
                          {x.b} · {city[x.b].name}
                          {usState[x.b] && `, ${usState[x.b]}`} · {money(x.rate)}/min
                        </option>
                      ))}
                      {locked.length > 0 && (
                        <optgroup label="Upcoming markets">
                          {locked
                            .filter((c) => c.code !== b)
                            .map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.code} · {c.name} · {short(zone[c.code].miles)} mi required
                              </option>
                            ))}
                        </optgroup>
                      )}
                    </select>
                  </label>
                )}
              </div>
            )}
            {mode === 'list' && !group && (
              <button className="soft" onClick={() => setMode('search')}>
                <Search size={18} /> Search all destinations
              </button>
            )}
            {mode === 'list' && r >= 3 && !fixed && !p && max > 1 && (
              <label>
                Dispatch · fastest cash return
                <select value={batchSize} onChange={(e) => setBatch(+e.target.value)}>
                  {Array.from({ length: max }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i === 0 ? 'One route' : `Top ${i + 1} routes · ${money((i + 1) * cost)}`}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {group ? (
              <>
                <div className="ledger">
                  {plans.map((x) => (
                    <Line key={x.b} label={`${x.b} · ${city[x.b].name}`}>
                      {income(x.rate)}/min
                    </Line>
                  ))}
                </div>
                <Line label="Projected net / min">{income(sum)}</Line>
              </>
            ) : (
              <>
                {mode === 'list' && s.visited.length > 2 && (
                  <Segment
                    items={['Best returns', 'New cities']}
                    active={filter}
                    choose={(i) => {
                      setFilter(i)
                      reset()
                    }}
                  />
                )}
                {q && !error ? (
                  <>
                    <div className="ticket">
                      <div className="row between">
                        <div>
                          <small>{city[a].name}</small>
                          <h2>{a}</h2>
                        </div>
                        <div className="connection">
                          <Jet />
                          <b>{num(legMiles(q.km))} mi</b>
                        </div>
                        <div>
                          <small>{city[b].name}</small>
                          <h2>{b}</h2>
                        </div>
                      </div>
                      <div className="row between">
                        <span>
                          {time(q.air)} flight + {q.turn}s turn
                        </span>
                        <strong>{income(q.rate)}/min</strong>
                      </div>
                    </div>
                    {!!M.seats && !s.auto && (
                      <Segment items={fares} active={q.fare} choose={(i) => setFare(i as Fare)} />
                    )}
                    <div className="ledger">
                      <Line
                        label={M.seats ? `${q.demand} interested · ${q.pax} flying` : `${q.tons} t freight`}
                      >
                        {money(q.gross)} sales
                      </Line>
                      <Line label={`${money(q.cost)} operating cost`}>{income(q.net)} net</Line>
                      {event && [a, b].includes(event.code) && (
                        <Line label={`${event.title} included`}>{event.code}</Line>
                      )}
                      {extra && extra.pax > 0 && (
                        <Line label={`Plus ~${Math.round(extra.pax)} transfers/min`}>
                          {income(extra.rate)}/min
                        </Line>
                      )}
                      {cost > 0 && q.rate > 0 && (
                        <Line label="Estimated payback">{time((cost / q.rate) * 60)}</Line>
                      )}
                    </div>
                  </>
                ) : b && !accessible(s, b) ? (
                  <button className="soft" onClick={() => go('reach')}>
                    {zone[b].name} · {num(zone[b].miles - s.miles)} more mi <ChevronRight />
                  </button>
                ) : (
                  <div className="hint">
                    {error || 'No matching destinations'}. Try another origin or a different aircraft.{' '}
                    {M.name} flies {num(M.range)} km from class {M.runway}+ runways.
                    {chosen && (
                      <button
                        className="plain"
                        onClick={() => {
                          reset()
                          editMap()
                        }}
                      >
                        Find a match
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
            {cost > 0 && !atCap && !shortfall && (group || (q && !error && q.net > 0)) && (
              <Line label="Cash left after purchase">{money(s.cash - cost * batchSize)}</Line>
            )}
            {p?.a && (
              <p>
                Replaces {p.a}–{p.b}. Current leg progress will reset.
              </p>
            )}
            {atCap ? (
              <button className="soft" onClick={() => go('fleet')}>
                Hangar full · Manage fleet
              </button>
            ) : shortfall && g.ready ? (
              <button
                className="btn"
                onClick={() => {
                  if (claim(s)) change('Grant deposited', true)
                }}
              >
                Claim {money(g.reward)} grant
              </button>
            ) : (
              <Spend
                title={group ? 'Dispatch fleet' : p ? 'Open route' : 'Buy & launch'}
                cost={cost * batchSize}
                blocked={!group && (!q || error || q.net <= 0) ? error || 'No profitable route' : ''}
                doIt={submit}
              />
            )}
            {shortfall && !g.ready && s.goal === 0 && (
              <p className="center">
                {g.title} to unlock a {money(g.reward)} grant.
              </p>
            )}
            <button
              className="soft"
              onClick={() => {
                if (mode === 'list' && b && !group && !chosen) setChosen(b)
                editMap()
              }}
            >
              <MapIcon /> Edit on map
            </button>
            {!group && q && !error && (
              <details>
                <summary>Cost breakdown · per flight</summary>
                <Breakdown q={q} />
              </details>
            )}
          </div>
        </Sheet>
      )}
    </>
  )
}
function Fleet({ routes }: { routes: boolean }) {
  const { s, go, change } = useUI(),
    [status, setStatus] = useState(0),
    [filter, setFilter] = useState(0),
    [search, setSearch] = useState(''),
    [count, setCount] = useState(14)
  const all = s.planes.filter((p) => !routes || p.a).map((p) => ({ p, q: p.a ? stats(s, p) : null })),
    inService = all.filter((x) => x.q && x.q.net > 0).length,
    idleCount = all.filter((x) => !x.q).length,
    list = all
      .filter(
        ({ q }) => status === 0 || (status === 1 ? q && q.net > 0 : status === 2 ? !q : q && q.net <= 0),
      )
      .filter(({ p }) =>
        [p.name, tag(p), models[p.m].maker, models[p.m].name, p.a, p.b, city[p.a]?.name, city[p.b]?.name]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase()),
      )
      .sort((x, y) =>
        filter === 0
          ? Number(!!x.q) - Number(!!y.q) || y.p.id - x.p.id
          : ((x.q?.rate || 0) - (y.q?.rate || 0)) * (filter === 1 ? -1 : 1),
      )
  const kits = all.filter((x) => !x.p.kit),
    cost = kits.reduce((n, x) => n + kitPrice(x.p.m), 0),
    savings = kits.reduce(
      (n, { p, q }) => (q ? n + ((quote(s, p.m, p.a, p.b, q.fare, true).net - q.net) * 60) / q.duration : n),
      0,
    )
  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h2>{routes ? `${all.length} active` : `${s.planes.length} / ${limits[tier(s)]} aircraft`}</h2>
          <p>
            {routes
              ? `${s.visited.length} cities discovered`
              : `${limits[tier(s)] - all.length} hangar spaces left`}
          </p>
        </div>
        <button className="btn compact" onClick={() => go(routes ? 'plan' : 'market')}>
          <Plus />
          {routes ? 'New route' : 'Buy'}
        </button>
      </div>
      {!routes && (
        <div className="fleet-status">
          {['All', 'In service', 'Idle', 'On hold'].map((t, i) => (
            <button
              key={t}
              aria-pressed={status === i}
              onClick={() => {
                setStatus(i)
                setSearch('')
              }}
            >
              <b>{[all.length, inService, idleCount, all.length - inService - idleCount][i]}</b>
              {t}
            </button>
          ))}
        </div>
      )}
      {!routes && idleCount > 0 && (
        <button className="soft" onClick={() => go('manager')}>
          Assign idle planes with Piper
        </button>
      )}
      {routes && <Suggestions />}
      {routes && <ConnectionRow />}
      {routes && <Menu icon={<Warehouse />} title="Airports & hubs" click={() => go('hubs')} />}
      {tier(s) >= 2 && routes && (
        <Toggle
          label={
            <>
              Smart pricing<small>Pick the best fare for each market.</small>
            </>
          }
          on={s.auto}
          set={() => {
            s.auto = !s.auto
            change(s.auto ? 'Smart pricing on' : 'Manual fares on')
          }}
        />
      )}
      {tier(s) >= 3 && !routes && kits.length > 0 && (
        <details>
          <summary>
            Refit {kits.length} aircraft · {income(savings)}/min
          </summary>
          <Spend
            title="Fit eco kits"
            cost={cost}
            doIt={() => {
              if (s.cash >= cost) {
                kits.forEach((x) => fit(s, x.p))
                change('Fleet refitted')
              }
            }}
          />
        </details>
      )}
      {routes && <h3>Your routes</h3>}
      {all.length > 4 && (
        <>
          <SearchBox search={search} set={setSearch} hint="Flight, aircraft or city" />
          <Segment active={filter} choose={setFilter} items={['Recent', 'Top earners', 'Low yield']} />
        </>
      )}
      <div>
        {list.slice(0, count).map(({ p, q }) => (
          <button className="listing" key={p.id} onClick={() => go('plane', { id: p.id })}>
            {routes ? (
              <i className="tile">
                <Route />
              </i>
            ) : (
              <Art m={p.m} paint={p.paint} />
            )}
            <span className="grow">
              {routes ? p.a + ' – ' + p.b : p.name}
              <small>{routes ? `${tag(p)} · ${models[p.m].name}` : models[p.m].name}</small>
            </span>
            <span className="right">
              {q ? (
                <>
                  <b className={q.net > 0 ? 'green' : 'red'}>
                    {q.net > 0 ? `${money(q.rate)}/m` : 'On hold'}
                  </b>
                  <small>{routes ? num(q.km) + ' km' : p.a + ' – ' + p.b}</small>
                </>
              ) : (
                <span className="badge blue">Assign</span>
              )}
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
        {!list.length && (
          <p>
            {search
              ? 'No match. Try an airport code.'
              : status === 2
                ? 'No idle aircraft. Every plane has a route.'
                : status === 3
                  ? 'No routes on hold.'
                  : 'No aircraft in service.'}
          </p>
        )}
      </div>
      {list.length > count && (
        <button className="soft" onClick={() => setCount(count + 20)}>
          Show more · {list.length - count} left
        </button>
      )}
    </div>
  )
}
function PlaneDetail({ p }: { p: Plane }) {
  const { s, go, home, change } = useUI(),
    [editing, edit] = useState(false),
    q = p.a ? stats(s, p) : null,
    extra = planeLinks(s, p)
  return (
    <div className="stack">
      <Art hero m={p.m} paint={p.paint} />
      <div className="row between">
        <div className="grow">
          <small>
            {tag(p)} · {models[p.m].maker} {models[p.m].name}
          </small>
          <h2>{p.name}</h2>
        </div>
        <button className="plain" onClick={() => edit(!editing)}>
          Rename
        </button>
      </div>
      {editing && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            const name = String(new FormData(e.currentTarget).get('name')).trim()
            if (name) {
              p.name = name
              change('Aircraft renamed')
              edit(false)
            }
          }}
        >
          <input aria-label="Aircraft name" name="name" maxLength={22} defaultValue={p.name} />
          <button className="soft">Save</button>
        </form>
      )}
      {q ? (
        <>
          {q.net > 0 ? (
            <div className="ticket flight">
              <Flight p={p} />
            </div>
          ) : (
            <p className="red">On hold until profitable. Pick another route to resume now.</p>
          )}
          <div className="row equal">
            <button className="soft" onClick={() => home(p)}>
              <LocateFixed />
              Locate
            </button>
            <button
              className="btn"
              disabled={p.start === p.flights && q.net > 0}
              onClick={() => go('plan', { id: p.id })}
            >
              {p.start === p.flights && q.net > 0 ? 'First leg…' : 'Reroute'}
            </button>
          </div>
          <Menu
            icon={<Warehouse />}
            title="Ground operations"
            click={() => go('apron', { id: p.id, network: true })}
          />
          {!!q.pax && q.net > 0 && <WindowSeat p={p} />}
          {extra.pax > 0 && (
            <button className="link-jump" onClick={() => go('links', { code: s.hubs[p.a] ? p.a : p.b })}>
              ~{Math.round(extra.pax)} transfers/min · {income(extra.rate)}/min extra{' '}
              <ChevronRight size={15} />
            </button>
          )}
          <Line label={`${num(q.km)} km · ${q.duration}s cycle`}>
            <span className="green">{income(Math.max(0, q.rate))}/min</span>
          </Line>
          {!!models[p.m].seats &&
            (s.auto ? (
              <button className="soft" onClick={() => go('routes')}>
                Smart pricing · {fares[q.fare]}
              </button>
            ) : (
              <Segment
                active={p.fare}
                items={fares}
                choose={(i) => {
                  p.fare = i as Fare
                  change(`${fares[i]} fares set`)
                }}
              />
            ))}
          <Breakdown q={q} />
        </>
      ) : (
        <button className="btn" onClick={() => go('plan', { id: p.id })}>
          Assign route
        </button>
      )}
      <div className="hint">
        {p.kit ? 'Eco kit installed' : `Eco kit · −28% fuel, −20% maintenance`}
        {q && !p.kit && <p>Save {money(q.cost - quote(s, p.m, p.a, p.b, q.fare, true).cost)} each flight.</p>}
      </div>
      {!p.kit && (
        <Spend
          cost={kitPrice(p.m)}
          title="Install eco kit"
          doIt={() => {
            if (fit(s, p)) change('Eco kit fitted')
          }}
        />
      )}
      <Line label={`${short(p.flights)} flights`}>{money(p.earned)} earned</Line>
      <TailShop p={p} />
      {s.planes.some((x) => x !== p && x.a) && (
        <button className="plain red" onClick={() => go('confirm', { id: p.id })}>
          Retire · recover {money(Math.floor(p.paid * 0.65))}
        </button>
      )}
    </div>
  )
}
function Airport({ code }: { code: string }) {
  const { s, go, change } = useUI(),
    c = city[code],
    has = s.visited.includes(code),
    hub = s.hubs[code] || 0,
    links = s.planes.filter((p) => [p.a, p.b].includes(code)),
    near = s.visited.slice().sort((a, b) => distance(a, code) - distance(b, code))[0],
    km = distance(near, code),
    model = models.findIndex((_, i) => licensed(s, i) && !blocked(s, i, near, code))
  return (
    <div className="stack">
      <div className="ticket">
        <small>
          {c.country} · {c.region}
        </small>
        <h2>
          {c.name} · {code}
        </h2>
        <p>
          {hub ? 'Level ' + hub + ' hub' : has ? 'Connected' : 'Not served'} · Class {size(s, code)} runway
        </p>
      </div>
      {code === 'SFO' && <Headquarters small />}
      {!!hub && code !== 'SFO' && (
        <button className="soft" onClick={() => go('terminal', { hub: code })}>
          <Warehouse /> Visit {code} airport <ChevronRight />
        </button>
      )}
      {journey(s)?.path.includes(code) && <StoryRow />}
      <EventRow code={code} />
      <div className="metrics">
        {[
          ['Business', c.biz],
          ['Tourism', c.tour],
          ['Freight', c.cargo],
        ].map(([t, n]) => (
          <span key={t}>
            <b>{n}/10</b>
            {t}
          </span>
        ))}
      </div>
      {!accessible(s, code) ? (
        <button className="soft" onClick={() => go('reach')}>
          <LockKeyhole />
          World level {zone[code].index + 1} · {num(zone[code].miles - s.miles)} more mi
        </button>
      ) : (
        <>
          {!has && (
            <p>
              Nearest stop: {near} · {num(km)} km
              {model < 0 ? '. Extend your network or upgrade aircraft.' : ''}
            </p>
          )}
          <button
            className="btn"
            onClick={() => go('plan', has ? { code } : { code: near, b: code, m: Math.max(0, model) })}
          >
            <Plus />
            Plan route {has ? 'from' : 'to'} {code}
          </button>
        </>
      )}
      {has && (
        <>
          <Station code={code} />
          {!!hub && <ConnectionRow code={code} />}
          <Line label="Gates in use">
            {links.length} / {capacity(s, code)}
          </Line>
          <Bar n={links.length} max={capacity(s, code)} />
          {hub < 5 && (
            <>
              <p>
                {!hub && 'Build a hub to open your own terminal here. '}Add 4 gates, 18% of base passenger
                demand and 6 t of freight demand
                {size(s, code) < 4 ? ', plus one runway class' : ''}.
              </p>
              <Spend
                title={hub ? 'Expand hub' : 'Build hub'}
                cost={hubPrice(s, code)}
                doIt={() => {
                  if (expand(s, code)) change(`${code} hub expanded`, true)
                }}
              />
            </>
          )}
          {links.map((p) => (
            <Menu
              key={p.id}
              icon={<Jet />}
              title={`${p.a} – ${p.b}`}
              sub={tag(p)}
              click={() => go('plane', { id: p.id })}
            />
          ))}
        </>
      )}
    </div>
  )
}
function Hubs() {
  const { s, go } = useUI(),
    [text, set] = useState(''),
    query = searchable(text),
    [tab, setTab] = useState(0),
    n = network(s),
    list = cities.filter(
      (c) =>
        (tab === 0 ? s.visited.includes(c.code) : !s.visited.includes(c.code)) &&
        matchesAirport(c.code, query),
    )
  return (
    <div className="stack">
      <SearchBox search={text} set={set} hint="City, code or country" />
      <Segment active={tab} choose={setTab} items={['My network', 'Discover']} />
      <div>
        {list.map((c) => (
          <Menu
            key={c.code}
            icon={s.hubs[c.code] ? <Star /> : <MapPin />}
            title={`${c.code} · ${c.name}`}
            sub={
              tab
                ? accessible(s, c.code)
                  ? c.country
                  : `${c.country} · ${short(zone[c.code].miles)} mi required`
                : `${n.use[c.code] || 0} / ${capacity(s, c.code)} gates · Class ${size(s, c.code)}${competition(s) ? ` · ${localMarket(s, c.code).shares[0]}% share` : ''}`
            }
            click={() => go('airport', { code: c.code })}
          />
        ))}
        {!list.length && <p>No matches in this group.</p>}
      </div>
    </div>
  )
}
export function Operations() {
  const { v, s, change, dismiss } = useUI(),
    p = s.planes.find((x) => x.id === v.id)
  switch (v.page) {
    case 'manager':
      return <Manager />
    case 'market':
      return <Market />
    case 'model':
      return <Model m={v.m!} />
    case 'fleet':
    case 'routes':
      return <Fleet routes={v.page === 'routes'} />
    case 'plane':
      return p && <PlaneDetail p={p} />
    case 'delivery':
      return p && <Delivery p={p} />
    case 'hubs':
      return <Hubs />
    case 'airport':
      return <Airport code={v.code!} />
    case 'confirm':
      return (
        p && (
          <div className="stack">
            <p>
              Sell {p.name} for 65% of its purchase price. Its service ends immediately. Airport rights stay
              with you.
            </p>
            <button
              className="btn"
              onClick={() => {
                if (retire(s, p)) {
                  change('Aircraft retired')
                  dismiss()
                }
              }}
            >
              Sell for {money(Math.floor(p.paid * 0.65))}
            </button>
          </div>
        )
      )
  }
  return null
}
