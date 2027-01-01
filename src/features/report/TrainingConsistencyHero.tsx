import { RollingNumber } from '../../shared/RollingNumber'
import type { WeeklyReportSummary } from '../../shared/reports'
import { EmptyMetric, Ring, StreakIcon } from '../../shared/ui'
import { getConsistencyMotivation } from './weeklyReportHelpers'

export function TrainingConsistencyHero({ report }: { report: WeeklyReportSummary }) {
  const motivation = getConsistencyMotivation(report)
  const hasTrainingDays = report.trainingDays > 0

  return (
    <section className="hero report-hero" aria-label="Training consistency">
      <div className="report-hero-top">
        <div className="report-hero-copy">
          <p className="report-hero-label">Training consistency</p>
          {hasTrainingDays ? (
            <>
              <div className="metric report-hero-metric">
                <RollingNumber value={report.workoutAdherencePercent} />
                <small>%</small>
              </div>
              <p className="report-hero-sub">
                {report.activeTrainingDays} of {report.trainingDays} training{' '}
                {report.trainingDays === 1 ? 'day' : 'days'}
                {report.recoveryLogged ? ' · Recovery logged' : ''}
              </p>
            </>
          ) : (
            <>
              <EmptyMetric variant="metric" unit="%" label="Training consistency" />
              <p className="report-hero-sub">
                No eligible training days in this week
                {report.recoveryLogged ? ' · Recovery logged' : ''}
              </p>
            </>
          )}
        </div>

        <Ring value={report.activeTrainingDays} total={report.trainingDays}>
          <span className="report-hero-ring-icon" aria-hidden="true">
            <StreakIcon size={28} filled={report.activeTrainingDays > 0} />
          </span>
        </Ring>
      </div>

      <div className="report-hero-divider" aria-hidden="true" />
      <p className="report-hero-motivation">{motivation}</p>
    </section>
  )
}
