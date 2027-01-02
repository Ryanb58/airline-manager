import type { Game } from './engine'
let ctx: AudioContext | undefined,
  bus: GainNode,
  started = false,
  step = 0
function note(hz: number, time: number, vol: number, duration: number, music = false) {
  if (!ctx || ctx.state !== 'running') return
  const a = ctx,
    o = a.createOscillator(),
    v = a.createGain(),
    t = a.currentTime + time
  o.frequency.value = hz
  o.connect(v)
  v.connect(music ? bus : a.destination)
  v.gain.setValueAtTime(0.0001, t)
  v.gain.exponentialRampToValueAtTime(vol, t + (music ? 0.6 : 0.015))
  v.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.start(t)
  o.stop(t + duration + 0.03)
}
function pad() {
  if (!bus?.gain.value || document.hidden) return
  const chord = [
    [146.83, 220, 329.63, 554.37],
    [110, 277.18, 329.63, 493.88],
    [123.47, 185, 293.66, 440],
    [98, 196, 246.94, 369.99],
  ][step++ % 4]
  chord.forEach((f, i) => note(f, i * 0.34, 0.023, 7, true))
  note(chord[step % 4] * 2, 2.6, 0.009, 4, true)
}
export function enable(s: Game) {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.connect(ctx.destination)
      bus.gain.value = 0
      setInterval(pad, 5000)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) ctx?.suspend()
        else ctx?.resume()
      })
    }
    if (ctx.state === 'suspended') void ctx.resume()
    bus.gain.value = +s.music
    if (s.music && !started) pad()
    started = s.music
  } catch {}
}
export function ding(s: Game, celebrate = false) {
  if (s.sound) {
    note(698, 0, 0.056, 0.4)
    note(1046, 0.105, 0.042, 0.55)
    if (celebrate) note(1397, 0.22, 0.04, 0.65)
  }
  if (s.haptic && navigator.vibrate) navigator.vibrate(celebrate ? [14, 50, 12] : 10)
}

export function engineSound(s: Game) {
  if (!s.sound || !ctx || ctx.state !== 'running') return
  const audio = ctx,
    motor = audio.createOscillator(),
    volume = audio.createGain()
  motor.type = 'triangle'
  motor.frequency.value = 42
  volume.gain.value = 0.015
  motor.connect(volume).connect(audio.destination)
  motor.start()
  return {
    set(power: number) {
      motor.frequency.setTargetAtTime(42 + power * 140, audio.currentTime, 0.04)
      volume.gain.setTargetAtTime(0.015 + power * 0.07, audio.currentTime, 0.05)
    },
    stop() {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.045)
      motor.stop(audio.currentTime + 0.25)
    },
  }
}
