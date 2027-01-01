import { ArrowDownRight, ArrowUpRight, Barbell, Equals, Timer } from '@phosphor-icons/react'
import { RollingNumber } from '../../shared/RollingNumber'
import type { PeriodComparison } from '../../shared/reports'
import { EmptyMetric } from '../../shared/ui'
import { formatTrainingTime } from './weeklyReportHelpers'

function NeutralComparison({
  delta,
  positiveText,
  negativeText,
  equalText,
}: {
  delta: number
  positiveText: string
  negativeText: string
  equalText: string
}) {
  if (delta > 0) {
    return (
      <span className="report-comparison">
        <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
        <span>{positiveText}</span>
      </span>
    )
  }
  if (delta < 0) {
    return (
      <span className="report-comparison">
        <ArrowDownRight size={14} weight="bold" aria-hidden="true" />
        <span>{negativeText}</span>
      </span>
    )
  }
  return (
    <span className="report-comparison">
      <Equals size={14} weight="bold" aria-hidden="true" />
      <span>{equalText}</span>
    </span>
  )
}

export function WeeklyTrainingMetrics({ comparison }: { comparison: PeriodComparison }) {
  const { current, previous, hasPrevious, isEquivalentElapsed, workoutsDelta, durationDeltaMinutes } =
    comparison
  const periodSuffix = isEquivalentElapsed ? 'last week so far' : 'last week'
  const durationParts = formatTrainingTime(current.totalDurationSeconds)
  const hasDuration = current.workoutsCompleted > 0 && current.durationRecordedCount > 0
  const hasPartialDuration =
    hasDuration && current.durationRecordedCount < current.workoutsCompleted

  return (
    <section className="report-section" aria-labelledby="report-training-heading">
      <h2 id="report-training-heading" className="report-section-title">
        Training
      </h2>

      <div className="grid report-metrics-grid">
        <article className="panel report-card">
          <span className="report-card-watermark" aria-hidden="true">
            <Barbell size={76} weight="duotone" />
          </span>
          <div className="report-card-content">
            <span className="report-card-label">Workouts</span>

            {current.range.length > 0 ? (
              <>
                <div className="score report-card-value">
                  <RollingNumber value={current.workoutsCompleted} />
                </div>
                <p className="report-card-sub">
                  {current.exercisesCompleted}{' '}
                  {current.exercisesCompleted === 1 ? 'exercise' : 'exercises'} done
                </p>
              </>
            ) : (
              <>
                <EmptyMetric label="Workouts" />
                <p className="report-card-sub">No eligible days</p>
              </>
            )}

            {hasPrevious && current.range.length > 0 && (
              <div className="report-card-footer">
                <NeutralComparison
                  delta={workoutsDelta}
                  positiveText={`+${workoutsDelta} ${workoutsDelta === 1 ? 'workout' : 'workouts'} vs. ${periodSuffix}`}
                  negativeText={`${workoutsDelta} ${Math.abs(workoutsDelta) === 1 ? 'workout' : 'workouts'} vs. ${periodSuffix}`}
                  equalText={`Same as ${periodSuffix}`}
                />
              </div>
            )}
          </div>
        </article>

        <article className="panel report-card">
          <span className="report-card-watermark" aria-hidden="true">
            <Timer size={76} weight="duotone" />
          </span>
          <div className="report-card-content">
            <span className="report-card-label">Training time</span>

            {hasDuration ? (
              <>
                <div
                  className="score report-card-value report-duration-value"
                  aria-label={durationParts.accessible}
                >
                  {durationParts.parts.map((part, idx) => (
                    <span key={`${part.unit}-${idx}`} className="report-duration-part">
                      <span>{part.value}</span>
                      <small>{part.unit}</small>
                    </span>
                  ))}
                </div>
                <p className="report-card-sub">
                  {hasPartialDuration
                    ? `Active session time (${current.durationRecordedCount} of ${current.workoutsCompleted} timed)`
                    : 'Active session time'}
                </p>
              </>
            ) : (
              <>
                <EmptyMetric label="Training time" />
                <p className="report-card-sub">
                  {current.workoutsCompleted > 0
                    ? 'Duration unavailable'
                    : 'No completed workouts'}
                </p>
              </>
            )}

            {hasPrevious &&
              hasDuration &&
              previous.durationRecordedCount > 0 &&
              durationDeltaMinutes !== 0 && (
                <div className="report-card-footer">
                  <NeutralComparison
                    delta={durationDeltaMinutes}
                    positiveText={`${durationDeltaMinutes} min more training`}
                    negativeText={`${Math.abs(durationDeltaMinutes)} min less training`}
                    equalText={`Same as ${periodSuffix}`}
                  />
                </div>
              )}
          </div>
        </article>
      </div>
    </section>
  )
}
