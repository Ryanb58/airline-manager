import { useMemo, useState } from 'react'
import { ArrowLeftRight, ArrowRight, ChevronRight, Luggage, RadioTower, Timer } from 'lucide-react'
import { city } from './cities'
import { models, period, tier } from './engine'
import { level } from './port'
import {
  connecting,
  connectionIncome,
  linkBoard,
  onward,
  policy,
  specialize,
  strategies,
  transfers,
  type Strategy,
} from './links'
import { useUI, income, money, num, short, time } from './ui'
import './links.css'

// Miniature cutaway printed on a transfer coupon.
function Interchange() {
  return (
    <svg className="lx-scene" viewBox="0 0 340 86" aria-hidden="true">
      <circle cx="241" cy="35" r="24" fill="#ffce55" />
      <path
        fill="#fff"
        opacity=".84"
        d="M14 24q1-9 13-8 6-14 17 0 9-2 11 8z M275 19q2-7 10-6 7-13 15-1 9 0 11 7zM192 46q2-9 12-8 5-9 15 1 8-1 10 7z"
      />
      <path d="M0 62l47-17 32 10 42-13 62 14 28-7 60 11 31-20 38 14v32H0" fill="#9bd0e9" />
      <path d="M0 70l35-11 33 4 36-11 47 12 29-1 52 6 76-12 32 6v23H0" fill="#63b4c3" />
      <path d="M0 76H340V86H0" fill="#20889c" />
      <path d="M0 81H340" fill="none" stroke="#bbf6ef" strokeWidth="1.6" strokeDasharray="10 7" />
      <path
        className="lx-track"
        d="M23 54Q71 1 126 43M214 51Q251 13 318 43"
        stroke="#3486bf"
        strokeWidth="2"
        strokeDasharray="4 5"
        fill="none"
      />
      <g fill="#fff" stroke="#21486b" strokeWidth="1.7" strokeLinejoin="round">
        {[0, 1].map((i) => (
          <g
            key={i}
            transform={
              i ? 'translate(237 32) rotate(-22) scale(1.12)' : 'translate(71 24) rotate(17) scale(.9)'
            }
          >
            <path fill="#248aff" d="M4 3l-8-12h6L18 3" />
            <path d="M-16 0l-6-9h7l8 8h24q8 2 8 6-1 3-10 3h-25q-9-1-11-8Z" />
            <path fill="#ff7053" d="M-17 0l-5-9h7l8 8" />
            <path fill="#3587fd" d="M14 5L-4 16h-7L0 5z" />
            <path d="M-8 3h17" strokeDasharray="2 2" />
            <path d="M16 2h6" />
          </g>
        ))}
      </g>
      <g stroke="#204d78" strokeLinejoin="round" strokeWidth="2">
        <path d="M170 12V31" />
        <circle cx="170" cy="12" r="3" fill="#ff654a" />
        <path d="M161 76l3-41h12l3 41" fill="#fff8de" />
        <path d="M153 26h34l-5 13h-24z" fill="#3a96c5" />
        <path d="M164 26v13m12-13v13m-18 3h24" />
        <rect x="150" y="22" width="40" height="5" rx="2.5" fill="#ff7453" />
        <path d="M112 76V57h116v19" fill="#fff8de" />
        <path d="M106 57l10-7h108l10 7z" fill="#ff7453" />
        <path d="M117 64h106M117 71h106" strokeWidth="4" strokeDasharray="7 3" />
        <path d="M151 76v-13h38v13" fill="#62c2d5" />
        <path d="M157 63v13m13-13v13m13-13v13" />
      </g>
      <g className="lx-cart" stroke="#21486b" strokeWidth="1.5">
        <rect x="72" y="70" width="21" height="6" rx="2" fill="white" />
        <path d="M77 70v-6h8v6" fill="#ffcb41" />
        <circle cx="76" cy="76" r="2" />
        <circle cx="89" cy="76" r="2" />
      </g>
    </svg>
  )
}
const guidance: Record<Strategy, string> = {
  Auto: 'Serve high demand with short detours first.',
  Feeders: 'Give propeller aircraft first pick of onward seats.',
  Express: 'Reserve seats for the shortest trips first.',
}
export function LinkPanel() {
  const { s, v, go, change } = useUI()
  const [chosen, setHub] = useState(v.code && s.hubs[v.code] ? v.code : '')
  const [tryMode, preview] = useState<Strategy>()
  const [pick, inspect] = useState('')
  const unlocked = tier(s) >= 2,
    ops = !!level(s, 'ops')
  const active = policy(s, chosen)
  const hubs = useMemo(() => linkBoard(s), [s, s.planes.length, period(s), active, s.auto, ops])
  const local = hubs.find((x) => x.pairs.some((p) => p.a.code === v.code || p.b.code === v.code))
  const h = chosen || local?.h || hubs[0]?.h || 'SFO'
  const base = hubs.find((x) => x.h === h),
    mode = tryMode ?? policy(s, h)
  const hub = useMemo(
    () => (tryMode && tryMode !== base?.mode ? linkBoard(s, h, tryMode).find((x) => x.h === h) : base),
    [s, h, tryMode, base],
  )
  const list = hub?.pairs ?? [],
    pair = list.find((p) => p.a.code + p.b.code === pick) ?? list[0]
  const wait = unlocked ? connecting(s, h) : 0,
    next = wait ? onward(s, h)[0] : undefined
  const choices = [
    ...hubs.map((x) => x.h),
    ...Object.keys(s.hubs).filter((c) => !hubs.some((x) => x.h === c)),
  ]
  const dirty = tryMode !== undefined && mode !== policy(s, h)
  const move = (code: string) => {
    setHub(code)
    preview(undefined)
    inspect('')
  }
  return (
    <div className="stack lx">
      <div className="lx-title">
        <label>
          Transfer hub
          <select value={h} onChange={(e) => move(e.target.value)}>
            {choices.map((c) => (
              <option value={c} key={c}>
                {c} · {city[c].name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <b>{hub?.count ?? 0}</b> routes
        </div>
      </div>
      <div className="lx-ticket">
        <Interchange />
        {pair ? (
          <>
            <div className="lx-legs">
              {[pair.a, pair.b].map((leg) => (
                <button key={leg.p.id} onClick={() => go('plane', { id: leg.p.id })}>
                  <strong>{leg.code}</strong>
                  <small>{models[leg.p.m].name}</small>
                </button>
              ))}
              <span>
                <strong>{h}</strong>
                <small>≥{hub!.delay}s walk</small>
              </span>
              <ArrowLeftRight size={17} />
              <ArrowLeftRight size={17} />
            </div>
            <div className="lx-cut">
              <span>
                {pair.n} seats each way · {time(pair.cycle)} cycle
              </span>
              <b>{income(Math.round(pair.rate))}/min</b>
            </div>
          </>
        ) : (
          <div className="lx-start">
            <h3>{hub?.count && hub.count >= 2 ? 'No efficient pairing' : 'Give travelers a second leg'}</h3>
            <p>
              {(hub?.count ?? 0) < 2
                ? `Fly two passenger routes out of ${h}. A short hop and a long flight make a great pair.`
                : 'Try a destination on the other side of this hub. Extreme detours and trips already faster via another hub won’t pair.'}
            </p>
          </div>
        )}
      </div>
      {!unlocked && (
        <div className="lx-note">
          <h3>Auto-connect at National</h3>
          <p>Preview only. Once you earn your license, passengers can buy one ticket across two planes.</p>
        </div>
      )}
      {!!pair && (
        <>
          <div className="lx-row">
            <h3>{dirty || !unlocked ? 'Preview' : 'Through trips'}</h3>
            <span>
              {list.length} pairs · {income(Math.round(hub!.rate))}/min
            </span>
          </div>
          {list.length > 1 && (
            <label className="lx-choose">
              Inspect a route
              <select value={pair.a.code + pair.b.code} onChange={(e) => inspect(e.target.value)}>
                {list.map((p) => (
                  <option key={p.a.code + p.b.code} value={p.a.code + p.b.code}>
                    {p.a.code} ↔ {p.b.code} · {income(Math.round(p.rate))}/min
                  </option>
                ))}
              </select>
            </label>
          )}
          <small>
            Each way:{' '}
            {pair.a.extra + pair.b.extra > 0 ? `${pair.a.extra + pair.b.extra} empty seats filled · ` : ''}
            {pair.n * 2 - pair.a.extra - pair.b.extra} ticket upgrades.{' '}
            {pair.groups > 1
              ? `${pair.groups} feeder flights meet each longer flight.`
              : pair.direct
                ? 'A nonstop competes for these travelers.'
                : `Demand: ${pair.demand} travelers.`}
          </small>
        </>
      )}
      {unlocked && (
        <>
          {!dirty && (
            <button
              className="lx-now"
              onClick={() => (next ? go('plane', { id: next.p.id }) : go('airport', { code: h }))}
            >
              <Luggage size={21} />
              <span>
                {num(wait)} waiting at {h}
                <small>
                  {next
                    ? `${next.n} to ${next.code} · departs in ${time(next.wait)}`
                    : 'No line at the transfer gates'}
                </small>
              </span>
              <ChevronRight size={17} />
            </button>
          )}
          {ops && hub && hub.count >= 2 ? (
            <div className="lx-policy">
              <h3>Seat priority · {h}</h3>
              <div className="lx-modes">
                {strategies.map((f) => (
                  <button
                    key={f}
                    aria-pressed={mode === f}
                    onClick={() => {
                      setHub(h)
                      preview(f)
                      inspect('')
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <p>{guidance[mode]}</p>
              {dirty ? (
                <>
                  <div className="lx-row">
                    <span>Change per minute</span>
                    <b>
                      {income(Math.round(hub.rate) - Math.round(base?.rate ?? 0))} ·{' '}
                      {hub.pax >= (base?.pax ?? 0) ? '+' : ''}
                      {num(Math.round(hub.pax) - Math.round(base?.pax ?? 0))} guests
                    </b>
                  </div>
                  <button
                    className="btn"
                    onClick={() => {
                      if (specialize(s, h, mode)) change(`${h} · ${mode} priority`)
                      preview(undefined)
                    }}
                  >
                    Apply {mode} at {h}
                  </button>
                </>
              ) : (
                <small>Active · {num(hub.pax)} connections/min forecast</small>
              )}
            </div>
          ) : (
            !ops && (
              <button className="lx-now lx-ops" onClick={() => go('build', { code: 'ops' })}>
                <RadioTower size={20} />
                <span>
                  Set seat priorities<small>Build Operations for more strategies.</small>
                </span>
                <ChevronRight size={17} />
              </button>
            )
          )}
          <div className="lx-ledger">
            <span>
              <strong>{short(transfers(s))}</strong>Trips finished
            </span>
            <span>
              <strong>{money(connectionIncome(s))}</strong>Extra fares
            </span>
            <span>
              <strong>{short(s.links?.extra ?? 0)}</strong>Seats filled
            </span>
          </div>
          <small className="center">All hubs · lifetime</small>
        </>
      )}
      <button className={pair ? 'soft' : 'btn'} onClick={() => go('plan', { code: h })}>
        Add a route from {h}
        <ArrowRight size={17} />
      </button>
      <details>
        <summary>How do connections pay?</summary>
        <p>
          One stop only. We match flights both ways, allowing time to change planes. The fastest hub gets the
          market. Detours and competing nonstops shrink demand.
        </p>
        <p>
          Each hub can reserve 40% of a flight. Through guests fill empty seats or replace local guests. Every
          completed leg pays a 24% premium (38% on propeller aircraft). Only a newly filled seat adds another
          base fare.
        </p>
        <p>
          Forecasts assume steady service at today’s fares. Change priorities freely: outstanding reservations
          keep their seats. Retiring or rerouting the onward plane cancels that leg.
        </p>
        <button className="plain" onClick={() => go('build', { code: 'intl', hub: h })}>
          <Timer size={16} /> {h}: −2s and +9% per Intl. terminal level
        </button>
      </details>
    </div>
  )
}
