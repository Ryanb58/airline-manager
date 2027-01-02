import { useEffect } from 'react'
import {
  ArrowRight,
  Bell,
  Check,
  Coffee,
  Newspaper,
  PlaneTakeoff,
  Target,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { catalog, claim, claimStates, goal, milestones, price, stateGoal, stats, type Game } from './engine'
import { canHireGround, teams } from './ground'
import { projects, site } from './port'
import { vip } from './stations'
import { Bar, Menu, money, short, time, useUI } from './ui'
import './objective.css'

// The airport and map share the same recommendation. Coaching is derived
// from the save, so a player can take a shortcut or return after time away.
function useObjective(hub: string, showCrew?: () => void, showDetails = false, crewOpen = false) {
  const { s, go, change, attended } = useUI()
  const g = goal(s)
  const reward = money(g.reward)
  let Icon = Target
  let label = `Next goal · ${short(g.current)}/${short(g.target)}`
  let title = g.title
  let detail = `${reward} reward`
  let action = 'View'
  let open = () => go('goal')
  let advice = 'Your scheduled flights count automatically. Check your progress and see what unlocks next.'
  let next = 'View milestone'

  if (g.ready) {
    Icon = Check
    label = 'Reward ready'
    title = `Claim ${reward}`
    detail = s.goal === 0 ? 'Ground crew unlocked' : s.goal === 1 ? 'Terminal shops unlocked' : g.title
    if (s.goal === 0 && s.flights === 1) {
      const flight = s.planes.find((p) => p.flights === 1)
      if (flight) detail += ` · ${money(flight.earned)} earned`
    }
    advice =
      s.goal === 0
        ? 'Your plane is already flying again. Collect the grant to help pay for a second plane.'
        : s.goal === 1
          ? 'Both routes run automatically. Collect your reward to invest in faster stops or airport shops.'
          : 'Claim your reward to add it to your airline balance.'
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
      detail =
        attended?.current?.plane === first
          ? 'Choose Auto to let the crew finish'
          : `Automatic departure in ${time(remaining)}`
      action = 'Details'
      advice =
        'Hold the airport scene to play. Release on green. The crew handles service and waits for you at boarding and takeoff. Choose Auto to let them finish. After departure, claim your grant and hire Ground crew for faster stops.'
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
  } else if (s.goal === 2 && canHireGround(s, 0) && !crewOpen) {
    Icon = UsersRound
    label = `${g.title} · ${g.current}/${g.target}`
    title = `Hire arrivals · ${money(teams[0].price)}`
    detail = 'Cut ground time and crew costs by 6%'
    action = 'Crew'
    advice =
      'Hire Sofia in Ground crew. She starts unloading as soon as planes arrive, even while you’re away.'
    next = 'View Ground crew'
    open = showCrew ?? (() => go('apron', { hub, teams: true }))
  } else if (s.goal === 2 && !crewOpen) {
    const cafe = site(s, projects[0], hub)
    if (!cafe.l && !cafe.expand && !cafe.locked && s.cash >= cafe.next) {
      Icon = Coffee
      label = `${g.title} · ${g.current}/${g.target}`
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

  const upcoming = g.ready
    ? milestones(s)
        .slice(s.goal + 1)
        .find((item) => !item.ready)
    : undefined
  return { Icon, label, title, detail, action, open, advice, next, ready: g.ready, upcoming }
}

export function Objective({
  compact = false,
  hub = 'SFO',
  showCrew,
  crewOpen,
}: {
  compact?: boolean
  hub?: string
  showCrew?: () => void
  crewOpen?: boolean
}) {
  const { Icon, label, title, detail, action, open, ready, upcoming } = useObjective(
    hub,
    showCrew,
    !compact,
    crewOpen,
  )
  return (
    <button className={`objective${compact ? ' compact' : ''}${ready ? ' complete' : ''}`} onClick={open}>
      <span className="objective-copy">
        <small>
          <Icon size={14} />
          {upcoming ? `Next goal · ${short(upcoming.current)}/${short(upcoming.target)}` : label}
        </small>
        <strong>{ready ? (upcoming?.title ?? detail) : title}</strong>
        {!compact && (!ready || upcoming) && <span>{ready ? `Reward ready · ${detail}` : detail}</span>}
      </span>
      <span className="objective-action">
        {ready ? (
          title
        ) : (
          <>
            {!compact && action}
            <ArrowRight size={16} />
          </>
        )}
      </span>
    </button>
  )
}

// Only flag the opening lesson and collectible rewards. Ordinary flight ticks,
// optional jobs and changing recommendations should never re-light the bell.
function noticeKey(s: Game) {
  if (goal(s).ready) return `reward:${s.goal}`
  if (stateGoal(s).ready) return `states:${s.stateAwards ?? 0}`
  if (s.contract && s.contract.done >= s.contract.target) return `contract:${s.jobs}`
  if (!s.flights) return 'welcome'
}

export function NotificationBell({ hub }: { hub?: string }) {
  const { s, go } = useUI()
  const key = noticeKey(s)
  const reward = key?.startsWith('reward:') || key?.startsWith('states:')
  const unread = key && (reward || s.notificationRead !== key)
  return (
    <button
      className={`icon notification-bell${hub ? '' : ' glass'}`}
      aria-label="Notifications"
      aria-description={
        reward ? 'Reward ready to claim' : unread ? 'New guidance available' : 'Your next step and briefing'
      }
      aria-haspopup="dialog"
      onClick={() => go('notifications', { hub })}
    >
      <Bell />
      {unread && (
        <i className={reward ? 'reward' : ''} aria-hidden="true">
          {reward && '$'}
        </i>
      )}
    </button>
  )
}

export function StateChallenge() {
  const { s, change, go } = useUI()
  const { states, next, ready } = stateGoal(s)
  if (!next) return <h3>All U.S. state rewards collected</h3>
  return (
    <div className={`coach-note stack${ready ? ' complete' : ''}`}>
      <div>
        <small>Bonus goal · {money(next.reward)}</small>
        <h3>Connect {next.target} U.S. states</h3>
        <small>
          {states.size} of {next.target} · {[...states].sort().join(', ')}
        </small>
      </div>
      <Bar n={states.size} max={next.target} />
      {ready ? (
        <button
          className="btn"
          onClick={() => {
            if (claimStates(s)) change(`${money(next.reward)} collected`, true)
          }}
        >
          Claim {money(next.reward)}
        </button>
      ) : (
        <>
          <p>Open a route to a new state. Each state counts once, even if you later move the plane.</p>
          <button className="soft" onClick={() => go('plan')}>
            Plan a route
          </button>
        </>
      )}
    </div>
  )
}

export function Notifications() {
  const { s, v, go, change } = useUI()
  const { Icon, label, title, detail, advice, next, open, ready, upcoming } = useObjective(v.hub ?? 'SFO')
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
          <h3>{ready ? detail : title}</h3>
          {!ready && <small>{detail}</small>}
          {upcoming && <small>Next goal · {upcoming.title}</small>}
        </div>
        <p>{advice}</p>
        <button className="btn" onClick={open}>
          {next} <ArrowRight size={17} />
        </button>
      </div>
      {stateGoal(s).ready && <StateChallenge />}
      <Menu
        icon={<Trophy />}
        title="Goals & unlocks"
        sub="Milestones, state rewards and licenses"
        click={() => go('goal')}
      />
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
