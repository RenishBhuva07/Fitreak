import { Link } from 'react-router'
import { ArrowUpRight, CaretRight, Pill, Plus, TrendUp } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Bar, EmptyState, Header } from '../shared/ui'
import { RollingNumber } from '../shared/RollingNumber'
import { SupplementDoseTile } from '../shared/SupplementDoseTile'
import { useSupplementLogging } from '../shared/useSupplementLogging'
import { days, type Row } from '../shared/model'

function formatScheduleSummary(s: Row<'supplements'>): string {
  const latest = s.history.at(-1)
  if (!latest || !latest.days.length || !latest.times.length) {
    return s.dose || 'No schedule'
  }
  const dayLabel =
    latest.days.length === 7
      ? 'Daily'
      : latest.days.map((d) => days[d]?.slice(0, 3) ?? '').filter(Boolean).join(', ')
  const timeLabel = latest.times.map((t) => t.slice(0, 5)).join(', ')
  return [dayLabel, timeLabel, s.dose].filter(Boolean).join(' · ')
}

export default function Supplements() {
  const { data, p, today, save } = useFit()
  const { resolvedDoses, takenCount, totalCount, toggleDose } = useSupplementLogging(
    data,
    p,
    today,
    save,
  )

  const allCompleted = totalCount > 0 && takenCount === totalCount
  const firstDetailTarget =
    data.supplements.find((s) => !s.archived)?.id ?? data.supplements[0]?.id

  return (
    <div className="supplements-page">
      <Header title="Supplements" />

      {!data.supplements.length ? (
        <EmptyState
          icon={<Pill size={32} weight="duotone" />}
          title="Small habits start here."
          description="Add your supplements and build a routine that works for you."
          action={
            <Link className="button primary" to="/supplements/add">
              Add supplement
            </Link>
          }
        />
      ) : (
        <>
          <section className="hero supplements-summary" aria-label="Today's completion summary">
            <span className="supplements-summary-watermark" aria-hidden="true">
              <Pill size={72} weight="duotone" />
            </span>
            <span className="supplements-summary-label">Today&apos;s doses</span>
            <div className="score">
              <RollingNumber value={takenCount} /> <small>of {totalCount}</small>
            </div>
            <Bar value={takenCount} total={totalCount} />
            <p className="supplements-summary-copy">
              {allCompleted ? 'Small habits. Big wins.' : 'Small habits. Stronger you.'}
            </p>
          </section>

          <section className="supplements-section" aria-label="Today's schedule">
            <h2>Today&apos;s schedule</h2>
            {resolvedDoses.length === 0 ? (
              <EmptyState
                variant="compact"
                icon={<Pill size={20} weight="duotone" />}
                title="Nothing scheduled today"
                description="Your configured supplements aren't scheduled for today."
              />
            ) : (
              <div className="supplement-tiles-page">
                {resolvedDoses.map((dose) => (
                  <SupplementDoseTile
                    key={dose.doseKey}
                    dose={dose}
                    onToggle={(item) => void toggleDose(item)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="supplements-section" aria-label="My supplements">
            <h2>My supplements</h2>
            <div className="supplements-manage-list" role="list">
              {data.supplements.map((s) => (
                <div key={s.id} className="supplements-manage-item" role="listitem">
                  <Link to={`/supplements/${s.id}`} className="supplements-manage-row">
                    <div className="supplements-manage-meta">
                      <div className="supplements-manage-title-row">
                        <strong>{s.name}</strong>
                        {s.archived && <span className="supplements-archived-pill">Archived</span>}
                      </div>
                      <small>{formatScheduleSummary(s)}</small>
                    </div>
                    <CaretRight size={18} weight="bold" className="supplements-manage-chevron" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {firstDetailTarget && (
            <Link to={`/supplements/${firstDetailTarget}`} className="panel supplements-analytics-link">
              <span className="supplements-analytics-icon" aria-hidden="true">
                <TrendUp size={20} weight="duotone" />
              </span>
              <span className="supplements-analytics-copy">
                <strong>Consistency &amp; history</strong>
                <small>Explore your supplement progress</small>
              </span>
              <ArrowUpRight size={18} weight="bold" className="supplements-analytics-arrow" aria-hidden="true" />
            </Link>
          )}

          <Link
            to="/supplements/add"
            className="fab-add-supplement"
            aria-label="Add supplement"
            title="Add supplement"
          >
            <span className="fab-pill-wrap" aria-hidden="true">
              <Pill size={22} weight="duotone" />
              <Plus size={12} weight="bold" className="fab-plus-badge" />
            </span>
          </Link>
        </>
      )}
    </div>
  )
}
