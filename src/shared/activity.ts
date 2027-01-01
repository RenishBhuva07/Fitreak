import {
  on,
  shift,
  sum,
  weekday,
  type Data,
  type Move,
  type Profile,
  type Schedule,
  type Row,
} from './model'

export const done = (items: Move[]) => items.filter((x) => x.result === 'done').length

export type DayStatus =
  | 'PreJoin'
  | 'Future'
  | 'Recovery'
  | 'Complete'
  | 'Partial'
  | 'Skipped'
  | 'Today'
  | 'Scheduled'
  | 'Missed'

export function joinDay(data: Pick<Data, 'profiles'>, today: string): string {
  return data.profiles[0]?.day || today
}

export function eligibleDays(startDay: string, today: string, dates: readonly string[]): string[] {
  return dates.filter((d) => d >= startDay && d <= today)
}

export function qualifyingSessions(
  sessions: readonly Row<'sessions'>[],
  range?: readonly string[],
): Row<'sessions'>[] {
  return sessions.filter(
    (x) => x.finished && done(x.items) > 0 && (!range || range.includes(x.day)),
  )
}

export function activity(data: Pick<Data, 'sessions' | 'recoveries'>, today: string) {
  const dates = new Set(
    [
      ...data.sessions.filter((x) => x.finished && done(x.items) > 0 && weekday(x.day) !== 6),
      ...data.recoveries.filter((x) => weekday(x.day) === 6),
    ]
      .map((x) => x.day)
      .filter((d) => d <= today),
  )
  let last = '',
    current = 0,
    longest = 0
  for (const d of [...dates].sort()) {
    current = last && shift(last, 1) === d ? current + 1 : 1
    longest = Math.max(current, longest)
    last = d
  }
  if (last < shift(today, -1)) current = 0
  return { current, longest, dates }
}

export function dayStatus(
  data: Pick<Data, 'profiles' | 'sessions' | 'recoveries'>,
  day: string,
  today: string,
): DayStatus {
  const start = joinDay(data, today)
  if (day < start) return 'PreJoin'
  if (day > today) return 'Future'
  const a = activity(data, today)
  if (a.dates.has(day)) return weekday(day) === 6 ? 'Recovery' : 'Complete'
  const daySessions = on(data.sessions, day)
  if (daySessions.some((s) => !s.finished)) return 'Partial'
  if (daySessions.some((s) => s.finished && done(s.items) === 0)) return 'Skipped'
  if (day === today) return 'Today'
  if (weekday(day) === 6) return 'Scheduled'
  return 'Missed'
}

export function goalForDay(
  history: readonly Pick<Row<'goal_history'>, 'day' | 'created_at' | 'water' | 'calories'>[] | undefined,
  fallback: Pick<Profile, 'water' | 'calories'>,
  day: string,
): { water: number; calories: number } {
  if (!history?.length) return { water: fallback.water, calories: fallback.calories }
  const applicable = history
    .filter((g) => g.day <= day)
    .sort((a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at))
  const match = applicable[0]
  return match
    ? { water: match.water, calories: match.calories }
    : { water: fallback.water, calories: fallback.calories }
}

export function resolveWorkoutContext(
  data: Pick<Data, 'plans' | 'sessions'>,
  today: string,
) {
  const activeSession = data.sessions.find((x) => !x.finished) ?? null
  const todaySession = on(data.sessions, today)[0] ?? null
  const session = activeSession ?? todaySession
  const plan = data.plans.find((x) => x.weekday === weekday(today)) ?? null
  const items = session?.items ?? plan?.items ?? []
  return { activeSession, todaySession, session, plan, items }
}

export function slots(history: Schedule[], day: string) {
  const s = history.findLast((s) => s.from <= day)
  return s?.days.includes(weekday(day)) ? s.times : []
}

export function doses(data: Pick<Data, 'supplements' | 'intakes'>, day: string) {
  return data.supplements.flatMap((s) =>
    slots(s.history, day).map((slot) => ({
      s,
      slot,
      log: on(data.intakes, day).find(
        (x) => x.supplement_id === s.id && x.slot.slice(0, 5) === slot,
      ),
    })),
  )
}

export function weight(rows: Row<'weights'>[], base: number) {
  return rows.toSorted((a, b) => Date.parse(b.measured) - Date.parse(a.measured))[0]?.kg ?? base
}

export function weightSummary(rows: readonly Row<'weights'>[], base: number) {
  const sorted = rows.toSorted((a, b) => Date.parse(b.measured) - Date.parse(a.measured))
  const latest = sorted[0]
  const previous = sorted[1]
  const current = latest?.kg ?? base
  const delta = latest && previous ? +(latest.kg - previous.kg).toFixed(2) : null
  return {
    current,
    hasLogs: sorted.length > 0,
    previous: previous?.kg ?? null,
    delta,
  }
}

export function treadmillSummary(rows: readonly Row<'treadmill'>[], day: string) {
  const unique = new Map<string, Row<'treadmill'>>()
  for (const row of on(rows as Row<'treadmill'>[], day)) {
    const key = row.id || `${row.day}:${row.created_at}:${row.minutes}:${row.kcal}:${row.distance ?? ''}`
    if (!unique.has(key)) unique.set(key, row)
  }
  const dayRows = [...unique.values()]
  const sessionCount = dayRows.length
  if (sessionCount === 0) {
    return {
      sessionCount: 0,
      hasSessions: false,
      minutes: null as number | null,
      distance: null as number | null,
      kcal: null as number | null,
    }
  }
  const minuteRows = dayRows.filter((x) => typeof x.minutes === 'number' && Number.isFinite(x.minutes))
  const distanceRows = dayRows.filter(
    (x) => typeof x.distance === 'number' && Number.isFinite(x.distance),
  )
  const kcalRows = dayRows.filter((x) => typeof x.kcal === 'number' && Number.isFinite(x.kcal))
  return {
    sessionCount,
    hasSessions: true,
    minutes: minuteRows.length ? sum(minuteRows, (x) => x.minutes) : null,
    distance: distanceRows.length ? sum(distanceRows, (x) => x.distance as number) : null,
    kcal: kcalRows.length ? sum(kcalRows, (x) => x.kcal) : null,
  }
}

export const swipe = (x: number, v: number) =>
  Math.abs(x) > 85 || (Math.abs(x) > 24 && v * Math.sign(x) > 500)
    ? x > 0
      ? 'done'
      : 'skip'
    : null

export function change(items: Move[], i: number, result?: Move['result']) {
  return items.map((x, j) => (i === j ? { ...x, result } : x))
}
