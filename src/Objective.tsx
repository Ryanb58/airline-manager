import { useEffect } from 'react'
import { ArrowRight, Bell, Check, Coffee, Newspaper, PlaneTakeoff, Target, UsersRound } from 'lucide-react'
import { catalog, claim, goal, price, stats, type Game } from './engine'
import { canHireGround, teams } from './ground'
import { projects, site } from './port'
import { vip } from './stations'
import { money, short, time, useUI } from './ui'
import './objective.css'

// The airport and map share the same recommendation. Coaching is derived
// from the save, so a player can take a shortcut or return after time away.
function useObjective(hub: string, showCrew?: () => void, showDetails = false) {
  const { s, go, change } = useUI()
  const g = goal(s)
  const reward = money(g.reward)
  let Icon = Target
  let label = 'Next goal'
  let title = g.title
  let detail = `${short(g.current)} of ${short(g.target)} · ${reward} reward`
  let action = 'View'
  let open = () => go('goal')
  let advice = 'Your scheduled flights count automatically. Check your progress and see what unlocks next.'
  let next = 'View milestone'

  if (g.ready) {
    Icon = Check
    label = 'Milestone complete'
    title = `Claim ${reward}`
    detail = s.goal === 0 ? 'First flight complete' : s.goal === 1 ? 'Two routes open' : g.title
    if (s.goal === 0 && s.flights === 1) {
      const flight = s.planes.find((p) => p.flights === 1)
      if (flight) detail += ` · ${money(flight.earned)} earned`
    }
    action = 'Collect'
    advice =
      s.goal === 0
        ? 'Your plane is already flying again. Collect the grant to help pay for a second plane.'
        : s.goal === 1
          ? 'Both routes run automatically. Collect your reward to invest in faster stops or airport shops.'
          : 'Your reward is ready. Collect it to see your next milestone.'
    next = title
    open = () => {
      if (claim(s)) change(`${reward} collected`, true)
    }
  } else if (!g.reward) {
    label = 'All milestones complete'
    title = 'Explore postcard tours'
    detail = 'Collect gold seals on special routes'
    advice = 'Choose a tour and connect its stops to earn a gold seal.'
    next = 'Browse tours'
    open = () => go('tours')
  } else if (g.link === 'flight') {
    Icon = PlaneTakeoff
    const first = s.planes.find((p) => p.a && stats(s, p).net > 0)
    if (first) {
      const remaining = stats(s, first).duration - first.sec
      label = `First goal · ${reward} grant`
      title = 'Complete your first flight'
      detail = `Automatic departure in ${time(remaining)}`
      action = 'Details'
      advice =
        'Staff will get your plane ready. Amber jobs earn extra cash, but you can leave them to the team. After departure, hire Ground crew to shorten future stops.'
      next = 'Watch at the gate'
      open = showDetails
        ? () => go('notifications', { hub })
        : () => go('apron', { id: first.id, hub, network: true })
    } else {
      title = 'Resume a flight'
      detail = `Check your fleet to earn the ${reward} grant`
      advice = 'Check for idle aircraft or routes on hold. Assign a profitable route to start earning again.'
      next = 'Check fleet'
      open = () => go('fleet')
    }
  } else if (s.goal === 1) {
    const idle = s.planes.find((p) => !p.a)
    const cost = price(s, catalog[0])
    label = `Next goal · ${reward} reward`
    detail = idle
      ? 'Assign an idle aircraft'
      : s.cash < cost
        ? `${money(cost - s.cash)} more for a new plane`
        : `Buy a plane from ${money(cost)}`
    action = 'Plan'
    advice = idle
      ? 'You already own an available plane. Pick a destination and review the estimated profit before launching.'
      : s.cash < cost
        ? 'Your flights keep earning while you wait. You can preview destinations before buying a plane.'
        : 'Review the suggested destination first. Check how much cash you’ll have left, then buy and launch when you’re ready.'
    next = 'Plan second route'
    open = () => go('plan', { code: hub, id: idle?.id })
  } else if (s.goal === 2 && canHireGround(s, 0)) {
    Icon = UsersRound
    label = `Passengers · ${g.current} of ${g.target}`
    title = `Hire arrivals · ${money(teams[0].price)}`
    detail = 'Cut ground time and crew costs by 6%'
    action = 'Crew'
    advice =
      'Hire Sofia in Ground crew. She starts unloading as soon as planes arrive, even while you’re away.'
    next = 'View Ground crew'
    open = showCrew ?? (() => go('apron', { hub, teams: true }))
  } else if (s.goal === 2) {
    const cafe = site(s, projects[0], hub)
    if (!cafe.l && !cafe.expand && !cafe.locked && s.cash >= cafe.next) {
      Icon = Coffee
      label = `Passengers · ${g.current} of ${g.target}`
      title = `Open ${hub} café · ${money(cafe.next)}`
      detail = 'Earn extra income from travelers'
      action = 'Build'
      advice = `Your passengers can earn you more than fares. Build a café at ${hub} and it will sell coffee automatically.`
      next = 'Review café'
      open = () => go('build', { hub, code: 'cafe' })
    }
  } else if (g.link === 'plan') {
    action = 'Plan'
    advice = 'Pick a new destination on the map. Compare the estimated profit per minute before you launch.'
    next = 'Plan a route'
    open = () => go('plan', { code: hub })
  } else if (g.link === 'hubs') {
    action = 'Hubs'
    advice =
      'Choose a station you already serve and check the cost of making it a hub. A hub adds gates and its own terminal.'
    next = 'Explore hubs'
    open = () => go('hubs')
  }

  return { Icon, label, title, detail, action, open, advice, next, ready: g.ready }
}

