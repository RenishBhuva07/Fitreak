import { SessionPrescription, PrescriptionSummary } from './SessionPrescription'
import WorkoutSummary from './WorkoutSummary'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  CaretLeft,
  CaretRight,
  ClockCounterClockwise,
  Info,
  ListChecks,
} from '@phosphor-icons/react'
import Demo from '../shared/Demo'
import { findCatalogExercise } from './catalog'
import { Bar, Button, Confirm, Disclosure, EmptyState, Header } from '../shared/ui'
import { useFit } from '../app/context'
import { activity, change, done } from '../shared/activity'
import { dateLabel } from '../shared/model'
import {
  elapsedSeconds,
  exerciseHistory,
  formatDuration,
  moveMetrics,
  sessionSummaryStats,
} from '../shared/progression'

function WorkoutTimer({ startedAt }: { startedAt: string }) {
  const [seconds, setSeconds] = useState(() => elapsedSeconds(startedAt))
  useEffect(() => {
    const sync = () => setSeconds(elapsedSeconds(startedAt))
    sync()
    const id = setInterval(sync, 1000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [startedAt])
  return (
    <time className="duration-clock" aria-label="Elapsed workout duration">
      {formatDuration(seconds)}
    </time>
  )
}

function sessionIndexKey(sessionId: string): string {
  return `fitreak:session-index:${sessionId}`
}

function readStoredIndex(sessionId: string, fallback: number, total: number): number {
  if (typeof sessionStorage === 'undefined' || total <= 0) return fallback
  const raw = sessionStorage.getItem(sessionIndexKey(sessionId))
  if (raw === null) return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed >= total) return fallback
  return parsed
}

const SWIPE_DISTANCE = 64
const SWIPE_VELOCITY = 420

const cardVariants = {
  enter: ({ dir, reduced }: { dir: number; reduced: boolean }) =>
    reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: dir > 0 ? '24%' : '-24%' },
  center: { opacity: 1, x: 0 },
  exit: ({ dir, reduced }: { dir: number; reduced: boolean }) =>
    reduced
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          opacity: 0,
          x: dir > 0 ? '-24%' : '24%',
          pointerEvents: 'none' as const,
          transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] as const },
        },
}

