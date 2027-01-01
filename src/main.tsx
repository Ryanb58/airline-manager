import { vip } from './stations'
import { useEffect, useRef, useState, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  Settings,
  Plus,
  Minus,
  LocateFixed,
  Layers,
  Route,
  Globe2,
  Plane,
  Store,
  Building2,
  Trophy,
  ChevronRight,
  X,
  Wallet,
  TrendingUp,
  Users,
  Check,
  ConciergeBell,
  Warehouse,
} from 'lucide-react'
import {
  advance,
  resume,
  startScreen,
  Game,
  Plane as Airplane,
  goal,
  models,
  stats,
  snapshot,
  claim,
  thresholds,
  ranks,
  tier,
  period,
  traffic,
  trafficGoals,
} from './engine'
import { load, save, backup, storageStatus } from './store'
import { enable, ding } from './audio'
import { createWorld } from './world'
import { Aircraft } from './Aircraft'
import { UI, View, Page, Go, short, money, income, Flight, tag, Bar } from './ui'
import { Operations, Planner } from './Operations'
import { Sheet } from './Sheet'
import { Office } from './Office'
import { Welcome } from './Welcome'
import './install'
import { Headquarters, StoryRow, Traveler } from './Discover'
import { Airports, Terminal } from './Terminal'
import { Gates } from './Gates'
import { fuelDeadline } from './ground'
import { Parade, ParadeSky } from './Parade'
import { Stories } from './Stories'
import { Patches, PinnedPatch } from './Patches'
import { Build, Crew } from './Port'
import { LinkPanel } from './LinkPanel'
import { Festivals, Rivals } from './Festivals'
import { festival } from './festivals'
import { storyLead } from './stories'
import { linkBoard } from './links'
import './style.css'
import './dispatch.css'
import { reach, zones } from './reach'
import { MileageButton } from './WorldLevels'
import './discovery.css'
import './gates.css'
const names: Record<Page, string> = {
  apron: 'Airport',
  airports: 'Hubs & stations',
  terminal: 'San Francisco',
  build: 'Development',
  stories: 'Passenger stories',
  patches: 'Route patches',
  parade: 'Air parade',
  traveler: 'Window seat',
  crew: 'Crew',
  links: 'Connections',
  festivals: 'World events',
  rivals: 'Rival airlines',
  reach: 'World levels',
  tower: 'Control tower',
  honors: 'Airline badges',
  manager: 'Manager',
  welcome: 'Welcome aboard',
  map: 'World',
  tours: 'Postcard tours',
  fleet: 'My fleet',
  routes: 'Routes',
  market: 'Aircraft market',
  airline: 'My airline',
  plane: 'Aircraft',
  airport: 'Airport',
  hubs: 'Airports',
  books: 'Financials',
  model: 'Aircraft details',
  news: 'Briefing',
  goal: 'Milestones',
  identity: 'Airline identity',
  dev: 'Flight lab',
  settings: 'Settings',
  delivery: 'Delivery',
  layers: 'Map layers',
  report: 'Welcome back',
  plan: 'New route',
  confirm: 'Retire aircraft?',
  passport: 'World passport',
  help: 'How to play',
}
const nav = [
  ['apron', 'Airport', Warehouse],
  ['map', 'World', Globe2],
  ['fleet', 'Fleet', Plane],
  ['routes', 'Routes', Route],
  ['market', 'Market', Store],
  ['airline', 'Airline', Building2],
] as const
const scenes = {
  airports: Airports,
  build: Build,
  crew: Crew,
  stories: Stories,
  patches: Patches,
  traveler: Traveler,
  links: LinkPanel,
  festivals: Festivals,
  rivals: Rivals,
  parade: Parade,
}
// Evaluate on entry, never switch screens underneath a player. Offline
// flight counts alone can't graduate a one-plane airline past the airport.
function startAt(s: Game): View[] {
  return startScreen(s) === 'map' ? [] : [{ page: 'apron' }]
}
const settingUp = (s: Game) => s.guide === 'welcome' && s.flights === 0 && s.t < 1
function catchUp(s: Game) {
  if (settingUp(s)) s.wall = Date.now()
  return resume(s)
}
function Panel({ page }: { page: Page }) {
  const Scene = scenes[page as keyof typeof scenes]
  if (Scene) return <Scene />
  return (
    <>
      <Operations />
      <Office />
    </>
  )
}
function App({ initial, initialBefore }: { initial: Game; initialBefore: ReturnType<typeof snapshot> }) {
  const game = useRef(initial),
    s = game.current,
    world = useRef<ReturnType<typeof createWorld> | null>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    swipe = useRef<number | null>(null),
    timer = useRef(0),
    pendingProfit = useRef(0),
    rate = useRef(1)
  const [stack, stackSet] = useState<View[]>(() => {
      const away = initial.t - initialBefore.t >= 60
      if (location.hash === '#lab') return [{ page: 'dev' }]
      const screens = startAt(initial)
      if (away) screens.push({ page: 'report' })
      if (initial.guide === 'welcome' || location.hash === '#welcome')
        screens.push({ page: 'welcome', returnToReport: away })
      return screens
    }),
    [focus, setFocus] = useState(s.planes[0].id),
    [toast, setToast] = useState(''),
    [before, setBefore] = useState(initialBefore),
    [layer, setLayer] = useState(0),
    [profit, setProfit] = useState({ val: 0, key: 0 }),
    [, refresh] = useReducer((i) => i + 1, 0)
  const v = stack.at(-1) || { page: 'map' }
  // The map and the airport are places, not sheets. Development also has
  // shortcuts from Airline, Piper, connections and crew, outside the terminal.
  const atHQ = stack.findLast(({ page }) => page === 'terminal' || page === 'build')
  const apron = stack[0]?.page === 'apron' ? stack[0] : undefined
  const opening = v.page === 'welcome' && s.guide === 'welcome' && !v.returnToReport
  const backdrop = opening
    ? 'SFO'
    : v.page === 'airport'
      ? v.code && s.visited.includes(v.code)
        ? v.code
        : undefined
      : atHQ && v.page !== 'plan'
        ? (atHQ.hub ?? 'SFO')
        : undefined
  const g = goal(s),
    r = tier(s),
    p = s.planes.find((p) => p.id === focus && p.a) || s.planes.find((p) => p.a)!,
    q = stats(s, p)
  const coaching = s.guide === 'first-route' && s.goal < 2 && s.planes.filter((x) => x.a).length === 1
  const guest = vip(s)
  const planning = coaching && s.goal === 1
  const firstTip = planning
    ? 'Choose a city for your next plane'
    : g.ready
      ? 'Tap to collect your first grant'
      : `Meet at Gates · ${Math.ceil(q.duration - p.sec)}s to grant`
  function dismissIntro() {
    if (game.current.guide !== 'welcome') return
    delete game.current.guide
    save(game.current)
    stackSet((a) => a.filter((view) => view.page !== 'welcome'))
  }
  const go: Go = (page, opts = {}) => {
    if (page !== 'welcome') dismissIntro()
    setToast('')
    stackSet((a) => {
      const next = { page, ...opts }
      if (page === 'apron') return [next]
      const base = a[0]?.page === 'apron' ? a[0] : undefined
      if (page === 'terminal') return base ? [{ page: 'apron', hub: opts.hub }, next] : [next]
      if (page === 'delivery') return base ? [base, { ...next, hub: base.hub ?? 'SFO' }] : [next]
      if (page === 'plan' && base) next.hub = base.hub ?? 'SFO'
      // Keep the current airport even when several detail sheets are stacked.
      return [...(a.length > 6 ? [a[0], ...a.slice(-5)] : a), next]
    })
  }
  const back = () => stackSet((a) => a.slice(0, -1))
  const home = (plane?: Airplane) => {
    dismissIntro()
    stackSet([])
    if (plane?.a) {
      setFocus(plane.id)
      world.current?.fit([plane.a, plane.b])
    }
  }
  function cycleFlight(direction: number) {
    const active = s.planes.filter((x) => x.a)
    if (active.length < 2) return
    home(active[(active.indexOf(p) + direction + active.length) % active.length])
  }
  function notify(msg: string) {
    setToast(msg)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2600)
  }
  function change(msg = '', celebrate = false) {
    if (
      game.current.guide === 'first-route' &&
      (game.current.goal >= 2 || game.current.planes.filter((x) => x.a).length > 1)
    )
      delete game.current.guide
    save(game.current)
    world.current?.refresh()
    refresh()
    if (msg) {
      notify(msg)
      ding(game.current, celebrate)
    }
  }
  async function replace(next: Game) {
    try {
      await backup(game.current)
    } catch {
      notify('Backup failed. Kept your current airline.')
      return
    }
    next.wall = Date.now()
    game.current = next
    rate.current = 1
    pendingProfit.current = 0
    setProfit({ val: 0, key: 0 })
    setBefore(snapshot(next))
    setFocus(next.planes[0].id)
    enable(next)
    const opening = next.guide === 'welcome'
    if (opening) {
      setLayer(0)
      setToast('')
      stackSet([...startAt(next), { page: 'welcome' }])
    } else stackSet(startAt(next))
    world.current?.fit(undefined, opening)
    change(opening ? '' : 'Airline loaded')
  }
  useEffect(() => {
    if (location.hash === '#welcome') history.replaceState(null, '', location.pathname + location.search)
    function replay() {
      if (location.hash !== '#welcome') return
      history.replaceState(null, '', location.pathname + location.search)
      stackSet([...startAt(game.current), { page: 'welcome' }])
    }
    window.addEventListener('hashchange', replay)
    function showReport() {
      stackSet((previous) =>
        previous.at(-1)?.page === 'welcome'
          ? [...startAt(game.current), { page: 'report' }, { page: 'welcome', returnToReport: true }]
          : [
              ...(previous[0]?.page === 'apron' || previous[0]?.page === 'terminal' ? [previous[0]] : []),
              { page: 'report' },
            ],
      )
    }
    const map = (world.current = createWorld(
      canvas.current!,
      () => game.current,
      (hit) => {
        if (hit?.id) {
          setFocus(hit.id)
          go('plane', { id: hit.id })
        } else if (hit?.event) go('festivals')
        else if (hit?.code) go('airport', { code: hit.code })
      },
    ))
    let last = performance.now(),
      lastWrite = last,
      lastPop = -3000,
      lastUI = last
    function step() {
      if (document.hidden) return
      const state = game.current,
        now = performance.now(),
        dt = (now - last) / 1000
      last = now
      // Give a new player the entire first approach, even if they take a
      // while to pick their livery. Replaying the welcome never pauses play.
      if (settingUp(state)) {
        state.wall = Date.now()
        return
      }
      const balance = state.cash,
        area = reach(state),
        level = tier(state),
        ev = period(state),
        snap = snapshot(state)
      if (dt > 45 && rate.current === 1) {
        resume(state)
        setBefore(snap)
        showReport()
        save(state)
      } else {
        advance(state, dt * rate.current)
        state.wall = Math.max(state.wall, Date.now())
      }
      if (tier(state) !== level) {
        notify(`${ranks[tier(state)]} license earned!`)
        ding(state, true)
      }
      if (snap.opened !== (state.dispatch?.opened || 0)) {
        map.refresh()
        save(state)
        if (dt < 5) notify(`Piper opened ${state.dispatch?.last}`)
      } else if (!snap.stopped && state.dispatch?.stopped) notify('Order stopped · Check Manager')
      if (ev !== period(state)) map.refresh()
      if (snap.souvenirs !== (state.story?.tickets.length ?? 0) && state.story?.unread) {
        map.refresh()
        save(state)
        if (dt < 5) ding(state, true)
      }
      if (snap.level < 2 && tier(state) >= 2) map.refresh()
      if (area !== reach(state)) {
        map.refresh()
        if (dt < 5) notify(`${zones[reach(state)].name} unlocked!`)
      }
      if (now - lastWrite > 5000) {
        save(state)
        lastWrite = now
      }
      if (balance < state.cash && dt < 5) {
        pendingProfit.current += state.cash - balance
        if (now - lastPop > 4300) {
          setProfit({ val: pendingProfit.current, key: now })
          pendingProfit.current = 0
          lastPop = now
        }
        if (!snap.flights) ding(state, true)
      }
      if (now - lastUI > 400 || (state.planes.length < 20 && balance !== state.cash)) {
        refresh()
        lastUI = now
      }
    }
    const id = setInterval(step, 50)
    function visibility() {
      const state = game.current
      if (document.hidden) {
        save(state)
        return
      }
      last = performance.now()
      const snap = catchUp(state)
      if (state.t - snap.t >= 60) {
        setBefore(snap)
        showReport()
      }
      save(state)
      map.refresh()
      refresh()
    }
    function hide() {
      save(game.current)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) back()
    }
    function audio() {
      enable(game.current)
    }
    document.addEventListener('pointerdown', audio, { once: true })
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('keydown', key)
    return () => {
      map.destroy()
      clearInterval(id)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', replay)
    }
  }, [])
  useEffect(() => {
    world.current?.highlight(p.id)
    world.current?.layer(layer)
  }, [p.id, layer])
  useEffect(() => {
    world.current?.pause(!!backdrop || (!!apron && v.page !== 'plan'))
  }, [backdrop, v.page, apron])
  const intro = useRef(opening)
  useEffect(() => {
    if (intro.current && !opening) world.current?.fit(undefined, true)
    intro.current = opening
  }, [opening])
  let alertId: number | undefined,
    deadline = Infinity
  const net =
    s.planes.reduce((sum, x) => {
      if (!x.a) return sum
      const leg = stats(s, x)
      const left = fuelDeadline(s, x, leg)
      if (leg.net > 0 && left > 0 && left < deadline) {
        alertId = x.id
        deadline = left
      }
      return sum + Math.max(0, leg.rate)
    }, 0) + (r >= 2 ? linkBoard(s).reduce((n, h) => n + h.rate, 0) : 0)
  const event = festival(s)
  const plotting = v.page === 'plan',
    terminal = stack.findIndex((view) => view.page === 'terminal'),
    dismiss =
      terminal >= 0
        ? () => stackSet(stack.slice(0, terminal + 1))
        : apron
          ? () => stackSet([apron])
          : atHQ
            ? () => go('terminal', { hub: atHQ.hub })
            : () => home()
  const navigation = (
    <nav className="glass" aria-label="Main">
      {nav.map(([key, label, Icon]) => {
        const active = key === v.page || (key === 'apron' && v.page === 'terminal')
        return (
          <button
            key={key}
            className={active ? 'active' : ''}
            aria-current={active ? 'page' : undefined}
            onClick={() =>
              key === 'map'
                ? apron
                  ? home()
                  : world.current?.fit()
                : key === 'apron'
                  ? apron
                    ? stackSet([apron])
                    : go('apron', { id: alertId, network: !!alertId })
                  : go(key)
            }
          >
            <Icon />
            {key === 'apron' && alertId && <i className="fuel-dot" title="Fuel delay" aria-hidden="true" />}
            {label}
          </button>
        )
      })}
    </nav>
  )
  return (
    <UI.Provider
      value={{
        s,
        v,
        go,
        home,
        change,
        notify,
        replace,
        before,
        speed: rate.current,
        setSpeed: (n) => {
          rate.current = n
          refresh()
        },
        layer,
        setLayer,
        back,
        dismiss,
      }}
    >
      <main
        inert={!plotting && !!stack.length}
        aria-hidden={!plotting && !!stack.length}
        className={opening ? 'opening' : plotting ? 'plotting' : ''}
      >
        <canvas ref={canvas} aria-label={plotting ? 'Route planning map' : 'World flight map'} />
        {!stack.length && <ParadeSky map />}
        <div className="hud">
          <button
            className="brand glass"
            aria-label="Control tower"
            onClick={() => {
              go('tower')
            }}
          >
            <img src="/logo.svg" alt="" />
            <span>
              <b>{s.name}</b>
              <small>
                License {r + 1}
                <em>·</em>
                {ranks[r]}
              </small>
              <Bar
                n={Math.min(
                  s.flights / (thresholds[r + 1] || 1),
                  trafficGoals[r + 1] ? traffic(s) / trafficGoals[r + 1] : 1,
                )}
                max={1}
              />
            </span>
          </button>
          <button className="money glass" onClick={() => go('books')}>
            <span>
              <Wallet />
              <span>
                Balance<b>{money(s.cash)}</b>
              </span>
              {!!profit.val && (
                <i key={profit.key} className="pop">
                  {income(profit.val)}
                </i>
              )}
            </span>
            <span>
              <TrendingUp />
              <span>
                Profit / min<b className="green">{income(net)}</b>
              </span>
            </span>
            <span>
              <Users />
              <span>
                Passengers<b>{short(s.pax)}</b>
              </span>
            </span>
          </button>
          <div className="tools">
            <button className="icon glass" aria-label="Briefing" onClick={() => go('news')}>
              {guest ? <span className="vip-bell">VIP</span> : <Bell />}
              {(!s.contract || s.contract.done === s.contract.target) && <i />}
            </button>
            <button className="icon glass" aria-label="Settings" onClick={() => go('settings')}>
              <Settings />
            </button>
          </div>
        </div>
        <button
          className={'mission glass ' + (g.ready ? 'ready ' : '') + (coaching ? 'first-tip' : '')}
          onClick={() => {
            dismissIntro()
            if (g.ready && claim(s)) change(`${money(g.reward)} reward collected`, true)
            else if (planning) go('plan')
            else if (!s.flights) go('apron', { id: p.id, network: true })
            else go('goal')
          }}
        >
          <i>{g.ready ? <Check /> : planning ? <Plus /> : <Trophy />}</i>
          <span>
            {g.ready ? `Claim ${money(g.reward)}` : g.title}
            {coaching && <small>{firstTip}</small>}
          </span>
          <ChevronRight size={17} />
        </button>
        <div className="hangout">
          <Headquarters />
          {storyLead(s) && <StoryRow compact />}
          {event && (
            <button className="event-chip glass" onClick={() => go('festivals')}>
              <span style={{ background: event.color }}>{event.code}</span>
              <b>{event.title}</b>
            </button>
          )}
        </div>
        {s.patches?.pin && (
          <button
            className="pin-map"
            aria-label="Pinned route patch"
            onClick={() => go('patches', { code: s.patches!.pin })}
          >
            <PinnedPatch s={s} size={55} />
          </button>
        )}
        <div className="compass">
          <button className="icon glass piper-map" aria-label="Manager" onClick={() => go('manager')}>
            <img src="/piper.svg" alt="" />
            {s.order && <i />}
          </button>
          <button className="icon glass" onClick={() => go('layers')} aria-label="Map layers">
            <Layers />
          </button>
          <div className="glass zoom">
            <button className="icon" aria-label="Zoom in" onClick={() => world.current?.zoom(1.55)}>
              <Plus />
            </button>
            <button className="icon" aria-label="Zoom out" onClick={() => world.current?.zoom(0.65)}>
              <Minus />
            </button>
          </div>
          <button className="icon glass" aria-label="Fit network" onClick={() => world.current?.fit()}>
            <LocateFixed />
          </button>
        </div>
        <div className="live glass">
          <button
            className={'mini-art gate-entry' + (p.sec >= q.air ? ' ready' : '')}
            onClick={() => go('apron', { id: alertId ?? p.id, network: true })}
            aria-label="Ground operations"
          >
            <Aircraft model={p.m} color={p.paint ?? s.color} />
            <span>
              <ConciergeBell size={14} /> {alertId ? 'Fuel delay' : p.sec >= q.air ? 'At gate' : 'Gates'}
            </span>
          </button>
          <button
            className="flight"
            aria-label="Inspect flight"
            onClick={() => go('plane', { id: p.id })}
            onTouchStart={(e) => {
              swipe.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - (swipe.current ?? e.changedTouches[0].clientX)
              if (Math.abs(dx) > 55) cycleFlight(dx < 0 ? 1 : -1)
              swipe.current = null
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') cycleFlight(e.key === 'ArrowLeft' ? -1 : 1)
            }}
          >
            <div className="row between">
              <span className="eyebrow">
                {tag(p)} <em>·</em> {models[p.m].name}
              </span>
              <ChevronRight size={17} />
            </div>
            {q.net > 0 ? <Flight p={p} /> : <b className="red">Service on hold</b>}
          </button>
        </div>
        {!layer && <MileageButton />}
        <button className="create btn" onClick={() => go('plan')}>
          <Plus size={22} />
          New route
        </button>
        {!apron && navigation}
        {layer > 0 && (
          <button className="legend glass" onClick={() => setLayer(0)}>
            {['', 'Demand · larger is busier', 'Profit · green > $6k/min', 'Night view'][layer]}{' '}
            <X size={14} />
          </button>
        )}
        {storageStatus() && <div className="notice">{storageStatus()}</div>}
      </main>
      {backdrop &&
        (apron && v.page === 'terminal' ? (
          <section className="airport-home terminal-home">
            <Terminal code={backdrop} />
            {navigation}
          </section>
        ) : (
          <Terminal code={backdrop} />
        ))}
      {apron && !backdrop && !plotting && (
        <section
          className="airport-home"
          aria-label="Airport"
          inert={v.page !== 'apron'}
          aria-hidden={v.page !== 'apron'}
        >
          <Terminal code={apron.hub} embedded />
          <div className="apron-panel">
            <Gates key={`${apron.hub}:${apron.id}:${apron.network}:${apron.teams}`} view={apron} />
          </div>
          {navigation}
          {storageStatus() && <div className="notice">{storageStatus()}</div>}
        </section>
      )}
      {v.page === 'welcome' ? (
        <Welcome />
      ) : plotting ? (
        <Planner world={world.current!} deep={stack.length > 1} dismiss={dismiss} />
      ) : (
        !!stack.length &&
        v.page !== 'terminal' &&
        v.page !== 'apron' && (
          <Sheet
            key={stack.length + v.page}
            title={names[v.page]}
            onBack={stack.length > 1 ? back : undefined}
            dismiss={dismiss}
          >
            <Panel page={v.page} />
          </Sheet>
        )
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </UI.Provider>
  )
}
const root = createRoot(document.getElementById('root')!)
async function start() {
  const game = await load(),
    snap = catchUp(game)
  save(game)
  root.render(<App initial={game} initialBefore={snap} />)
}
if (navigator.locks)
  navigator.locks.request('airline-manager-session', { ifAvailable: true }, async (lock) => {
    if (!lock) {
      root.render(
        <div className="locked">
          <img src="/logo.svg" width="72" />
          <h2>Airline already open</h2>
          <p>Close the other tab to keep your save in sync.</p>
          <button className="btn" onClick={() => location.reload()}>
            Try again
          </button>
        </div>,
      )
      return
    }
    await start()
    await new Promise<void>((resolve) => window.addEventListener('pagehide', () => resolve(), { once: true }))
  })
else void start()
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
