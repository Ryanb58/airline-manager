import { useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Clock3, Plane, Trophy } from 'lucide-react'
import { city } from './cities'
import { models, stats, tier, windowSec, isProp } from './engine'
import { Bar, money, num, short, time, useUI } from './ui'
import { Aircraft } from './Aircraft'
import {
  acquire,
  acquired,
  carriers,
  challengeRoute,
  editions,
  festival,
  lend,
  partner,
  proposals,
  race,
  scoring,
  wins,
} from './festivals'
import { Badge, Seal, Skyline } from './FestivalArt'
import './festivals.css'

function Meter({ current, target, unit }: { current: number; target: number; unit: string }) {
  return (
    <div className="fe-meter">
      <div className="row between">
        <b>
          {short(current)} / {short(target)}
        </b>
        <span>{unit}</span>
      </div>
      <Bar n={current} max={target} />
    </div>
  )
}
function Paint({ color, name, ready }: { color: string; name: string; ready: boolean }) {
  const { go } = useUI()
  return (
    <button className="fe-paint row" disabled={!ready} onClick={() => go('identity')}>
      <span className="art">
        <Aircraft color={color} model={3} />
      </span>
      <span className="grow">
        <small>{ready ? 'In your paint shop' : 'Exclusive paint'}</small>
        {name}
      </span>
      {ready && <ChevronRight size={18} />}
    </button>
  )
}
function Collection() {
  const { s } = useUI(),
    w = s.world!,
    [pick, set] = useState(w.live.kind)
  const e = editions[pick]
  return (
    <div className="stack">
      <div className="fe-album">
        {editions.map((event, i) => (
          <button
            key={event.title}
            onClick={() => set(i)}
            className={w.prints[i] ? '' : 'fe-faded'}
            aria-pressed={i === pick}
            aria-label={`${event.title} · ${w.prints[i]} wins`}
          >
            <Seal kind={i} />
            {w.prints[i] > 0 && <b>{w.prints[i]}</b>}
          </button>
        ))}
      </div>
      <div>
        <h3>{e.title}</h3>
        <p>{e.pitch}</p>
      </div>
      <Paint color={e.color} name={e.paint} ready={!!w.prints[pick]} />
      <small>
        {w.prints.filter(Boolean).length} of {editions.length} seals · {money(w.bonus)} paid
      </small>
    </div>
  )
}
export function Festivals() {
  const { s, go, change, notify } = useUI(),
    e = festival(s),
    w = s.world
  const [check, setCheck] = useState(-1)
  if (!e || !w)
    return (
      <div className="stack">
        <div className="fe-poster">
          <Skyline />
          <strong>World tour</strong>
          <Seal kind={0} />
        </div>
        <p>
          Earn National and connect three cities with at least two aircraft to start collecting event seals
          and special paints.
        </p>
        <button className="btn" onClick={() => go('plan')}>
          Plan a route
        </button>
      </div>
    )
  const { plan, loan } = proposals(s),
    { last } = w
  const serving = s.planes.filter(
    (p) =>
      (p.a === e.code || p.b === e.code) &&
      stats(s, p).net > 0 &&
      (e.kind !== 5 || isProp(p.m)) &&
      (models[p.m].seats || [1, 3, 7].includes(e.kind)),
  )
  const borrowed = e.loan && s.planes.find((p) => p.id === e.loan!.id && p.start === e.loan!.start)
  return (
    <div className="stack fe" key={e.slot}>
      <button
        className="fe-poster"
        onClick={() => go('airport', { code: e.code })}
        style={{ background: `linear-gradient(120deg,#101f48 12%,#273572 55%,${e.color})` }}
      >
        <Skyline />
        <span>
          <b>
            {e.code} · {city[e.code].name} <ChevronRight size={14} />
          </b>
          <strong>{e.title}</strong>
          <span className="fe-clock">
            <Clock3 size={14} /> {time(e.ends - s.t)} left
          </span>
        </span>
        <Seal kind={e.kind} />
      </button>
      <div>
        <h3>{e.goal}</h3>
        <p>{e.pitch}</p>
      </div>
      <div className={e.won ? 'fe-met' : ''}>
        <Meter current={e.done} target={e.target} unit={e.unit} />
        {!!e.target2 && <Meter current={e.extra} target={e.target2} unit={e.unit2} />}
        {!!e.from.length && <small>From {e.from.join(' · ')}</small>}
      </div>
      <section className="fe-prize">
        <div>
          {e.won ? <Check size={17} /> : <Trophy size={16} />} {e.won ? 'Won! ' : ''}
          {money(e.reward)} {e.won ? 'due at close' : 'prize at close'}
        </div>
        <Paint color={e.color} name={e.paint} ready={!!w.prints[e.kind]} />
      </section>
      <div>
        <b className="fe-boost">{e.boost}</b>
        <p>
          {serving.length
            ? `${serving.length} eligible ${serving.length === 1 ? 'route' : 'routes'} working automatically.`
            : 'Fly here to take part.'}{' '}
          Both directions get the boost.
        </p>
      </div>
      {plan && (
        <button
          className={e.won ? 'soft' : 'btn'}
          onClick={() => go('plan', { m: plan.m, id: plan.id, code: plan.code, b: plan.b })}
        >
          Plan {plan.code}–{plan.b} <ArrowRight size={19} />
        </button>
      )}
      {!plan && (
        <button className="soft" onClick={() => go('airport', { code: e.code })}>
          Check {e.code} routes & gates
        </button>
      )}
      {e.loan ? (
        <small>
          {borrowed
            ? `${borrowed.name} on loan · returns to ${e.loan.a}–${e.loan.b} if clear at close.`
            : 'Loan ended by a fleet change.'}
        </small>
      ) : (
        loan &&
        !e.won &&
        (check !== e.slot ? (
          <button className="soft" onClick={() => setCheck(e.slot)}>
            Lend a plane for this event
          </button>
        ) : (
          <section className="fe-offer">
            <h3>
              {loan.p.name} · {models[loan.m].name}
            </h3>
            <p>
              Leave {loan.p.a}–{loan.p.b} now to fly {loan.code}–{loan.b} for {money(loan.q.net)} per leg.
              Your plane returns automatically at close unless the old route is blocked or unprofitable. One
              loan per event.
            </p>
            <button
              className="btn"
              onClick={() =>
                lend(s, e.slot, loan.p.id, loan.code)
                  ? change('On loan to ' + e.code, true)
                  : notify('Route changed · check again')
              }
            >
              Lend to {e.code}
            </button>
            <button className="plain" onClick={() => setCheck(-1)}>
              Keep current route
            </button>
          </section>
        ))
      )}
      {!!serving.length && (
        <details>
          <summary>
            Flying to {e.code} · {serving.length}
          </summary>
          {serving.map((p) => (
            <button className="menu" key={p.id} onClick={() => go('plane', { id: p.id })}>
              <span className="grow">
                {p.a}–{p.b}
                <small>{p.name}</small>
              </span>
              {stats(s, p).pax} pax · {stats(s, p).tons} t <ChevronRight size={16} />
            </button>
          ))}
        </details>
      )}
      <details>
        <summary>
          Festival album · {num(wins(s))} {wins(s) === 1 ? 'win' : 'wins'}
        </summary>
        <Collection />
      </details>
      {last && (
        <small>
          Last stop · {last.code} {editions[last.kind].title}
          {last.won ? ` · ${money(last.paid)} paid` : ''}
          {last.returned === undefined
            ? ''
            : last.returned
              ? ' · Loan returned'
              : ' · Old route unavailable; loan stayed on the event route'}
        </small>
      )}
      <small>
        Next: {editions[(e.kind + 1) % editions.length].title}. Events rotate every 4 hours, even offline.
        Skipping costs nothing.
      </small>
    </div>
  )
}

