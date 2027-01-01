import { Link } from 'react-router'
import {
  Barbell,
  CaretRight,
  Check,
  PersonSimpleRun,
  SkipForward,
} from '@phosphor-icons/react'
import { useFit } from '../../app/context'
import { resolveWorkoutContext } from '../../shared/activity'
import { weekday } from '../../shared/model'
import { moveCategory } from '../../shared/progression'
import { Disclosure } from '../../shared/ui'
import { findCatalogExercise } from '../catalog'
import { formatLineupSummary, formatMoveWorkload } from './routineHelpers'

export function WorkoutLineup() {
  const { today, data } = useFit()
  const { activeSession, items } = resolveWorkoutContext(data, today)
  const isRecovery = weekday(today) === 6 && !activeSession
  const summary = formatLineupSummary(items, isRecovery)
  const currentIndex = activeSession ? items.findIndex((item) => !item.result) : -1

  return (
    <section className="panel routine-lineup-panel" aria-label="Today's lineup">
      <Disclosure
        variant="panel"
        defaultOpen
        title={
          <span className="routine-lineup-heading">
            <span className="routine-lineup-title">Today’s lineup</span>
            <small className="routine-lineup-subtitle">{summary}</small>
          </span>
        }
      >
        {isRecovery ? (
          <p className="routine-lineup-empty">
            No training scheduled today. Focus on rest, hydration, and light mobility.
          </p>
        ) : items.length === 0 ? (
          <p className="routine-lineup-empty">
            No exercises assigned yet. <Link to="/workout/plan">Edit plan</Link> to add movements.
          </p>
        ) : (
          <ol className="routine-lineup-list">
            {items.map((move, idx) => {
              const status = move.result
              const isCurrent = Boolean(activeSession) && idx === currentIndex
              const catalogMatch = findCatalogExercise(move.name)
              const category = moveCategory(move)
              const workload = formatMoveWorkload(move)
              const metaParts = [workload]
              if (status === 'skip') metaParts.push('Skipped')
              else if (isCurrent) metaParts.push('Up next')

              const rowContent = (
                <>
                  {status === 'done' ? (
                    <span className="lineup-index is-done" aria-label="Completed">
                      <Check size={14} weight="bold" />
                    </span>
                  ) : status === 'skip' ? (
                    <span className="lineup-index is-skip" aria-label="Skipped">
                      <SkipForward size={14} weight="bold" />
                    </span>
                  ) : (
                    <span className="lineup-index">{String(idx + 1).padStart(2, '0')}</span>
                  )}

                  <span className="lineup-main">
                    <span className="lineup-name">{move.name}</span>
                    <small className="lineup-meta">{metaParts.join(' · ')}</small>
                  </span>

                  <span className="lineup-trailing" aria-hidden="true">
                    {catalogMatch ? (
                      <CaretRight size={16} weight="bold" />
                    ) : category === 'run' ? (
                      <PersonSimpleRun size={16} weight="duotone" />
                    ) : (
                      <Barbell size={16} weight="duotone" />
                    )}
                  </span>
                </>
              )

              const rowClass = [
                'lineup-row',
                status === 'done' ? 'is-done' : '',
                status === 'skip' ? 'is-skip' : '',
                isCurrent ? 'is-current' : '',
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <li key={`${move.name}-${idx}`}>
                  {catalogMatch ? (
                    <Link
                      to={`/exercises/${catalogMatch.id}`}
                      state={{ from: '/workout' }}
                      className={rowClass}
                    >
                      {rowContent}
                    </Link>
                  ) : (
                    <div className={rowClass}>{rowContent}</div>
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </Disclosure>
    </section>
  )
}
