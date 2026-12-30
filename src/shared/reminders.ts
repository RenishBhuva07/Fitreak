import { weekday, on, week, type Alerts, type Data } from './model'
import { activity, doses } from './activity'
export function due(alerts: Alerts, data: Data, day: string, time: string) {
  const sunday = weekday(day) === 6,
    notices: string[] = []
  if (sunday && alerts.Sunday === time)
    notices.push(
      'Weekly progress · ' +
        week(day).filter((x) => activity(data, day).dates.has(x)).length +
        ' active days',
    )
  if (!sunday && alerts.Workout === time && !on(data.sessions, day).some((x) => x.finished))
    notices.push('Review today’s workout')
  if (alerts.Water === time) notices.push('Review your water log')
  if (
    alerts.Supplements &&
    doses(data, day).some((x) => !x.s.archived && x.s.remind && !x.log && x.slot === time)
  )
    notices.push('Review scheduled supplements')
  return notices
}
