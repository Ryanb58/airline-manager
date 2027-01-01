import { useState, useRef } from 'react'
import { Star, LockKeyhole, Heart, ArrowUpCircle, ChevronRight, CheckCircle2 } from 'lucide-react'
import { useUI, Segment, income, money, short, Bar } from './ui'
import { ranks, tier, models, stats } from './engine'
import { city } from './cities'
import { linkBoard } from './links'
import {
  projects,
  terminal,
  room,
  level,
  site,
  land,
  wings,
  develop,
  expandPort,
  sales,
  customers,
  flagship,
  programs,
  specialize,
  exhibited,
  specialists,
  grades,
  training,
  xpGoals,
  roster,
  strength,
  promote,
  recruit,
  recommendations,
  place,
  placeTeam,
  automate,
  headcount,
} from './port'
import { Aircraft } from './Aircraft'
import { Portrait } from './Stories'
import { PortArt } from './PortArt'
import './port.css'

type Project = (typeof projects)[number]
function perk(p: Project, l: number, r: number) {
  switch (p.key) {
    case 'bags':
      return `−${l * 9}% turnaround`
    case 'hangar':
      return `−${l * 20}% service cost`
    case 'intl':
      return `+${9 * l}% of ticket per transfer · −${l * 2}s walk`
    case 'cargo':
      return `+${l * 15}% freight capacity`
    case 'ops':
      return 'Unlock connection strategy'
    case 'academy':
      return `×${l + 1} XP · Train to ${grades[l + 1]}`
    case 'lab':
      return [`−${10 * l}% fuel`, `+${6 * l}% freight`, `−${13 * l}% turns · props & Swift`][r]
    case 'tower':
      return `+${flagship[l]}% fares & cargo capacity`
    case 'museum':
      return `$${2 * l} per traveler or tonne · ×5 for props`
    default:
      return (
        `$${p.rates![l - 1]} per ${p.unit.slice(0, -1)}` + (p.key === 'deck' ? ` · +${5 * l}% demand` : '')
      )
  }
}
function Museum() {
  const { s } = useUI()
  return (
    <div className="pa-museum">
      <b>
        Airframe collection · {exhibited(s)}/{models.length}
      </b>
      <div>
        {models.map((m, i) => {
          const a = s.port?.archive[i]
          return (
            <div key={i} className={a ? 'pa-display' : ''}>
              <Aircraft model={i} color={s.color} />
              <b>{m.name}</b>
              <small>{a ? `${short(a.legs)} flights · ${short(a.km)} km` : 'Fly to exhibit'}</small>
            </div>
          )
        })}
      </div>
    </div>
  )
}
export function Build() {
  const { s, v, go, change } = useUI()
  const hub = v.hub ?? 'SFO',
    airport = terminal(s, hub)
  const name = (p: Project) => (p.key === 'cafe' && hub !== 'SFO' ? `${hub} Café` : p.name)
  const [item, select] = useState(projects.find((p) => p.key === v.code) ?? projects[0])
  const box = useRef<HTMLDivElement>(null)
  function pick(p: Project) {
    select(p)
    box.current!.closest('.scroll')?.scrollTo(0, 0)
  }
  const { l, next, expand, locked } = site(s, item, hub),
    { key, group, rates } = item,
    wing = airport?.wing ?? 0,
    lot = airport?.lots[key],
    r = s.port?.research ?? 0
  const salesRate =
    key === 'hotel' && tier(s) >= 2
      ? (linkBoard(s, hub).find((h) => h.h === hub)?.pax ?? 0)
      : rates && key !== 'hotel'
        ? s.planes.reduce((sum, p) => {
            if (!p.a || (p.a !== hub && p.b !== hub)) return sum
            const q = stats(s, p)
            return sum + (q.net > 0 ? (60 * customers(key, p, q, hub)) / q.duration : 0)
          }, 0)
        : undefined
  const needSpace = expand && !locked
  const cost = needSpace ? land[wing] : next
  const cap = wings[wing]
  function build() {
    if (needSpace) {
      if (expandPort(s, hub)) change(`${hub} grew to ${wings[wing + 1]} lots!`, true)
    } else if (level(s, key, hub) === l && develop(s, key, hub))
      change(`${hub} · ${name(item)} ${l ? 'reached level ' + (l + 1) : 'is open!'}`, true)
  }
  return (
    <div className="pa" ref={box}>
      <Segment
        items={hub === 'SFO' ? ['Concourse', 'Airfield', 'Campus'] : ['Concourse', 'Airfield']}
        active={group}
        choose={(i) => pick(projects.find((p) => p.group === i)!)}
      />
      <div className="pa-hero" key={key + l}>
        <div className="pa-sign">
          <PortArt item={item} level={l} />
          <div>
            <div className="pa-caption">
              {group === 2 ? 'HQ' : hub} · {l ? `Level ${l}/${item.prices.length}` : 'Blueprint'}
            </div>
            <h3>{name(item)}</h3>
            <p>{item.detail.replace('SFO', hub)}</p>
          </div>
        </div>
        <div className="pa-slip">
          {lot && (
            <div>
              <b>
                {short(lot.units)} {item.unit}
              </b>
              {(rates || key === 'museum') && <b className="pa-cash">{income(lot.earned)} earned</b>}
            </div>
          )}
          <div>
            <b>{perk(item, l || 1, r)}</b>
            {salesRate !== undefined && (
              <b className="pa-cash">≈{money(salesRate * rates![(l || 1) - 1])}/min</b>
            )}
          </div>
          {!!l && !!next && (
            <div className="pa-next">
              <ArrowUpCircle size={16} />
              Next: {perk(item, l + 1, r)}
            </div>
          )}
          {salesRate === 0 && (
            <small>
              {key === 'vip'
                ? `Try premium fares at ${hub}.`
                : key === 'hotel'
                  ? `Add spokes to ${hub} for transfers.`
                  : `Add a passenger route at ${hub}.`}
            </small>
          )}
        </div>
      </div>
      {needSpace && (
        <small>
          All {cap} lots filled. Expand first, then build for {money(next)}.
        </small>
      )}
      {next ? (
        <button
          key={key + ':' + l + ':' + wing}
          className="btn"
          disabled={!!locked || cost > s.cash}
          onClick={build}
        >
          {locked ? (
            <>
              <LockKeyhole size={16} />
              {locked}
            </>
          ) : (
            <>
              {needSpace
                ? `Expand to ${wings[wing + 1]} lots`
                : l
                  ? `Upgrade to level ${l + 1}`
                  : `Build ${name(item)}`}{' '}
              · {money(cost)}
            </>
          )}
        </button>
      ) : (
        <div className="pa-done">
          <CheckCircle2 size={18} />
          Fully upgraded
        </div>
      )}
      {!!l && (key === 'ops' || key === 'hotel' || key === 'intl') && (
        <button className="soft" onClick={() => go('links', { code: hub })}>
          {key === 'ops' ? 'Choose strategy' : 'View connections'} <ChevronRight />
        </button>
      )}
      {!!l && key === 'academy' && (
        <button className="soft" onClick={() => go('crew')}>
          Meet the crew <ChevronRight />
        </button>
      )}
      {!!l && key === 'lab' && (
        <div className="pa-programs">
          {programs.map((x, i) => (
            <button
              key={x}
              aria-pressed={i === r}
              onClick={() => {
                if (specialize(s, i)) change(`Testing ${x}`)
              }}
            >
              <b>{x}</b>
              <small>{perk(item, l, i)}</small>
            </button>
          ))}
        </div>
      )}
      {!!l && key === 'museum' && <Museum />}
      <div className="pa-over">
        <b>{group === 2 ? 'HQ · no lot needed' : `${room(s, hub)} of ${cap} lots free`}</b>
        <span>{money(sales(s, hub))} sales</span>
      </div>
      <div className="pa-tiles">
        {projects
          .filter((p) => p.group === group)
          .map((p) => {
            const stage = level(s, p.key, hub)
            return (
              <button key={p.key} aria-pressed={p === item} onClick={() => pick(p)}>
                <PortArt item={p} level={stage} />
                <span>
                  {name(p)}
                  <small>
                    {stage ? 'Level ' + stage : tier(s) < p.rank ? ranks[p.rank] : money(p.prices[0])}
                  </small>
                </span>
              </button>
            )
          })}
      </div>
      <button className="soft" onClick={() => go('terminal', { hub })}>
        Visit {hub} <ChevronRight />
      </button>
    </div>
  )
}
const blueprints = {
  turn: 'turn time',
  fuel: 'fuel',
  service: 'maintenance',
  cargo: 'freight',
  demand: 'demand',
  ticket: 'fares',
}
export function Crew() {
  const { s, v, change, go, notify } = useUI()
  const [idx, pick] = useState(() =>
    v.id != null && specialists[v.id]
      ? v.id
      : Math.max(
          0,
          specialists.findIndex((_, i) => {
            const m = roster(s, i)
            return m && !training(s, m)
          }),
        ),
  )
  const who = specialists[idx],
    member = roster(s, idx),
    stars = member?.stars ?? 0,
    plan = recommendations(s, idx),
    selected = plan.find((p) => p.code === (member?.post ?? ''))!,
    top = plan[0],
    locked = tier(s) < who.rank,
    next = member && training(s, member),
    goal = xpGoals[stars],
    pay = (dream: boolean) => {
      const v = strength(member ?? { id: idx, xp: 0, stars: 0, post: '' }, dream)
      return `${['turn', 'service', 'fuel'].includes(who.mod) ? '−' : '+'}${+v.toFixed(2)}%`
    }
  const matched = !!member && selected.dreams > 0
  function appoint(code: string) {
    if (place(s, idx, code)) change(`${who.name} · ${code || 'Network'}`)
  }
  return (
    <div className="pa">
      <div className="pa-over">
        <b>
          Crew book · {headcount(s)}/{specialists.length}
        </b>
        <span>{headcount(s) ? 'Tap to manage' : 'Pick a specialist'}</span>
      </div>
      <div className="pa-team">
        {specialists.map((job, id) => {
          const m = roster(s, id)
          return (
            <button key={job.name} onClick={() => pick(id)} aria-label={job.name} aria-pressed={idx === id}>
              <Portrait index={26 + id} size={41} />
              {!m && job.rank > tier(s) ? (
                <LockKeyhole size={16} />
              ) : (
                m && (!training(s, m) ? <ArrowUpCircle size={17} /> : <Star fill="currentColor" size={14} />)
              )}
            </button>
          )
        })}
      </div>
      <div className="pa-hero pa-staff" key={idx + ':' + (member?.stars ?? -1)}>
        <div className="pa-sign">
          <Portrait index={idx + 26} size={76} />
          <div>
            <div className="pa-caption">
              {member ? `${grades[stars]} · ` : ''}
              {who.skill}
            </div>
            <h3>{who.name}</h3>
            <p>“{matched ? who.win : who.line}”</p>
          </div>
        </div>
        <div className="pa-slip">
          <div>
            <b>
              {pay(false)} {blueprints[who.mod]}
            </b>
            <b className="pa-cash">{pay(true)} in dream job</b>
          </div>
          <div className="pa-dream">
            <Heart fill={matched ? 'currentColor' : 'none'} size={16} />
            {who.dream}
          </div>
          {member ? (
            <small>
              {selected.routes} routes · {selected.dreams} matched · ≈{income(selected.rate)}/min
            </small>
          ) : (
            <small>
              {locked ? 'Starts on network auto' : `Network auto · ≈${income(selected.rate)}/min`}
            </small>
          )}
        </div>
      </div>
      {!member ? (
        <button
          key={idx}
          className="btn"
          disabled={locked || s.cash < who.price}
          onClick={() => {
            if (recruit(s, idx)) change(`${who.name} joined the crew!`, true)
          }}
        >
          {locked ? (
            <>
              <LockKeyhole />
              {ranks[who.rank]} license
            </>
          ) : (
            `Recruit · ${money(who.price)}`
          )}
        </button>
      ) : (
        <>
          <div className="pa-xp">
            <div className="pa-over">
              <b>
                {short(member.xp)}
                {goal && member.xp < goal ? ' / ' + short(goal) : ''} XP
              </b>
              <span>{1 + level(s, 'academy')} XP per fleet flight</span>
            </div>
            {!!goal && <Bar n={member.xp} max={goal} />}
          </div>
          {!next && (
            <button
              className="btn"
              onClick={() => {
                if (promote(s, idx)) change(`${who.name} · ${grades[stars + 1]}!`, true)
              }}
            >
              Promote to {grades[stars + 1]} · Free
            </button>
          )}
          {next?.includes('Academy') && (
            <button className="soft" onClick={() => go('build', { code: 'academy' })}>
              Train at {next} <ChevronRight />
            </button>
          )}
          <label>
            Assignment · one city doubles the boost
            <select value={member.post} onChange={(e) => appoint(e.target.value)}>
              {plan.map(({ code, rate, dreams }) => (
                <option key={code} value={code}>
                  {code ? `${code} · ${city[code].name}` : 'Auto · network'}
                  {dreams ? ` · ${dreams} dream` : ''} · {income(rate)}/min
                </option>
              ))}
            </select>
          </label>
          {top.rate - selected.rate > 0.5 && (
            <button className="soft" onClick={() => appoint(top.code)}>
              Try {top.code || 'network'} · {income(top.rate - selected.rate)}/min
            </button>
          )}
          {headcount(s) > 1 && (
            <button
              className="soft"
              onClick={() => {
                const moved = placeTeam(s)
                if (moved) change(`Reassigned ${moved} to lift flight profit`)
                else notify('No better posting at current fares')
              }}
            >
              Match whole team to routes
            </button>
          )}
          {s.port?.team.some((m) => m.post) && (
            <button
              className="plain"
              onClick={() => {
                if (automate(s)) change('Whole crew on network auto')
              }}
            >
              Reset all to network auto
            </button>
          )}
        </>
      )}
    </div>
  )
}
