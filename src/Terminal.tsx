import { useRef, useLayoutEffect } from 'react'
import { ArrowLeft, Hammer, BookOpen, UsersRound, ChevronRight, ConciergeBell } from 'lucide-react'
import { useUI } from './ui'
import { city } from './cities'
import { cast, journey, storyLead } from './stories'
import { ParadeSky } from './Parade'
import { travelerLook } from './traveler'
import { animateTerminal, movements } from './terminalShow'
import './terminal.css'

export function Terminal({ code = 'SFO' }: { code?: string }) {
  const { s, v, go, home } = useUI(),
    canvas = useRef<HTMLCanvasElement>(null),
    goto = useRef(go),
    active = v.page === 'terminal' && code === 'SFO',
    preview = v.page === 'airport' || v.page === 'build'
  goto.current = go
  useLayoutEffect(
    () => animateTerminal(canvas.current!, s, (page, opts) => goto.current(page, opts), code, active),
    [s, code, active, preview],
  )
  const j = active ? journey(s) : undefined,
    flights = active ? movements(s) : [],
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
            ? 'San Francisco Bay, the runway, boarding hall, shopping and luggage levels. Tap a person, plane or building to explore.'
            : `${code} airfield and terminal`
        }
      />
      {code === 'SFO' && <ParadeSky />}
      {active && (
        <>
          <div className="termControls">
            <div className="termBar">
              <button onClick={() => home()} aria-label="Back to map">
                <ArrowLeft />
                Map
              </button>
              <button onClick={() => go('airport', { code: 'SFO' })} className="termTitle">
                <b>SFO</b> San Francisco
              </button>
              <button className="termBuild" onClick={() => go('build')}>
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
              <button onClick={() => go('gates', { id: flights[0]?.p.id })}>
                <ConciergeBell />
                Gates
              </button>
              <button onClick={() => go('crew')}>
                <UsersRound />
                Crew
              </button>
            </div>
          </div>
          <div className="termAccess">
            <button onClick={() => go('links', { code: 'SFO' })}>Transfers</button>
            {flights.map(({ p, dest, dep }) => (
              <button key={p.id} onClick={() => go('plane', { id: p.id })}>
                {p.name} · {dest} {isFinite(dep) ? `in ${Math.ceil(dep)}s` : 'paused'}
              </button>
            ))}
            {Array.from({ length: 16 }, (_, id) => (
              <button key={id} onClick={() => go('traveler', { id, code: 'SFO' })}>
                {travelerLook(id).name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
