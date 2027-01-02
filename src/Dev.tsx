import { useState } from 'react'
import {
  advance, buy, events, fares, founderStart, limits, models, period, preset,
  ranks, stats, tier, windowSec, type Game,
} from './engine'

const usd = (n: number) => n.toLocaleString('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
})
const wrap = { flexWrap: 'wrap' } as const
const field = { minWidth: 0, flex: 1 }

function diagnostics(s: Game, speed: number) {
  const report = {
    timestamp: new Date().toISOString(), speed, rank: ranks[tier(s)],
    market: events[period(s)], game: s,
    routes: s.planes.filter(p => p.a).map(p => ({ id: p.id, ...stats(s, p) })),
  }
  const a = document.createElement('a')
  a.download = `airline-manager-diagnostics-${Date.now()}.json`
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

export function Dev({ s, speed, setSpeed, replace, changed }: {
  s: Game, speed: number, setSpeed: (n: number) => void,
  replace: (s: Game) => void, changed: (msg: string) => void,
}) {
  const [amount, setAmount] = useState('1000000')
  const [model, setModel] = useState(0)
  const [event, setEvent] = useState(period(s))
  const [route, setRoute] = useState(0)
  const active = s.planes.filter(p => p.a)
  const plane = active.find(p => p.id === route) ?? active[0]
  const q = plane && stats(s, plane)
  const full = s.planes.length >= limits.at(-1)!
  const cash = Number(amount)

  function spawn() {
    // Keep the engine's aircraft defaults without charging or changing rank.
    const draft = { ...s, unlock: true, cash: models[model].price, planes: [...s.planes] }
    const p = buy(draft, model)
    if (!p) return
    p.paid = 0
    s.planes.push(p)
    s.next = draft.next
    changed(`${models[model].name} added to hangar`)
  }

  function trigger() {
    // Switch market windows without crediting flights for the skipped time.
    const delta = (event - period(s) + events.length) % events.length || events.length
    s.t = (Math.floor(s.t / windowSec) + delta) * windowSec
    if (s.order && (s.manager?.until ?? 0) <= s.t) delete s.order
    changed(events[event].join(' · '))
  }

  return <div className="stack" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
    <strong>Simulation · {Math.floor(s.t / 3600).toLocaleString()} h</strong>
    <div className="row" style={wrap}>
      {[0, 1, 10, 100].map(n => <button key={n} aria-pressed={speed === n}
        className={speed === n ? 'btn' : 'btn soft'} onClick={() => setSpeed(n)}>
        {n ? `${n}x` : 'Pause'}
      </button>)}
    </div>
    <div className="row" style={wrap}>
      {([['hour', 1], ['day', 24], ['week', 168]] as const).map(([unit, hours]) =>
        <button className="btn soft" key={unit} onClick={() => {
          advance(s, hours * 3600)
          changed(`Advanced 1 ${unit}`)
        }}>+1 {unit}</button>)}
    </div>
    <strong>Balance · {usd(s.cash)}</strong>
    <div className="row">
      <input style={field} aria-label="New cash balance" type="number" min={0} max={1e15}
        step={1} value={amount} onChange={e => setAmount(e.target.value)} />
      <button className="btn" disabled={!amount || !Number.isSafeInteger(cash) || cash < 0 || cash > 1e15}
        onClick={() => { s.cash = cash; changed(`Balance set to ${usd(cash)}`) }}>Set cash</button>
    </div>
    <button className="btn soft" aria-pressed={s.unlock} onClick={() => {
      s.unlock = !s.unlock
      changed(s.unlock ? 'Destinations unlocked' : 'Rank limits restored')
    }}>{s.unlock ? 'Restore rank limits' : 'Unlock destinations'}</button>
    <div className="row">
      <select style={field} aria-label="Aircraft model" value={model} onChange={e => setModel(+e.target.value)}>
        {models.map((m, i) => <option key={i} value={i}>{m.name}</option>)}
      </select>
      <button className="btn soft" disabled={full} onClick={spawn}>{full ? 'Fleet full' : 'Spawn aircraft'}</button>
    </div>
    <strong>Market · {events[period(s)][0]}</strong>
    <div className="row">
      <select style={field} aria-label="Market event" value={event} onChange={e => setEvent(+e.target.value)}>
        {events.map(([name, effect], i) => <option key={i} value={i}>{name} · {effect}</option>)}
      </select>
      <button className="btn soft" onClick={trigger}>Trigger</button>
    </div>
    <details>
      <summary style={{ cursor: 'pointer' }}>Inspect economy</summary>
      {q && <div className="stack" style={{ marginTop: 10, gap: 6 }}>
        <select aria-label="Inspect route" value={plane.id} onChange={e => setRoute(+e.target.value)}>
          {active.map(p => <option key={p.id} value={p.id}>{p.a}–{p.b} · {p.name}</option>)}
        </select>
        <small>{fares[q.fare]} · Demand {q.demand} · {q.km} km · {q.air}s air + {q.turn}s turn</small>
        <small>{q.pax} × {usd(q.ticket)} + {usd(q.freight)} freight = {usd(q.gross)}</small>
        <small>Fuel {usd(q.fuel)} + fees {usd(q.fees)} + crew {usd(q.crew)} + service {usd(q.service)} = {usd(q.cost)}</small>
        <strong>Net {usd(q.net)} / {q.duration}s · {usd(q.rate)}/min</strong>
      </div>}
    </details>
    <strong>Test saves</strong>
    <small>Loading a preset or resetting backs up your current airline first.</small>
    <div className="row" style={wrap}>
      <button className="btn soft" onClick={() => replace(founderStart())}>Fresh game</button>
      <button className="btn soft" onClick={() => replace(preset(18))}>Mid game</button>
      <button className="btn soft" onClick={() => replace(preset(260))}>Late game</button>
    </div>
    <div className="row" style={wrap}>
      <button className="btn soft" onClick={() => {
        if (window.confirm('Reset the airline and simulation speed?')) {
          setSpeed(1)
          replace(founderStart())
        }
      }}>Reset</button>
      <button className="btn" onClick={() => diagnostics(s, speed)}>Export diagnostics</button>
    </div>
  </div>
}
