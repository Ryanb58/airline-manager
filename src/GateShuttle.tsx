import { useEffect, useRef, useState } from 'react'
import { money } from './ui'
import './shuttle.css'

const stops = [30, 55, 80]

export function GateShuttle({
  gate,
  bay,
  boarding,
  guests,
  seconds,
  bonus,
  onPark,
}: {
  gate: number
  bay: number
  boarding: boolean
  guests: number
  seconds: number
  bonus: number
  onPark: () => void
}) {
  const target = stops[bay]
  const [position, move] = useState(7)
  const [driving, drive] = useState(false)
  const [miss, setMiss] = useState(false)
  const run = useRef<{ input: number | string; start: number; speed: number } | null>(null)
  const parked = Math.abs(position - target) <= 11

  function cancel() {
    run.current = null
    drive(false)
  }
  useEffect(() => {
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      run.current = null
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])

  function start(input: number | string) {
    if (run.current) return
    const trip = {
      input,
      start: performance.now(),
      // Give short boarding windows a quicker shuttle. After an overshoot
      // the next hold backs up toward the same stand.
      speed: (position > target ? -1 : 1) * (seconds < 2 ? 86 : 48),
    }
    run.current = trip
    setMiss(false)
    drive(true)
    function tick() {
      if (run.current !== trip) return
      const x = position + ((performance.now() - trip.start) * trip.speed) / 1000
      move(Math.min(93, Math.max(7, x)))
      if (x > 7 && x < 93) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  function release(input: number | string) {
    if (run.current?.input !== input) return
    cancel()
    // Judge the last displayed frame, including on slower touch devices.
    if (parked) onPark()
    else setMiss(true)
  }
  const direction = position > target ? 'reverse' : 'drive'
  return (
    <div className="shuttle">
      <div className="shuttle-road" aria-hidden="true">
        {stops.map((x, i) => (
          <span key={x} style={{ left: `${x}%` }} className={i === bay ? 'destination' : ''}>
            {i === bay ? `▼ A${gate}` : '•'}
          </span>
        ))}
        <svg viewBox="0 0 40 24" style={{ left: `${position}%` }} width="40" height="24">
          <path fill="#112f51" d="M1 3h32l6 10v8H1z" />
          <path fill="#ffd052" d="M3 5h29l5 9v5H3z" />
          <path fill="#9be2ff" stroke="#112f51" strokeWidth="1.5" d="M5 7h20v7H5zM28 7h3l4 7h-7z" />
          {boarding &&
            Array.from({ length: Math.min(guests, 3) }, (_, i) => (
              <circle key={i} cx={8 + i * 7} cy="11" r="2.4" fill="#183c61" />
            ))}
          <path stroke="#fff" strokeWidth="2" d="M33 17h4M3 17h22" />
          {[9, 30].map((x) => (
            <circle key={x} cx={x} cy="20" r="3" fill="#abcde2" stroke="#102640" strokeWidth="2" />
          ))}
        </svg>
      </div>
      <button
        className="gate-action"
        aria-label={`Drive shuttle to gate A${gate}`}
        aria-description={`Hold Space or Enter to move. Release at the marked stop for a ${money(bonus)} bonus.`}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start(e.pointerId)
        }}
        onPointerUp={(e) => release(e.pointerId)}
        onLostPointerCapture={(e) => {
          if (run.current?.input === e.pointerId) cancel()
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return
          e.preventDefault()
          if (!e.repeat) start(e.key)
        }}
        onKeyUp={(e) => release(e.key)}
        onBlur={cancel}
      >
        <span aria-live="polite">
          {parked && driving
            ? `Release now · Gate A${gate}`
            : driving
              ? `Release at A${gate}`
              : `${miss ? 'Try again · ' : ''}Hold to ${direction} · Stop at A${gate}`}
        </span>
        <small>
          Earn {money(bonus)} · Staff take over in {Math.ceil(seconds)}s
        </small>
      </button>
    </div>
  )
}
