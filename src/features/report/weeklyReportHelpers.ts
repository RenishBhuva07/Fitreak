import { done } from '../../shared/activity'
import { shift, type Data } from '../../shared/model'
import type { PeriodComparison, WeeklyReportSummary } from '../../shared/reports'

export function formatWeekNavigatorLabel(weekStart: string, currentWeekStart: string): string {
  if (weekStart === currentWeekStart) return 'This week'
  if (weekStart === shift(currentWeekStart, -7)) return 'Last week'
  const d = new Date(`${weekStart}T12:00:00Z`)
  const formatted = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(d)
  return `Week of ${formatted}`
}

export function formatWeekDateRange(weekStart: string, weekEnd: string): string {
  const start = new Date(`${weekStart}T12:00:00Z`)
  const end = new Date(`${weekEnd}T12:00:00Z`)
  const sameYear = weekStart.slice(0, 4) === weekEnd.slice(0, 4)

  const startStr = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(start)

  const endStr = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(end)

  return `${startStr} – ${endStr}`
}

export interface FormattedDurationParts {
  parts: Array<{ value: number; unit: 'h' | 'm' | 'min' | 'sec' }>
  accessible: string
}

export function formatTrainingTime(totalSeconds: number): FormattedDurationParts {
  const safe = Math.max(0, Math.floor(totalSeconds))
  if (safe < 60) {
    return {
      parts: [{ value: safe, unit: 'sec' }],
      accessible: `${safe} ${safe === 1 ? 'second' : 'seconds'}`,
    }
  }
  if (safe < 3600) {
    const mins = Math.floor(safe / 60)
    return {
      parts: [{ value: mins, unit: 'min' }],
      accessible: `${mins} ${mins === 1 ? 'minute' : 'minutes'}`,
    }
  }
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  return {
    parts: [
      { value: hours, unit: 'h' },
      { value: mins, unit: 'm' },
    ],
    accessible: `${hours} ${hours === 1 ? 'hour' : 'hours'} ${mins} ${mins === 1 ? 'minute' : 'minutes'}`,
  }
}

export function formatHydrationTotal(totalMl: number): { value: number; unit: 'L' | 'ml' } {
  const safe = Math.max(0, totalMl)
  if (safe >= 1000) {
    return {
      value: +(safe / 1000).toFixed(1),
      unit: 'L',
    }
  }
  return {
    value: Math.round(safe),
    unit: 'ml',
  }
}

export function getConsistencyMotivation(report: WeeklyReportSummary): string {
  if (report.trainingDays === 0) {
    return report.recoveryLogged
      ? 'Rest and recovery support every strong week.'
      : 'A new week. A fresh opportunity.'
  }
  if (report.activeTrainingDays === report.trainingDays) {
    return 'You made time for every planned session.'
  }
  if (report.workoutAdherencePercent >= 75) {
    return 'Consistency looks good on you.'
  }
  if (report.activeTrainingDays > 0) {
    return 'Every session is a step forward.'
  }
  return report.isCurrentWeek
    ? 'A new week. A fresh opportunity.'
    : 'Every new week brings a fresh start.'
}

export interface WeeklyReviewContent {
  headline: string
  body: string
  nextFocus: string | null
  tone: 'celebration' | 'steady' | 'fresh'
}

