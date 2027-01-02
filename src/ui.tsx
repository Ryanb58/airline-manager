import { createContext, useContext, ReactNode } from 'react'
import { ChevronRight, Plane as Jet } from 'lucide-react'
import { Game, Plane, stats, snapshot, quote, type AttendedGate } from './engine'
import { airStage, outbound, station, turnaround } from './ground'
export type Page =
  | 'apron'
  | 'airports'
  | 'terminal'
  | 'stories'
  | 'traveler'
  | 'patches'
  | 'parade'
  | 'crew'
  | 'build'
  | 'links'
  | 'rivals'
  | 'festivals'
  | 'reach'
  | 'tower'
  | 'honors'
  | 'manager'
  | 'welcome'
  | 'map'
  | 'fleet'
  | 'routes'
  | 'market'
  | 'airline'
  | 'settings'
  | 'news'
  | 'notifications'
  | 'airport'
  | 'plane'
  | 'model'
  | 'plan'
  | 'goal'
  | 'hubs'
  | 'books'
  | 'identity'
  | 'dev'
  | 'report'
  | 'delivery'
  | 'layers'
  | 'confirm'
  | 'passport'
  | 'help'
  | 'tours'
export type View = {
  page: Page
  id?: number
  code?: string
  hub?: string
  network?: boolean
  teams?: boolean
  m?: number
  b?: string
  returnToReport?: boolean
}
export type Go = (page: Page, opts?: Omit<View, 'page'>) => void
export const UI = createContext(
  null! as {
    s: Game
    attended: { current: AttendedGate | null }
    v: View
    go: Go
    home: (p?: Plane) => void
    change: (msg?: string, celebrate?: boolean) => void
    notify: (msg: string) => void
    replace: (s: Game) => void
    before: ReturnType<typeof snapshot>
    speed: number
    setSpeed: (n: number) => void
    layer: number
    setLayer: (n: number) => void
    back: () => void
    dismiss: () => void
  },
)
export const useUI = () => useContext(UI)
export const liveries = [
  ['Airline Manager blue', '#1762ee'],
  ['Midnight', '#004771'],
  ['Violet', '#724bd8'],
  ['Teal', '#008d85'],
  ['Coral', '#e14338'],
  ['Tangerine', '#db6616'],
  ['Slate', '#303b4c'],
]
const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
  abbrev = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const num = (n: number) => fmt.format(n),
  short = (n: number) => (Math.abs(n) >= 100000 ? abbrev.format(n) : num(n)),
  money = (n: number) => (n < 0 ? '−' : '') + '$' + short(Math.abs(n)),
  income = (n: number) => (n > 0 ? '+' : '') + money(n)
export function time(n: number) {
  n = Math.max(0, Math.ceil(n))
  return n >= 86400
    ? `${Math.floor(n / 86400)}d ${Math.floor(n / 3600) % 24}h`
    : n >= 3600
      ? `${Math.floor(n / 3600)}h ${Math.floor(n / 60) % 60}m`
      : n >= 60
        ? `${Math.floor(n / 60)}m ${n % 60}s`
        : `${n}s`
}
export const tag = (p: Plane) => 'AM ' + String(p.id).padStart(3, '0')
export function Bar({ n, max }: { n: number; max: number }) {
  return (
    <div className="bar">
      <i style={{ width: Math.min(100, (n / max) * 100) + '%' }} />
    </div>
  )
}
export function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="line">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}
export function Menu({
  icon,
  title,
  sub,
  click,
  end,
}: {
  icon?: ReactNode
  title: ReactNode
  sub?: ReactNode
  click: () => void
  end?: ReactNode
}) {
  return (
    <button className="menu" onClick={click}>
      {icon && <i className="tile">{icon}</i>}
      <span className="grow">
        {title}
        {sub && <small>{sub}</small>}
      </span>
      {end || <ChevronRight size={18} />}
    </button>
  )
}
export function Toggle({ label, on, set }: { label: ReactNode; on: boolean; set: () => void }) {
  return (
    <button className="menu" role="switch" aria-checked={on} onClick={set}>
      <span className="grow">{label}</span>
      <i className={'switch ' + (on ? 'on' : '')} />
    </button>
  )
}
export function Segment({
  items,
  active,
  choose,
}: {
  items: string[]
  active: number
  choose: (n: number) => void
}) {
  return (
    <div className="segment">
      {items.map((t, i) => (
        <button key={i} className={i === active ? 'on' : ''} onClick={() => choose(i)}>
          {t}
        </button>
      ))}
    </div>
  )
}
export function Flight({ p }: { p: Plane }) {
  const { s } = useUI(),
    q = stats(s, p),
    ground = p.sec >= q.air,
    from = ground ? station(p) : outbound(p),
    to = ground ? outbound(p) : station(p),
    turn = ground ? turnaround(s, p, q) : undefined,
    stage = turn
      ? {
          approach: 'In flight',
          unload: 'Unloading',
          service: 'Servicing',
          board: turn.cargo ? 'Loading' : 'Boarding',
          depart: turn.push.running ? 'Taxi out' : 'Ready for takeoff',
        }[turn.phase]
      : airStage(p.sec, q.air)
  return (
    <>
      <div className="row between">
        <strong>{from}</strong>
        <div className="track">
          <i key={from} style={{ width: (ground ? 0 : (100 * p.sec) / q.air) + '%' }}>
            <Jet size={18} fill="currentColor" />
          </i>
        </div>
        <strong>{to}</strong>
      </div>
      <div className="row between fine">
        <span className={'status ' + (ground ? 'ground' : '')}>
          <i />
          {stage}
        </span>
        <span>
          {s.founder && turn?.nextInput?.available
            ? 'Waiting for you'
            : `${time((ground ? q.duration : q.air) - p.sec)} to ${ground ? 'takeoff' : 'landing'}`}
        </span>
      </div>
    </>
  )
}
export function Breakdown({ q }: { q: ReturnType<typeof quote> }) {
  return (
    <div className="ledger">
      <Line label={`${q.pax} tickets × ${money(q.ticket)}`}>{money(q.pax * q.ticket)}</Line>
      <Line label={`Freight · ${q.tons} t`}>{money(q.freight)}</Line>
      <Line label="Revenue">{money(q.gross)}</Line>
      <Line label="Fuel + crew">−{money(q.fuel + q.crew)}</Line>
      <Line label="Landing fees + maintenance">−{money(q.fees + q.service)}</Line>
      <Line label="Net per flight">
        <span className={q.net > 0 ? 'green' : 'red'}>{income(q.net)}</span>
      </Line>
    </div>
  )
}
export function Spend({
  cost,
  doIt,
  title,
  blocked,
}: {
  cost: number
  doIt: () => void
  title: string
  blocked?: string
}) {
  const { s } = useUI()
  return (
    <button className="btn" disabled={!!blocked || cost > s.cash} onClick={doIt}>
      {blocked ||
        (cost > s.cash ? (
          `Need ${money(cost - s.cash)} more`
        ) : (
          <>
            {title}
            {cost > 0 && ' · ' + money(cost)}
          </>
        ))}
    </button>
  )
}
