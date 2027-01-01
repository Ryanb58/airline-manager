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
  ChevronLeft,
  X,
  Wallet,
  TrendingUp,
  Users,
  Check,
} from 'lucide-react'
import {
  advance,
  resume,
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
import { UI, useUI, View, Page, Go, short, money, income, Flight, tag, Bar } from './ui'
import { Operations } from './Operations'
import { Office } from './Office'
import { Welcome } from './Welcome'
import './install'
import { Headquarters, StoryRow, Traveler } from './Discover'
import { Terminal } from './Terminal'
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
const names: Record<Page, string> = {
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
  ['map', 'World', Globe2],
  ['fleet', 'Fleet', Plane],
  ['routes', 'Routes', Route],
  ['market', 'Market', Store],
  ['airline', 'Airline', Building2],
] as const
const scenes = {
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
function Sheet({ deep, dismiss }: { deep: boolean; dismiss: () => void }) {
  const { s, v, back } = useUI(),
    start = useRef(0),
    ref = useRef<HTMLDivElement>(null),
    Scene = scenes[v.page as keyof typeof scenes]
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [v])
  return (
    <div className="veil" onClick={dismiss}>
      <section
        role="dialog"
        aria-label={names[v.page]}
        aria-modal={true}
        ref={ref}
        tabIndex={-1}
        className={`sheet page-${v.page}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          onTouchStart={(e) => (start.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            if (e.changedTouches[0].clientY - start.current > 55) dismiss()
          }}
        >
          {deep && (
            <button className="round" aria-label="Back" onClick={back}>
              <ChevronLeft />
            </button>
          )}
          <h2>
            {v.page === 'plan' && v.id && s.planes.find((p) => p.id === v.id)?.a ? 'Reroute' : names[v.page]}
          </h2>
          <span className="balance">{money(s.cash)}</span>
          <button className="round" aria-label="Close" onClick={dismiss}>
            <X />
          </button>
        </header>
        <div className="scroll">
          {Scene ? (
            <Scene />
          ) : (
            <>
              <Operations />
              <Office />
            </>
          )}
        </div>
      </section>
    </div>
  )
}
function App({ initial, initialBefore }: { initial: Game; initialBefore: ReturnType<typeof snapshot> }) {
  const game = useRef(initial),
    s = game.current,
    world = useRef<ReturnType<typeof createWorld> | null>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    swipe = useRef<number | null>(null),
    timer = useRef(0),
    rate = useRef(1)
  const [stack, stackSet] = useState<View[]>(() => {
      const away = initial.t - initialBefore.t >= 60
      if (location.hash === '#lab') return [{ page: 'dev' }]
      const screens: View[] = away ? [{ page: 'report' }] : []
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
  const atHQ = stack.some(({ page }) => page === 'terminal' || page === 'build')
  const backdrop =
    v.page === 'airport'
      ? v.code && s.visited.includes(v.code)
        ? v.code
        : undefined
      : atHQ
        ? 'SFO'
        : undefined
  const opening = v.page === 'welcome' && s.guide === 'welcome' && !v.returnToReport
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
      : `$6,000 grant in ${Math.ceil(q.duration - p.sec)}s`
  // The initial boarding pass floats over a playable map. Taking any other
  // action is a valid way to start; don't reopen setup on the next visit.
  function dismissIntro() {
    if (game.current.guide !== 'welcome') return
    delete game.current.guide
    save(game.current)
    stackSet((a) => a.filter((view) => view.page !== 'welcome'))
  }
  const go: Go = (page, opts = {}) => {
    if (page !== 'welcome') dismissIntro()
    setToast('')
    stackSet((a) => [...(page === 'delivery' || page === 'terminal' ? [] : a.slice(-6)), { page, ...opts }])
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
      next.wall = Date.now()
      game.current = next
      rate.current = 1
      setFocus(next.planes[0].id)
      if (next.guide === 'welcome') stackSet([{ page: 'welcome' }])
      else home()
      world.current?.fit()
      change('Airline loaded')
    } catch {
      notify('Backup failed. Kept your current airline.')
    }
  }
  useEffect(() => {
    if (location.hash === '#welcome') history.replaceState(null, '', location.pathname + location.search)
    function replay() {
      if (location.hash !== '#welcome') return
      history.replaceState(null, '', location.pathname + location.search)
      stackSet([{ page: 'welcome' }])
    }
    window.addEventListener('hashchange', replay)
    function showReport() {
      stackSet((previous) =>
        previous.at(-1)?.page === 'welcome'
          ? [{ page: 'report' }, { page: 'welcome', returnToReport: true }]
          : [{ page: 'report' }],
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
      pending = 0,
      lastUI = last
    function step() {
      if (document.hidden) return
      const state = game.current,
        now = performance.now(),
        dt = (now - last) / 1000
      last = now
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
        pending += state.cash - balance
        if (now - lastPop > 4300) {
          setProfit({ val: pending, key: now })
          pending = 0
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
      const snap = resume(state)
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
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) back()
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
    world.current?.pause(!!backdrop)
  }, [backdrop])
  const intro = useRef(opening)
  useEffect(() => {
    if (intro.current && !opening) world.current?.fit(undefined, true)
    intro.current = opening
  }, [opening])
  const net =
    s.planes.reduce((sum, x) => sum + (x.a ? Math.max(0, stats(s, x).rate) : 0), 0) +
    (r >= 2 ? linkBoard(s).reduce((n, h) => n + h.rate, 0) : 0)
  const event = festival(s)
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
      }}
    >
      <main inert={!opening && !!stack.length} className={opening ? 'opening' : ''}>
        <canvas ref={canvas} aria-label="World flight map" />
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
        <button
          className="live glass"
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
          <div className="mini-art">
            <Aircraft model={p.m} color={p.paint ?? s.color} />
          </div>
          <div className="flight">
            <div className="row between">
              <span className="eyebrow">
                {tag(p)} <em>·</em> {models[p.m].name}
              </span>
              <ChevronRight size={17} />
            </div>
            {q.net > 0 ? <Flight p={p} /> : <b className="red">Service on hold</b>}
          </div>
        </button>
        {!layer && <MileageButton />}
        <button className="create btn" onClick={() => go('plan')}>
          <Plus size={22} />
          New route
        </button>
        <nav className="glass">
          {nav.map(([key, label, Icon]) => (
            <button
              key={key}
              className={key === 'map' ? 'active' : ''}
              onClick={() => (key === 'map' ? world.current?.fit() : go(key))}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        {layer > 0 && (
          <button className="legend glass" onClick={() => setLayer(0)}>
            {['', 'Demand · larger is busier', 'Profit · green > $6k/min', 'Night view'][layer]}{' '}
            <X size={14} />
          </button>
        )}
        {storageStatus() && <div className="notice">{storageStatus()}</div>}
      </main>
      {backdrop && <Terminal code={backdrop} />}
      {v.page === 'welcome' ? (
        <Welcome />
      ) : (
        !!stack.length &&
        v.page !== 'terminal' && (
          <Sheet
            key={stack.length + v.page}
            deep={stack.length > 1}
            dismiss={atHQ ? () => go('terminal') : () => home()}
          />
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
    snap = resume(game)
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