function Treaty({ i }: { i: number }) {
  const { s, change } = useUI(),
    w = s.world!,
    r = carriers[i],
    allied = w.ally === i,
    owned = w.bought[i] >= 0,
    ready = tier(s) >= 6,
    count = w.cups[i]
  const [confirm, set] = useState(false)
  const canSign = ready && !!count && w.signed !== w.live.slot
  return (
    <section className="fe-offer">
      <h3>{owned ? 'Subsidiary' : allied ? 'Active alliance' : 'Alliance offer'}</h3>
      <p>
        {owned ? 'Permanent · twice this perk: ' : ''}
        {r.perk}.
      </p>
      {owned ? (
        <p>
          Plus 12% of this team’s net earnings. {money(race(s, i).dividend)} due at close. Teams keep racing
          under their own flags.
        </p>
      ) : !ready ? (
        <p>At Global, beat a team once to sign a free alliance. Acquire allies after three wins.</p>
      ) : allied ? (
        <>
          <p>
            Acquire for {money(r.price)} to double this perk forever, open your alliance slot and collect 12%
            of future team profits.
          </p>
          {count < 3 ? (
            <small>
              Earn {3 - count} more {count === 2 ? 'win' : 'wins'} to acquire.
            </small>
          ) : (
            <button
              className="btn"
              disabled={s.cash < r.price}
              onClick={() => {
                if (!confirm) set(true)
                else if (acquire(s, i)) change(r.name + ' acquired!', true)
              }}
            >
              {s.cash < r.price
                ? `Need ${money(r.price - s.cash)} more`
                : confirm
                  ? `Confirm · ${money(r.price)}`
                  : 'Acquire ' + r.name}
            </button>
          )}
          {confirm && (
            <button className="plain" onClick={() => set(false)}>
              Keep alliance
            </button>
          )}
        </>
      ) : !count ? (
        <p>Win once to team up. Acquire an ally after three wins.</p>
      ) : (
        <>
          <p>
            One free alliance at a time. {w.ally >= 0 ? `Replaces ${carriers[w.ally].name}. ` : ''}Switch once
            per round.
          </p>
          <button
            className="btn"
            disabled={!canSign}
            onClick={() => partner(s, i) && change('Allied with ' + r.name, true)}
          >
            {canSign ? 'Sign alliance' : 'Available next round'}
          </button>
        </>
      )}
    </section>
  )
}
export function Rivals() {
  const { s, go, v } = useUI(),
    w = s.world,
    [i, choose] = useState(v.id && carriers[v.id] ? v.id : 0),
    r = carriers[i]
  const route = useMemo(
    () => (tier(s) >= 4 && w ? challengeRoute(s, i) : undefined),
    [s, i, w?.live, s.planes.length, s.visited.length, tier(s)],
  )
  if (tier(s) < 4 || !w)
    return (
      <div className="stack">
        <div className="row">
          {carriers.map((c, j) => (
            <Badge key={c.name} i={j} />
          ))}
        </div>
        <p>
          At Continental, compete with four specialist teams. Connect three cities with at least two aircraft
          to enter.
        </p>
        <button className="soft" onClick={() => go('goal')}>
          View licenses
        </button>
      </div>
    )
  const team = race(s, i),
    { t, ours, theirs, target, share } = team
  let projected = ours,
    working = 0
  for (const p of s.planes) {
    if (!p.a) continue
    const q = stats(s, p),
      points = scoring(i, p.a, p.b, q)
    if (q.net <= 0 || !points) continue
    working++
    projected += points * Math.floor((windowSec - t + p.sec) / q.duration)
  }
  return (
    <div className="stack fe">
      <div className="fe-picker">
        {carriers.map((c, j) => (
          <button key={c.name} onClick={() => choose(j)} aria-pressed={i === j} aria-label={c.name}>
            <Badge i={j} />
            {c.name.split(' ')[0]}
            <small>
              {w.cups[j]} {w.cups[j] === 1 ? 'win' : 'wins'}
            </small>
          </button>
        ))}
      </div>
      <div className="fe-team" style={{ background: `linear-gradient(120deg,#102549,${r.color})` }}>
        <div>
          <b>{r.league}</b>
          <strong>{r.name}</strong>
          <span>
            {models[r.m].name} · {r.tag}
          </span>
        </div>
        <div className="art">
          <Aircraft model={r.m} color={r.color} />
        </div>
      </div>
      <div>
        <div className="row between">
          <h3>{ours + theirs ? `${share}% yours` : 'Round open'}</h3>
          <span className="fe-clock">
            <Clock3 size={15} />
            {time(windowSec - t)} left
          </span>
        </div>
        <div className="fe-split" style={{ background: ours + theirs ? r.color : undefined }}>
          <i style={{ width: share + '%' }} />
        </div>
        <div className="row between fine">
          <span>You · {short(ours)}</span>
          <span>
            {r.name} · {short(theirs)}
          </span>
        </div>
      </div>
      <div>
        <h3>{ours >= target ? 'Win secured at close' : `Win at ${num(target)} ${r.unit}`}</h3>
        <p>{r.rule}</p>
        <b className="fe-forecast">
          {working} qualifying {working === 1 ? 'route' : 'routes'} · {short(projected)} projected
        </b>
        <p>{r.tip}</p>
      </div>
      <details>
        <summary>Watch {r.name} · 3 aircraft</summary>
        <div className="stack">
          {team.flights.map(({ a, b, q }) => {
            const legs = Math.floor(t / q.duration),
              sec = t % q.duration,
              back = legs % 2
            return (
              <div key={a + b}>
                <div className="row">
                  <b>{back ? b : a}</b>
                  <div className="track">
                    <i style={{ width: Math.min(sec / q.air, 1) * 100 + '%', background: r.color }}>
                      <Plane size={17} style={{ color: r.color }} fill="currentColor" />
                    </i>
                  </div>
                  <b>{back ? a : b}</b>
                </div>
                <small>
                  {legs} legs · {q.pax ? `${q.pax} pax` : `${q.tons} t`} per leg ·{' '}
                  {sec >= q.air ? 'At gate' : time(q.air - sec) + ' to land'}
                </small>
              </div>
            )
          })}
          <small>
            Each team flies three scheduled services for 4 hours. Win by beating its final total. All your
            qualifying flights count, online or away.
          </small>
        </div>
      </details>
      <button className="soft" onClick={() => go('plan', route ?? { m: Math.min(tier(s), r.m) })}>
        {route ? `Plan ${route.code}–${route.b}` : 'Open route planner'} <ArrowRight size={18} />
      </button>
      <Treaty i={i} key={i} />
      <Paint color={r.color} ready={!!w.cups[i]} name={r.name} />
      {tier(s) >= 6 && (
        <small>
          Group · {acquired(s)} of 4 owned · {money(w.dividends)} in dividends.{' '}
          {acquired(s) === 4 ? 'United Skies gold unlocked!' : 'Acquire all four for United Skies gold.'}
        </small>
      )}
      <small>
        Optional 4-hour races. A win earns team paint at close. Local gate contests run separately.
      </small>
    </div>
  )
}
