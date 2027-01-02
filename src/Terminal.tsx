import { useRef, useLayoutEffect } from 'react'
import {
  ArrowLeft,
  Hammer,
  BookOpen,
  UsersRound,
  ChevronRight,
  ConciergeBell,
  Warehouse,
  MapPin,
  Network,
} from 'lucide-react'
import { useUI, money, Menu } from './ui'
import { expandedAirport, network, hubPrice, capacity, tier } from './engine'
import { room, sales, terminal, wings } from './port'
import { city } from './cities'
import { cast, journey, storyLead } from './stories'
import { ParadeSky } from './Parade'
import { travelerLook } from './traveler'
import { animateTerminal, movements } from './terminalShow'
import './terminal.css'

export function Airports() {
  const { s, go } = useUI(),
    { use } = network(s)
  const hubs = Object.keys(s.hubs).sort((a, b) => (use[b] || 0) - (use[a] || 0))
  const stations = s.visited.filter((code) => !s.hubs[code]).sort((a, b) => (use[b] || 0) - (use[a] || 0))
  return (
    <div className="stack">
      <div>
        <h3>My hubs · {hubs.length}</h3>
        <p>Each hub has its own terminal, shops and airfield. The SFO campus serves the whole network.</p>
        {hubs.map((code) => {
          const lots = wings[terminal(s, code)?.wing ?? 0]
          return (
            <Menu
              key={code}
              icon={<Warehouse />}
              title={`${code} · ${city[code].name}`}
              sub={`${use[code] || 0}/${capacity(s, code)} gates · ${lots - room(s, code)}/${lots} lots · ${money(sales(s, code))} sales`}
              click={() => go('apron', { hub: code })}
            />
          )
        })}
      </div>
      {!!stations.length && (
        <div>
          <h3>Stations · {stations.length}</h3>
          <p>Pick a station and build a hub to start developing it.</p>
          {stations.map((code) => (
            <Menu
              key={code}
              icon={<MapPin />}
              title={`${code} · ${city[code].name}`}
              sub={`${use[code] || 0} routes · Build hub for ${money(hubPrice(s, code))}`}
              click={() => go('airport', { code })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function Terminal({
  code = 'SFO',
  embedded = false,
  selectedPlane,
}: {
  code?: string
  embedded?: boolean
  selectedPlane?: number
}) {
  const { s, v, go, home } = useUI(),
    canvas = useRef<HTMLCanvasElement>(null),
    goto = useRef(go),
    active =
      (v.page === 'terminal' || (embedded && v.page === 'apron' && expandedAirport(s))) && !!s.hubs[code],
    hub = !!s.hubs[code],
    preview = v.page === 'airport' || v.page === 'build'
  goto.current = go
  useLayoutEffect(
    () =>
      animateTerminal(
        canvas.current!,
        s,
        (page, opts) => goto.current(page, opts),
        code,
        active,
        selectedPlane,
      ),
    [s, code, active, preview, hub, selectedPlane],
  )
  const j = active ? journey(s) : undefined,
    flights = active ? movements(s, code) : [],
    label = `${city[code]?.name ?? code} · Living airport`
  return (
    <section
      className="termWorld"
      aria-label={label}
      inert={!active}
      data-airport={code}
      data-preview={preview ? '' : undefined}
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          active
            ? `${city[code].name} runway, boarding hall, shopping and luggage levels. Tap a person, plane or building to explore.`
            : `${code} airfield and terminal`
        }
      />
      {code === 'SFO' && <ParadeSky />}
      {active && (
        <>
          <div className="termControls">
            <div className="termBar">
              {!embedded && (
                <button onClick={() => home()} aria-label="Back to map">
                  <ArrowLeft />
                  Map
                </button>
              )}
              <button onClick={() => go('airport', { code })} className="termTitle">
                <b>{code}</b> <span>{city[code].name}</span>
                {!embedded && <small className="balance">{money(s.cash)}</small>}
              </button>
              <button onClick={() => go('airports')}>
                <Network />
                Hubs
              </button>
              <button className="termBuild" onClick={() => go('build', { hub: code })}>
                <Hammer />
                Build
              </button>
            </div>
            <div className="termBottom">
              <button className="termStory" onClick={() => go('stories')}>
                {j ? (
                  <svg width="19" height="23" viewBox="0 0 20 26" aria-hidden="true">
                    <path d="M7 9V3h6v6M5 21v3m10-3v3" fill="none" stroke="#19335a" />
                    <path
                      d={
                        j.index === 0
                          ? 'M8 1h4l1 8q6 1 3 7a7 6 0 1 1-12 0q-3-6 3-7Z'
                          : 'M1 10q0-3 3-3h12q3 0 3 3v10q0 3-3 3H4q-3 0-3-3Z'
                      }
                      fill={cast[j.index].bag}
                    />
                    <path d="M8 11v8" stroke="#fff9" />
                  </svg>
                ) : (
                  <BookOpen />
                )}
                <span>
                  {j ? (
                    <>
                      {storyLead(s)} ·{' '}
                      {j.paused ? 'Paused' : `${Math.ceil(j.aboard ? j.landing : j.takeoff)}s`}
                    </>
                  ) : (
                    storyLead(s) || 'Passenger stories'
                  )}
                </span>
                <ChevronRight />
              </button>
              {!embedded && (
                <button onClick={() => go('apron', { id: flights.find((f) => f.net > 0)?.p.id, hub: code })}>
                  <ConciergeBell />
                  Gates
                </button>
              )}
              {(!embedded || tier(s) >= 2) && (
                <button onClick={() => (tier(s) >= 2 ? go('crew') : go('apron', { hub: code, teams: true }))}>
                  <UsersRound />
                  {tier(s) >= 2 ? 'Specialists' : 'Ground crew'}
                </button>
              )}
            </div>
          </div>
          <div className="termAccess">
            <button onClick={() => go('links', { code })}>Transfers</button>
            {flights.map(({ p, dest, dep }) => (
              <button key={p.id} onClick={() => go('plane', { id: p.id })}>
                {p.name} · {dest} {isFinite(dep) ? `in ${Math.ceil(dep)}s` : 'paused'}
              </button>
            ))}
            {Array.from({ length: 16 }, (_, id) => (
              <button key={id} onClick={() => go('traveler', { id, code })}>
                {travelerLook(id).name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
