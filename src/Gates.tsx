import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowRight,
  BaggageClaim,
  Check,
  ChevronDown,
  ClipboardList,
  ConciergeBell,
  Fuel,
  PlaneTakeoff,
  Sparkles,
  UsersRound,
  Utensils,
  TrafficCone,
  Trophy,
  Clock3,
  Hammer,
  Network,
  Warehouse,
} from 'lucide-react'
import { city } from './cities'
import { claim, goal, models, ranks, stats, tier, type Plane } from './engine'
import { level, projects, sales } from './port'
import {
  allocateEquipment,
  canHireGround,
  equipmentPrice,
  fleetFor,
  fleets,
  fuelDeadline,
  rescueBonus,
  dispatchGround,
  hireGround,
  hired,
  outbound,
  station,
  teams,
  trainingFlights,
  turnaround,
  type Task,
} from './ground'
import { GateScene } from './GateScene'
import { money, num, tag, time, useUI, type View } from './ui'

const icons = [ConciergeBell, Fuel, Sparkles, BaggageClaim, UsersRound, TrafficCone]
const vehicles = [Sparkles, Utensils, Fuel, BaggageClaim]
const steps = ['Unload', 'Service', 'Board', 'Depart']

function Equipment() {
  const { s, change } = useUI()
  const allocation = s.ground?.equipment
  const price = allocation === undefined ? equipmentPrice : 0
  const counts = fleets.map((_, i) => s.planes.filter((p) => p.a && fleetFor(p.m) === i).length)
  return (
    <div className="gate-equipment">
      <b>Rapid service rigs {price > 0 && `· ${money(price)}`}</b>
      <p>
        {!hired(s, 5) ? 'Hire a ramp lead to unlock the equipment pool. ' : ''}Assign the rigs to one fleet to
        cut up to 2s per turn. Reassign for free.
      </p>
      <div>
        {fleets.map((name, i) => (
          <button
            key={name}
            aria-pressed={allocation === i}
            disabled={!hired(s, 5) || s.cash < price || allocation === i || !counts[i]}
            onClick={() => {
              if (allocateEquipment(s, i)) change(`Rigs assigned · ${name}`, true)
            }}
          >
            {name}
            <small>{counts[i]} active</small>
          </button>
        ))}
      </div>
    </div>
  )
}

function GroundCrew() {
  const { s, change } = useUI()
  const hiredCount = s.ground?.hires.filter((x) => x !== null).length ?? 0
  const title =
    hiredCount === teams.length
      ? 'Airline executive'
      : hiredCount >= 3
        ? 'Operations manager'
        : hiredCount
          ? 'Station lead'
          : 'Charter pilot'
  return (
    <div className="gate-crew">
      <h3>
        {title} · {hiredCount}/{teams.length} teams
      </h3>
      <p>
        Each hire automates a job network-wide and saves 6% of base ground time and crew costs on flights that
        use it, even offline.
      </p>
      {hired(s, 5) && <Equipment />}
      {teams.map((team, i) => {
        const Icon = icons[i],
          start = s.ground?.hires[i],
          served = s.flights - (start ?? s.flights)
        const locked = !s.flights
          ? 'Fly once'
          : team.rank > tier(s)
            ? ranks[team.rank]
            : s.flights < trainingFlights(i)
              ? `${trainingFlights(i)} flights`
              : ''
        return (
          <div className="gate-hire" key={team.name}>
            <i>
              <Icon size={20} />
            </i>
            <div>
              <b>{team.role}</b>
              <small>{team.name}</small>
              <p>{team.job}</p>
              {start != null && (
                <small className="gate-rank">
                  {served >= 1000 ? 'Supervisor' : served >= 50 ? 'Lead' : 'Agent'} · {num(served)} flights
                </small>
              )}
            </div>
            {hired(s, i) ? (
              <span>
                <Check size={16} /> Hired
              </span>
            ) : (
              <button
                aria-label={`Hire ${team.name} · ${locked || money(team.price)}`}
                disabled={!canHireGround(s, i)}
                onClick={() => {
                  if (hireGround(s, i)) change(`${team.name} joined the team`, true)
                }}
              >
                {locked || money(team.price)}
              </button>
            )}
          </div>
        )
      })}
      {!hired(s, 5) && <Equipment />}
    </div>
  )
}

