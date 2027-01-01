import { useState } from 'react'
import { city } from './cities'
import {
  Building2,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  Compass,
  Crown,
  Globe2,
  Handshake,
  Luggage,
  MapPinned,
  PlaneTakeoff,
  Star,
  TriangleAlert,
  Truck,
  Users,
} from 'lucide-react'
import { capacity, Game, goal, network, ranks, stats, tier } from './engine'
import { trend } from './logbook'
import { Bar, money, num, short, time, useUI } from './ui'
import './tower.css'

function badges(s: Game) {
  const regions = new Set(s.visited.map((c) => city[c].region)).size
  return [
    { name: 'First flight', Icon: PlaneTakeoff, n: s.flights, target: 1, label: 'flight completed' },
    { name: 'Trailblazer', Icon: Compass, n: s.visited.length, target: 5, label: 'cities discovered' },
    { name: 'Full house', Icon: Users, n: s.pax, target: 1000, label: 'passengers carried' },
    {
      name: 'Hub builder',
      Icon: Building2,
      n: Object.keys(s.hubs).length,
      target: 3,
      label: 'hubs established',
    },
    { name: 'Handshake', Icon: Handshake, n: s.jobs, target: 3, label: 'contracts paid out' },
    {
      name: 'Wayfarer',
      Icon: MapPinned,
      n: s.album?.filter(Boolean).length || 0,
      target: 1,
      label: 'postcard collected',
    },
    { name: 'Heavy lifter', Icon: Truck, n: s.tons, target: 50000, label: 'tonnes hauled' },
    { name: 'Frequent flyer', Icon: Luggage, n: s.flights, target: 100000, label: 'flights completed' },
    { name: 'World traveler', Icon: Globe2, n: regions, target: 6, label: 'regions reached' },
    { name: 'Skyline', Icon: Crown, n: s.visited.length, target: 100, label: 'city stamps' },
  ]
}
const earned = (s: Game) => badges(s).filter((b) => b.n >= b.target).length
function Stars({ n }: { n: number }) {
  return (
    <span className="tower-stars" aria-label={`${n / 2} of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i}>
          <Star />
          <i style={{ width: `${Math.min(100, Math.max(0, (n - i * 2) * 50))}%` }}>
            <Star />
          </i>
        </span>
      ))}
    </span>
  )
}
export function Honors() {
  const { s } = useUI(),
    n = earned(s)
  return (
    <div className="stack">
      <div className="honors">
        <Stars n={n} />
        <h2>{n} / 10 badges</h2>
        <p>Each badge earns half a reputation star. Once earned, it stays with your airline.</p>
      </div>
      <div>
        {badges(s).map(({ name, Icon, n, target, label }) => {
          const won = n >= target
          return (
            <div key={name} className={'award-row ' + (won ? 'won' : '')}>
              <span>
                <Icon size={22} />
              </span>
              <div className="grow">
                {name}
                <small>
                  {won ? num(target) : `${num(n)} / ${num(target)}`} {label}
                </small>
                {!won && <Bar n={n} max={target} />}
              </div>
              {won && <Check size={19} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
const metrics = ['profit', 'gross', 'pax', 'flights'] as const
const labels = ['Profit', 'Revenue', 'Passengers', 'Flights']
const clock = (t: number) =>
  `Day ${Math.floor(t / 86400) + 1} · ${String(Math.floor(t / 3600) % 24).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`
function Performance() {
  const { s } = useUI(),
    [metric, setMetric] = useState(0),
    [span, setSpan] = useState(0),
    [point, inspect] = useState<number | null>(null)
  const samples = trend(s, span),
    first = samples[0],
    duration = s.t - first.t,
    k = metrics[metric]
  const values = samples.map((r) => r[k] - first[k]),
    total = values.at(-1)!,
    fmt = metric < 2 ? money : short
  const coords = samples.map(({ t }, i) => [
    6 + (308 * (t - first.t)) / (duration || 1),
    85 - (76 * values[i]) / Math.max(1, total),
  ])
  const path = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')
  const index =
    point === null
      ? samples.length - 1
      : samples.reduce(
          (best, p, i) => (Math.abs(p.t - point) < Math.abs(samples[best].t - point) ? i : best),
          0,
        )
  const [x, y] = coords[index]
  return (
    <section className="tower-chart">
      <div className="row between">
        <h3>Performance</h3>
        <div className="tower-period">
          {['1h', '24h', '7d'].map((t, i) => (
            <button
              key={t}
              aria-pressed={span === i}
              onClick={() => {
                setSpan(i)
                inspect(null)
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="tower-metrics">
        {labels.map((l, i) => (
          <button
            key={l}
            aria-pressed={metric === i}
            onClick={() => {
              setMetric(i)
              inspect(null)
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="row between tower-values">
        <b>{fmt(values[index])}</b>
        <small>{point === null ? `Last ${time(duration)}` : clock(samples[index].t)}</small>
      </div>
      <div className="graph">
        <svg viewBox="0 0 320 94" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="rise-fill" x2="0" y2="1">
              <stop stopColor="#2382f5" stopOpacity=".32" />
              <stop offset="1" stopColor="#2382f5" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path d="M5 10H315M5 35H315M5 60H315M5 85H315" stroke="#d8e4ef" strokeDasharray="4 4" />
          {samples.length > 1 && (
            <>
              <path d={path + ' V92 H6Z'} fill="url(#rise-fill)" />
              <path d={path} stroke="#1869e8" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
            </>
          )}
          {point !== null && <path d={`M${x} 4V90`} stroke="#347ce7" strokeDasharray="3 2" />}
          <circle cx={x} cy={y} r="5" stroke="white" strokeWidth="2" fill="#145fea" />
        </svg>
        {!total ? (
          <small className="graph-empty">
            {s.flights
              ? 'No growth recorded in this period yet.'
              : 'Your first flight posts after turnaround.'}
          </small>
        ) : (
          samples.length > 2 && (
            <input
              type="range"
              min={first.t}
              max={s.t}
              step="any"
              aria-label="Inspect chart"
              aria-valuetext={`${clock(samples[index].t)}, ${fmt(values[index])}`}
              value={samples[index].t}
              onChange={(e) => inspect(+e.target.value)}
              onPointerUp={() => inspect(null)}
              onBlur={() => inspect(null)}
              onPointerCancel={() => inspect(null)}
            />
          )
        )}
      </div>
      <div className="row between chart-caption">
        <small>{clock(first.t)}</small>
        <small>
          {metric === 0 ? 'Flight profit' : 'Cumulative'} · {fmt(total)}
        </small>
      </div>
    </section>
  )
}
export function Tower() {
  const { s, go } = useUI(),
    n = earned(s),
    net = network(s),
    g = goal(s)
  const idle = s.planes.find((p) => !p.a),
    held = s.planes.find((p) => p.a && stats(s, p).net <= 0)
  const active = s.planes.filter((p) => p.a && stats(s, p).net > 0).length
  const hubs = Object.keys(s.hubs).sort((a, b) => (net.use[b] || 0) - (net.use[a] || 0))
  const full = hubs.find((c) => net.use[c] >= capacity(s, c) && s.hubs[c] < 5)
  const link = held
    ? {
        label: `${held.a}–${held.b} on hold`,
        note: 'Review fares or switch routes',
        tap: () => go('plane', { id: held.id }),
      }
    : idle
      ? {
          label: `${idle.name} is idle`,
          note: 'Choose a route to start earning',
          tap: () => go('plan', { id: idle.id }),
        }
      : full
        ? {
            label: `${full} has no gates left`,
            note: 'Review hub expansion',
            tap: () => go('airport', { code: full }),
          }
        : g.ready
          ? { label: `${money(g.reward)} grant available`, note: g.title, tap: () => go('goal') }
          : s.contract && s.contract.done >= s.contract.target
            ? {
                label: `${s.contract.code} contract complete`,
                note: 'Collect your payment',
                tap: () => go('news'),
              }
            : {
                label: 'All services running',
                note: 'See routes and expansion ideas',
                tap: () => go('routes'),
              }
  const attention = held || idle || full
  return (
    <div className="stack control-tower">
      <button className="tower-sky" onClick={() => go('honors')}>
        <span>
          <Clock3 size={14} />
          {clock(s.t)}
        </span>
        <b>{s.name}</b>
        <small>
          License {tier(s) + 1} · {ranks[tier(s)]}
        </small>
        <span>
          <Stars n={n} />
          <strong>
            {n} {n === 1 ? 'badge' : 'badges'}
          </strong>
          <ChevronRight size={14} />
        </span>
      </button>
      <div className="tower-summary">
        {(
          [
            ['Fleet', s.planes.length, 'fleet'],
            ['Routes', s.planes.filter((p) => p.a).length, 'routes'],
            ['Hubs', hubs.length, 'hubs'],
            ['Utilization', Math.round((100 * active) / s.planes.length) + '%', 'fleet'],
          ] as const
        ).map(([label, value, to]) => (
          <button key={label} onClick={() => go(to)}>
            <b>{value}</b>
            {label}
          </button>
        ))}
      </div>
      <button className={'row tower-note ' + (attention ? 'check' : '')} onClick={link.tap}>
        {attention ? <TriangleAlert /> : <CircleCheck />}
        <span className="grow">
          {link.label}
          <small>{link.note}</small>
        </span>
        <ChevronRight size={17} />
      </button>
      <Performance />
      <button className="row between soft" onClick={() => go('reach')}>
        <Globe2 />
        {num(s.miles)} mi flown · World levels
        <ChevronRight />
      </button>
      <div>
        <div className="row between">
          <h3>Hub gates</h3>
          <button className="plain" onClick={() => go('hubs')}>
            All airports →
          </button>
        </div>
        <div className="tower-hubs">
          {hubs.map((c) => (
            <button onClick={() => go('airport', { code: c })} key={c}>
              {c}{' '}
              <span>
                {net.use[c] || 0}/{capacity(s, c)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <button className="soft" onClick={() => go('books')}>
        View financials <ChevronRight />
      </button>
    </div>
  )
}