export function Objective({
  compact = false,
  hub = 'SFO',
  showCrew,
}: {
  compact?: boolean
  hub?: string
  showCrew?: () => void
}) {
  const { Icon, label, title, detail, action, open, ready } = useObjective(hub, showCrew, !compact)
  return (
    <button className={`objective${compact ? ' compact' : ''}${ready ? ' complete' : ''}`} onClick={open}>
      <span className="objective-copy">
        <small>
          <Icon size={14} />
          {label}
        </small>
        <strong>{title}</strong>
        {!compact && <span>{detail}</span>}
      </span>
      <span className="objective-action">
        {!compact && action}
        <ArrowRight size={16} />
      </span>
    </button>
  )
}

// Only flag the opening lesson and collectible rewards. Ordinary flight ticks,
// optional jobs and changing recommendations should never re-light the bell.
function noticeKey(s: Game) {
  if (s.contract && s.contract.done >= s.contract.target) return `contract:${s.jobs}`
  if (goal(s).ready) return `reward:${s.goal}`
  if (!s.flights) return 'welcome'
}

export function NotificationBell({ hub }: { hub?: string }) {
  const { s, go } = useUI()
  const key = noticeKey(s)
  const unread = key && s.notificationRead !== key
  return (
    <button
      className={`icon notification-bell${hub ? '' : ' glass'}`}
      aria-label="Notifications"
      aria-description={unread ? 'New guidance available' : 'Your next step and briefing'}
      aria-haspopup="dialog"
      onClick={() => go('notifications', { hub })}
    >
      <Bell />
      {unread && <i aria-hidden="true" />}
    </button>
  )
}

export function Notifications() {
  const { s, v, go, change } = useUI()
  const { Icon, label, title, detail, advice, next, open, ready } = useObjective(v.hub ?? 'SFO')
  const key = noticeKey(s)
  const guest = vip(s)
  const contract = s.contract && s.contract.done >= s.contract.target ? s.contract : null
  useEffect(() => {
    if (key && s.notificationRead !== key) {
      s.notificationRead = key
      change()
    }
  }, [s, key, change])
  return (
    <div className="stack">
      <div className={`coach-note stack${ready ? ' complete' : ''}`}>
        <div>
          <div className="row">
            <Icon size={18} /> {label}
          </div>
          <h3>{title}</h3>
          <small>{detail}</small>
        </div>
        <p>{advice}</p>
        <button className="btn" onClick={open}>
          {next} <ArrowRight size={17} />
        </button>
      </div>
      <button className="menu" aria-label="Briefing" onClick={() => go('news')}>
        <i className="tile">
          <Newspaper />
        </i>
        <span className="grow">
          Briefing
          <small>
            {contract
              ? `${money(contract.reward)} contract reward ready`
              : guest
                ? `VIP at ${guest.code} · Market & contracts`
                : 'Market news & optional contracts'}
          </small>
        </span>
        <ArrowRight size={17} />
      </button>
    </div>
  )
}
