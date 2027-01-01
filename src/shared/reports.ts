import { activity, done, doses, eligibleDays, goalForDay, joinDay, qualifyingSessions } from './activity'
import { on, percent, shift, sum, week, weekday, type Data, type Row } from './model'
import { sessionSummaryStats, type SessionAchievement } from './progression'

export interface WeeklyReportSummary {
  weekStart: string
  weekEnd: string
  range: string[]
  isCurrentWeek: boolean
  trainingDays: number
  activeTrainingDays: number
  workoutAdherencePercent: number
  recoveryLogged: boolean
  workoutsCompleted: number
  exercisesCompleted: number
  totalDurationSeconds: number
  durationRecordedCount: number
  totalVolumeKg: number
  runningMinutes: number
  runningDistanceKm: number
  waterGoalDays: number
  waterTotalMl: number
  nutritionLoggedDays: number
  nutritionGoalDays: number
  nutritionAvgKcal: number
  supplementTaken: number
  supplementScheduled: number
  supplementAdherencePercent: number
  personalRecords: Array<SessionAchievement & { day: string }>
  highlights: string[]
}

export interface PeriodComparison {
  hasPrevious: boolean
  isEquivalentElapsed: boolean
  current: WeeklyReportSummary
  previous: WeeklyReportSummary
  adherenceDelta: number
  workoutsDelta: number
  durationDeltaMinutes: number
  volumeDelta: number
  runningMinutesDelta: number
  waterGoalDaysDelta: number
  nutritionLoggedDaysDelta: number
  supplementAdherenceDelta: number
}

function dedupeSessions(sessions: readonly Row<'sessions'>[]): Row<'sessions'>[] {
  const seen = new Map<string, Row<'sessions'>>()
  for (const s of sessions) {
    if (!seen.has(s.id)) seen.set(s.id, s)
  }
  return [...seen.values()]
}

