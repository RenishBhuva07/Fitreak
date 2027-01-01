import { Drop, ForkKnife, Pill, TrendUp } from '@phosphor-icons/react'
import { percent } from '../../shared/model'
import { RollingNumber } from '../../shared/RollingNumber'
import type { PeriodComparison } from '../../shared/reports'
import { EmptyMetric } from '../../shared/ui'
import { formatHydrationTotal } from './weeklyReportHelpers'

export function WeeklyHabitMetrics({ comparison }: { comparison: PeriodComparison }) {
  const { current, hasPrevious, waterGoalDaysDelta, supplementAdherenceDelta } = comparison
  const hydration = formatHydrationTotal(current.waterTotalMl)
  const hydrationGoalPct = current.range.length
    ? percent(current.waterGoalDays, current.range.length)
    : 0
  const nutritionLoggedPct = current.range.length
    ? percent(current.nutritionLoggedDays, current.range.length)
    : 0

  return (
    <section className="report-section" aria-labelledby="report-habits-heading">
      <h2 id="report-habits-heading" className="report-section-title">
        Daily habits
      </h2>

      <div className="grid report-metrics-grid">
        <article className="panel report-card">
          <span className="report-card-watermark" aria-hidden="true">
            <Drop size={76} weight="duotone" />
          </span>
          <div className="report-card-content">
            <span className="report-card-label">Hydration</span>

            {current.range.length > 0 ? (
              <>
                <div className="score report-card-value">
                  <RollingNumber value={hydration.value} />
                  <small>{hydration.unit}</small>
                </div>
                <p className="report-card-sub">Total water intake</p>

                <div className="report-card-footer">
                  <div
                    className="bar report-card-bar"
                    role="progressbar"
                    aria-label="Daily hydration goals reached"
                    aria-valuenow={current.waterGoalDays}
                    aria-valuemin={0}
                    aria-valuemax={current.range.length}
                  >
                    <i style={{ transform: `scaleX(${hydrationGoalPct / 100})` }} />
                  </div>
                  <small className="report-card-foot-note">
                    {current.waterGoalDays} of {current.range.length} daily{' '}
                    {current.range.length === 1 ? 'goal' : 'goals'} reached
                  </small>
                  {hasPrevious && waterGoalDaysDelta > 0 && (
                    <span className="report-comparison is-positive">
                      <TrendUp size={14} weight="bold" aria-hidden="true" />
                      <span>
                        +{waterGoalDaysDelta} hydration{' '}
                        {waterGoalDaysDelta === 1 ? 'goal' : 'goals'} reached
                      </span>
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <EmptyMetric unit="L" label="Hydration" />
                <p className="report-card-sub">No eligible days</p>
              </>
            )}
          </div>
        </article>

        <article className="panel report-card">
          <span className="report-card-watermark" aria-hidden="true">
            <ForkKnife size={76} weight="duotone" />
          </span>
          <div className="report-card-content">
            <span className="report-card-label">Nutrition</span>

            {current.range.length > 0 ? (
              <>
                <div className="score report-card-value">
                  <RollingNumber value={current.nutritionLoggedDays} />
                  <small>{current.nutritionLoggedDays === 1 ? 'day' : 'days'}</small>
                </div>
                <p className="report-card-sub">
                  {current.nutritionLoggedDays === 0
                    ? 'No meals logged yet'
                    : `${current.nutritionGoalDays} of ${current.nutritionLoggedDays} within calorie goal · Avg ${current.nutritionAvgKcal} kcal/day`}
                </p>

                <div className="report-card-footer">
                  <div
                    className="bar report-card-bar"
                    role="progressbar"
                    aria-label="Nutrition days logged"
                    aria-valuenow={current.nutritionLoggedDays}
                    aria-valuemin={0}
                    aria-valuemax={current.range.length}
                  >
                    <i style={{ transform: `scaleX(${nutritionLoggedPct / 100})` }} />
                  </div>
                  <small className="report-card-foot-note">
                    Days logged ({current.nutritionLoggedDays} of {current.range.length})
                  </small>
                </div>
              </>
            ) : (
              <>
                <EmptyMetric unit="days" label="Nutrition" />
                <p className="report-card-sub">No eligible days</p>
              </>
            )}
          </div>
        </article>
      </div>

      <article className="panel report-card report-card-full">
        <span className="report-card-watermark" aria-hidden="true">
          <Pill size={76} weight="duotone" />
        </span>
        <div className="report-card-content">
          <span className="report-card-label">Supplement consistency</span>

          {current.supplementScheduled > 0 ? (
            <>
              <div className="report-supp-header">
                <div className="score report-card-value">
                  <RollingNumber value={current.supplementAdherencePercent} />
                  <small>%</small>
                </div>
                <span className="report-supp-doses">
                  {current.supplementTaken} of {current.supplementScheduled}{' '}
                  {current.supplementScheduled === 1 ? 'dose' : 'doses'}
                </span>
              </div>

              <div
                className="bar report-card-bar"
                role="progressbar"
                aria-label="Supplement consistency"
                aria-valuenow={current.supplementAdherencePercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i
                  style={{
                    transform: `scaleX(${current.supplementAdherencePercent / 100})`,
                  }}
                />
              </div>

              <div className="report-supp-footer">
                <p className="report-card-sub">
                  {current.supplementAdherencePercent === 100
                    ? 'Every scheduled dose logged.'
                    : current.supplementTaken > 0
                      ? 'Steady daily progress.'
                      : 'Small habits make a difference.'}
                </p>
                {hasPrevious &&
                  comparison.previous.supplementScheduled > 0 &&
                  supplementAdherenceDelta > 0 && (
                    <span className="report-comparison is-positive">
                      <TrendUp size={14} weight="bold" aria-hidden="true" />
                      <span>+{supplementAdherenceDelta} percentage points</span>
                    </span>
                  )}
              </div>
            </>
          ) : (
            <>
              <EmptyMetric unit="%" label="Supplements" />
              <p className="report-card-sub">No scheduled doses</p>
            </>
          )}
        </div>
      </article>
    </section>
  )
}
