import { activity, done, doses, eligibleDays, goalForDay, joinDay, qualifyingSessions } from './activity'
import { on, percent, sum, week, weekday, type Data } from './model'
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
  current: WeeklyReportSummary
  previous: WeeklyReportSummary
  adherenceDelta: number
  workoutsDelta: number
  volumeDelta: number
  runningMinutesDelta: number
  waterGoalDaysDelta: number
  supplementAdherenceDelta: number
}

export function weeklyReport(
  data: Data,
  anchorDay: string,
  today: string,
): WeeklyReportSummary {
  const fullWeek = week(anchorDay)
  const start = joinDay(data, today)
  const range = eligibleDays(start, today, fullWeek)
  const weekStart = fullWeek[0]
  const weekEnd = fullWeek[6]
  const isCurrentWeek = week(today)[0] === weekStart

  const act = activity(data, today)
  const trainingDates = range.filter((d) => weekday(d) !== 6)
  const activeTrainingDays = trainingDates.filter((d) => act.dates.has(d)).length
  const workoutAdherencePercent = percent(activeTrainingDays, trainingDates.length)
  const recoveryLogged = range.some((d) => weekday(d) === 6 && act.dates.has(d))

  const sessions = qualifyingSessions(data.sessions, range)
  let exercisesCompleted = 0
  let totalDurationSeconds = 0
  let totalVolumeKg = 0
  const personalRecords: Array<SessionAchievement & { day: string }> = []

  for (const s of sessions) {
    const stats = sessionSummaryStats(s, data.sessions)
    exercisesCompleted += stats.completed
    totalDurationSeconds += stats.durationSeconds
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

    const dayKcal = sum(on(data.nutrition, d), (r) => r.kcal)
    if (dayKcal > 0) {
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
    highlights.push(`Reached daily water goal on ${waterGoalDays} ${waterGoalDays === 1 ? 'day' : 'days'}.`)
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
  const previous = weeklyReport(data, previousAnchor, today)
  return {
    hasPrevious: previous.range.length > 0,
    current,
    previous,
    adherenceDelta: current.workoutAdherencePercent - previous.workoutAdherencePercent,
    workoutsDelta: current.workoutsCompleted - previous.workoutsCompleted,
    volumeDelta: Math.round((current.totalVolumeKg - previous.totalVolumeKg) * 10) / 10,
    runningMinutesDelta: Math.round((current.runningMinutes - previous.runningMinutes) * 10) / 10,
    waterGoalDaysDelta: current.waterGoalDays - previous.waterGoalDays,
    supplementAdherenceDelta:
      current.supplementAdherencePercent - previous.supplementAdherencePercent,
  }
}
