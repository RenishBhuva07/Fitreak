import {
  dateLabel,
  days,
  localTime,
  percent,
  weekday,
  type Move,
  type Row,
} from '../../shared/model'
import { done } from '../../shared/activity'
import {
  elapsedSeconds,
  formatDuration,
  moveCategory,
  moveMetrics,
} from '../../shared/progression'

export interface WorkoutMetrics {
  exerciseCount: number
  strengthSets: number
  cardioMinutes: number
}

export function computeWorkoutMetrics(items: readonly Move[]): WorkoutMetrics {
  let strengthSets = 0
  let totalCardioSeconds = 0

  for (const move of items) {
    const category = moveCategory(move)
    if (category === 'run') {
      totalCardioSeconds += Math.max(0, move.seconds ?? 0)
    } else {
      const metrics = moveMetrics(move)
      strengthSets += metrics.sets
    }
  }

  const rawMinutes = totalCardioSeconds / 60
  const cardioMinutes = Math.round(rawMinutes * 10) / 10

  return {
    exerciseCount: items.length,
    strengthSets,
    cardioMinutes,
  }
}

export function formatLineupSummary(items: readonly Move[], isRecovery: boolean): string {
  if (isRecovery) return 'Recovery day · Rest & mobility'
  if (items.length === 0) return 'No exercises planned'

  const countLabel = `${items.length} ${items.length === 1 ? 'exercise' : 'exercises'}`
  let hasStrength = false
  let hasCardio = false

  for (const move of items) {
    if (moveCategory(move) === 'run') hasCardio = true
    else hasStrength = true
  }

  if (hasStrength && hasCardio) return `${countLabel} · Strength & cardio`
  if (hasStrength) return `${countLabel} · Strength`
  return `${countLabel} · Cardio`
}

export function formatMoveWorkload(move: Move): string {
  const category = moveCategory(move)
  if (category === 'run') {
    const sec = Math.max(0, move.seconds ?? 0)
    if (sec === 0) return 'Timed'
    if (sec < 60) return `${sec} sec`
    const mins = Math.round((sec / 60) * 10) / 10
    return `${mins} min`
  }

  const metrics = moveMetrics(move)
  const sets = metrics.sets
  const setLabel = `${sets} ${sets === 1 ? 'set' : 'sets'}`

  if (move.series?.length) {
    const uniqueReps = new Set(move.series.map((s) => s.reps).filter((r) => r > 0))
    if (uniqueReps.size === 1) {
      const reps = [...uniqueReps][0]
      return `${setLabel} · ${reps} ${reps === 1 ? 'rep' : 'reps'}`
    }
    return setLabel
  }

  if (move.reps != null && move.reps > 0) {
    return `${setLabel} · ${move.reps} ${move.reps === 1 ? 'rep' : 'reps'}`
  }

  return setLabel
}

const IGNORED_WORDS = new Set(['&', '+', '-', '/', 'and', 'of', 'the', 'day'])

export function abbreviateWorkoutName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '—'

  const words = trimmed
    .split(/\s+/)
    .filter((w) => w.length > 0 && !IGNORED_WORDS.has(w.toLowerCase()))

  if (words.length === 0) return trimmed.slice(0, 3).toUpperCase()

  const meaningful =
    words.length >= 2 && words[words.length - 1].length === 1
      ? words.slice(0, -1)
      : words

  if (meaningful.length >= 2) {
    return meaningful
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('')
  }

  const single = meaningful[0]
  return single.length <= 4 ? single : single.slice(0, 4)
}

export function formatHistoryDateHeader(day: string, today: string): string {
  const weekdayName = days[weekday(day)].toUpperCase()
  const parsed = new Date(day + 'T12:00')
  const dayNum = parsed.getDate()
  const monthName = parsed.toLocaleDateString('en', { month: 'long' }).toUpperCase()
  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return sameYear
    ? `${weekdayName} · ${dayNum} ${monthName}`
    : `${weekdayName} · ${dayNum} ${monthName} ${day.slice(0, 4)}`
}

export interface HistorySessionGroup {
  day: string
  header: string
  sessions: Row<'sessions'>[]
}

export function groupWorkoutHistory(
  sessions: readonly Row<'sessions'>[],
  today: string,
): HistorySessionGroup[] {
  const deduped = new Map<string, Row<'sessions'>>()
  const sorted = sessions
    .filter((s) => s.finished != null)
    .toSorted(
      (a, b) =>
        b.day.localeCompare(a.day) ||
        (b.finished ?? b.created_at).localeCompare(a.finished ?? a.created_at),
    )

  for (const s of sorted) {
    if (!deduped.has(s.id)) deduped.set(s.id, s)
  }

  const groups: HistorySessionGroup[] = []
  const byDay = new Map<string, HistorySessionGroup>()

  for (const session of deduped.values()) {
    let group = byDay.get(session.day)
    if (!group) {
      group = {
        day: session.day,
        header: formatHistoryDateHeader(session.day, today),
        sessions: [],
      }
      byDay.set(session.day, group)
      groups.push(group)
    }
    group.sessions.push(session)
  }

  return groups
}

export interface HistorySessionSummary {
  completedCount: number
  skippedCount: number
  totalCount: number
  completionPercent: number
  statusLabel: string
  tone: 'complete' | 'partial' | 'skipped'
  durationLabel: string | null
  completedTimeLabel: string | null
  isCardioOnly: boolean
}

export function describeHistorySession(
  session: Row<'sessions'>,
  timeZone: string,
): HistorySessionSummary {
  const totalCount = session.items.length
  const completedCount = done(session.items)
  const skippedCount = session.items.filter((m) => m.result === 'skip').length
  const completionPercent = percent(completedCount, totalCount)

  let statusLabel = 'Skipped'
  let tone: HistorySessionSummary['tone'] = 'skipped'

  if (totalCount > 0 && completedCount === totalCount) {
    statusLabel = 'Fully completed'
    tone = 'complete'
  } else if (completedCount > 0 && skippedCount > 0) {
    statusLabel = `${skippedCount} skipped`
    tone = 'partial'
  } else if (completedCount > 0) {
    statusLabel = 'Partially completed'
    tone = 'partial'
  }

  let durationLabel: string | null = null
  if (session.finished && Number.isFinite(Date.parse(session.created_at)) && Number.isFinite(Date.parse(session.finished))) {
    const seconds = elapsedSeconds(session.created_at, session.finished)
    if (seconds > 0) {
      durationLabel = seconds >= 60 ? `${Math.round(seconds / 60)} min` : formatDuration(seconds)
    }
  }

  let completedTimeLabel: string | null = null
  if (session.finished && Number.isFinite(Date.parse(session.finished))) {
    completedTimeLabel = localTime(new Date(session.finished), timeZone)
  }

  const isCardioOnly =
    session.items.length > 0 && session.items.every((m) => moveCategory(m) === 'run')

  return {
    completedCount,
    skippedCount,
    totalCount,
    completionPercent,
    statusLabel,
    tone,
    durationLabel,
    completedTimeLabel,
    isCardioOnly,
  }
}

export function formatSessionOriginLabel(sessionDay: string, today: string): string | null {
  if (sessionDay === today) return null
  return `Started ${dateLabel(sessionDay)}`
}
