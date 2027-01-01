import { Link } from 'react-router'
import { Barbell, Leaf } from '@phosphor-icons/react'
import { useFit } from '../../app/context'
import { activity, done, resolveWorkoutContext } from '../../shared/activity'
import { days, weekday } from '../../shared/model'
import { RollingNumber } from '../../shared/RollingNumber'
import StartWorkout from '../../shared/StartWorkout'
import { Button } from '../../shared/ui'
import { computeWorkoutMetrics, formatSessionOriginLabel } from './routineHelpers'

export function RoutineHero() {
  const { today, data, p, save } = useFit()
  const dayIdx = weekday(today)
  const { activeSession, todaySession, session, plan, items } = resolveWorkoutContext(data, today)

  const isRecovery = dayIdx === 6 && !activeSession
  const activityInfo = activity(data, today)
  const recoveryLogged = isRecovery && activityInfo.dates.has(today)

  const statusLabel = isRecovery
    ? 'Recovery day'
    : activeSession
      ? 'In progress'
      : todaySession?.finished
        ? 'Completed'
        : 'Ready to start'

  const title = isRecovery
    ? 'Recovery day'
    : session?.name || plan?.name || p.focus[dayIdx] || 'Plan your training'

  const originLabel = activeSession ? formatSessionOriginLabel(activeSession.day, today) : null

  const motivation = isRecovery
    ? 'Rest today. Rise stronger tomorrow.'
    : activeSession
      ? originLabel
        ? `Pick up where you left off · ${originLabel}.`
        : 'Every rep counts.'
      : todaySession?.finished
        ? 'You showed up. You delivered.'
        : items.length > 0
          ? 'Ready to put in the work?'
          : 'Add exercises to your plan to begin.'

  const metrics = computeWorkoutMetrics(items)
  const hasSessionProgress = !isRecovery && Boolean(session) && items.length > 0
  const completedCount = hasSessionProgress ? done(items) : 0
  const skippedCount = hasSessionProgress
    ? items.filter((item) => item.result === 'skip').length
    : 0
  const progressRatio = items.length > 0 ? completedCount / items.length : 0

  return (
    <section
      className="hero routine-hero"
      aria-label={`${days[dayIdx]} ${statusLabel}: ${title}`}
    >
      <span className="routine-hero-watermark" aria-hidden="true">
        {isRecovery ? (
          <Leaf size={136} weight="duotone" />
        ) : (
          <Barbell size={136} weight="duotone" />
        )}
      </span>

      <div className="routine-hero-content">
        <p className="routine-hero-status">
          {days[dayIdx].toUpperCase()} · {statusLabel}
        </p>

        <h2 className="routine-hero-title">{title}</h2>
        <p className="routine-hero-copy">{motivation}</p>

        {!isRecovery && items.length > 0 && (
          <div className="routine-hero-metrics">
            <div className="routine-hero-metric">
              <RollingNumber value={metrics.exerciseCount} className="score routine-hero-number" />
              <span className="routine-hero-metric-label">
                {metrics.exerciseCount === 1 ? 'Exercise' : 'Exercises'}
              </span>
            </div>

            {metrics.strengthSets > 0 && (
              <div className="routine-hero-metric">
                <RollingNumber value={metrics.strengthSets} className="score routine-hero-number" />
                <span className="routine-hero-metric-label">
                  {metrics.strengthSets === 1 ? 'Strength set' : 'Strength sets'}
                </span>
              </div>
            )}

            {metrics.cardioMinutes > 0 && (
              <div className="routine-hero-metric">
                <RollingNumber
                  value={metrics.cardioMinutes}
                  className="score routine-hero-number"
                />
                <span className="routine-hero-metric-label">Cardio min</span>
              </div>
            )}
          </div>
        )}

        {hasSessionProgress && (
          <div className="routine-hero-progress">
            <div className="routine-hero-progress-row">
              <span>Workout progress</span>
              <strong>
                {completedCount} of {items.length}
                {skippedCount > 0 ? ` · ${skippedCount} skipped` : ''}
              </strong>
            </div>
            <div
              className="bar routine-hero-bar"
              role="progressbar"
              aria-label="Workout progress"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={items.length}
            >
              <i style={{ transform: `scaleX(${progressRatio})` }} />
            </div>
          </div>
        )}

        <div className="routine-hero-action">
          {isRecovery ? (
            recoveryLogged ? (
              <Link className="button dark" to="/today">
                <Leaf size={18} weight="fill" />
                View recovery
              </Link>
            ) : (
              <Button
                className="dark"
                onClick={() =>
                  save(
                    'recoveries',
                    {},
                    (activityInfo.current + 1) % 7 === 0 ? 'milestone' : 'goal',
                  )
                }
              >
                <Leaf size={18} weight="fill" />
                Log Recovery
              </Button>
            )
          ) : (
            <StartWorkout review />
          )}
        </div>
      </div>
    </section>
  )
}
