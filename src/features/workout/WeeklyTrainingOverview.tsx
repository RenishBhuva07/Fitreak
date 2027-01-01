import { Barbell, CalendarBlank, Leaf, PersonSimpleRun } from '@phosphor-icons/react'
import { useFit } from '../../app/context'
import { days, weekday } from '../../shared/model'
import { moveCategory } from '../../shared/progression'
import { abbreviateWorkoutName } from './routineHelpers'

export function WeeklyTrainingOverview() {
  const { today, data, p } = useFit()
  const currentDayIdx = weekday(today)

  return (
    <section className="panel routine-week-panel" aria-labelledby="routine-week-heading">
      <div className="routine-section-header">
        <h2 id="routine-week-heading">Your week</h2>
        <small>Training split</small>
      </div>

      <div className="routine-week-grid">
        {days.map((dayName, idx) => {
          const plan = data.plans.find((entry) => entry.weekday === idx)
          const isToday = idx === currentDayIdx
          const isRecovery = idx === 6 && !plan?.items.length
          const rawName = plan?.name?.trim() || (idx < 6 ? p.focus[idx]?.trim() : '') || ''
          const hasTraining = Boolean(plan?.items.length || rawName) && !isRecovery
          const isCardioOnly =
            Boolean(plan?.items.length) &&
            plan!.items.every((move) => moveCategory(move) === 'run')

          const shortLabel = isRecovery
            ? 'Rest'
            : hasTraining
              ? abbreviateWorkoutName(rawName)
              : '—'

          const fullDescription = isRecovery
            ? `${dayName}: Recovery day`
            : hasTraining
              ? `${dayName}: ${rawName}${plan?.items.length ? ` (${plan.items.length} exercises)` : ''}`
              : `${dayName}: No workout planned`

          return (
            <div
              key={dayName}
              className={[
                'routine-week-tile',
                isToday ? 'is-today' : '',
                isRecovery ? 'is-recovery' : '',
                !hasTraining && !isRecovery ? 'is-empty' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={fullDescription}
              aria-current={isToday ? 'date' : undefined}
              title={fullDescription}
            >
              <span className="routine-week-day">{dayName.slice(0, 3)}</span>
              <span className="routine-week-icon" aria-hidden="true">
                {isRecovery ? (
                  <Leaf size={16} weight={isToday ? 'fill' : 'duotone'} />
                ) : hasTraining ? (
                  isCardioOnly ? (
                    <PersonSimpleRun size={16} weight={isToday ? 'fill' : 'duotone'} />
                  ) : (
                    <Barbell size={16} weight={isToday ? 'fill' : 'duotone'} />
                  )
                ) : (
                  <CalendarBlank size={16} weight="duotone" />
                )}
              </span>
              <strong className="routine-week-code">{shortLabel}</strong>
            </div>
          )
        })}
      </div>
    </section>
  )
}
