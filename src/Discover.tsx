import { useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  PlaneTakeoff,
  Sparkles,
  Coffee,
  BookOpen,
  PartyPopper,
  Users,
  Swords,
  ArrowLeftRight,
} from 'lucide-react'
import { type Plane, type Game, tier } from './engine'
import { useUI, Menu, short, liveries, tag, time, money } from './ui'
import { Skyline } from './Skyline'
import { Portrait, Pin } from './StoryArt'
import { cast, completed, storyLead, storyPaints, invite, journey } from './stories'
import { traveler, travelerLook, regularIndex } from './traveler'
import { patchPaints, patchReady, patches } from './patches'
import { PatchArt } from './PatchArt'
import { festival, worldPaints } from './festivals'
import { headcount, level, crewReady, sales, projects } from './port'
import { transfers, connecting } from './links'
import { tours } from './tours'
import { city } from './cities'
import { available, paradePaints } from './parade'

export function paints(s: Game) {
  const inks = [
    ...liveries,
    ...tours.filter((_, i) => s.album?.[i]).map((t) => [t.paint, t.ink]),
    ...patchPaints(s),
    ...storyPaints(s),
    ...worldPaints(s),
    ...paradePaints(s),
  ]
  if (!inks.some((x) => x[1] === s.color)) inks.push(['Current', s.color])
  return inks
}
export function TailShop({ p }: { p: Plane }) {
  const { s, change } = useUI()
  return (
    <details className="paintshop">
      <summary>Custom paint · {p.paint ? 'Individual' : 'Fleet colors'}</summary>
      <div className="row colors">
        {paints(s).map(([name, color]) => (
          <button
            key={name}
            aria-label={`Paint ${p.name} ${name}`}
            aria-pressed={color === p.paint}
            title={name}
            style={{ background: color }}
            onClick={() => {
              p.paint = color
              change(`${p.name} · ${name}`, true)
            }}
          />
        ))}
      </div>
      <button
        className="plain"
        onClick={() => {
          delete p.paint
          change('Follows fleet colors')
        }}
      >
        Match airline
      </button>
    </details>
  )
}
export function Traveler() {
  const { s, go, v } = useUI(),
    i = v.id ?? 0
  const [r] = useState(() => traveler(s, i, v.m, v.code))
  return (
    <div className="stack traveler">
      <div className="flyer-paper">
        <div className="row">
          <Portrait index={10 + i} size={90} />
          <div className="grow">
            <small>
              {r.trait} · {r.role}
            </small>
            <h2>{r.name}</h2>
            <b>
              {r.from}
              {r.code ? ` → ${r.code}` : ' · At the airport'}
            </b>
          </div>
        </div>
        <blockquote>“{r.thought}”</blockquote>
        <div className="row between">
          <span>
            {r.flights ? `${short(r.flights)} past flight${r.flights === 1 ? '' : 's'}` : 'New face'}
          </span>
          <span>Likes {r.preference}</span>
        </div>
      </div>
      {r.code && (
        <div>
          <h3>Why {city[r.code].name}?</h3>
          <p>{r.why}</p>
        </div>
      )}
      <button className="btn" onClick={() => go(r.page, r.opts)}>
        {r.action}
        <ArrowRight />
      </button>
      {r.planeId && r.page !== 'plane' && (
        <button className="soft" onClick={() => go('plane', { id: r.planeId })}>
          <PlaneTakeoff />
          View aircraft
        </button>
      )}
      {storyLead(s) && <StoryRow />}
    </div>
  )
}
export function WindowSeat({ p }: { p: Plane }) {
  const { s, go } = useUI(),
    i = regularIndex(p),
    who = travelerLook(i),
    j = journey(s)
  if (j?.planeId === p.id) return <StoryRow />
  return (
    <button className="window-seat" onClick={() => go('traveler', { id: i, m: p.id })}>
      <Portrait size={52} index={i + 10} />
      <span className="grow">
        <small>Window seat · {tag(p)}</small>Meet {who.name}
      </span>
      <ChevronRight size={18} />
    </button>
  )
}
export function StoryRow({ compact = false }: { compact?: boolean }) {
  const { s, go } = useUI(),
    j = journey(s),
    last = s.story?.tickets.at(-1),
    text = storyLead(s),
    index =
      j?.index ??
      s.story?.tickets[s.story?.stamp ?? -1]?.index ??
      (s.story?.unread && last
        ? last.index
        : Math.max(
            0,
            cast.findIndex((_, i) => invite(s, i).open),
          )),
    c = cast[index]
  if (!text && !completed(s)) return null
  const request = invite(s, index)
  const title = text === 'Passenger stories' && request.open ? request.part.title : text
  return (
    <button
      className={`storyboard ${compact ? 'glass storyboard-map' : ''}`}
      onClick={() => go('stories')}
      aria-label={compact ? `Passenger stories · ${title}` : undefined}
    >
      <span className="face">
        <Portrait index={index} size={47} />
        {text && (
          <span>
            <Pin index={index} size={28} />
          </span>
        )}
      </span>
      <span className="grow">
        <small>
          {j
            ? j.paused
              ? 'Route changed'
              : `${j.aboard ? 'In flight' : 'Boarding in'} · ${time(j.aboard ? j.landing : j.takeoff)}`
            : s.story?.unread
              ? 'New souvenir'
              : !text
                ? 'Your collection'
                : request.chapter && request.open
                  ? `${c.name} returns`
                  : c.name}
        </small>
        {title || 'Passenger stories'}
      </span>
      <ChevronRight size={17} />
    </button>
  )
}
export function Headquarters({ small = false }: { small?: boolean }) {
  const { s, go } = useUI(),
    departures = s.planes.filter((p) => p.a === 'SFO' || p.b === 'SFO').length
  return (
    <button
      className={'hq-entry ' + (small ? 'hq-inline' : '')}
      onClick={() => go('terminal')}
      aria-label="Visit SFO airport"
    >
      <Skyline paint={s.color} plane={false} />
      <span className="live-dot">SFO</span>
      <span className="entry-label">
        <span className="grow">
          My airport
          <small>
            {departures} {departures === 1 ? 'route' : 'routes'} ·{' '}
            {level(s, 'cafe') ? `${money(sales(s, 'SFO'))} sales` : 'San Francisco'}
          </small>
        </span>
        <ChevronRight size={20} />
      </span>
    </button>
  )
}
export function EventRow({ code }: { code?: string }) {
  const { s, go } = useUI(),
    event = festival(s)
  if (!event || (code && code !== event.code)) return null
  return (
    <Menu
      title={event.title + ' · ' + event.code}
      sub={event.won ? 'Poster unlocked' : event.boost}
      click={() => go('festivals')}
      icon={<PartyPopper />}
    />
  )
}
export function PatchRow() {
  const { s, go } = useUI(),
    n = patchReady(s),
    id = s.patches?.pin ?? patches[0].id
  return (
    <button className="menu" onClick={() => go('patches')}>
      <PatchArt id={id} size={52} />
      <span className="grow">
        Route patches
        <small>
          {n
            ? `${n} ready to collect`
            : `${s.patches?.earned.length ?? 0} / ${patches.length} earned · Fly regional challenges`}
        </small>
      </span>
      <ChevronRight size={18} />
    </button>
  )
}
export function ConnectionRow({ code }: { code?: string }) {
  const { s, go } = useUI()
  return tier(s) >= 2 ? (
    <Menu
      icon={<ArrowLeftRight />}
      title={code ? `Transfers at ${code}` : 'Connecting flights'}
      sub={
        code
          ? `${short(connecting(s, code))} waiting · View departures`
          : `${short(transfers(s))} completed · View transfer hubs`
      }
      click={() => go('links', { code })}
    />
  ) : null
}
export function Discover() {
  const { s, go } = useUI(),
    r = tier(s),
    staff = headcount(s),
    lead = storyLead(s)
  return (
    <>
      <div className="hq-grid">
        <Headquarters small />
        <div>
          <button onClick={() => go('build')}>
            <Coffee />
            Build
          </button>
          {r >= 2 ? (
            <button onClick={() => go('crew')}>
              <Users />
              Specialists {staff || ''}
            </button>
          ) : (
            <button onClick={() => go('stories')}>
              <BookOpen />
              Stories
            </button>
          )}
        </div>
      </div>
      {(lead || completed(s) > 0) && <StoryRow />}
      <div>
        {s.visited.length >= 3 && <PatchRow />}
        <EventRow />
        {r >= 4 && (
          <Menu
            title="Rival airlines"
            icon={<Swords />}
            sub={r >= 6 ? 'Partnerships & acquisitions' : 'Compare four rival schedules'}
            click={() => go('rivals')}
          />
        )}
        {r >= 4 && (
          <Menu
            title="Air parade"
            icon={<Sparkles />}
            sub={
              r < 6
                ? 'Preview Global air shows'
                : available(s)
                  ? `${available(s)} ready to commission`
                  : `${s.parade?.owned.length || 0} / 16 sky displays`
            }
            click={() => go('parade')}
          />
        )}
      </div>
    </>
  )
}
export function PiperTip() {
  const { s, go } = useUI(),
    r = tier(s),
    second = s.planes.filter((p) => p.a).length >= 2
  let next: { message: string; click: () => void }
  if (!second && !s.flights)
    next = {
      message: 'Tap your aircraft to meet the passenger in the window seat.',
      click: () => go('plane', { id: s.planes[0].id }),
    }
  else if (!second)
    next = { message: 'Two routes open the first shops at your home airport.', click: () => go('plan') }
  else if (!level(s, 'cafe'))
    next = {
      message: `SFO has customers! Open Fog Bell Café for ${money(projects[0].prices[0])}.`,
      click: () => go('build', { code: 'cafe' }),
    }
  else if (!completed(s))
    next = {
      message: storyLead(s) || 'Keep two passenger routes linked for four flights to meet Mira.',
      click: () => go('stories'),
    }
  else if (!s.patches?.earned.length)
    next = { message: 'Sew your first route patch onto the map.', click: () => go('patches') }
  else if (r < 2)
    next = { message: 'Automatic transfers and dream jobs open at National.', click: () => go('goal') }
  else if (!headcount(s) || crewReady(s))
    next = {
      message: headcount(s) ? 'Your crew have earned a promotion.' : 'Recruit your first specialist at SFO.',
      click: () => go('crew'),
    }
  else if (!level(s, 'ops'))
    next = {
      message: 'Open Operations to tune how your hubs feed each other.',
      click: () => go('build', { code: 'ops' }),
    }
  else if (r >= 4)
    next = { message: 'Find out which airlines you can beat this round.', click: () => go('rivals') }
  else next = { message: 'Find the next crowd in the world events calendar.', click: () => go('festivals') }
  return (
    <button className="piper-tip" onClick={next.click}>
      <img src="/piper.svg" width={44} alt="Piper" />
      <span className="grow">{next.message}</span>
      <ChevronRight size={17} />
    </button>
  )
}
