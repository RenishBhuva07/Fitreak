import type { Cue } from '../app/context'
import type { Profile } from './model'

type Pattern = {
  hz: number
  vibrate: number | number[]
  secondHz?: number
}

const effects: Record<Cue, Pattern> = {
  action: { hz: 460, vibrate: 10 },
  start: { hz: 560, vibrate: 18, secondHz: 700 },
  done: { hz: 660, vibrate: 22 },
  skip: { hz: 300, vibrate: 12 },
  undo: { hz: 380, vibrate: 12 },
  weight: { hz: 520, vibrate: 14 },
  water: { hz: 720, vibrate: 14 },
  meal: { hz: 540, vibrate: 18 },
  taken: { hz: 610, vibrate: 16 },
  goal: { hz: 850, vibrate: [18, 35, 28], secondHz: 1020 },
  finish: { hz: 920, vibrate: [24, 40, 40], secondHz: 1140 },
  record: { hz: 880, vibrate: [20, 35, 32], secondHz: 1180 },
  milestone: { hz: 980, vibrate: [24, 40, 24, 40, 48], secondHz: 1240 },
  error: { hz: 190, vibrate: [35, 30, 35] },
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
  } catch {
    /* optional */
  }
  try {
    void audio?.close().catch(() => {})
  } catch {
    /* optional */
  }
  try {
    navigator.vibrate?.(0)
  } catch {
    /* optional */
  }
  audio = undefined
  osc = undefined
}

export function hapticFeedback(p: Profile, pattern: number | number[] = effects.action.vibrate) {
  if (document.hidden || !p.vibrate) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* optional */
  }
}

export function feedback(event: Cue, p: Profile) {
  if (document.hidden || Date.now() - last < 160) return
  last = Date.now()
  const { hz, vibrate, secondHz } = effects[event]
  hapticFeedback(p, vibrate)
  if (!p.sound || audio?.state !== 'running') return
  try {
    osc?.stop()
    osc = audio.createOscillator()
    const gain = audio.createGain(),
      t = audio.currentTime
    osc.frequency.setValueAtTime(hz, t)
    if (secondHz) {
      osc.frequency.setValueAtTime(secondHz, t + 0.06)
      osc.frequency.exponentialRampToValueAtTime(secondHz * 1.12, t + 0.16)
    } else {
      osc.frequency.exponentialRampToValueAtTime(
        hz * (event === 'error' || event === 'skip' ? 0.75 : 1.25),
        t + 0.09,
      )
    }
    const end = secondHz ? t + 0.19 : t + 0.15
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.055, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.001, end)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(end)
  } catch {
    /* silent fallback */
  }
}
