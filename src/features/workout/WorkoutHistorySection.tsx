import { Link } from 'react-router'
import {
  Barbell,
  CaretRight,
  ClockCounterClockwise,
  PersonSimpleRun,
  Trophy,
} from '@phosphor-icons/react'
import { useFit } from '../../app/context'
import { EmptyState } from '../../shared/ui'
import { describeHistorySession, groupWorkoutHistory } from './routineHelpers'

export function WorkoutHistorySection() {
  const { today, data, p } = useFit()
  const groups = groupWorkoutHistory(data.sessions, today)
  const hasActive = data.sessions.some((s) => !s.finished)

  return (
    <section className="routine-history-section" aria-labelledby="routine-history-heading">
      <div className="routine-section-header">
        <h2 id="routine-history-heading">Workout history</h2>
      </div>

      {groups.length > 0 ? (
        <div className="routine-history-groups">
          {groups.map((group) => (
            <div key={group.day} className="routine-history-group">
              <h3 className="routine-history-date">{group.header}</h3>
              <div className="stack">
                {group.sessions.map((session) => {
                  const summary = describeHistorySession(session, p.zone)
                  const metaParts: string[] = []
                  if (summary.durationLabel) metaParts.push(summary.durationLabel)
                  if (summary.completedTimeLabel) metaParts.push(summary.completedTimeLabel)

                  return (
                    <Link
                      key={session.id}
                      to={`/workout/summary?id=${session.id}`}
                      className="panel routine-history-card"
                    >
                      <div className="routine-history-top">
                        <span
                          className={`routine-history-icon is-${summary.tone}`}
                          aria-hidden="true"
                        >
                          {summary.tone === 'complete' ? (
                            <Trophy size={20} weight="duotone" />
                          ) : summary.isCardioOnly ? (
                            <PersonSimpleRun size={20} weight="duotone" />
                          ) : (
                            <Barbell size={20} weight="duotone" />
                          )}
                        </span>

                        <div className="routine-history-main">
                          <strong className="routine-history-title">{session.name}</strong>
                          <small className="routine-history-status">
                            {summary.completedCount} of {summary.totalCount} exercises ·{' '}
                            {summary.statusLabel}
                          </small>
                          {metaParts.length > 0 && (
                            <small className="routine-history-meta">{metaParts.join(' · ')}</small>
                          )}
                        </div>

                        <CaretRight
                          size={16}
                          weight="bold"
                          className="routine-history-chevron"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="routine-history-bottom">
                        <div
                          className="bar routine-history-bar"
                          role="progressbar"
                          aria-label={`${session.name} completion`}
                          aria-valuenow={summary.completionPercent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <i
                            style={{
                              transform: `scaleX(${summary.completionPercent / 100})`,
                            }}
                          />
                        </div>
                        <small className="routine-history-pct">
                          Progress: {summary.completionPercent}%
                        </small>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          variant="compact"
          icon={<ClockCounterClockwise size={22} weight="duotone" />}
          title="Every strong journey starts somewhere."
          description={
            hasActive
              ? 'You have a workout in progress — finish your session to see it here.'
              : 'Your completed workouts will find their home here.'
          }
        />
      )}
    </section>
  )
}
