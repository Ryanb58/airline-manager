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
  Clock3,
  Hammer,
  Trophy,
  Network,
  Warehouse,
} from 'lucide-react'
import { city } from './cities'
import { expandedAirport, models, ranks, stats, tier, type Plane } from './engine'
import { sales, level as shopLevel } from './port'
import { NotificationBell, Objective } from './Objective'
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
  shuttles,
  upgradeShuttle,
  trainPilots,
  pilotPrice,
  vipPickup,
  trainingFlights,
  turnaround,
  type Task,
} from './ground'
import { GateScene } from './GateScene'
import { RampControl, type Motion } from './RampControl'
import './flight-list.css'
import './gateTurn.css'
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
  const level = s.ground?.shuttle ?? 0
  const vehicle = shuttles[level],
    upgrade = shuttles[level + 1]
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
        Airport staff finish jobs for free. Each permanent team starts its job automatically and saves 6% of
        base ground time and crew costs on flights that use it, even offline.
      </p>
      {!s.flights && <b className="crew-unlock">Hiring opens after your first departure.</b>}
      {hired(s, 5) && <Equipment />}
      {teams.map((team, i) => {
        const Icon = icons[i],
          start = s.ground?.hires[i],
          served = s.flights - (start ?? s.flights)
        const locked =
          team.rank > tier(s)
            ? ranks[team.rank]
            : trainingFlights(i) > 1 && s.flights < trainingFlights(i)
              ? `${trainingFlights(i)} flights`
              : ''
        return (
          <div className="gate-hire" key={team.name}>
            <i>
              <Icon size={20} />
            </i>
            <div>
              <b>{team.role}</b> · {team.name}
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
            ) : !s.flights || locked ? (
              <div className="crew-price">
                {money(team.price)}
                {locked && <small>Unlock: {locked}</small>}
              </div>
            ) : (
              <button
                aria-label={`Hire ${team.name} · ${money(team.price)}`}
                disabled={!canHireGround(s, i)}
                onClick={() => {
                  if (hireGround(s, i)) change(`${team.name} joined the team`, true)
                }}
              >
                Hire · {money(team.price)}
              </button>
            )}
          </div>
        )
      })}
      {!hired(s, 5) && <Equipment />}
      <div className="gate-equipment">
        <b>Shuttle depot · {vehicle.name}</b>
        <p>
          {vehicle.seats} seats · {vehicle.speed}× speed · {level + 1}/{shuttles.length}
        </p>
        {upgrade ? (
          <>
            <p>
              {upgrade.name} · {upgrade.seats} seats · {upgrade.speed}× speed.
              {upgrade === shuttles.at(-1)
                ? ' Automatically handles pickups and boarding.'
                : upgrade.seats > vehicle.seats
                  ? ' Carry more guests for bigger tips.'
                  : ' Reach the gate faster.'}
            </p>
            <div>
              <button
                disabled={!s.flights || tier(s) < upgrade.rank || s.cash < upgrade.price}
                onClick={() => {
                  if (upgradeShuttle(s)) change(`${upgrade.name} ready`, true)
                }}
              >
                {tier(s) < upgrade.rank ? `${ranks[upgrade.rank]} license · ` : 'Upgrade · '}
                {money(upgrade.price)}
              </button>
            </div>
          </>
        ) : (
          <p>Automatic transfers active. You can still drive VIP pickups.</p>
        )}
      </div>
      <div className="gate-equipment">
        <b>Flight academy</b>
        <p>Trained pilots earn 10% extra profit on automatic departures. Fly yourself for up to 35%.</p>
        {s.ground?.pilots ? (
          <b>Pilots trained</b>
        ) : (
          <div>
            <button
              disabled={tier(s) < 1 || s.cash < pilotPrice}
              onClick={() => {
                if (trainPilots(s)) change('Pilots trained', true)
              }}
            >
              {tier(s) < 1 ? 'Regional license' : 'Train pilots'} · {money(pilotPrice)}
            </button>
          </div>
        )}
      </div>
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
    dest = outbound(p)
  const { phase, current, cargo, total, small } = a
  const approaching = phase === 'approach'
  const step = approaching ? -1 : phase === 'unload' ? 0 : phase === 'service' ? 1 : phase === 'board' ? 2 : 3
  const quantity = (n: number) => `${n} ${cargo ? 't' : n === 1 ? 'guest' : 'guests'}`
  const reserve = Math.max(0, (s.ground?.spareUntil ?? 0) - s.t)
  const send = (task: Task | 'spare') => {
    if (dispatchGround(s, p, task, serial)) change()
  }
  const until = (start: number) => time((start - a.t) * q.turn)
  const progress = approaching ? p.sec / q.air : a.progress
  const eta = time((approaching ? q.air : q.duration) - p.sec)
  const vip = !cargo && vipPickup(p)
  const prebooked = p.turn?.starts.arrival !== undefined || (a.arrival.auto && !vip)
  const stageFuel =
    approaching && prebooked && !a.issue && !a.services[2].auto && p.turn?.starts.fuel === undefined
  // Give the first receipt and route recommendation priority until final approach.
  const handoff = approaching && serial === 1 && s.goal < 2 && p.sec < 4 && !prebooked
  const ready = approaching ? !handoff && (!prebooked || stageFuel) : current.available
  const shuttle =
    ready &&
    !cargo &&
    total > 0 &&
    !stageFuel &&
    (approaching || phase === 'unload' || (phase === 'board' && a.group > 0))
  const takeoff = phase === 'depart' && ready
  const interactive = shuttle || takeoff
  const level = s.ground?.shuttle ?? 0
  const riders = Math.min(shuttles[level].seats, phase === 'board' ? a.group : total)
  const adjacent = s.planes.find((other) => other !== p && (other.a === code || other.b === code))
  const distance = 224 + Math.min(4, number - 1) * 46 + (adjacent ? 100 : 0)
  const parked =
    !cargo && (approaching ? prebooked : current.auto || p.turn?.starts[current.key] !== undefined)
  const scene = (motion?: Motion) => (
    <GateScene
      model={p.m}
      color={paint}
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
      level={level}
      riders={riders}
      parked={parked}
      auto={current.auto}
      vip={vip}
      distance={distance}
      motion={motion}
      adjacent={adjacent && (adjacent.a === code ? adjacent.b : adjacent.a)}
      shops={shopLevel(s, 'cafe', code)}
    />
  )
  const next = approaching
    ? stageFuel
      ? 'Stage fuel truck'
      : `Meet flight at ${code}`
    : phase === 'unload'
      ? cargo
        ? 'Unload freight'
        : `Welcome ${quantity(total)}`
      : phase === 'board'
        ? cargo
          ? `Load ${a.group} t`
          : small
            ? 'Escort guests'
            : `Board group ${String.fromCharCode(65 + a.index)}`
        : small
          ? 'Request taxi clearance'
          : 'Request pushback'
  const labels = ['Clean', 'Cater', 'Fuel', cargo ? 'Freight' : 'Bags']
  const status = shuttle
    ? `${phase === 'board' ? 'Boarding' : 'Pickup'} · ${shuttles[level].name}`
    : approaching
      ? prebooked
        ? 'Arrival team ready'
        : 'Staff on duty'
      : phase === 'unload'
        ? current.running
          ? `Unloading · ${quantity(Math.ceil((1 - progress) * total))} left`
          : 'Ready to unload'
        : phase === 'service'
          ? !a.arrival.auto && p.turn?.starts.arrival === undefined
            ? 'Staff handled unloading'
            : 'Aircraft service'
          : phase === 'board'
            ? `${cargo ? 'Loading' : 'Boarding'} · ${a.boarded + Math.floor(a.group * progress)} of ${quantity(total)}`
            : current.running
              ? `Taking off for ${dest}`
              : 'Ready for departure'
  const paint = p.paint ?? s.color
  const canAssist =
    phase === 'service' ? a.services.some((j) => j.available && !(a.issue && j.key === 'fuel')) : ready
  return (
    <>
      <div className={`gate-picture${interactive || phase === 'depart' || parked ? ' playable' : ''}`}>
        {interactive ? (
          <RampControl
            key={`${p.id}:${serial}:${current.key}`}
            p={p}
            gate={number}
            task={current.key}
            seconds={(current.start - a.t) * q.turn}
            distance={distance}
            passengers={riders}
            scene={scene}
          />
        ) : (
          scene()
        )}
      </div>
      <div className="gate-info turn-info">
        <div>
          <small>
            Gate A{number} · {city[code].name}
            {` · ${p.name}`}
          </small>
          <strong>
            {approaching ? `Arriving at ${code} · from ${dest}` : `At ${code} · bound for ${dest}`}
          </strong>
        </div>
        <div>
          <small>{quantity(total)}</small>
          <b>
            {approaching ? 'Lands' : 'Departs'} in {eta}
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
      <div className={`gate-work turn-work${interactive ? ' ramp-job' : ''}`}>
        <h3>{status}</h3>
        {takeoff ? (
          <p>
            Hold the plane to accelerate. Release at the center of green for up to 35% extra profit. Pilot
            takes over in {until(current.start)}.
          </p>
        ) : shuttle ? (
          <p>
            {vip ? 'VIP · Triple tips! ' : ''}
            {phase === 'board'
              ? `Drive ${quantity(riders)} to the plane.`
              : `Pick up ${quantity(riders)}.`}{' '}
            Release when the white arrow reaches green. Staff take over in {until(current.start)}.
          </p>
        ) : (
          <p>
            {canAssist || (a.issue && !reserve)
              ? 'Help before staff take over to earn a cash bonus.'
              : 'Staff handle every step automatically. No action needed.'}
          </p>
        )}
        {a.issue && (
          <div className="gate-alert">
            <span>
              <b>Fuel delay</b>
              <small>Staff cover in {until(a.services[2].start)}</small>
            </span>
            {reserve ? (
              <b>Backup busy · {time(reserve)}</b>
            ) : (
              <button onClick={() => send('spare')}>Send backup · Earn {money(a.spare)}</button>
            )}
          </div>
        )}
        {interactive ? null : phase === 'service' ? (
          <div className="gate-services">
            {a.services.map((j, i) => {
              if (j.skip) return null
              const Icon = vehicles[i]
              const delayed = i === 2 && a.issue
              if (j.available && !delayed)
                return (
                  <button key={j.key} onClick={() => send(j.key)}>
                    {labels[i]}
                    <b>Earn {money(a.unit)}</b>
                    <small>{until(j.start)} left</small>
                  </button>
                )
              const done = j.progress >= 1
              return (
                <div key={j.key}>
                  {done ? <Check size={16} /> : <Icon size={16} />}
                  {labels[i]}
                  <small>
                    {done
                      ? 'Done'
                      : j.running
                        ? `${Math.floor(j.progress * 100)}%`
                        : delayed
                          ? 'Delayed'
                          : j.auto
                            ? 'Auto'
                            : 'Queued'}
                  </small>
                </div>
              )
            })}
          </div>
        ) : (
          <>
            <div className="gate-progress">
              <i style={{ width: `${100 * progress}%` }} />
            </div>
            {ready && (
              <button
                className="gate-action"
                aria-label={next}
                aria-description={`Bonus +${money(a.unit)} at departure. ${stageFuel ? eta : until(current.start)} left.`}
                onClick={() => send(stageFuel ? 'fuel' : current.key)}
              >
                <span>
                  {next} · Earn {money(a.unit)}
                </span>
                <small>
                  {stageFuel ? `Before landing · ${eta}` : `Staff start in ${until(current.start)}`}
                </small>
              </button>
            )}
          </>
        )}
        {approaching && p.lastGateBonus !== undefined && (handoff || p.sec < 10) && (
          <div role="status" className="gate-earned">
            <Check size={16} /> Departed {dest} · {money(p.lastGateBonus)} gate bonus paid
          </div>
        )}
        {!handoff && reserve > 0 && !a.issue && <small>Backup busy · {time(reserve)}</small>}
        {!handoff && (
          <div className="gate-bonus" role="status">
            {a.bonus > 0 && <b>Bonus earned: {money(a.bonus)}</b>}
            <span>{a.bonus > 0 ? 'Paid at departure' : 'Bonuses are paid when the plane departs.'}</span>
          </div>
        )}
      </div>
      {s.flights > 0 && (
        <button className="gate-footer" onClick={onCrew}>
          <UsersRound size={18} />
          <div>
            Ground crew
            {!hired(s, 0) && (
              <small className="crew-tip">Hire Sofia for {money(teams[0].price)} · 6% less ground time</small>
            )}
          </div>
          <span>
            {s.ground?.hires.filter((x) => x !== null).length ?? 0}/{teams.length}
          </span>
          <ArrowRight size={17} />
        </button>
      )}
    </>
  )
}

