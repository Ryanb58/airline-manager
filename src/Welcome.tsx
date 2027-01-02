import { useEffect, useRef, useState } from 'react'
import { Check, Hand, PlaneTakeoff, RefreshCw } from 'lucide-react'
import { randomAirlineName } from './airlineNames'
import { landFirstPlane, landingReward, welcoming } from './engine'
import { ding } from './audio'
import { Approach } from './Approach'
import { liveries, money, useUI } from './ui'
import './welcome.css'

const green = (n: number) => n >= 0.59 && n <= 0.89

export function Welcome() {
  const { s, change, dismiss, back, v } = useUI()
  const [name, setName] = useState(s.name)
  const [paint, setPaint] = useState(s.color)
  const dialog = useRef<HTMLDialogElement>(null)
  const active = s.planes.find((p) => p.a)!
  const [phase, setPhase] = useState<'approach' | 'holding' | 'retry' | 'landing' | 'paint'>(
    s.guide === 'landed' ? 'paint' : 'approach',
  )
  const setup = phase === 'paint'
  const landing = phase === 'landing'
  const holding = phase === 'holding'
  const [progress, setProgress] = useState(0)
  const [rollout, setRollout] = useState(setup ? 1 : 0)
  const input = useRef<number | string | null>(null)
  const frame = useRef(0)
  const palette = liveries.filter(([, c]) => c !== '#004771' && c !== '#303b4c')
  if (!palette.some(([, c]) => c === s.color)) palette.push(['Current', s.color])

  function cancel() {
    if (input.current === null) return
    input.current = null
    cancelAnimationFrame(frame.current)
    setPhase('approach')
    setProgress(0)
  }
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      cancelAnimationFrame(frame.current)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
      el.close()
    }
  }, [])

  function hold(id: number | string) {
    if (input.current !== null || landing || setup) return
    input.current = id
    setPhase('holding')
    const start = performance.now()
    function tick(now: number) {
      // Sweep back through green so a long hold can always recover.
      setProgress(1 - Math.abs(1 - ((Math.max(0, now - start) / 2600) % 2)))
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  function release(id: number | string) {
    if (input.current !== id) return
    input.current = null
    cancelAnimationFrame(frame.current)
    if (!green(progress)) {
      setPhase('retry')
      setProgress(0)
      return
    }
    setPhase('landing')
    if (landFirstPlane(s)) change()
    ding(s, true)
    const start = performance.now()
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1400
    function taxi(now: number) {
      const n = duration ? Math.min(1, (now - start) / duration) : 1
      setRollout(n)
      if (n === 1) setPhase('paint')
      else frame.current = requestAnimationFrame(taxi)
    }
    frame.current = requestAnimationFrame(taxi)
  }
  function finish(apply: boolean) {
    if (apply) {
      if (!name.trim()) return
      s.name = name.trim()
      s.color = paint
      if (s.goal < 2) s.guide = 'first-route'
    } else if (welcoming(s)) delete s.guide
    change()
    if (v.returnToReport) back()
    else dismiss()
  }

  return (
    <dialog
      className={`arrival ${setup ? 'painting' : ''}`}
      ref={dialog}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault()
        finish(false)
      }}
    >
      <Approach plane={active} paint={paint} descent={progress * 0.82} rollout={rollout} />
      <div className="arrival-brand">
        <img src="/logo.svg" alt="" width="33" /> Airline Manager
      </div>
      <div className="arrival-talk">
        <strong>Sofia {s.guide === 'landed' && <span>+{money(landingReward)} landing bonus</span>}</strong>
        <h1 id="welcome-title" aria-live="polite">
          {setup
            ? 'What are we calling your airline?'
            : landing
              ? 'Beautiful landing, boss!'
              : phase === 'retry'
                ? 'Try again! Hold, then release in green.'
                : holding
                  ? green(progress)
                    ? 'Release now!'
                    : 'Release in green.'
                  : 'Hey, boss! Your first plane is coming in!'}
        </h1>
        {holding && (
          <div className="landing-meter">
            <i style={{ left: `${100 * progress}%` }} />
          </div>
        )}
      </div>
      {!setup && (
        <button
          type="button"
          className={`landing-control${holding && green(progress) ? ' aligned' : ''}`}
          aria-label="Hold to land"
          aria-description="Hold Space or Enter, then release in green."
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            hold(e.pointerId)
          }}
          onPointerUp={(e) => release(e.pointerId)}
          onLostPointerCapture={(e) => {
            if (input.current === e.pointerId) cancel()
          }}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key !== ' ' && e.key !== 'Enter') return
            e.preventDefault()
            if (!e.repeat) hold(e.key)
          }}
          onKeyUp={(e) => release(e.key)}
          onBlur={cancel}
        >
          {!landing && (
            <span className="landing-prompt">
              {holding ? (
                green(progress) ? (
                  'Release!'
                ) : (
                  'Keep holding…'
                )
              ) : (
                <>
                  <Hand /> Hold to land
                </>
              )}
            </span>
          )}
        </button>
      )}
      {setup && (
        <form
          className="arrival-paint"
          onSubmit={(e) => {
            e.preventDefault()
            finish(true)
          }}
        >
          <div className="boarding-name">
            <input
              aria-label="Airline name"
              value={name}
              maxLength={21}
              autoComplete="off"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setName(e.target.value)}
              placeholder="Airline name"
            />
            <button
              type="button"
              className="soft"
              aria-label="Refresh suggestion"
              onClick={() => setName(randomAirlineName(name))}
            >
              <RefreshCw />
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
          <button className="btn" disabled={!name.trim()}>
            Start at the gate <PlaneTakeoff />
          </button>
        </form>
      )}
      <button className="arrival-skip" onClick={() => finish(false)}>
        Skip
      </button>
    </dialog>
  )
}
