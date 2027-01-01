import { Trophy } from '@phosphor-icons/react'
import { dateLabel } from '../../shared/model'
import type { SessionAchievement } from '../../shared/progression'
import { EmptyState } from '../../shared/ui'

export function PersonalRecordsSection({
  records,
}: {
  records: Array<SessionAchievement & { day: string }>
}) {
  return (
    <section className="report-section" aria-labelledby="report-records-heading">
      <div className="report-section-header">
        <h2 id="report-records-heading" className="report-section-title">
          Personal records
        </h2>
        {records.length > 0 && (
          <small className="report-section-badge">
            <Trophy size={14} weight="fill" aria-hidden="true" />
            New personal bests
          </small>
        )}
      </div>

      {records.length > 0 ? (
        <div className="panel report-records-panel">
          <ul className="report-records-list">
            {records.map((pr, idx) => (
              <li key={`${pr.name}-${pr.day}-${idx}`} className="report-record-row">
                <span className="report-record-icon" aria-hidden="true">
                  <Trophy size={18} weight="duotone" />
                </span>
                <div className="report-record-main">
                  <strong>{pr.name}</strong>
                  <small>{dateLabel(pr.day)}</small>
                </div>
                <span className="report-record-detail">{pr.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState
          variant="compact"
          icon={<Trophy size={20} weight="duotone" />}
          title="Your next best is ahead."
          description="No new personal records this week."
        />
      )}
    </section>
  )
}