export function Gates({ view }: { view: View }) {
  const { s, go, change } = useUI()
  const base = view.hub ?? 'SFO'
  const [network, setNetwork] = useState(!!view.network)
  const [selected, select] = useState(view.id)
  const [tab, setTab] = useState(view.teams ? 1 : 0)
  const [valueFirst, setValueFirst] = useState(true)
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
  const tabs = ['Gates', 'Ground crew', 'Flights']
  const symbols = [ConciergeBell, UsersRound, ClipboardList]
  const compare = [...roster].sort((a, b) => {
    if (a.issue && b.issue)
      return (tab === 2 && valueFirst ? b.bonus - a.bonus : 0) || a.deadline - b.deadline
    return Number(b.issue) - Number(a.issue) || Number(b.ground) - Number(a.ground) || a.eta - b.eta
  })
  const offers = tab === 2 ? compare.filter((x) => x.issue) : []
  const best = offers.reduce((max, x) => Math.max(max, x.bonus), 0)
  const cooldown = Math.max(0, (s.ground?.spareUntil ?? 0) - s.t)
  const nearby =
    roster.length > 3 && active ? [active, ...compare.filter((x) => x !== active).slice(0, 2)] : roster
  const earned = sales(s, base)
  const expanded = expandedAirport(s)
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
        {!expanded ? (
          <button className="apron-link roadmap" onClick={() => go('goal')}>
            <Trophy />
            Goals & unlocks
          </button>
        ) : (
          <>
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
          </>
        )}
        <NotificationBell hub={base} />
      </div>
      {(s.flights > 0 || expanded || tab !== 0) && (
        <div className="gate-tabs">
          {tabs.map((title, i) => {
            if (i === 2 && !expanded && tab !== 2) return null
            const Icon = symbols[i]
            return (
              <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
                <Icon size={16} />
                {title}
                {i === 1 && teams.some((_, index) => canHireGround(s, index)) && (
                  <i className="hire-dot" title="Team available to hire" aria-hidden="true" />
                )}
                {i === 2 && !cooldown && roster.some((x) => x.issue) && (
                  <i className="fuel-dot" title="Optional backup bonus" aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
      )}
      <Objective hub={base} showCrew={tab === 1 ? undefined : () => setTab(1)} crewOpen={tab === 1} />
      {tab === 1 ? (
        <GroundCrew />
      ) : tab === 2 ? (
        <div className="gate-list">
          {local.length !== all.length && (
            <label className="gate-order">
              Viewing:
              <select
                value={network ? 'all' : 'local'}
                onChange={(e) => setNetwork(e.target.value === 'all')}
              >
                <option value="local">
                  {base} · {local.length}
                </option>
                <option value="all">
                  All airports · {all.length}
                  {!cooldown && all.some((x) => x.issue) ? ' · Bonus available' : ''}
                </option>
              </select>
            </label>
          )}
          {local.length === all.length && <b>Viewing: {network ? 'All airports' : base}</b>}
          <div className="gate-order">
            <strong>
              {offers.length} bonus {offers.length === 1 ? 'opportunity' : 'opportunities'}
            </strong>
            {offers.length > 1 && (
              <select
                aria-label="Sort bonus opportunities"
                value={valueFirst ? 'bonus' : 'time'}
                onChange={(e) => setValueFirst(e.target.value === 'bonus')}
              >
                <option value="bonus">Best payout</option>
                <option value="time">Earliest deadline</option>
              </select>
            )}
          </div>
          <div className="flight-reserve">
            <Fuel size={16} />
            {cooldown ? `Backup ready in ${time(cooldown)}` : 'One backup every 45s'}
            {' · '}Staff cover by default
          </div>
          {offers.map(({ plane: x, number, deadline, bonus, ground }) => {
            const serial = x.flights
            return (
              <div className="flight-offer" key={x.id}>
                <button onClick={() => choose(x.id)}>
                  <span>
                    <b>
                      Gate A{number} · {station(x)}
                    </b>
                    <small>
                      {ground ? station(x) : outbound(x)} → {ground ? outbound(x) : station(x)} · Fuel delay
                    </small>
                    <small>Staff cover in {time(deadline)}</small>
                  </span>
                </button>
                <div>
                  <strong>
                    {bonus === best && <small>Best payout</small>} +{money(bonus)}
                  </strong>
                  <button
                    className="soft"
                    disabled={cooldown > 0}
                    aria-label={`Send backup to A${number} at ${station(x)}`}
                    onClick={() => {
                      if (dispatchGround(s, x, 'spare', serial))
                        change(`Backup sent to A${number} · ${station(x)}`)
                    }}
                  >
                    Send backup
                  </button>
                </div>
              </div>
            )
          })}
          <strong>Regular flights · {roster.length - offers.length}</strong>
          {compare
            .filter((x) => !x.issue)
            .map(({ plane: x, number, eta, ground }) => (
              <button className="flight-row" key={x.id} onClick={() => choose(x.id)}>
                <b>A{number}</b>
                <span>
                  {ground ? station(x) : outbound(x)} → {ground ? outbound(x) : station(x)}
                  <small>
                    {tag(x)} · {x.turn?.spare !== undefined ? 'Backup sent' : models[x.m].name}
                  </small>
                </span>
                <span>
                  {ground ? 'Departs' : 'Arrives'}
                  <small>{time(eta)}</small>
                </span>
              </button>
            ))}
          <div className="gate-totals">
            <b>{num(s.ground?.assisted ?? 0)} assisted</b>
            <b>{money(s.ground?.earned ?? 0)} earned</b>
            <b>{num(s.ground?.rescues ?? 0)} backups</b>
          </div>
          <button className="soft" onClick={plan}>
            Add a flight <ArrowRight size={17} />
          </button>
        </div>
      ) : p && active ? (
        <>
          {all.length > 1 && (
            <div className="gate-strip">
              {nearby.map(({ plane: x, number, ground, issue, deadline, eta }) => (
                <button key={x.id} aria-pressed={x === p} onClick={() => choose(x.id)}>
                  <b>
                    A{number} · {station(x)}
                  </b>
                  <small>
                    {issue ? <Fuel size={13} /> : ground ? <PlaneTakeoff size={13} /> : <Clock3 size={13} />}
                    {issue ? 'Fuel' : ground ? 'Departs' : 'Lands'} {time(issue ? deadline : eta)}
                  </small>
                </button>
              ))}
              {local.length !== all.length && (
                <button className="gate-scope" onClick={() => setTab(2)}>
                  {network ? 'All airports' : `${base} routes`}
                  <small>
                    Filter <ChevronDown size={13} />
                  </small>
                </button>
              )}
              {roster.length > 3 && local.length === all.length && (
                <button aria-label="All flights" onClick={() => setTab(2)}>
                  <ChevronDown size={20} />
                </button>
              )}
            </div>
          )}
          <GateTurn p={p} number={active.number} onCrew={() => setTab(1)} />
          {expanded && (
            <button className="gate-footer" onClick={() => go('terminal', { hub: base })}>
              <Warehouse size={18} />
              {base} terminal <span>{money(earned)} sales</span>
              <ArrowRight size={17} />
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
