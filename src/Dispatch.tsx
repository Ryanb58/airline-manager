import { useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronRight, PlaneTakeoff, ShieldCheck, Timer } from 'lucide-react'
import { city } from './cities'
import { reach } from './reach'
import {
  capacity,
  dispatchIdle,
  hire,
  idlePlan,
  limits,
  models,
  network,
  onDuty,
  opportunities,
  period,
  price,
  salary,
  schedule,
  tier,
  exchange,
  buyDemo,
  hangar,
  airlineYear,
} from './engine'
import { Line, Segment, Spend, money, income, num, time, tag, useUI } from './ui'
import { Aircraft } from './Aircraft'

function Piper({ size = 46 }: { size?: number }) {
  return <img className="piper" src="/piper.svg" width={size} height={size} alt="" />
}
function ManagerBanner() {
  const { s } = useUI()
  const active = onDuty(s)
  return (
    <div className="piper-header">
      <Piper size={88} />
      <div>
        <small>FLIGHT OPERATIONS</small>
        <h2>Piper</h2>
        <span>
          {active
            ? 'On duty · ' + time(s.manager!.until - s.t) + ' left'
            : s.manager
              ? 'Contract ended'
              : 'Airline manager'}
        </span>
      </div>
    </div>
  )
}

export function Manager() {
  const { s, change, go } = useUI()
  const active = onDuty(s)
  return (
    <div className="stack">
      <ManagerBanner />
      {!active ? (
        <>
          <div className="benefits">
            <div>
              <PlaneTakeoff />
              <span>
                Put idle planes to work
                <small>Match up to 10 parked planes to profitable routes in one go.</small>
              </span>
            </div>
            <div>
              <Timer />
              <span>
                Expand while you’re away
                <small>Queue up to five routes. Piper buys each plane when your airline can afford it.</small>
              </span>
            </div>
            <div>
              <ShieldCheck />
              <span>
                Protect your cash
                <small>
                  You approve the routes, aircraft and minimum balance. Cancel pending orders anytime.
                </small>
              </span>
            </div>
          </div>
          <div className="salary">
            <Line label="Annual salary">${num(salary)}</Line>
            <p>
              Paid upfront from airline cash. One airline year lasts {airlineYear / 86400} real days,
              including time offline. No automatic renewal.
            </p>
          </div>
          {s.manager && <p>Existing flights keep running. Renewing won’t restart old orders.</p>}
          <Spend
            title={s.manager ? 'Renew contract' : 'Hire Piper'}
            cost={salary}
            doIt={() => {
              if (hire(s)) change('Piper is on duty!', true)
            }}
          />
          <button className="plain" onClick={() => go('routes')}>
            See free route suggestions →
          </button>
        </>
      ) : (
        <>
          {s.order ? <ActiveOrder /> : <OrderForm />}
          {s.dispatch && s.dispatch.opened > 0 && (
            <p>
              Purchase history · {s.dispatch.opened} routes opened for {money(s.dispatch.spent)}. Latest:{' '}
              {s.dispatch.last}.
            </p>
          )}
          <small>
            At expiry, pending orders stop and flights continue. Renew manually for {money(salary)}.
          </small>
        </>
      )}
    </div>
  )
}
function ActiveOrder() {
  const { s, change } = useUI(),
    { a, m, stops, reserve } = s.order!
  const gap = price(s, m) + reserve - s.cash
  return (
    <>
      <div>
        <h3>
          {stops.length} {models[m].name} queued
        </h3>
        <p>
          {gap > 0
            ? `Saving ${money(gap)} more for ${a}–${stops[0]}.`
            : `Next check in ${time(60 - (s.t % 60))}.`}{' '}
          One purchase per minute, even offline.
        </p>
      </div>
      <div className="dispatch-list">
        {stops.map((b) => (
          <Line key={b} label={`${a} → ${b} · ${city[b].name}`}>
            {money(price(s, m))}
          </Line>
        ))}
      </div>
      <Line label="Maximum remaining spend">{money(stops.length * models[m].price)}</Line>
      <Line label="Cash reserve">{money(reserve)}</Line>
      <p>If a route or hangar slot becomes unavailable, the order stops without any further purchases.</p>
      <button
        className="soft"
        onClick={() => {
          delete s.order
          change('Remaining purchases canceled')
        }}
      >
        Cancel remaining order
      </button>
    </>
  )
}
function OrderForm() {
  const { s, go, change, notify } = useUI(),
    net = network(s),
    level = tier(s),
    idle = s.planes.filter((p) => !p.a).length
  const [a, origin] = useState(
      () => s.visited.find((c) => (net.use[c] || 0) < capacity(s, c)) || s.visited[0],
    ),
    [m, model] = useState(() =>
      Math.max(
        0,
        models.findLastIndex((_, i) => i <= level && price(s, i) <= s.cash),
      ),
    ),
    [mode, select] = useState(idle ? 0 : 1),
    [count, quantity] = useState(1),
    [filter, setFilter] = useState(0),
    [floor, setFloor] = useState(0)
  const options = useMemo(
    () =>
      mode
        ? opportunities(s, m, a).filter((x) => x.net > 0 && (!filter || !s.visited.includes(x.b)))
        : idlePlan(s, a, !!filter),
    [mode, a, m, level, filter, s, period(s), reach(s)],
  )
  const slots = limits[level] - s.planes.length,
    space = capacity(s, a) - (net.use[a] || 0)
  const max = mode ? Math.min(slots, space, options.length, 5) : options.length
  const n = mode ? Math.min(max, count) : max,
    rows = options.slice(0, n),
    unit = models[m].price,
    reserve = unit * floor
  return (
    <>
      {s.dispatch?.stopped && (
        <p className="hint">
          Last order stopped. A route, gate or aircraft slot was unavailable. Only delivered aircraft were
          charged.
        </p>
      )}
      {idle > 0 && <Segment active={mode} choose={select} items={['Assign idle · ' + idle, 'Buy & fly']} />}
      <div className="row equal">
        <label>
          Base
          <select value={a} onChange={(e) => origin(e.target.value)}>
            {s.visited.map((c) => (
              <option key={c} value={c}>
                {c} · {city[c].name}
              </option>
            ))}
          </select>
        </label>
        {!!mode && (
          <label>
            New aircraft
            <select value={m} onChange={(e) => model(+e.target.value)}>
              {models.slice(0, level + 1).map((M, i) => (
                <option key={i} value={i}>
                  {M.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <Segment active={filter} choose={setFilter} items={['Best profit', 'New cities only']} />
      {max > 0 ? (
        <>
          {!!mode && (
            <div className="row equal">
              <label>
                Routes
                <select value={n} onChange={(e) => quantity(+e.target.value)}>
                  {Array.from({ length: max }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Keep in cash
                <select value={floor} onChange={(e) => setFloor(+e.target.value)}>
                  {[0, 1, 2, 3].map((k) => (
                    <option key={k} value={k}>
                      {money(k * unit)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="dispatch-list">
            {rows.map((x) => (
              <Line
                key={x.b}
                label={
                  <>
                    {a} → {x.b}{' '}
                    <small>
                      {city[x.b].name}
                      {'id' in x ? ' · ' + tag(s.planes.find((p) => p.id === x.id)!) : ''}
                    </small>
                  </>
                }
              >
                {income(x.rate)}/min
              </Line>
            ))}
          </div>
          {mode ? (
            <>
              <p>
                Piper buys one plane per minute as funds allow, even offline. Up to {money(unit)} each.
                {reserve > 0 ? ` Keeps ${money(reserve)} in reserve.` : ' No cash reserve.'}
              </p>
              <button
                className="btn"
                onClick={() => {
                  if (
                    schedule(
                      s,
                      a,
                      m,
                      rows.map((x) => x.b),
                      reserve,
                    )
                  )
                    change('Order authorized', true)
                  else notify('Order unavailable · Check your fleet')
                }}
              >
                Authorize up to {money(n * unit)}
              </button>
            </>
          ) : (
            <button
              className="btn"
              onClick={() => {
                const num = dispatchIdle(s, a, !!filter)
                if (num) {
                  change(`${num} aircraft assigned`, true)
                  go('routes')
                }
              }}
            >
              Assign {n} idle · No cost
            </button>
          )}
        </>
      ) : (
        <div className="hint">
          {mode && slots <= 0
            ? 'Your hangar is full. Grow your license or retire an aircraft.'
            : space <= 0
              ? `No free gates at ${a}. Expand the hub or choose a different base.`
              : 'No profitable matches here. Try another base or change the filter.'}
          <button className="plain" onClick={() => go(mode && slots <= 0 ? 'fleet' : 'airport', { code: a })}>
            {mode && slots <= 0 ? 'Manage fleet' : `View ${a}`}
          </button>
        </div>
      )}
    </>
  )
}

export function Suggestions() {
  const { s, go } = useUI(),
    level = tier(s),
    parked = s.planes.find((p) => !p.a),
    net = network(s)
  const m =
    parked?.m ??
    Math.max(
      0,
      models.findLastIndex((_, i) => i <= level && price(s, i) <= s.cash),
    )
  const ready = parked || hangar(s)
  const [base, select] = useState(
    () => s.visited.find((c) => (net.use[c] || 0) < capacity(s, c)) || s.visited[0],
  )
  const picks = useMemo(
    () =>
      opportunities(s, m, base, parked)
        .filter((q) => q.net > 0)
        .slice(0, 3),
    [s, m, base, parked, s.planes.length, period(s), reach(s)],
  )
  return (
    <div className="picks">
      <button className="piper-link" onClick={() => go('manager')}>
        <Piper />
        <span>
          Airline manager
          <small>
            {s.order
              ? `${s.order.stops.length} purchases pending`
              : onDuty(s)
                ? 'Piper is on duty · Manage orders'
                : 'Meet Piper · Automate growth'}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      <div className="row between">
        <div>
          <h3>Suggested routes</h3>
          <small>{parked ? `${tag(parked)} · Idle` : `${models[m].name} · ${money(price(s, m))}`}</small>
        </div>
        <select aria-label="Suggestions from" value={base} onChange={(e) => select(e.target.value)}>
          {s.visited.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {!ready ? (
        <p>Hangar full. Reassign a plane or unlock more space.</p>
      ) : !picks.length ? (
        <p>No compatible routes here. Try a different origin.</p>
      ) : (
        picks.map((q) => (
          <button
            className="pick"
            key={q.b}
            onClick={() => go('plan', { m, id: parked?.id, code: base, b: q.b })}
          >
            <span className="grow">
              {base} <ArrowRight size={15} /> {q.b}
              <small>
                {city[q.b].name} · {num(q.km)} km
              </small>
            </span>
            <span className="right">
              <b className="green">{income(q.rate)}/min</b>
              <small>{parked ? 'Assign idle' : 'Review'}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))
      )}
    </div>
  )
}
export function Exchange() {
  const { s, go, change, notify } = useUI(),
    { day, m, paid, available } = exchange(s)
  if (!available)
    return (
      <small className="exchange-note">
        <CheckCircle2 size={17} />
        {s.flights
          ? 'Demo claimed · New offer next airline day'
          : 'Finish your first flight to unlock the daily offer.'}
      </small>
    )
  const M = models[m]
  return (
    <div className="exchange">
      <div className="row between">
        <strong>Daily hangar find</strong>
        <b>25% off list</b>
      </div>
      <div className="row">
        <div className="art">
          <Aircraft model={m} color={s.color} />
        </div>
        <div>
          <h3>{M.name}</h3>
          <small>
            {M.seats ? `${M.seats} seats` : `${M.cargo} t`} · {num(M.range)} km
          </small>
          <span>
            <s>{money(M.price)}</s> {money(paid)}
          </span>
        </div>
      </div>
      <p>Factory demo · Full performance, one per airline day.</p>
      <Spend
        title="Buy demo"
        cost={paid}
        blocked={!hangar(s) ? 'Hangar full' : ''}
        doIt={() => {
          const p = buyDemo(s, m, day)
          if (p) {
            change('Demo delivered!', true)
            go('delivery', { id: p.id })
          } else notify('Offer unavailable')
        }}
      />
    </div>
  )
}
