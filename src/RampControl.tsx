import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Hand } from 'lucide-react'
import { models, type Plane } from './engine'
import { parkShuttle, rotate, shuttles, vipPickup, type Task } from './ground'
import { engineSound } from './audio'
import { money, useUI } from './ui'
import './ramp.css'

export type Motion = { position: number; stop: number; throttle: number }
const initial = { position: 0, stop: 0, throttle: 0 }
const tolerance = 0.115

export function RampControl({
  p,
  gate,
  task,
  playing,
  onJoin,
  distance,
  passengers,
  scene,
}: {
  p: Plane
  gate: number
  task: Task
  playing: boolean
  onJoin: () => void
  distance: number
  passengers: number
  scene: (motion: Motion) => ReactNode
}) {
  const { s, change } = useUI()
  const [motion, setMotion] = useState(initial)
  const [mode, setMode] = useState<'ready' | 'hold' | 'braking' | 'retry'>('ready')
  const input = useRef<number | string | null>(null)
  const frame = useRef(0)
  const sound = useRef<ReturnType<typeof engineSound>>(undefined)
  const takeoff = task === 'push'
  const vehicle = shuttles[s.ground?.shuttle ?? 0]
  const serial = p.flights
  const reverse = motion.position > 1
  const aligned = takeoff ? Math.abs(motion.throttle - 0.75) <= 0.11 : Math.abs(motion.stop - 1) <= tolerance
  const holding = mode === 'hold'
  const model = models[p.m]
  const rotation = Math.round(51 + Math.min(110, model.speed * 0.11))

  function stop() {
    cancelAnimationFrame(frame.current)
    sound.current?.stop()
    sound.current = undefined
    input.current = null
  }
  function cancel() {
    stop()
    setMode('ready')
    setMotion(initial)
  }
  useEffect(() => {
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      stop()
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])
  useEffect(() => {
    if (!playing) cancel()
  }, [playing])

  function start(id: number | string) {
    if (input.current !== null || mode === 'braking') return
    onJoin()
    input.current = id
    setMode('hold')
    const start = performance.now()
    const spool = 2.8 + model.rank * 0.2
    const travel = distance / (135 * vehicle.speed)
    const direction = reverse ? -1 : 1
    const ramp = Math.min(0.42, travel * 0.35)
    if (takeoff) sound.current = engineSound(s)
    function tick() {
      const t = (performance.now() - start) / 1000
      if (takeoff) {
        const throttle = Math.min(1, (t / spool) ** (1.35 + model.rank * 0.065))
        sound.current?.set(throttle)
        setMotion({ ...initial, throttle })
        if (throttle >= 1) return
      } else {
        const speed = Math.min(t / ramp, 1)
        const d = t < ramp ? (t * speed) / 2 : t - ramp / 2
        const clamp = (x: number) => Math.max(0, Math.min(1.31, x))
        const position = clamp(motion.position + (direction * d) / travel)
        const stop = clamp(position + (direction * speed * speed * ramp) / (3 * travel))
        setMotion({ position, stop, throttle: 0 })
        if (position >= 1.31 || position <= 0) return
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  function release(id: number | string) {
    if (input.current !== id) return
    stop()
    if (takeoff) {
      if (motion.throttle < 0.15) {
        setMotion(initial)
        setMode('retry')
        return
      }
      const rate = rotate(s, p, serial, motion.throttle)
      if (rate !== undefined) {
        const grade = rate === 35 ? 'Perfect' : rate === 20 ? 'Excellent' : 'Good'
        change(rate ? `${grade} takeoff · +${rate}% profit` : 'Pilot assisted · Safe takeoff', rate === 35)
      }
      return
    }
    setMode('braking')
    const start = performance.now()
    function brake() {
      const t = Math.min(1, (performance.now() - start) / 210)
      const position = motion.stop + (motion.position - motion.stop) * (1 - t) ** 2
      setMotion({ ...motion, position })
      if (t < 1) {
        frame.current = requestAnimationFrame(brake)
        return
      }
      const accuracy = 1 - Math.abs(1 - position) / tolerance
      if (accuracy < 0) return setMode('retry')
      const tip = parkShuttle(s, p, task, serial, accuracy)
      if (tip) change(`${accuracy >= 0.75 ? 'Perfect stop' : 'At the gate'} · ${money(tip)} tip`, true)
    }
    frame.current = requestAnimationFrame(brake)
  }
  const prompt =
    mode === 'braking'
      ? 'Braking…'
      : holding
        ? aligned
          ? 'Release now!'
          : takeoff
            ? motion.throttle > 0.86
              ? 'Release for pilot assist'
              : 'Release in green'
            : 'Aim for the gate'
        : takeoff
          ? 'Hold to take off'
          : reverse
            ? 'Hold to reverse'
            : 'Hold to drive'
  return (
    <button
      type="button"
      className={`ramp-control${holding && aligned ? ' aligned' : ''}`}
      data-holding={holding || undefined}
      aria-label={takeoff ? 'Take off' : `Drive shuttle to gate A${gate}`}
      aria-description="Hold Space or Enter to move. Release in green."
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start(e.pointerId)
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onLostPointerCapture={(e) => {
        if (input.current === e.pointerId) cancel()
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
      {scene(motion)}
      <span className="ramp-caption">
        <b className="ramp-hold" aria-live="polite">
          <Hand size={19} aria-hidden="true" />
          {prompt}
        </b>
        <span>
          {mode === 'retry'
            ? 'Try again'
            : takeoff
              ? `${Math.round((motion.throttle * rotation) / 0.75)} / ${rotation} kt`
              : `${vipPickup(p) ? 'VIP · ' : ''}${Math.min(vehicle.seats, passengers)} ${task === 'arrival' ? 'waiting' : 'aboard'}`}
        </span>
      </span>
    </button>
  )
}