export function weeklyReport(
  data: Data,
  anchorDay: string,
  today: string,
  cutoffDay: string = today,
): WeeklyReportSummary {
  const fullWeek = week(anchorDay)
  const start = joinDay(data, today)
  const effectiveEnd = cutoffDay < today ? cutoffDay : today
  const range = eligibleDays(start, effectiveEnd, fullWeek)
  const weekStart = fullWeek[0]
  const weekEnd = fullWeek[6]
  const isCurrentWeek = week(today)[0] === weekStart

  const act = activity(data, today)
  const trainingDates = range.filter((d) => weekday(d) !== 6)
  const activeTrainingDays = trainingDates.filter((d) => act.dates.has(d)).length
  const workoutAdherencePercent = percent(activeTrainingDays, trainingDates.length)
  const recoveryLogged = range.some((d) => weekday(d) === 6 && act.dates.has(d))

  const sessions = dedupeSessions(qualifyingSessions(data.sessions, range))
  let exercisesCompleted = 0
  let totalDurationSeconds = 0
  let durationRecordedCount = 0
  let totalVolumeKg = 0
  const personalRecords: Array<SessionAchievement & { day: string }> = []

  for (const s of sessions) {
    const stats = sessionSummaryStats(s, data.sessions)
    exercisesCompleted += stats.completed
    if (stats.durationSeconds > 0) {
      totalDurationSeconds += stats.durationSeconds
      durationRecordedCount++
    }
    totalVolumeKg += stats.totalVolume
    for (const ach of stats.achievements) {
      if (ach.badge === 'New best') {
        personalRecords.push({ ...ach, day: s.day })
      }
    }
  }
  totalVolumeKg = Math.round(totalVolumeKg * 10) / 10

  const treadmillRows = range.flatMap((d) => on(data.treadmill, d))
  const runningMinutes = sum(treadmillRows, (r) => r.minutes)
  const runningDistanceKm = sum(treadmillRows, (r) => r.distance ?? 0)

  const profile = data.profiles[0]
  let waterGoalDays = 0
  let waterTotalMl = 0
  let nutritionLoggedDays = 0
  let nutritionGoalDays = 0
  let nutritionTotalKcal = 0

  for (const d of range) {
    const goals = goalForDay(data.goal_history, profile, d)
    const dayWater = sum(on(data.water, d), (r) => r.ml)
    waterTotalMl += dayWater
    if (goals.water > 0 && dayWater >= goals.water) waterGoalDays++

    const dayFoods = on(data.nutrition, d)
    if (dayFoods.length > 0) {
      const dayKcal = sum(dayFoods, (r) => r.kcal)
      nutritionLoggedDays++
      nutritionTotalKcal += dayKcal
      if (goals.calories > 0 && dayKcal <= goals.calories) nutritionGoalDays++
    }
  }
  const nutritionAvgKcal = nutritionLoggedDays
    ? Math.round(nutritionTotalKcal / nutritionLoggedDays)
    : 0

  let supplementTaken = 0
  let supplementScheduled = 0
  for (const d of range) {
    const dayDoses = doses(data, d).filter((x) => !x.s.archived)
    supplementScheduled += dayDoses.length
    supplementTaken += dayDoses.filter((x) => x.log).length
  }
  const supplementAdherencePercent = percent(supplementTaken, supplementScheduled)

  const highlights: string[] = []
  if (trainingDates.length > 0 && activeTrainingDays > 0) {
    highlights.push(
      `Trained ${activeTrainingDays} of ${trainingDates.length} eligible ${trainingDates.length === 1 ? 'day' : 'days'} (${workoutAdherencePercent}%).`,
    )
  }
  if (personalRecords.length > 0) {
    highlights.push(
      `Set ${personalRecords.length} new personal ${personalRecords.length === 1 ? 'record' : 'records'}.`,
    )
  }
  if (waterGoalDays > 0) {
    highlights.push(
      `Reached daily water goal on ${waterGoalDays} ${waterGoalDays === 1 ? 'day' : 'days'}.`,
    )
  }
  if (runningMinutes > 0) {
    highlights.push(
      `Logged ${runningMinutes} min${runningDistanceKm > 0 ? ` (${runningDistanceKm} km)` : ''} on the treadmill.`,
    )
  }
  if (recoveryLogged) {
    highlights.push('Logged Sunday recovery.')
  }

  return {
    weekStart,
    weekEnd,
    range,
    isCurrentWeek,
    trainingDays: trainingDates.length,
    activeTrainingDays,
    workoutAdherencePercent,
    recoveryLogged,
    workoutsCompleted: sessions.length,
    exercisesCompleted: exercisesCompleted || done(sessions.flatMap((s) => s.items)),
    totalDurationSeconds,
    durationRecordedCount,
    totalVolumeKg,
    runningMinutes,
    runningDistanceKm,
    waterGoalDays,
    waterTotalMl,
    nutritionLoggedDays,
    nutritionGoalDays,
    nutritionAvgKcal,
    supplementTaken,
    supplementScheduled,
    supplementAdherencePercent,
    personalRecords,
    highlights,
  }
}

export function periodComparison(
  data: Data,
  currentAnchor: string,
  previousAnchor: string,
  today: string,
): PeriodComparison {
  const current = weeklyReport(data, currentAnchor, today)
  const isEquivalentElapsed = current.isCurrentWeek && current.range.length < 7
  const prevCutoff = current.isCurrentWeek ? shift(today, -7) : today
  const previous = weeklyReport(data, previousAnchor, today, prevCutoff)
  return {
    hasPrevious: previous.range.length > 0,
    isEquivalentElapsed,
    current,
    previous,
    adherenceDelta: current.workoutAdherencePercent - previous.workoutAdherencePercent,
    workoutsDelta: current.workoutsCompleted - previous.workoutsCompleted,
    durationDeltaMinutes: Math.round(
      (current.totalDurationSeconds - previous.totalDurationSeconds) / 60,
    ),
    volumeDelta: Math.round((current.totalVolumeKg - previous.totalVolumeKg) * 10) / 10,
    runningMinutesDelta: Math.round((current.runningMinutes - previous.runningMinutes) * 10) / 10,
    waterGoalDaysDelta: current.waterGoalDays - previous.waterGoalDays,
    nutritionLoggedDaysDelta: current.nutritionLoggedDays - previous.nutritionLoggedDays,
    supplementAdherenceDelta:
      current.supplementAdherencePercent - previous.supplementAdherencePercent,
  }
}
