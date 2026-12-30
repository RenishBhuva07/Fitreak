import type { Cue } from '../app/context'
import type { Profile } from './model'
const effects: Record<Cue, [number, number]> = {
  action: [460, 10],
  done: [660, 22],
  skip: [300, 12],
  undo: [380, 12],
  water: [720, 14],
  meal: [540, 18],
  taken: [610, 16],
  goal: [850, 35],
  finish: [920, 48],
  milestone: [980, 55],
  error: [190, 40],
}
let audio: AudioContext | undefined,
  osc: OscillatorNode | undefined,
  last = 0
export function unlock() {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch {
    /* unavailable */
  }
}
export function stopFeedback() {
  try {
    osc?.stop()
    void audio?.close().catch(() => {})
    navigator.vibrate?.(0)
  } catch {
    /* optional */
  }
  audio = undefined
  osc = undefined
}
export function feedback(event: Cue, p: Profile) {
  if (document.hidden || Date.now() - last < 160) return
  last = Date.now()
  const [hz, ms] = effects[event]
  try {
    if (p.vibrate) navigator.vibrate?.(ms)
  } catch {
    /* optional */
  }
  if (!p.sound || audio?.state !== 'running') return
  try {
    osc?.stop()
    osc = audio.createOscillator()
    const gain = audio.createGain(),
      t = audio.currentTime
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(
      hz * (event === 'error' || event === 'skip' ? 0.75 : 1.25),
      t + 0.09,
    )
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.055, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(t + 0.15)
  } catch {
    /* silent fallback */
  }
}
