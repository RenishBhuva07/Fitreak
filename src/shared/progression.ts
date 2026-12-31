import { percent, type Move, type Row } from './model'

export type MoveCategory = 'strength' | 'bodyweight' | 'run'

export interface MoveMetrics {
  sets: number
  totalReps: number
  maxKg: number | null
  volume: number
  seconds: number
}

export interface QualifyingEntry {
  sessionId: string
  day: string
  finished: string
  move: Move
  metrics: MoveMetrics
}

export interface ExerciseHistory {
  category: MoveCategory
  previous: QualifyingEntry | null
  personalBest: QualifyingEntry | null
  recent: QualifyingEntry[]
  kgDelta: number | null
  repsDelta: number | null
  secondsDelta: number | null
}

export interface SessionAchievement {
  name: string
  badge: 'New best' | 'Improved'
  detail: string
}

export interface SessionSummaryStats {
  total: number
  completed: number
  skipped: number
  completionPercent: number
  durationSeconds: number
  totalSets: number
  totalReps: number
  totalVolume: number
  achievements: SessionAchievement[]
}

export function elapsedSeconds(
  startedAt: string,
  endedAt?: string | null,
  nowMs = Date.now(),
): number {
  const startMs = Date.parse(startedAt)
  const endMs = endedAt ? Date.parse(endedAt) : nowMs
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0
  return Math.max(0, Math.floor((endMs - startMs) / 1000))
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`
  return `${pad(minutes)}:${pad(seconds)}`
}

export function moveCategory(move: Move): MoveCategory {
  if (move.kind === 'run' || (!move.kind && (move.seconds ?? 0) > 0)) return 'run'
  if (move.kind === 'strength' || (!move.kind && (move.kg ?? 0) > 0)) return 'strength'
  return 'bodyweight'
}

export function moveMetrics(move: Move): MoveMetrics {
  const category = moveCategory(move)
  if (category === 'run') {
    return {
      sets: move.sets || 1,
      totalReps: 0,
      maxKg: null,
      volume: 0,
      seconds: move.seconds ?? 0,
    }
  }
  if (move.series?.length) {
    const totalReps = move.series.reduce((sum, s) => sum + (s.reps || 0), 0)
    const kgs = move.series
      .map((s) => s.kg)
      .filter((kg): kg is number => kg != null && Number.isFinite(kg) && kg > 0)
    const maxKg = kgs.length ? Math.max(...kgs) : null
    const rawVolume = move.series.reduce(
      (sum, s) => sum + (s.kg != null && s.kg > 0 ? s.kg * (s.reps || 0) : 0),
      0,
    )
    return {
      sets: move.series.length,
      totalReps,
      maxKg,
      volume: Math.round(rawVolume * 10) / 10,
      seconds: 0,
    }
  }
  const sets = move.sets || 0
  const reps = move.reps ?? 0
  const totalReps = sets * reps
  const maxKg = move.kg != null && move.kg > 0 ? move.kg : null
  const rawVolume = maxKg != null ? maxKg * totalReps : 0
  return {
    sets,
    totalReps,
    maxKg,
    volume: Math.round(rawVolume * 10) / 10,
    seconds: 0,
  }
}

export function exerciseHistory(
  move: Move,
  sessions: readonly Row<'sessions'>[],
  options?: { excludeSessionId?: string; beforeFinished?: string | null },
): ExerciseHistory {
  const category = moveCategory(move)
  const excludeId = options?.excludeSessionId
  const beforeFinished = options?.beforeFinished ?? null

  const sortedSessions = sessions
    .filter(
      (s) =>
        s.finished != null &&
        s.id !== excludeId &&
        (!beforeFinished || s.finished < beforeFinished),
    )
    .sort((a, b) => (b.finished ?? '').localeCompare(a.finished ?? '') || b.day.localeCompare(a.day))

  const entries: QualifyingEntry[] = []
  for (const s of sortedSessions) {
    for (const item of s.items) {
      if (item.name === move.name && item.result === 'done' && moveCategory(item) === category) {
        entries.push({
          sessionId: s.id,
          day: s.day,
          finished: s.finished!,
          move: item,
          metrics: moveMetrics(item),
        })
      }
    }
  }

  const previous = entries[0] ?? null
  let personalBest: QualifyingEntry | null = null
  for (const entry of entries) {
    if (!personalBest) {
      personalBest = entry
      continue
    }
    if (category === 'strength') {
      const currKg = entry.metrics.maxKg ?? 0
      const bestKg = personalBest.metrics.maxKg ?? 0
      if (currKg > bestKg || (currKg === bestKg && entry.metrics.totalReps > personalBest.metrics.totalReps)) {
        personalBest = entry
      }
    } else if (category === 'bodyweight') {
      if (entry.metrics.totalReps > personalBest.metrics.totalReps) {
        personalBest = entry
      }
    } else if (entry.metrics.seconds > personalBest.metrics.seconds) {
      personalBest = entry
    }
  }

  const currentMetrics = moveMetrics(move)
  const kgDelta =
    category === 'strength' &&
    currentMetrics.maxKg != null &&
    previous?.metrics.maxKg != null
      ? Math.round((currentMetrics.maxKg - previous.metrics.maxKg) * 100) / 100
      : null
  const repsDelta =
    category !== 'run' && previous
      ? currentMetrics.totalReps - previous.metrics.totalReps
      : null
  const secondsDelta =
    category === 'run' && previous
      ? currentMetrics.seconds - previous.metrics.seconds
      : null

  return {
    category,
    previous,
    personalBest,
    recent: entries.slice(0, 5),
    kgDelta,
    repsDelta,
    secondsDelta,
  }
}

export function sessionSummaryStats(
  session: Row<'sessions'>,
  allSessions: readonly Row<'sessions'>[],
): SessionSummaryStats {
  const total = session.items.length
  const doneMoves = session.items.filter((m) => m.result === 'done')
  const completed = doneMoves.length
  const skipped = session.items.filter((m) => m.result === 'skip').length
  const completionPercent = percent(completed, total)
  const durationSeconds = elapsedSeconds(session.created_at, session.finished)

  let totalSets = 0
  let totalReps = 0
  let totalVolume = 0
  const achievements: SessionAchievement[] = []

  for (const move of doneMoves) {
    const category = moveCategory(move)
    const metrics = moveMetrics(move)
    if (category !== 'run') {
      totalSets += metrics.sets
      totalReps += metrics.totalReps
      totalVolume += metrics.volume
    }

    const hist = exerciseHistory(move, allSessions, {
      excludeSessionId: session.id,
      beforeFinished: session.finished,
    })
    if (!hist.previous || !hist.personalBest) continue

    if (category === 'strength' && metrics.maxKg != null) {
      const bestKg = hist.personalBest.metrics.maxKg ?? 0
      const prevKg = hist.previous.metrics.maxKg ?? 0
      if (bestKg > 0 && metrics.maxKg > bestKg) {
        achievements.push({
          name: move.name,
          badge: 'New best',
          detail: `${metrics.maxKg} kg (+${Math.round((metrics.maxKg - bestKg) * 100) / 100} kg)`,
        })
      } else if (prevKg > 0 && metrics.maxKg > prevKg) {
        achievements.push({
          name: move.name,
          badge: 'Improved',
          detail: `${metrics.maxKg} kg (+${Math.round((metrics.maxKg - prevKg) * 100) / 100} kg vs last)`,
        })
      }
    } else if (category === 'bodyweight') {
      if (metrics.totalReps > hist.personalBest.metrics.totalReps) {
        achievements.push({
          name: move.name,
          badge: 'New best',
          detail: `${metrics.totalReps} reps (+${metrics.totalReps - hist.personalBest.metrics.totalReps})`,
        })
      } else if (metrics.totalReps > hist.previous.metrics.totalReps) {
        achievements.push({
          name: move.name,
          badge: 'Improved',
          detail: `${metrics.totalReps} reps (+${metrics.totalReps - hist.previous.metrics.totalReps} vs last)`,
        })
      }
    } else if (category === 'run') {
      if (metrics.seconds > hist.personalBest.metrics.seconds) {
        achievements.push({
          name: move.name,
          badge: 'New best',
          detail: `${Math.round((metrics.seconds / 60) * 10) / 10} min`,
        })
      }
    }
  }

  return {
    total,
    completed,
    skipped,
    completionPercent,
    durationSeconds,
    totalSets,
    totalReps,
    totalVolume: Math.round(totalVolume * 10) / 10,
    achievements,
  }
}

export function liftingExercises(sessions: readonly Row<'sessions'>[]): string[] {
  const names = new Set<string>()
  for (const s of sessions) {
    if (!s.finished) continue
    for (const m of s.items) {
      if (m.result === 'done' && moveCategory(m) === 'strength') {
        const metrics = moveMetrics(m)
        if (metrics.maxKg != null && metrics.maxKg > 0) names.add(m.name)
      }
    }
  }
  return [...names]
}

export function liftingSeries(
  name: string,
  sessions: readonly Row<'sessions'>[],
): [string, number][] {
  const byDay = new Map<string, number>()
  const finished = sessions
    .filter((s) => s.finished != null)
    .sort((a, b) => a.day.localeCompare(b.day) || (a.finished ?? '').localeCompare(b.finished ?? ''))
  for (const s of finished) {
    for (const m of s.items) {
      if (m.name === name && m.result === 'done' && moveCategory(m) === 'strength') {
        const kg = moveMetrics(m).maxKg
        if (kg != null && kg > 0) {
          byDay.set(s.day, Math.max(byDay.get(s.day) ?? 0, kg))
        }
      }
    }
  }
  return [...byDay.entries()]
}