export function buildWeeklyReview(
  comparison: PeriodComparison,
  data: Data,
): WeeklyReviewContent {
  const { current, hasPrevious, waterGoalDaysDelta } = comparison
  const hasPriorSessions = data.sessions.some(
    (s) => s.finished && done(s.items) > 0 && s.day < current.weekStart,
  )
  const isFirstTrainingWeek = current.workoutsCompleted > 0 && !hasPriorSessions

  const hasAnyActivity =
    current.workoutsCompleted > 0 ||
    current.runningMinutes > 0 ||
    current.waterTotalMl > 0 ||
    current.nutritionLoggedDays > 0 ||
    current.supplementTaken > 0 ||
    current.recoveryLogged

  let headline: string
  let body: string
  let tone: WeeklyReviewContent['tone']

  if (!hasAnyActivity) {
    headline = 'A fresh opportunity.'
    body = current.isCurrentWeek
      ? 'The week is underway — log a workout or daily habit whenever you are ready.'
      : 'Every new week is another chance to find your rhythm.'
    tone = 'fresh'
  } else if (isFirstTrainingWeek) {
    headline = 'Every strong routine starts somewhere.'
    body = "You've taken the first step. Keep building from here."
    tone = 'celebration'
  } else if (current.personalRecords.length > 0) {
    headline = 'Stronger than before.'
    body = `You set ${current.personalRecords.length} new personal ${current.personalRecords.length === 1 ? 'record' : 'records'} this week. Your steady work is paying off.`
    tone = 'celebration'
  } else if (
    current.trainingDays > 0 &&
    current.activeTrainingDays === current.trainingDays &&
    !current.isCurrentWeek
  ) {
    headline = 'Consistency looks good on you.'
    body = "You made time for every planned training day. That's something worth celebrating."
    tone = 'celebration'
  } else if (hasPrevious && waterGoalDaysDelta > 0 && current.workoutsCompleted === 0) {
    headline = 'Small habits. Stronger foundations.'
    body = 'Your hydration habits are becoming more consistent.'
    tone = 'steady'
  } else if (current.workoutsCompleted > 0) {
    const durationPhrase =
      current.totalDurationSeconds >= 3600
        ? ' and over an hour of training'
        : current.totalDurationSeconds >= 60
          ? ` and ${Math.floor(current.totalDurationSeconds / 60)} minutes of training`
          : ''
    headline = 'Every session counts.'
    body = current.isCurrentWeek
      ? `You've logged ${current.workoutsCompleted} ${current.workoutsCompleted === 1 ? 'workout' : 'workouts'}${durationPhrase} so far. Keep building your rhythm, one session at a time.`
      : `You put in ${current.workoutsCompleted} ${current.workoutsCompleted === 1 ? 'workout' : 'workouts'}${durationPhrase}. Keep building your rhythm, one session at a time.`
    tone = 'steady'
  } else {
    headline = 'Small habits. Stronger foundations.'
    body = current.isCurrentWeek
      ? 'Your daily logs are adding up as the week unfolds.'
      : 'Every logged habit helps build lasting consistency.'
    tone = 'steady'
  }

  // Select at most one contextual Next focus when supported by sufficient data
  let nextFocus: string | null = null
  if (current.range.length > 0) {
    const hasWaterGoal = (data.profiles[0]?.water ?? 0) > 0 || data.goal_history.length > 0
    const trainingComplete =
      current.trainingDays === 0 || current.activeTrainingDays >= current.trainingDays
    const hydrationConsistent = !hasWaterGoal || current.waterGoalDays >= Math.ceil(current.range.length * 0.6)
    const nutritionConsistent = current.nutritionLoggedDays >= Math.ceil(current.range.length * 0.5)
    const supplementsConsistent =
      current.supplementScheduled === 0 || current.supplementAdherencePercent >= 80

    if (!trainingComplete && current.trainingDays > 0 && current.activeTrainingDays === 0) {
      nextFocus = 'Start with one planned training session to build momentum.'
    } else if (hasWaterGoal && current.waterTotalMl === 0) {
      nextFocus = 'Make hydration logging a regular part of your daily routine.'
    } else if (!hydrationConsistent && hasWaterGoal) {
      nextFocus = 'Build a consistent hydration habit alongside your training.'
    } else if (!nutritionConsistent && current.nutritionLoggedDays === 0 && current.workoutsCompleted > 0) {
      nextFocus = 'Log your meals on training days to round out your weekly picture.'
    } else if (!supplementsConsistent && current.supplementScheduled > 0) {
      nextFocus = 'Keep your scheduled supplement doses on track each day.'
    } else if (!trainingComplete) {
      nextFocus = 'Aim to stay steady with your remaining planned training days.'
    } else if (hasAnyActivity) {
      nextFocus = "Keep the rhythm you've built."
    }
  }

  return {
    headline,
    body,
    nextFocus,
    tone,
  }
}
