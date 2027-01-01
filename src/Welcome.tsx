import { memo, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Plane, PlaneTakeoff, RefreshCw } from 'lucide-react'
import { randomAirlineName } from './airlineNames'
import { Aircraft } from './Aircraft'
import { city } from './cities'
import { liveries, useUI } from './ui'
import './welcome.css'

// The sky and the aircraft share a frame, but only the paint changes during setup.
const Bay = memo(function Bay() {
  return (
    <svg className="bay" viewBox="0 -36 480 296" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="morning" x2="0" y2="1">
          <stop stopColor="#83c8ff" />
          <stop offset=".68" stopColor="#d4edff" />
          <stop offset=".88" stopColor="#ffebc5" />
        </linearGradient>
        <linearGradient id="bay" x2="0" y2="1">
          <stop stopColor="#81cdda" />
          <stop offset="1" stopColor="#4799bd" />
        </linearGradient>
        <path
          id="cumulus"
          d="M0 42Q7 28 28 29Q38 9 60 20C71-8 110-7 114 22Q133 11 148 28Q164 25 175 37L200 42Z"
        />
        <g id="tower" fill="#cf5437">
          <path d="M-7 0h4l-1 77h-5ZM3 0h4l2 77H4Z" />
          <path d="M-5 4H5v3H-5zM-6 12H6v3H-6zM-6 21H6v3H-6zM-6 36H6v3H-6zM-6 54H6v4H-6z" />
        </g>
      </defs>
      <path fill="url(#morning)" d="M0 -36h480v296H0z" />
      <circle cx="67" cy="152" r="68" fill="#fff6c7" opacity=".24" />
      <circle cx="67" cy="152" r="45" fill="#fff7d4" />
      <g fill="#fff" opacity=".78">
        <use href="#cumulus" transform="translate(-99 56) scale(1.3)" />
        <use href="#cumulus" x="359" y="97" />
        <use href="#cumulus" transform="translate(37 38) scale(.75)" />
        <use href="#cumulus" transform="translate(184 27) scale(.48)" />
      </g>
      <path fill="#95c1cb" d="m0 179 55 16 36-13 68 20 40-10 41 15 55-12 27 5 78-22 80 11v40H0Z" />
      <path fill="#669fb1" d="m0 219 46-19 51 7 49-5 64 16 70-15 28 5 52-8 34-8 86 6v42H0Z" />
      <path fill="#427f9b" d="M0 194 67 212 98 224 226 220 277 214 327 207 368 211 443 192 480 195V230H0Z" />
      <path fill="url(#bay)" d="M0 223h480v37H0z" />
      <path
        fill="#ffe8b0"
        d="M2 225h127l-57 2 34 2-89 1 32-3Zm15 10 91-3-28 3 28 1-84 2 28-3Zm16 10 53-4-9 4Z"
        opacity=".75"
      />
      <g stroke="#b9edee" opacity=".7">
        <path d="M124 231h53m15 7h28m-5-11h57m-23 21h52m-180-3h29m157-9h35m-58-7h26" />
      </g>
      <g stroke="#b45341" fill="none">
        <path strokeWidth="1.7" d="M105 223 Q213 218 246 184 Q316 246 390 158 Q445 206 490 202" />
        {Array.from({ length: 13 }, (_, i) => {
          const t = (i + 1) / 14
          return (
            <path
              key={i}
              strokeWidth=".7"
              d={`M${246 + 140 * t + 4 * t * t} ${184 + 124 * t - 150 * t * t} L${246 + 140 * t + 4 * t * t} ${216 - 17 * t}`}
            />
          )
        })}
      </g>
      <use href="#tower" transform="translate(246 182) scale(.58)" />
      <use href="#tower" transform="translate(390 154) scale(1.05)" />
      <path fill="#b94830" d="M112 224 480 188v7L112 226Z" />
      <path fill="#204f68" d="m300 260 25-12 39-9 21-13 47-12 48-17v63Z" />
      <path fill="#427963" d="m322 250 71-30 50-12 37-19v15l-45 9-43 15ZM0 218l44 12 21 12 53 18H0Z" />
      <path fill="#215773" d="M0 232 72 254 98 260H0Z" />
      <path fill="white" d="m175 238 7-13v13zm9-9v9h4zm-12 11h18l-4 3h-10z" />
    </svg>
  )
})

export function Welcome() {
  const { s, home, change, back, v } = useUI()
  const [setup, setSetup] = useState(false)
  const [name, setName] = useState(s.name)
  const [paint, setPaint] = useState(s.color)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const active = s.planes.find((p) => p.a)!
  const palette = liveries.filter(([, c]) => c !== '#004771' && c !== '#303b4c')
  if (!palette.some(([, c]) => c === s.color)) palette.push(['Current', s.color])
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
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
    else home()
  }

  return (
    <dialog
      className="boarding"
      ref={dialog}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault()
        finish(false)
      }}
    >
      <div className="boarding-art">
        <Bay />
        <div className="boarding-plane" aria-hidden="true">
          <Aircraft model={active.m} color={paint} />
        </div>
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
              {s.planes.length === 1 ? 'Your plane flies' : 'Your planes fly'} automatically, earning money
              even while you’re away.
            </p>
            <div className="boarding-route">
              <div>
                {active.a}
                <small>{city[active.a].name}</small>
              </div>
              <span>
                <Plane size={21} fill="currentColor" />
              </span>
              <div>
                {active.b}
                <small>{city[active.b].name}</small>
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
              Go to map <PlaneTakeoff />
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
