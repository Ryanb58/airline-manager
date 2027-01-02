import { vip, competition } from './stations'
import { Discover, EventRow, PatchRow, StoryRow, PiperTip, paints } from './Discover'
import { Skyline } from './Skyline'
import { Pin } from './StoryArt'
import { cast, storyLead, invite } from './stories'
import { sales } from './port'
import { connectionIncome, linkBoard } from './links'
import { ToursPanel } from './ToursPanel'
import { StateChallenge } from './Objective'
import { shuttles, pilotPrice, pilotFlights, staffed } from './ground'
import { Tower, Honors } from './Tower'
import { WorldLevels } from './WorldLevels'
import { reach, zones } from './reach'
import { tours, progress } from './tours'
import { Postcard } from './Postcard'
import { useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ChartNoAxesCombined,
  Check,
  LockKeyhole,
  ChevronRight,
  Download,
  ExternalLink,
  FileUp,
  HelpCircle,
  MapPinned,
  Paintbrush,
  RadioTower,
  PlaneTakeoff,
  Settings,
  Trophy,
  Warehouse,
  Globe2,
  HardDrive,
  RefreshCcw,
  RotateCcw,
  Ticket,
} from 'lucide-react'
import {
  founderStart,
  Game,
  models,
  tier,
  ranks,
  thresholds,
  trafficGoals,
  traffic,
  goal,
  milestones,
  expandedAirport,
  claim,
  offer,
  redeem,
  period,
  events,
  windowSec,
  limits,
  network,
  stats,
  snapshot,
} from './engine'
import { useUI, Menu, Toggle, Line, money, income, time, num, short, Bar, liveries } from './ui'
import { cities, city } from './cities'
import { Dev } from './Dev'
import { parseSave, recover, backup, storageStatus } from './store'
import { shouldOffer, standalone, rememberOffer } from './install'
import { InstallOffer } from './InstallOffer'
import { enable } from './audio'
import { Aircraft } from './Aircraft'
import { salary } from './engine'
function Identity() {
  const { s, dismiss, change } = useUI(),
    [name, setName] = useState(s.name),
    [color, setColor] = useState(s.color)
  return (
    <div className="stack">
      <div className="illustration">
        <Aircraft model={s.planes.at(-1)!.m} color={color} />
      </div>
      <label>
        Airline name
        <input maxLength={21} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <b>Livery & routes</b>
      <div className="row colors">
        {paints(s).map(([name, c]) => (
          <button
            key={name}
            title={name}
            style={{ background: c }}
            aria-label={`Paint ${c}`}
            onClick={() => setColor(c)}
          >
            {c === color && <Check />}
          </button>
        ))}
      </div>
      <small>{paints(s).find((x) => x[1] === color)?.[0]} · Individual tails keep their custom paint</small>
      <button
        className="btn"
        disabled={!name.trim()}
        onClick={() => {
          s.name = name.trim()
          s.color = color
          change('Fleet repainted', true)
          dismiss()
        }}
      >
        Save identity
      </button>
    </div>
  )
}
function SettingsPage() {
  const { s, change, notify, replace, go } = useUI(),
    input = useRef<HTMLInputElement>(null),
    reset = useRef<HTMLDialogElement>(null),
    [pending, ask] = useState<Game>(),
    [guide, setGuide] = useState(false),
    taps = useRef(0)
  async function read(file: File) {
    try {
      if (file.size > 1000000) throw new Error()
      ask(parseSave(await file.text()))
    } catch {
      notify('Invalid or incompatible save. Nothing changed.')
    }
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
    a.download = `Airline Manager-${Date.now()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  if (pending)
    return (
      <div className="stack">
        <h3>Load {pending.name}?</h3>
        <p>
          {pending.planes.length} aircraft · {num(pending.flights)} flights · {money(pending.cash)}
        </p>
        <p>
          Your current airline will replace the manual backup. The selected save will resume at its saved
          time.
        </p>
        <button className="btn" onClick={() => replace(pending)}>
          Load save
        </button>
        <button className="soft" onClick={() => ask(undefined)}>
          Cancel
        </button>
      </div>
    )
  return (
    <div className="stack">
      <div>
        {(
          [
            ['sound', 'Sound effects'],
            ['music', 'Ambient music'],
            ['haptic', 'Vibration'],
          ] as const
        ).map(([k, t]) => (
          <Toggle
            key={k}
            label={t}
            on={s[k]}
            set={() => {
              s[k] = !s[k]
              enable(s)
              change(t + (s[k] ? ' on' : ' off'))
            }}
          />
        ))}
        <label className="line">
          Start screen
          <select
            value={s.startView ?? 'auto'}
            onChange={(e) => {
              const choice = e.target.value
              if (choice === 'apron' || choice === 'map') s.startView = choice
              else delete s.startView
              change('Start screen saved')
            }}
          >
            <option value="auto">Automatic</option>
            <option value="apron">Airport</option>
            <option value="map">Network</option>
          </select>
        </label>
        <small>
          Automatic starts at Airport. After two days, it opens Network if you have nine routes or have built
          an airport facility and hired three ground teams.
        </small>
      </div>
      <div>
        {standalone() ? (
          <p className="hint">
            Airline Manager is running as an app.{' '}
            {navigator.serviceWorker?.controller
              ? 'Offline files ready.'
              : 'Connect to download offline files.'}
          </p>
        ) : (
          <Menu
            icon={<Download />}
            title="Install Airline Manager"
            sub={
              navigator.serviceWorker?.controller
                ? 'Offline files ready'
                : 'Play in a separate window, even offline'
            }
            click={() => setGuide(true)}
          />
        )}
        {guide && <InstallOffer close={() => setGuide(false)} />}
        <Menu icon={<HelpCircle />} title="How to play" click={() => go('help')} />
      </div>
      <div>
        <h3>Local saves</h3>
        <p>
          {storageStatus() || 'Saved on this device. Export before clearing browser data or changing phones.'}
        </p>
        <Menu title="Export save" icon={<Download />} click={download} />
        <input
          ref={input}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) read(f)
            e.target.value = ''
          }}
        />
        <Menu title="Import save" icon={<FileUp />} click={() => input.current?.click()} />
        <Menu
          title="Create backup"
          icon={<HardDrive />}
          sub="Replace your manual restore point"
          click={async () => {
            try {
              await backup(s)
              notify('Backup created')
            } catch {
              notify('Backup unavailable')
            }
          }}
        />
        <Menu
          title="Restore backup"
          icon={<RotateCcw />}
          click={async () => {
            const x = await recover()
            if (x) ask(x)
            else notify('No valid restore point found')
          }}
        />
        <button className="menu reset-game" aria-haspopup="dialog" onClick={() => reset.current?.showModal()}>
          <i className="tile">
            <RefreshCcw />
          </i>
          <span className="grow">Reset game</span>
          <ChevronRight size={18} />
        </button>
      </div>
      <dialog
        ref={reset}
        className="boarding reset-warning"
        aria-labelledby="reset-title"
        aria-describedby="reset-progress reset-backup"
      >
        <div className="stack">
          <div className="row">
            <AlertTriangle className="red" aria-hidden="true" />
            <h2 id="reset-title">Reset game?</h2>
          </div>
          <p id="reset-progress">
            All progress and game settings will reset. You’ll start with one plane flying from San Francisco
            to Los Angeles.
          </p>
          <p id="reset-backup">
            We’ll save <strong>{s.name}</strong> as your manual backup first. This replaces any previous
            backup.
          </p>
          <div className="row">
            <button className="soft grow" onClick={() => reset.current?.close()}>
              Cancel
            </button>
            <button
              className="btn grow"
              onClick={() => {
                reset.current?.close()
                replace(founderStart())
              }}
            >
              Start over
            </button>
          </div>
        </div>
      </dialog>
      <section aria-labelledby="about-title">
        <h3 id="about-title">About</h3>
        <a className="menu" href="https://taylorbrazelton.com" target="_blank" rel="noopener noreferrer">
          <img className="tile" src="/favicon.svg" alt="" />
          <span className="grow">
            Made by Taylor Brazelton
            <small>taylorbrazelton.com</small>
          </span>
          <ExternalLink size={18} aria-hidden="true" />
        </a>
      </section>
      <button
        className="fine"
        onClick={() => {
          if (++taps.current >= 7) go('dev')
        }}
      >
        Airline Manager · 1.0.0
      </button>
    </div>
  )
}
function Briefing() {
  const { s, change, go } = useUI(),
    guest = vip(s),
    codes = Object.keys(network(s).use),
    [a, choose] = useState(codes[0]),
    c = s.contract || offer(s, a),
    [name, desc] = events[period(s)]
  return (
    <div className="stack">
      <div className="ticket">
        <small>Market bulletin · {time(windowSec - (s.t % windowSec))} left</small>
        <h2>{name}</h2>
        <p>{desc} · Applied automatically</p>
      </div>
      <StoryRow />
      <EventRow />
      {guest && (
        <Menu
          icon={<Ticket />}
          title={`VIP at ${guest.code}`}
          sub={`${guest.name} · ${money(guest.reward)} here or choose another airport`}
          click={() => go('airport', { code: guest.code })}
        />
      )}
      {competition(s) && (
        <Menu
          icon={<Ticket />}
          title="Airport gate race"
          sub="Beat both local rivals to earn a permanent gate. Choose any airport."
          click={() => go('hubs')}
        />
      )}
      <h3>Service contract</h3>
      <p>Run scheduled flights in either direction at one airport. No deadline, no penalties.</p>
      {!s.contract && (
        <select aria-label="Contract airport" value={a} onChange={(e) => choose(e.target.value)}>
          {codes.map((code) => (
            <option key={code} value={code}>
              {city[code].name} · {code}
            </option>
          ))}
        </select>
      )}
      <Line label={`${c.code} · ${short(c.done)} / ${short(c.target)} flights`}>{money(c.reward)}</Line>
      <Bar n={c.done} max={c.target} />
      {!s.contract ? (
        <button
          className="btn"
          onClick={() => {
            s.contract = c
            change('Contract signed')
          }}
        >
          Accept contract
        </button>
      ) : c.done >= c.target ? (
        <button
          className="btn"
          onClick={() => {
            if (redeem(s)) change('Contract paid', true)
          }}
        >
          Collect {money(c.reward)}
        </button>
      ) : (
        <>
          <button className="soft" onClick={() => go('airport', { code: c.code })}>
            View {c.code} services
          </button>
          <button
            className="plain"
            onClick={() => {
              s.contract = null
              change('Contract released')
            }}
          >
            Release contract & progress
          </button>
        </>
      )}
      <Menu
        icon={<MapPinned />}
        title="Postcard tours"
        sub={
          tours.some((_, i) => progress(s, i).ready)
            ? 'A new keepsake is ready to collect!'
            : 'Build a circuit to unlock special paint'
        }
        click={() => go('tours')}
      />
      <Menu icon={<Trophy />} title="Milestones" sub={goal(s).title} click={() => go('goal')} />
      <PiperTip />
    </div>
  )
}
function Goals() {
  const { s, go, change } = useUI(),
    g = goal(s),
    r = tier(s),
    next = r + 1
  const future = milestones(s).slice(s.goal + 1)
  const upcoming = future.find((item) => !item.ready)
  const unlocks = [
    { title: 'Ground crew hiring', need: 'Complete your first flight', open: s.flights > 0 },
    { title: 'Flight list, terminal & shops', need: 'Open a second route', open: expandedAirport(s) },
    ...ranks.slice(1).map((rank, i) => {
      const level = i + 1
      const extra =
        level === 2 ? ' · Smart fares & connections' : level === 3 ? ' · Batch dispatch & retrofits' : ''
      const trafficNeeded = trafficGoals[level] ? ` + ${num(trafficGoals[level])} traffic units` : ''
      return {
        title: `${models[level].name} · ${limits[level]} hangar spaces${extra}`,
        need: `${rank} · ${num(thresholds[level])} flights${trafficNeeded}`,
        open: r >= level,
      }
    }),
  ]
  return (
    <div className="stack">
      <div className="ticket stack">
        <small>
          {g.reward ? `Milestone ${s.goal + 1} · ${money(g.reward)} grant` : 'All milestones collected'}
        </small>
        <h2>{g.title}</h2>
        <Bar n={g.current} max={g.target} />
        <Line label={`${short(Math.min(g.current, g.target))} of ${short(g.target)}`}>
          {g.ready || !g.reward ? 'Complete' : 'In progress'}
        </Line>
        {g.ready && upcoming && <b>Up next · {upcoming.title}</b>}
      </div>
      {g.ready ? (
        <button
          className="btn"
          onClick={() => {
            if (claim(s)) change(`${money(g.reward)} deposited`, true)
          }}
        >
          Collect {money(g.reward)}
        </button>
      ) : !g.reward ? (
        <button className="btn" onClick={() => go('tours')}>
          Pursue gold seals
        </button>
      ) : g.link === 'flight' ? (
        <p>
          {s.founder
            ? 'Drive the shuttle, board your passengers and take off. Use your first earnings to hire Sofia in Ground crew, then collect your expansion grant.'
            : 'Help at the gate for extra pay. After departure, collect your grant and open a second route.'}
        </p>
      ) : (
        <button className="btn" onClick={() => go(g.link as 'plan' | 'fleet' | 'hubs')}>
          {g.link === 'plan' ? 'Plan a route' : g.link === 'fleet' ? 'View fleet' : 'Develop a hub'}
          <ArrowRight />
        </button>
      )}
      <div className="unlock-list">
        <h3>
          Unlocks · {unlocks.filter((item) => item.open).length} of {unlocks.length}
        </h3>
        {unlocks.map(({ title, need, open }) => (
          <div className="row" key={title}>
            {open ? <Check className="green" aria-label="Unlocked" /> : <LockKeyhole aria-label="Locked" />}
            <span className="grow">
              <b>{title}</b>
              <small>{open ? 'Unlocked' : need}</small>
            </span>
          </div>
        ))}
        <details>
          <summary>Shuttle depot · {shuttles[s.ground?.shuttle ?? 0].name}</summary>
          {shuttles.map((item, index) => (
            <div className="row" key={item.name}>
              {index <= (s.ground?.shuttle ?? 0) ? <Check className="green" /> : <LockKeyhole />}
              <span className="grow">
                <b>{item.name}</b>
                <small>
                  {item.seats} seats · {item.speed}× speed
                  {index > (s.ground?.shuttle ?? 0) && ` · ${ranks[item.rank]} · ${money(item.price)}`}
                </small>
              </span>
            </div>
          ))}
          <p>
            Flight academy ·{' '}
            {s.ground?.pilots ? 'Pilots trained' : `${pilotFlights} flights · ${money(pilotPrice)}`}
          </p>
          {s.flights > 0 && (
            <button className="soft" onClick={() => go('apron', { teams: true })}>
              Open Ground crew
            </button>
          )}
        </details>
      </div>
      <StateChallenge />
      {future.length > 0 && (
        <div className="stack">
          <h3>Upcoming milestones</h3>
          {future.slice(0, 3).map((item) => (
            <div key={item.title}>
              <Line label={item.title}>{money(item.reward)}</Line>
              <small>
                {short(Math.min(item.current, item.target))} of {short(item.target)}
              </small>
              <Bar n={item.current} max={item.target} />
            </div>
          ))}
        </div>
      )}
      {next < 8 && (
        <>
          <h3>Next license · {ranks[next]}</h3>
          <Line label="Flights">
            {short(s.flights)} / {short(thresholds[next])}
          </Line>
          <Bar n={s.flights} max={thresholds[next]} />
          {!!trafficGoals[next] && (
            <>
              <Line label="Traffic units">
                {short(traffic(s))} / {short(trafficGoals[next])}
              </Line>
              <Bar n={traffic(s)} max={trafficGoals[next]} />
              <p>One passenger or ⅙ tonne = 1 traffic unit.</p>
            </>
          )}
          <Menu
            icon={<PlaneTakeoff />}
            title={models[next].name}
            sub={`${limits[next]} hangar spaces${next === 2 ? ' · Smart pricing' : next === 3 ? ' · Batch dispatch' : ''}`}
            click={() => go('model', { m: next })}
          />
        </>
      )}
      <Menu
        title="World passport"
        sub={`${s.visited.length} of ${cities.length} stops`}
        icon={<Globe2 />}
        click={() => go('passport')}
      />
    </div>
  )
}
function Passport() {
  const { s, go } = useUI(),
    regions = Array.from(new Set(cities.map((x) => x.region)))
  return (
    <div className="stack">
      <div className="passport">
        <Globe2 size={42} />
        <small>{s.name}</small>
        <h2>
          {s.visited.length} / {cities.length} stamps
        </h2>
        <p>
          {new Set(s.visited.map((x) => city[x].country)).size}{' '}
          {new Set(s.visited.map((x) => city[x].country)).size === 1 ? 'country' : 'countries / territories'}
        </p>
      </div>
      <button className="menu promo" onClick={() => go('tours')}>
        <Postcard index={0} />
        <span className="grow">
          Postcard tours<small>{s.album?.filter(Boolean).length || 0} / 6 collected</small>
        </span>
        <ChevronRight />
      </button>
      <PatchRow />
      <StoryRow />
      <p>Open a service to stamp a city. Explore a region below to find missing routes.</p>
      {regions.map((r) => {
        const all = cities.filter((x) => x.region === r),
          done = all.filter((x) => s.visited.includes(x.code))
        return (
          <details key={r}>
            <summary>
              {r} · {done.length}/{all.length}
            </summary>
            <div className="stamps">
              {all.map((c) => (
                <button
                  key={c.code}
                  className={s.visited.includes(c.code) ? 'stamped' : ''}
                  onClick={() => go('airport', { code: c.code })}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </details>
        )
      })}
    </div>
  )
}
function Books() {
  const { s, go } = useUI(),
    qs = s.planes
      .filter((p) => p.a)
      .map((p) => ({ p, q: stats(s, p) }))
      .sort((x, y) => x.q.rate - y.q.rate),
    rate =
      qs.reduce((n, x) => n + Math.max(0, x.q.rate), 0) +
      (tier(s) >= 2 ? linkBoard(s).reduce((n, x) => n + x.rate, 0) : 0),
    worst = qs[0]
  return (
    <div className="stack">
      <div className="ticket">
        <small>Available cash</small>
        <h2>${num(s.cash)}</h2>
        <b className="green">{income(rate)} / min</b>
      </div>
      <h3>Flight operations · all time</h3>
      <div className="ledger">
        <Line label="Gross revenue">{money(s.gross)}</Line>
        {!!sales(s) && <Line label="Includes airport businesses">{money(sales(s))}</Line>}
        {!!s.ground?.earned && <Line label="Includes gate bonuses">{money(s.ground.earned)}</Line>}
        {!!connectionIncome(s) && <Line label="Includes transfer income">{money(connectionIncome(s))}</Line>}
        {!!s.world?.bonus && <Line label="Includes world prizes">{money(s.world.bonus)}</Line>}
        {!!s.world?.dividends && <Line label="Includes airline dividends">{money(s.world.dividends)}</Line>}
        <Line label="Operating expenses">−{money(s.cost)}</Line>
        <Line label="Net profit">{money(s.gross - s.cost)}</Line>
      </div>
      <p>
        The map estimates flights and through tickets per minute, before shop sales, tips and awards. Flights
        settle after turnaround. Grants, purchases and manager salaries are outside operating profit.
      </p>
      {s.manager && <Line label="Manager salaries · all time">−{money(s.manager.years * salary)}</Line>}
      {!!s.dispatch?.spent && <Line label="Aircraft bought by Piper">−{money(s.dispatch.spent)}</Line>}
      <div className="metrics">
        <span>
          <b>{short(s.flights)}</b>Flights
        </span>
        <span>
          <b>{short(s.pax)}</b>Passengers
        </span>
        <span>
          <b>{short(s.tons)} t</b>Freight
        </span>
      </div>
      <Menu
        title={worst.p.a + ' – ' + worst.p.b}
        sub={worst.q.net <= 0 ? 'Paused due to costs' : 'Lowest yield · review fares and costs'}
        icon={<ChartNoAxesCombined />}
        click={() => go('plane', { id: worst.p.id })}
      />
    </div>
  )
}
function Report() {
  const { s, before, go, dismiss } = useUI(),
    [now] = useState(() => snapshot(s)),
    rev = now.gross - before.gross,
    cost = now.cost - before.cost,
    spent = now.spent - before.spent,
    opened = now.opened - before.opened,
    g = goal(s),
    ticket = now.souvenirs > before.souvenirs ? s.story?.tickets.at(-1) : undefined,
    transfer = now.transfers - before.transfers,
    cups = now.cups - before.cups,
    wins = now.wins - before.wins,
    returning = cast.findIndex((_, i) => {
      const { open, chapter, part } = invite(s, i)
      return open && chapter > 0 && part.flights > before.flights && part.flights <= now.flights
    }),
    markets = zones.filter((z) => z.miles > before.miles && z.miles <= now.miles)
  return (
    <div className="stack">
      <div className="arrival-mail">
        <Skyline paint={s.planes[0].paint || s.color} model={s.planes[0].m} />
        <div>
          <small>While you were away · {time(now.t - before.t)}</small>
          <h2 className={rev - cost - spent >= 0 ? 'green' : 'red'}>{income(rev - cost - spent)}</h2>
          <p>{spent ? 'Cash change after purchases' : 'Net profit deposited'}</p>
        </div>
      </div>
      <div className="metrics">
        <span>
          <b>{short(now.flights - before.flights)}</b>Flights
        </span>
        <span>
          <b>{short(now.pax - before.pax)}</b>Passengers
        </span>
        <span>
          <b>{short(now.tons - before.tons)} t</b>Freight
        </span>
      </div>
      <div className="arrival-notes">
        {!staffed(s) && (
          <Menu
            icon={<PlaneTakeoff />}
            title="Your plane is waiting at the gate"
            sub="Finish the next job or staff it in Ground crew."
            click={() => go('apron', { network: true })}
          />
        )}
        {ticket && (
          <button className="menu" onClick={() => go('stories', { id: ticket.index })}>
            <Pin index={ticket.index} chapter={ticket.chapter} size={59} />
            <span className="grow">
              {cast[ticket.index].name} made it to {ticket.path.at(-1)}
              <small>Left you a keepsake · {cast[ticket.index].chapters[ticket.chapter].gift}</small>
            </span>
            <ChevronRight />
          </button>
        )}
        {!ticket && !before.souvenirs && storyLead(s) && <StoryRow />}
        {!ticket && returning >= 0 && (
          <Menu
            icon={<Ticket />}
            title={`${cast[returning].name} is back`}
            sub={invite(s, returning).part.title}
            click={() => go('stories', { id: returning })}
          />
        )}
        {now.level > before.level && (
          <Menu
            icon={<PlaneTakeoff />}
            title={`${ranks[now.level]} license earned`}
            sub={`Now room for ${limits[now.level]} aircraft`}
            click={() => go('market')}
          />
        )}
        {wins > 0 && (
          <Menu
            icon={<Ticket />}
            title={`${num(wins)} world ${wins === 1 ? 'event' : 'events'} won`}
            sub="See your festival posters"
            click={() => go('festivals')}
          />
        )}
        {cups > 0 && (
          <Menu
            icon={<Warehouse />}
            title={`Airport cafés served ${num(cups)} ${cups === 1 ? 'cup' : 'cups'}`}
            sub={`${money(now.sales - before.sales)} in airport sales · View hubs`}
            click={() => go('airports')}
          />
        )}
        {transfer > 0 && (
          <Menu
            icon={<PlaneTakeoff />}
            title={`${num(transfer)} changed planes`}
            sub={`${money(now.connections - before.connections)} earned on through tickets`}
            click={() => go('links')}
          />
        )}
        {markets.length > 0 && (
          <Menu
            icon={<Globe2 />}
            title="New markets unlocked"
            sub={
              markets.length > 3
                ? `${markets.at(-1)!.name} and ${markets.length - 1} more`
                : markets.map((x) => x.name).join(' · ')
            }
            click={() => go('reach')}
          />
        )}
      </div>
      <button className="btn" onClick={() => go(g.ready ? 'goal' : 'apron')}>
        {g.ready ? `Collect rewards · ${money(g.reward)}` : 'Visit SFO airport'} <ArrowRight />
      </button>
      <div className="ledger">
        <Line label="Revenue">{money(rev)}</Line>
        {now.rampIncome > before.rampIncome && (
          <Line label="Gate bonuses included">{money(now.rampIncome - before.rampIncome)}</Line>
        )}
        {now.tips > before.tips && <Line label="VIP tips included">{money(now.tips - before.tips)}</Line>}
        {now.gates > before.gates && <Line label="Gates won by managers">{now.gates - before.gates}</Line>}
        <Line label="Expenses">{money(cost)}</Line>
        <Line label="Fleet miles flown">{num(now.miles - before.miles)} mi</Line>
        {spent > 0 && (
          <Line label={`Piper · ${opened} new ${opened === 1 ? 'route' : 'routes'}`}>−{money(spent)}</Line>
        )}
      </div>
      {before.manager && !now.manager ? (
        <Menu
          icon={<Ticket />}
          title="Piper’s contract ended"
          sub="No renewal charge. Existing routes keep flying."
          click={() => go('manager')}
        />
      ) : !before.stopped && now.stopped ? (
        <Menu
          icon={<Ticket />}
          title="Dispatch order stopped"
          sub="Review gate and hangar availability."
          click={() => go('manager')}
        />
      ) : null}
      {now.level > before.level && (
        <div className="hint">
          New license · {ranks[now.level]}! You can now fly the {models[now.level].name}.
        </div>
      )}

      {s.contract && (
        <Line label={`${s.contract.code} contract`}>
          {s.contract.done}/{s.contract.target} flights
        </Line>
      )}

      <button className="plain" onClick={dismiss}>
        Back to the skies
      </button>
    </div>
  )
}
function InstallTip() {
  const { s } = useUI(),
    [show, setShow] = useState(shouldOffer),
    [dialog, setDialog] = useState(false)
  function close() {
    rememberOffer()
    setShow(false)
    setDialog(false)
  }
  if (!show || s.visited.length < 3) return null
  return (
    <div className="row">
      <button className="soft grow" onClick={() => setDialog(true)}>
        <Download />
        Play offline
      </button>
      <button className="plain" onClick={close}>
        Not now
      </button>
      {dialog && <InstallOffer close={close} />}
    </div>
  )
}
export function Office() {
  const { s, v, go, home, layer, setLayer, speed, setSpeed, replace, change } = useUI(),
    r = tier(s),
    g = goal(s)
  switch (v.page) {
    case 'reach':
      return <WorldLevels />
    case 'tower':
      return <Tower />
    case 'honors':
      return <Honors />
    case 'dev':
      return <Dev s={s} speed={speed} setSpeed={setSpeed} replace={replace} changed={change} />
    case 'airline':
      return (
        <div className="stack">
          <button className="row airline" onClick={() => go('identity')}>
            <img src="/logo.svg" width={55} />
            <span className="grow">
              <h2>{s.name}</h2>
              <small>
                License {r + 1} · {ranks[r]} airline
              </small>
            </span>
            <Paintbrush />
          </button>
          <Discover />
          <InstallTip />
          <div>
            <Menu
              icon={<RadioTower />}
              title="Control tower"
              sub="Live operations, trends & badges"
              click={() => go('tower')}
            />
            <Menu
              icon={<Globe2 />}
              title="World levels"
              sub={`Level ${reach(s) + 1} · ${num(s.miles)} mi flown`}
              click={() => go('reach')}
            />
            <Menu
              icon={<Trophy />}
              title="Milestones & unlocks"
              sub={g.ready ? `Collect ${money(g.reward)}` : g.title}
              click={() => go('goal')}
            />
            <Menu
              icon={<Ticket />}
              title="Briefing & contracts"
              sub={events[period(s)][1]}
              click={() => go('news')}
            />
            <Menu
              icon={<Globe2 />}
              title="World passport"
              sub={`${s.visited.length} / ${cities.length} cities · Postcard tours`}
              click={() => go('passport')}
            />
            <Menu icon={<Warehouse />} title="Airports & hubs" click={() => go('hubs')} />
            <Menu
              icon={<img src="/piper.svg" width="36" alt="" />}
              title="Manager"
              sub={s.order ? `${s.order.stops.length} purchases queued` : 'Piper · Fleet & route automation'}
              click={() => go('manager')}
            />
            <Menu icon={<ChartNoAxesCombined />} title="Financials" click={() => go('books')} />
            <Menu icon={<Settings />} title="Settings & saves" click={() => go('settings')} />
            <Menu icon={<HelpCircle />} title="How to play" click={() => go('help')} />
          </div>
        </div>
      )
    case 'tours':
      return <ToursPanel />
    case 'settings':
      return <SettingsPage />
    case 'identity':
      return <Identity />
    case 'goal':
      return <Goals />
    case 'news':
      return <Briefing />
    case 'passport':
      return <Passport />
    case 'report':
      return <Report />
    case 'books':
      return <Books />
    case 'layers':
      return (
        <div>
          {['Terrain', 'Market demand', 'Route profits', 'Night view'].map((name, i) => (
            <Menu
              title={name}
              key={name}
              sub={
                [
                  'Live aircraft & airport network',
                  'Larger orange circles mean busier markets',
                  'Green > $6k/min · gold lower · red on hold',
                  'A dimmer atlas for evening flights',
                ][i]
              }
              click={() => {
                setLayer(i)
                home()
              }}
              end={i === layer ? <Check /> : undefined}
            />
          ))}
        </div>
      )
    case 'help':
      return (
        <div className="stack">
          <button className="soft" onClick={() => go('welcome')}>
            <PlaneTakeoff /> Replay welcome
          </button>
          {[
            [
              'Your first minute',
              'Hold the airport scene and release in green to park or take off. Hire Sofia for pickups, Nia for boarding and train pilots for takeoff. Once staffed, flights keep earning while you’re away.',
            ],
            [
              'Ground operations',
              'Bonuses pay at departure. Hire Sofia in Airport → Ground crew to shorten stops and cut costs across the airline. In Flights, you can send one backup fuel truck every 45 seconds. Local staff cover the other flights.',
            ],
            [
              'Watch a flight',
              'Tap Network to see your routes. Pinch or scroll to zoom. Drag to pan. Tap a plane, city or route for details. Swipe the flight card to follow another plane.',
            ],
            [
              'Grow your fleet',
              'Network → Routes shows active services and suggests new ones. Plan a route to buy and launch a plane in one step. To shop for a plane separately, use Fleet → Buy.',
            ],
            [
              'Build your airports',
              'Airport opens your gates. Tap Terminal to meet travelers and build on the blue + signs. Open a second route to unlock shops. Each hub has its own lots, sales and upgrades. Promote a station under Hubs to add a terminal. The SFO campus serves the whole airline.',
            ],
            [
              'Earn a keepsake',
              'Book an existing service in Passenger stories. A character’s wish is optional. Revisit a keepsake to fly for gold or print a postcard. A cut route can be rebooked for free.',
            ],
            [
              'Connect passengers',
              'From National, two passenger routes at a hub can form a connection. Teal rings show waiting passengers. Check Routes → Connecting flights for actual waits and fare forecasts. Build Operations to change seat priority.',
            ],
            [
              'Unlock the world',
              'Open Network → Activities and tap your miles to see the next world level. Every completed flight earns permanent miles for your whole fleet. Your airline license is separate: flights and traffic unlock aircraft and automation.',
            ],
            [
              'Build outwards',
              'Each stop can become your next origin. Range, runway class, gates and hangar space limit expansion. Upgrade hubs to add gates and demand.',
            ],
            [
              'Fill the cabin',
              'Value fares fill more seats. Premium trades seats for higher ticket prices. Cargo adds revenue too. Loss-making routes pause at no charge.',
            ],
            [
              'Grow on your schedule',
              'Markets shift every four hours. Fully staffed flights run offline for up to a year per absence. Check Briefing for contracts without deadlines.',
            ],
            [
              'Run the network',
              'License 3 unlocks smart fares in Routes. License 4 adds group dispatch in New route → Airport list and fleet retrofits. Milestones show the next license.',
            ],
            [
              'Hire a manager',
              'Open Airline → Manager to hire Piper with airline cash. Orders buy only the displayed planes and routes. Keep in cash protects your reserve. Contracts last seven days and never renew automatically.',
            ],
          ].map(([a, b]) => (
            <div key={a}>
              <h3>{a}</h3>
              <p>{b}</p>
            </div>
          ))}
          <button className="btn" onClick={() => home()}>
            Return to the map
          </button>
        </div>
      )
  }
  return null
}