export default function Session() {
  const { data, busy, save, today } = useFit(),
    go = useNavigate(),
    location = useLocation(),
    [q] = useSearchParams(),
    summary = location.pathname.endsWith('summary'),
    lock = useRef(false),
    osReduced = useReducedMotion()

  const reduced =
    Boolean(osReduced) ||
    (typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true')

  const s = data.sessions.find((r) =>
    summary ? r.finished && (!q.get('id') || q.get('id') === r.id) : !r.finished,
  )

  const defaultIndex = s ? Math.max(0, s.items.findIndex((x) => !x.result)) : 0
  const [nav, setNav] = useState<{ sessionId: string; index: number; dir: 1 | -1 }>(() => ({
    sessionId: s?.id ?? '',
    index: s ? readStoredIndex(s.id, defaultIndex, s.items.length) : 0,
    dir: 1,
  }))

  if (!s)
    return (
      <section className="panel stack">
        <Header title={summary ? 'Workout summary' : 'Workout'} to="/workout" />
        <p>
          {summary
            ? 'Workout session not found or it was deleted.'
            : 'No active workout session found.'}
        </p>
        <div className="actions">
          <Link className="button primary" to={summary ? '/today' : '/workout'}>
            {summary ? 'Back to Today' : 'Back to workouts'}
          </Link>
          {summary && (
            <Link className="button" to="/workout">
              Workout history
            </Link>
          )}
        </div>
      </section>
    )

  const n = s.items.length
  const rawIndex =
    nav.sessionId === s.id
      ? nav.index
      : readStoredIndex(s.id, Math.max(0, s.items.findIndex((x) => !x.result)), n)
  const i = Math.max(0, Math.min(n - 1, rawIndex))
  const item = s.items[i]

  function navigateTo(nextIndex: number) {
    if (!s || n <= 0) return
    const target = Math.max(0, Math.min(n - 1, nextIndex))
    if (target === i) return
    try {
      sessionStorage.setItem(sessionIndexKey(s.id), String(target))
    } catch {
      /* ignore storage errors */
    }
    setNav({ sessionId: s.id, index: target, dir: target > i ? 1 : -1 })
  }

  async function mark(result?: 'done' | 'skip') {
    if (!s || lock.current || busy) return
    if (result && (s.finished || i < 0)) return
    lock.current = true
    const undoIdx = !result ? (summary ? n - 1 : s.items.findLastIndex((x) => x.result)) : -1
    if (!result && undoIdx < 0) {
      lock.current = false
      return
    }
    const targetIdx = result ? i : undoIdx
    const items = change(s.items, targetIdx, result),
      end = items.every((x) => x.result)
    const milestone =
      end &&
      done(items) &&
      s.day === today &&
      !activity(data, today).dates.has(today) &&
      (activity(data, today).current + 1) % 7 === 0
    const finishedAt = end ? new Date().toISOString() : null
    const hasPersonalRecord =
      end &&
      sessionSummaryStats({ ...s, items, finished: finishedAt }, data.sessions).achievements.some(
        (a) => a.badge === 'New best',
      )
    const ok = await save(
      'sessions',
      { ...s, items, finished: finishedAt },
      milestone ? 'milestone' : hasPersonalRecord ? 'record' : end ? 'finish' : (result ?? 'undo'),
    )
    if (ok) {
      if (end) {
        try {
          sessionStorage.removeItem(sessionIndexKey(s.id))
        } catch {
          /* ignore */
        }
        go('/workout/summary?id=' + s.id, { replace: true, state: { justCompleted: true } })
      } else if (summary) {
        go('/workout/session', { replace: true })
      } else if (result) {
        const nextAfter = items.findIndex((x, idx) => idx > i && !x.result)
        const nextAny = nextAfter >= 0 ? nextAfter : items.findIndex((x) => !x.result)
        if (nextAny >= 0) {
          try {
            sessionStorage.setItem(sessionIndexKey(s.id), String(nextAny))
          } catch {
            /* ignore */
          }
          setNav({ sessionId: s.id, index: nextAny, dir: nextAny >= i ? 1 : -1 })
        }
      } else if (undoIdx >= 0) {
        try {
          sessionStorage.setItem(sessionIndexKey(s.id), String(undoIdx))
        } catch {
          /* ignore */
        }
        setNav({ sessionId: s.id, index: undoIdx, dir: undoIdx <= i ? -1 : 1 })
      }
    }
    lock.current = false
  }

  if (summary) {
    const navState = location.state as { justCompleted?: boolean } | null
    return (
      <WorkoutSummary
        session={s}
        sessions={data.sessions}
        canUndo={data.sessions[0]?.id === s.id && s.day === today}
        justCompleted={Boolean(navState?.justCompleted)}
        onUndo={() => void mark()}
        onDelete={async () => {
          if (await save('sessions', s, 'undo', true)) go('/workout')
        }}
      />
    )
  }

  const completedCount = done(s.items)
  const skippedCount = s.items.filter((m) => m.result === 'skip').length
  const hasMarkedAny = s.items.some((m) => m.result)
  const nextItem = s.items[i + 1]
  const history = exerciseHistory(item, data.sessions, { excludeSessionId: s.id })
  const currentMetrics = moveMetrics(item)
  const catalogInfo = findCatalogExercise(item.name)

  function handleSwipeKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement | null
    if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      navigateTo(i - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      navigateTo(i + 1)
    }
  }

  return (
    <>
      <Header title={s.name} to="/workout">
        <WorkoutTimer startedAt={s.created_at} />
      </Header>
      <Bar value={completedCount + skippedCount} total={n} />
      <div className="row queue-meta">
        <small>
          {completedCount} done · {skippedCount} skipped · {n - completedCount - skippedCount} left
        </small>
        <small>{nextItem ? `Up next: ${nextItem.name}` : 'Final exercise'}</small>
      </div>
      <Disclosure
        variant="panel"
        className="queue"
        icon={<ListChecks size={18} aria-hidden="true" />}
        title={`Workout queue (${i + 1} of ${n})`}
      >
        <ol className="queue-list">
          {s.items.map((m, idx) => {
            const status =
              m.result === 'done'
                ? 'Done'
                : m.result === 'skip'
                  ? 'Skipped'
                  : idx === i
                    ? 'Current'
                    : 'Upcoming'
            return (
              <li key={idx} className={`queue-item ${status.toLowerCase()}`}>
                <button
                  type="button"
                  className="queue-item-btn"
                  aria-current={idx === i ? 'step' : undefined}
                  onClick={() => navigateTo(idx)}
                >
                  <span>
                    {idx + 1}. {m.name}
                  </span>
                  <small>{status}</small>
                </button>
              </li>
            )
          })}
        </ol>
      </Disclosure>
      <div
        className="swipe"
        role="region"
        aria-roledescription="carousel"
        aria-label="Active exercise"
        onKeyDown={handleSwipeKeyDown}
      >
        <AnimatePresence initial={false} mode="popLayout" custom={{ dir: nav.dir, reduced }}>
          <motion.section
            className="panel swipe-card"
            key={i}
            custom={{ dir: nav.dir, reduced }}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={
              reduced
                ? { duration: 0 }
                : {
                    x: { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 },
                    opacity: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
                  }
            }
            style={{ touchAction: 'pan-y' }}
            drag={busy || n <= 1 ? false : 'x'}
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.28}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              const goNext =
                info.offset.x < -SWIPE_DISTANCE ||
                (info.offset.x < -24 && info.velocity.x < -SWIPE_VELOCITY)
              const goPrev =
                info.offset.x > SWIPE_DISTANCE ||
                (info.offset.x > 24 && info.velocity.x > SWIPE_VELOCITY)
              if (goNext && i < n - 1) navigateTo(i + 1)
              else if (goPrev && i > 0) navigateTo(i - 1)
            }}
          >
            <div className="swipe-card-nav">
              <button
                type="button"
                className="swipe-nav-btn"
                aria-label="Previous exercise"
                disabled={i === 0}
                onClick={() => navigateTo(i - 1)}
              >
                <CaretLeft size={16} weight="bold" aria-hidden="true" />
              </button>
              <div className="swipe-card-counter">
                <p>
                  Exercise {i + 1} of {n}
                </p>
                {item.result && (
                  <span className={`badge swipe-status-badge ${item.result}`}>
                    {item.result === 'done' ? 'Done' : 'Skipped'}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="swipe-nav-btn"
                aria-label="Next exercise"
                disabled={i === n - 1}
                onClick={() => navigateTo(i + 1)}
              >
                <CaretRight size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
            <h2>{item.name}</h2>
            <Demo name={item.name} mode="workout" />
            {catalogInfo && (
              <Disclosure
                variant="subtle"
                className="form-guidance"
                icon={<Info size={16} aria-hidden="true" />}
                title={`Form & muscles · ${catalogInfo.primaryMuscles.join(', ')}`}
              >
                <div className="stack">
                  <small>
                    <strong>Start:</strong> {catalogInfo.guidance.startPosition}
                  </small>
                  <small>
                    <strong>Move:</strong> {catalogInfo.guidance.execution}
                  </small>
                  <small>
                    <strong>Breath:</strong> {catalogInfo.guidance.breathing}
                  </small>
                  <Link
                    className="button swipe-detail-link"
                    to={`/exercises/${catalogInfo.id}`}
                    state={{ from: '/workout/session', exerciseIndex: i }}
                  >
                    Full exercise guide
                  </Link>
                </div>
              </Disclosure>
            )}
            {item.kind ? (
              <PrescriptionSummary move={item} />
            ) : (
              <h3>
                {[
                  item.sets + ' sets',
                  item.reps && item.reps + ' reps',
                  item.kg && item.kg + ' kg',
                  item.seconds && item.seconds + ' sec',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </h3>
            )}
          </motion.section>
        </AnimatePresence>
      </div>
      <section className="panel progression" aria-label="Exercise progression">
        {history.previous ? (
          <>
            <div className="row">
              <div>
                <small>Previous</small>
                <div>
                  <strong>
                    {history.category === 'strength'
                      ? history.previous.metrics.maxKg != null
                        ? `${history.previous.metrics.maxKg} kg · ${history.previous.metrics.totalReps} reps`
                        : `${history.previous.metrics.totalReps} reps`
                      : history.category === 'bodyweight'
                        ? `${history.previous.metrics.totalReps} reps`
                        : formatDuration(history.previous.metrics.seconds)}
                  </strong>
                </div>
              </div>
              {history.personalBest && (
                <div>
                  <small>Personal best</small>
                  <div>
                    <strong>
                      {history.category === 'strength'
                        ? history.personalBest.metrics.maxKg != null
                          ? `${history.personalBest.metrics.maxKg} kg`
                          : `${history.personalBest.metrics.totalReps} reps`
                        : history.category === 'bodyweight'
                          ? `${history.personalBest.metrics.totalReps} reps`
                          : formatDuration(history.personalBest.metrics.seconds)}
                    </strong>
                  </div>
                </div>
              )}
              {history.category === 'strength' && currentMetrics.maxKg != null && (
                <div>
                  <small>Today</small>
                  <div>
                    <strong>
                      {currentMetrics.maxKg} kg
                      {history.kgDelta != null && history.kgDelta !== 0
                        ? ` (${history.kgDelta > 0 ? '+' : ''}${history.kgDelta} kg)`
                        : history.kgDelta === 0
                          ? ' (Matched)'
                          : ''}
                    </strong>
                  </div>
                </div>
              )}
            </div>
            {history.recent.length > 0 && (
              <Disclosure
                variant="subtle"
                icon={<ClockCounterClockwise size={16} aria-hidden="true" />}
                title={`Recent history (${history.recent.length})`}
              >
                <div className="stack">
                  {history.recent.map((entry) => (
                    <div key={entry.sessionId} className="row">
                      <small>{dateLabel(entry.day)}</small>
                      <small>
                        {history.category === 'strength'
                          ? entry.metrics.maxKg != null
                            ? `${entry.metrics.maxKg} kg · ${entry.metrics.sets} sets · ${entry.metrics.totalReps} reps`
                            : `${entry.metrics.sets} sets · ${entry.metrics.totalReps} reps`
                          : history.category === 'bodyweight'
                            ? `${entry.metrics.sets} sets · ${entry.metrics.totalReps} reps`
                            : formatDuration(entry.metrics.seconds)}
                      </small>
                    </div>
                  ))}
                </div>
              </Disclosure>
            )}
          </>
        ) : (
          <EmptyState
            inline
            variant="compact"
            icon={<ClockCounterClockwise size={20} weight="duotone" />}
            title={`First logged session for ${item.name}`}
            description="Complete this exercise to start tracking personal bests and progression."
          />
        )}
      </section>
      {item.kind && (
        <SessionPrescription
          key={i}
          move={item}
          save={(updated, cue) =>
            save(
              'sessions',
              { ...s, items: s.items.map((m, j) => (j === i ? updated : m)) },
              cue ?? 'action',
            )
          }
        />
      )}
      <div className="actions">
        <Button onClick={() => mark('skip')}>← Skip</Button>
        <Button className="primary" onClick={() => mark('done')}>
          Done →
        </Button>
      </div>
      {hasMarkedAny && <Button onClick={() => mark()}>Undo last exercise</Button>}
      <Confirm
        label="Discard session"
        act={async () => {
          if (await save('sessions', s, 'undo', true)) go('/workout')
        }}
      />
    </>
  )
}
