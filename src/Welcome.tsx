import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Plane, PlaneTakeoff, RefreshCw } from 'lucide-react'
import { randomAirlineName } from './airlineNames'
import { city } from './cities'
import { station, outbound, teams } from './ground'
import { liveries, money, useUI } from './ui'
import './welcome.css'

import { Skyline } from './Skyline'
export function Welcome() {
  const { s, change, dismiss, back, v } = useUI()
  const [setup, setSetup] = useState(false)
  const [name, setName] = useState(s.name)
  const [paint, setPaint] = useState(s.color)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const opening = s.guide === 'welcome' && !v.returnToReport
  const active = s.planes.find((p) => p.a)!
  const first = s.founder && !s.flights
  const from = first ? station(active) : outbound(active)
  const to = first ? outbound(active) : station(active)
  const palette = liveries.filter(([, c]) => c !== '#004771' && c !== '#303b4c')
  if (!palette.some(([, c]) => c === s.color)) palette.push(['Current', s.color])
  useEffect(() => {
    const el = dialog.current!
    if (opening) el.show()
    else el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    dialog.current?.scrollTo(0, 0)
  }, [setup])

  function finish(apply: boolean) {
    if (apply) {
      if (!name.trim()) return
      s.name = name.trim()
      s.color = paint
      if (s.goal < 2) s.guide = 'first-route'
    } else if (s.guide === 'welcome') delete s.guide
    change()
    if (v.returnToReport) back()
    else dismiss()
  }

  return (
    <dialog
      className={`boarding ${opening ? 'map-welcome' : ''} ${setup ? 'configuring' : ''}`}
      ref={dialog}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault()
        finish(false)
      }}
    >
      <div className="boarding-art">
        <Skyline model={active.m} paint={paint} />
        <div className="boarding-top">
          <span>
            <img src="/logo.svg" alt="" width="33" height="33" />
            Airline Manager
          </span>
          <button onClick={() => finish(false)}>Skip</button>
        </div>
      </div>
      <div className="boarding-copy">
        <div className="boarding-steps" aria-label={`Step ${setup ? 2 : 1} of 2`}>
          <i className={!setup ? 'current' : ''} />
          <i className={setup ? 'current' : ''} />
        </div>
        <h1 id="welcome-title" tabIndex={-1} ref={heading}>
          {setup ? 'Make it yours' : 'Welcome aboard!'}
        </h1>
        {setup ? (
          <form
            id="airline-setup"
            onSubmit={(e) => {
              e.preventDefault()
              finish(true)
            }}
          >
            <label htmlFor="airline-name">Airline name</label>
            <div className="boarding-name">
              <input
                id="airline-name"
                value={name}
                maxLength={21}
                autoComplete="off"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a name"
              />
              <button
                type="button"
                className="soft"
                aria-label="Refresh suggestion"
                title="Generate another airline name"
                onClick={() => setName(randomAirlineName(name))}
              >
                <RefreshCw size={19} />
              </button>
            </div>
            <div className="paints" role="group" aria-label="Airline color">
              {palette.map(([label, c]) => (
                <button
                  key={c}
                  type="button"
                  aria-label={label}
                  aria-pressed={paint === c}
                  onClick={() => setPaint(c)}
                >
                  <i style={{ background: c }}>{paint === c && <Check size={20} />}</i>
                </button>
              ))}
            </div>
          </form>
        ) : (
          <>
            <p>
              {first ? (
                <>
                  <strong>One plane. Just you.</strong> Drive the shuttle, board your passengers and take off.
                  Save {money(teams[0].price)} from your first flight to hire Sofia, your shuttle driver.
                </>
              ) : (
                <>
                  Hold the airport scene and release in green. Hire ground crew and train pilots to run
                  flights while you’re away.
                </>
              )}
            </p>
            <div className="boarding-route">
              <div>
                {from}
                <small>{city[from].name}</small>
              </div>
              <span>
                <Plane size={21} fill="currentColor" />
              </span>
              <div>
                {to}
                <small>{city[to].name}</small>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="boarding-actions">
        {setup ? (
          <>
            <button className="soft" aria-label="Back" onClick={() => setSetup(false)}>
              <ArrowLeft />
            </button>
            <button className="btn" form="airline-setup" disabled={!name.trim()}>
              Start at the gate <PlaneTakeoff />
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => setSetup(true)}>
            Set up my airline <ArrowRight />
          </button>
        )}
      </div>
    </dialog>
  )
}