function GateTurn({ p, number, onCrew }: { p: Plane; number: number; onCrew: () => void }) {
  // Only the selected stand needs subsecond updates for short service jobs.
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const tick = window.setInterval(refresh, 100)
    return () => clearInterval(tick)
  }, [])
  const { s, change } = useUI(),
    q = stats(s, p),
    a = turnaround(s, p, q),
    serial = p.flights
  const code = station(p),
    dest = outbound(p),
    model = models[p.m]
  const { phase, current, cargo, total, small } = a
  const approaching = phase === 'approach'
  const step = approaching ? 0 : phase === 'unload' ? 0 : phase === 'service' ? 1 : phase === 'board' ? 2 : 3
  const unit = cargo ? 't' : total === 1 ? 'guest' : 'guests'
  const reserve = Math.max(0, (s.ground?.spareUntil ?? 0) - s.t)
  const send = (task: Task | 'spare') => {
    if (dispatchGround(s, p, task, serial)) change()
  }
  const waiting = Math.max(0, (current.start - a.t) * q.turn)
  const progress = approaching ? p.sec / q.air : a.progress
  const status = approaching ? `Arrives in ${time(q.air - p.sec)}` : `Departs in ${time(q.duration - p.sec)}`
  const prebooked = p.turn?.starts.arrival !== undefined || a.arrival.auto
  const fuelReady = p.turn?.starts.fuel !== undefined || a.services[2].auto
  const ready = approaching ? !prebooked : current.available
  const groupLetter = String.fromCharCode(65 + a.index)
  const next = approaching
    ? `Meet flight at ${code}`
    : phase === 'unload'
      ? cargo
        ? 'Unload freight'
        : `Welcome ${total} ${unit}`
      : phase === 'board'
        ? cargo
          ? `Load ${a.group} t`
          : small
            ? 'Escort guests'
            : `Board group ${groupLetter} · ${a.group}`
        : small
          ? 'Request taxi clearance'
          : 'Request pushback'
  const doing = approaching
    ? 'Arrival team ready'
    : phase === 'unload'
      ? 'Unloading…'
      : phase === 'board'
        ? cargo
          ? 'Loading…'
          : 'Boarding…'
        : 'Taxiing…'
  const labels = ['Clean', 'Cater', 'Fuel', cargo ? 'Freight' : 'Bags']
  return (
    <>
      <div className="gate-picture">
        <GateScene
          model={p.m}
          color={p.paint ?? s.color}
          code={code}
          dest={dest}
          gate={number}
          phase={phase}
          progress={progress}
          services={a.services.map((j) => (j.skip ? 0 : j.progress))}
          total={total}
          boarded={a.boarded}
          group={a.group}
          cargo={cargo}
          issue={a.issue}
        />
      </div>
      <div className="gate-info">
        <div>
          <small>
            {tag(p)} · {model.maker} {model.name}
          </small>
          <strong>
            {approaching ? dest : code}
            <ArrowRight size={19} />
            {approaching ? code : dest}
          </strong>
        </div>
        <div>
          <small>{status}</small>
          <b>
            {total} {unit}
          </b>
        </div>
      </div>
      <div className="gate-steps">
        {steps.map((label, i) => (
          <div key={label} className={i === step ? 'current' : i < step ? 'complete' : ''}>
            <i>{i < step ? <Check size={15} /> : i + 1}</i>
            {cargo && i === 2 ? 'Load' : label}
          </div>
        ))}
      </div>
      <div className="gate-work">
        {a.issue && (
          <div className="gate-alert">
            <span>
              <b>Fuel truck delayed</b>
              <small>Local cover in {time((a.services[2].start - a.t) * q.turn)} · One shared spare</small>
            </span>
            <button disabled={reserve > 0} onClick={() => send('spare')}>
              {reserve ? `Busy · ${time(reserve)}` : `Send backup +${money(a.spare)}`}
            </button>
          </div>
        )}
        {approaching && p.lastGateBonus !== undefined && p.sec < 10 && (
          <div role="status" className="gate-earned">
            <Check size={16} /> Departed {dest} · {money(p.lastGateBonus)} gate bonus paid
          </div>
        )}
        <h3>
          {approaching
            ? `Inbound to ${city[code].name}`
            : phase === 'unload'
              ? `Welcome to ${code}`
              : phase === 'service'
                ? 'Prepare the aircraft'
                : phase === 'board'
                  ? `${cargo ? 'Loading' : 'Boarding'} for ${dest}`
                  : current.running
                    ? `Off to ${dest}!`
                    : 'Ready for departure'}
        </h3>
        {phase === 'service' ? (
          <>
            <p>
              {small
                ? 'Cleaning and fueling can run together.'
                : cargo
                  ? 'Move the freight while the tanker works.'
                  : hired(s, 2)
                    ? 'Your cabin teams can clean and cater together.'
                    : 'One cabin team cleans, then caters. Fuel and bags can run alongside.'}
            </p>
            <div className="gate-services">
              {a.services.map((j, i) => {
                if (j.skip) return null
                const Icon = vehicles[i],
                  done = j.progress >= 1
                return (
                  <button
                    key={j.key}
                    disabled={!j.available || (i === 2 && a.issue)}
                    onClick={() => send(j.key)}
                  >
                    {done ? <Check /> : <Icon />}
                    {labels[i]}
                    <small>
                      {done
                        ? 'Done'
                        : j.running
                          ? `${Math.floor(j.progress * 100)}%`
                          : j.auto
                            ? 'Auto'
                            : i === 2 && a.issue
                              ? 'Delayed'
                              : j.available
                                ? 'Start'
                                : 'Queued'}
                    </small>
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <p>
              {approaching
                ? prebooked && fuelReady
                  ? `Arrival and fuel teams are standing by for ${p.name}.`
                  : `${p.name} is flying from ${dest}. Line up ground services before landing.`
                : phase === 'board'
                  ? `${a.boarded + Math.floor(a.group * progress)} of ${total} ${unit} ${cargo ? 'loaded' : 'aboard'}`
                  : phase === 'unload'
                    ? `${Math.ceil((1 - progress) * total)} ${unit} remaining on board.`
                    : current.running
                      ? 'Doors closed. Taxiing to the runway.'
                      : current.auto
                        ? 'Ramp lead has the departure slot.'
                        : 'Doors closed. Release the aircraft to leave early.'}
            </p>
            <div className="gate-progress">
              <i style={{ width: `${100 * progress}%` }} />
            </div>
            {approaching && prebooked && !a.issue && !fuelReady ? (
              <button className="gate-action" onClick={() => send('fuel')}>
                <Fuel size={16} /> Stage fuel truck
              </button>
            ) : (
              <button className="gate-action" disabled={!ready} onClick={() => send(current.key)}>
                {ready ? (
                  <>
                    {next}
                    <ArrowRight size={18} />
                  </>
                ) : approaching && prebooked ? (
                  <>
                    <Check size={18} />
                    {doing}
                  </>
                ) : current.running ? (
                  doing
                ) : (
                  `${current.auto ? 'Crew' : 'Team'} starts in ${time(waiting)}`
                )}
              </button>
            )}
          </>
        )}
        <div className="gate-bonus">
          <span>+{money(a.unit)} per job</span>
          <b>At departure +{money(a.bonus)}</b>
        </div>
      </div>
      <button className="gate-footer" onClick={onCrew}>
        <UsersRound size={18} />
        {s.flights && !hired(s, 0) ? 'Hire arrivals · $400' : 'Ground crew'}{' '}
        <span>
          {s.ground?.hires.filter((x) => x !== null).length ?? 0}/{teams.length}
        </span>
        <ArrowRight size={17} />
      </button>
      <small className="gate-help">Airport staff finish any jobs you leave, even while you’re away.</small>
    </>
  )
}

export function Gates({ view }: { view: View }) {
  const { s, go, change } = useUI()
  const base = view.hub ?? 'SFO'
  const [network, setNetwork] = useState(!!view.network)
  const [selected, select] = useState(view.id)
  const [tab, setTab] = useState(view.teams ? 1 : 0)
  const [valueFirst, setValueFirst] = useState(false)
  const desk = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    desk.current?.parentElement?.scrollTo(0, 0)
  }, [tab, selected])
  const choose = (id: number) => {
    select(id)
    setTab(0)
  }
  const all = s.planes.flatMap((plane, i) => {
    if (!plane.a) return []
    const q = stats(s, plane),
      ground = plane.sec >= q.air
    if (q.net <= 0) return []
    const deadline = fuelDeadline(s, plane, q)
    return [
      {
        plane,
        number: i + 1,
        ground,
        issue: deadline > 0,
        deadline,
        eta: (ground ? q.duration : q.air) - plane.sec,
        bonus: rescueBonus(q.net),
      },
    ]
  })
  const local = all.filter(({ plane }) => plane.a === base || plane.b === base)
  const roster = network ? all : local
  const active = roster.find((x) => x.plane.id === selected) ?? roster[0]
  const p = active?.plane
  const tabs = ['Gates', 'Teams', 'Flights']
  const symbols = [ConciergeBell, UsersRound, ClipboardList]
  const compare = [...roster].sort((a, b) => {
    if (a.issue && b.issue) return (valueFirst ? b.bonus - a.bonus : 0) || a.deadline - b.deadline
    return Number(b.issue) - Number(a.issue) || Number(b.ground) - Number(a.ground) || a.eta - b.eta
  })
  const nearby =
    roster.length > 3 && active ? [active, ...compare.filter((x) => x !== active).slice(0, 2)] : roster
  const g = goal(s)
  const newCafe = all.length >= 2 && local.length > 0 && !level(s, 'cafe', base)
  const earned = sales(s, base)
  const plan = () => go('plan', { code: base })
  return (
    <div className="gate-desk" ref={desk}>
      <div className="apron-head">
        <button className="apron-brand" onClick={() => go('books')}>
          <img src="/logo.svg" width={36} alt="" />
          <span>
            <b>{s.name}</b>
            <small>{money(s.cash)}</small>
          </span>
        </button>
        <button className="apron-link" onClick={() => go('airports')}>
          <Network />
          Hubs
        </button>
        <button className="apron-link" onClick={() => go('terminal', { hub: base })}>
          <Warehouse />
          {base} Terminal
        </button>
        <button className="apron-link build" onClick={() => go('build', { hub: base })}>
          <Hammer />
          Build
        </button>
      </div>
      <div className="gate-tabs">
        {tabs.map((title, i) => {
          const Icon = symbols[i]
          return (
            <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon size={16} />
              {title}
              {i === 1 && teams.some((_, index) => canHireGround(s, index)) && (
                <i className="hire-dot" title="Team available to hire" aria-hidden="true" />
              )}
              {i === 2 && all.some((x) => x.issue) && (
                <i className="fuel-dot" title="Fuel delay" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
      {g.ready ? (
        <button
          className="gate-grant"
          onClick={() => {
            if (claim(s)) change(`${money(g.reward)} ${s.goal === 1 ? 'grant' : 'reward'} collected`, true)
          }}
        >
          <Trophy size={18} /> Claim {money(g.reward)}
        </button>
      ) : tab === 0 && s.goal === 1 && all.length === 1 ? (
        <button className="gate-grant" onClick={plan}>
          Open a second route <ArrowRight size={18} />
        </button>
      ) : tab === 0 && newCafe ? (
        <button className="gate-grant" onClick={() => go('build', { code: 'cafe', hub: base })}>
          <Hammer size={17} />
          Open {base} café · {money(projects[0].prices[0])}
        </button>
      ) : null}
      {tab === 1 ? (
        <GroundCrew />
      ) : tab === 2 ? (
        <div className="gate-list">
          {local.length !== all.length && (
            <label className="gate-order">
              Flights
              <select
                value={network ? 'all' : 'local'}
                onChange={(e) => setNetwork(e.target.value === 'all')}
              >
                <option value="local">
                  {base} · {local.length}
                </option>
                <option value="all">
                  All airports · {all.length}
                  {all.some((x) => x.issue) ? ' · Fuel delay' : ''}
                </option>
              </select>
            </label>
          )}
          <div className="gate-totals">
            <b>{num(s.ground?.assisted ?? 0)} assisted</b>
            <b>{money(s.ground?.earned ?? 0)} earned</b>
            <b>{num(s.ground?.rescues ?? 0)} backups</b>
          </div>
          <p>One backup truck every 45s. Send it before the local crew takes over.</p>
          {roster.length > 1 && (
            <label className="gate-order">
              Fuel delays
              <select
                value={valueFirst ? 'bonus' : 'time'}
                onChange={(e) => setValueFirst(e.target.value === 'bonus')}
              >
                <option value="time">Shortest time left</option>
                <option value="bonus">Highest bonus</option>
              </select>
            </label>
          )}
          {compare.map(({ plane: x, number, issue, deadline, eta, ground, bonus }) => (
            <button key={x.id} onClick={() => choose(x.id)}>
              <b>A{number}</b>
              <span>
                {tag(x)} · {ground ? station(x) : outbound(x)} → {ground ? outbound(x) : station(x)}
                <small>{issue ? `Fuel delay · +${money(bonus)} for backup` : models[x.m].name}</small>
              </span>
              <span>
                {issue ? 'Cover in' : ground ? 'Departs' : 'Arrives'}
                <small>{time(issue ? deadline : eta)}</small>
              </span>
            </button>
          ))}
          <button className="soft" onClick={plan}>
            Add a flight <ArrowRight size={17} />
          </button>
        </div>
      ) : p && active ? (
        <>
          <div className="gate-strip">
            {nearby.map(({ plane: x, number, ground, issue, deadline, eta }) => (
              <button key={x.id} aria-pressed={x === p} onClick={() => choose(x.id)}>
                <b>
                  A{number} · {station(x)}
                </b>
                <small>
                  {issue ? <Fuel size={13} /> : ground ? <PlaneTakeoff size={13} /> : <Clock3 size={13} />}
                  {issue ? 'Fuel' : ground ? 'Out' : 'In'} {time(issue ? deadline : eta)}
                </small>
              </button>
            ))}
            {nearby.length === 1 && <button onClick={plan}>+ New route</button>}
            {roster.length > 3 && (
              <button aria-label="All flights" onClick={() => setTab(2)}>
                <ChevronDown size={20} />
              </button>
            )}
          </div>
          <GateTurn p={p} number={active.number} onCrew={() => setTab(1)} />
          <button className="gate-footer" onClick={() => go('terminal', { hub: base })}>
            <Warehouse size={18} />
            {base} terminal <span>{money(earned)} sales</span>
            <ArrowRight size={17} />
          </button>
          {!g.ready && s.goal >= 2 && g.reward > 0 && (
            <button className="gate-footer" onClick={() => go('goal')}>
              <Trophy size={18} />
              {g.title}
              <span>
                {num(g.current)}/{num(g.target)}
              </span>
            </button>
          )}
        </>
      ) : (
        <button className="soft" onClick={plan}>
          No active flights · Plan from {base}
        </button>
      )}
    </div>
  )
}
