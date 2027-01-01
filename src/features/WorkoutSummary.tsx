import { useEffect, useId, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowCounterClockwise,
  Barbell,
  CaretDown,
  Check,
  CheckCircle,
  ClockCounterClockwise,
  Fire,
  Flame,
  PersonSimpleRun,
  Repeat,
  SkipForward,
  Stack,
  Timer,
  Trash,
  Trophy,
} from '@phosphor-icons/react'
import Demo from '../shared/Demo'
import { findCatalogExercise } from './catalog'
import { Button, Confirm, Header } from '../shared/ui'
import { dateLabel, type Move, type Row } from '../shared/model'
import {
  formatDuration,
  moveCategory,
  moveMetrics,
  sessionSummaryStats,
  type SessionSummaryStats,
} from '../shared/progression'

const FULL_HEADLINES = [
  'You showed up. You delivered.',
  'Every rep counts.',
  'Stronger than yesterday.',
  'Another session. Another step forward.',
  'Consistency builds strength.',
] as const

const PARTIAL_HEADLINES = [
  'Every completed set matters.',
  'You put in the work today.',
  'Progress is built one session at a time.',
] as const

const SKIPPED_HEADLINES = [
  'Rest and recovery are part of training.',
  'Listen to your body and come back ready.',
] as const

const MOTIVATIONAL_NOTES = [
  {
    title: 'Progress is built one session at a time.',
    body: 'Keep showing up. Keep getting stronger.',
  },
  {
    title: 'The work you put in today matters.',
    body: 'Every session brings you closer to your goals.',
  },
  {
    title: 'Small efforts compound over time.',
    body: 'Recovery and consistency carry your momentum forward.',
  },
] as const

const CELEBRATION_PARTICLES = [
  { x: -58, y: -42, delay: 0.25 },
  { x: 56, y: -46, delay: 0.3 },
  { x: -68, y: 12, delay: 0.34 },
  { x: 68, y: 10, delay: 0.28 },
  { x: -42, y: 54, delay: 0.36 },
  { x: 44, y: 52, delay: 0.32 },
] as const

const celebratedIds = new Set<string>()

function pickBySeed<T>(items: readonly T[], seed: string): T {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return items[hash % items.length]
}

function useCountUp(target: number, active: boolean, reduced: boolean, durationMs = 720): number {
  const [value, setValue] = useState(() => (reduced || !active ? target : 0))

  useEffect(() => {
    if (reduced || !active) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, active, reduced, durationMs])

  return reduced || !active ? target : value
}

function formatExerciseSummary(move: Move): string {
  const category = moveCategory(move)
  const metrics = moveMetrics(move)
  if (category === 'run') {
    return metrics.seconds > 0 ? `Duration ${formatDuration(metrics.seconds)}` : 'Timed session'
  }
  const parts: string[] = []
  if (metrics.sets > 0) parts.push(`${metrics.sets} ${metrics.sets === 1 ? 'set' : 'sets'}`)
  if (metrics.totalReps > 0) {
    parts.push(`${metrics.totalReps} ${metrics.totalReps === 1 ? 'rep' : 'reps'}`)
  }
  if (metrics.maxKg != null) parts.push(`${metrics.maxKg} kg`)
  return parts.length > 0 ? parts.join(' · ') : 'Logged'
}

interface SetRow {
  setNumber: string
  reps: number | null
  kg: number | null
}

function buildSetRows(move: Move): SetRow[] {
  if (move.series?.length) {
    return move.series.map((entry, idx) => ({
      setNumber: String(idx + 1).padStart(2, '0'),
      reps: entry.reps ?? null,
      kg: entry.kg != null && entry.kg > 0 ? entry.kg : null,
    }))
  }
  const count = Math.max(0, move.sets || 0)
  return Array.from({ length: count }, (_, idx) => ({
    setNumber: String(idx + 1).padStart(2, '0'),
    reps: move.reps ?? null,
    kg: move.kg != null && move.kg > 0 ? move.kg : null,
  }))
}

interface StatCardItem {
  id: string
  label: string
  value: string
  detail?: string
  watermark: ReactNode
}

function buildStatCards(
  session: Row<'sessions'>,
  stats: SessionSummaryStats,
): StatCardItem[] {
  const timedSeconds = session.items
    .filter((m) => m.result === 'done' && moveCategory(m) === 'run')
    .reduce((sum, m) => sum + (m.seconds ?? 0), 0)

  const cards: StatCardItem[] = [
    {
      id: 'duration',
      label: 'Duration',
      value: formatDuration(stats.durationSeconds),
      watermark: <Timer size={44} weight="duotone" />,
    },
    {
      id: 'exercises',
      label: 'Exercises',
      value: `${stats.completed}/${stats.total}`,
      detail: stats.skipped > 0 ? `${stats.skipped} skipped` : 'All completed',
      watermark: <CheckCircle size={44} weight="duotone" />,
    },
  ]

  if (stats.totalSets > 0) {
    cards.push({
      id: 'sets',
      label: 'Total sets',
      value: String(stats.totalSets),
      watermark: <Stack size={44} weight="duotone" />,
    })
  } else if (timedSeconds > 0) {
    cards.push({
      id: 'timed',
      label: 'Cardio time',
      value: formatDuration(timedSeconds),
      watermark: <PersonSimpleRun size={44} weight="duotone" />,
    })
  } else {
    cards.push({
      id: 'skipped',
      label: 'Skipped',
      value: String(stats.skipped),
      watermark: <SkipForward size={44} weight="duotone" />,
    })
  }

  if (stats.totalReps > 0) {
    cards.push({
      id: 'reps',
      label: 'Total reps',
      value: String(stats.totalReps),
      detail: stats.totalVolume > 0 ? `${stats.totalVolume} kg volume` : undefined,
      watermark: <Repeat size={44} weight="duotone" />,
    })
  } else if (stats.totalVolume > 0) {
    cards.push({
      id: 'volume',
      label: 'Volume',
      value: `${stats.totalVolume} kg`,
      watermark: <Barbell size={44} weight="duotone" />,
    })
  } else {
    cards.push({
      id: 'completion',
      label: 'Completion',
      value: `${stats.completionPercent}%`,
      watermark: <Flame size={44} weight="duotone" />,
    })
  }

  return cards
}

function ExerciseCard({
  move,
  index,
  expanded,
  onToggle,
  reduced,
}: {
  move: Move
  index: number
  expanded: boolean
  onToggle: () => void
  reduced: boolean
}) {
  const baseId = useId()
  const panelId = `${baseId}-details`
  const hasCatalog = Boolean(findCatalogExercise(move.name))
  const category = moveCategory(move)
  const isDone = move.result === 'done'
  const setRows = buildSetRows(move)
  const showWeightCol = setRows.some((row) => row.kg != null)

  return (
    <motion.article
      className={`panel summary-exercise-card${isDone ? '' : ' is-skipped'}`}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduced
          ? { duration: 0 }
          : { duration: 0.28, delay: 0.14 + Math.min(index, 8) * 0.055, ease: [0.23, 1, 0.32, 1] }
      }
    >
      <button
        type="button"
        className="summary-exercise-trigger"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <div className="summary-exercise-thumb" aria-hidden="true">
          {hasCatalog ? (
            <Demo name={move.name} mode="thumbnail" compact />
          ) : (
            <span className="summary-exercise-fallback">
              {category === 'run' ? (
                <PersonSimpleRun size={22} weight="duotone" />
              ) : (
                <Barbell size={22} weight="duotone" />
              )}
            </span>
          )}
        </div>

        <div className="summary-exercise-meta">
          <strong className="summary-exercise-name">{move.name}</strong>
          <small className="summary-exercise-sub">{formatExerciseSummary(move)}</small>
        </div>

        <div className="summary-exercise-status">
          <span className={`summary-status-pill ${isDone ? 'done' : 'skipped'}`}>
            {isDone ? (
              <>
                <Check size={13} weight="bold" aria-hidden="true" />
                Completed
              </>
            ) : (
              <>
                <SkipForward size={13} weight="bold" aria-hidden="true" />
                Skipped
              </>
            )}
          </span>
          <CaretDown
            size={18}
            weight="bold"
            className={`summary-chevron${expanded ? ' open' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={panelId}
            className="summary-exercise-details"
            initial={reduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              reduced ? { duration: 0 } : { duration: 0.24, ease: [0.23, 1, 0.32, 1] }
            }
          >
            <div className="summary-exercise-details-inner">
              {!isDone && (
                <p className="summary-skipped-note">Marked as skipped during this session.</p>
              )}
              {category === 'run' ? (
                <div className="summary-timed-detail">
                  <span>Recorded duration</span>
                  <strong>{formatDuration(move.seconds ?? 0)}</strong>
                </div>
              ) : setRows.length > 0 ? (
                <table className="summary-set-table">
                  <thead>
                    <tr>
                      <th scope="col">Set</th>
                      <th scope="col">Reps</th>
                      {showWeightCol && <th scope="col">Weight</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {setRows.map((row) => (
                      <tr key={row.setNumber}>
                        <td>{row.setNumber}</td>
                        <td>{row.reps != null && row.reps > 0 ? row.reps : '—'}</td>
                        {showWeightCol && (
                          <td>{row.kg != null ? `${row.kg} kg` : 'Bodyweight'}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="summary-skipped-note">No set data recorded.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

export default function WorkoutSummary({
  session,
  sessions,
  canUndo,
  justCompleted = false,
  onUndo,
  onDelete,
}: {
  session: Row<'sessions'>
  sessions: readonly Row<'sessions'>[]
  canUndo: boolean
  justCompleted?: boolean
  onUndo: () => void
  onDelete: () => void
}) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})
  const reduced =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'

  const [shouldCelebrate] = useState(() => {
    const storageKey = `fitreak:celebrated:${session.id}`
    let alreadyCelebrated = celebratedIds.has(session.id)
    if (!alreadyCelebrated) {
      try {
        alreadyCelebrated = sessionStorage.getItem(storageKey) === '1'
      } catch {
        /* storage unavailable */
      }
    }
    const active = justCompleted && !alreadyCelebrated
    if (active) {
      celebratedIds.add(session.id)
      try {
        sessionStorage.setItem(storageKey, '1')
      } catch {
        /* storage unavailable */
      }
    }
    return active
  })
  const animateEntry = shouldCelebrate && !reduced

  const stats = useMemo(() => sessionSummaryStats(session, sessions), [session, sessions])
  const statCards = useMemo(() => buildStatCards(session, stats), [session, stats])
  const animatedPercent = useCountUp(stats.completionPercent, animateEntry, reduced, 760)

  const isFullCompletion = stats.total > 0 && stats.completed === stats.total
  const isPartial = stats.completed > 0 && stats.completed < stats.total

  const headline = isFullCompletion
    ? pickBySeed(FULL_HEADLINES, session.id)
    : isPartial
      ? pickBySeed(PARTIAL_HEADLINES, session.id)
      : pickBySeed(SKIPPED_HEADLINES, session.id)

  const statusLabel = isFullCompletion
    ? 'Session complete'
    : isPartial
      ? 'Partial session'
      : 'Session logged'

  const motivationalNote = pickBySeed(MOTIVATIONAL_NOTES, session.id + session.name)

  const radius = 50
  const circumference = 2 * Math.PI * radius
  const targetOffset = circumference * (1 - stats.completionPercent / 100)

  return (
    <section className="summary-page stack" aria-label="Workout summary">
      <Header title="Workout summary" to="/workout" />

      <motion.section
        className="panel summary-hero"
        aria-label="Workout completion overview"
        initial={animateEntry ? { opacity: 0, scale: 0.97 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          reduced ? { duration: 0 } : { duration: 0.36, ease: [0.23, 1, 0.32, 1] }
        }
      >
        <div className="summary-hero-watermark" aria-hidden="true">
          {isFullCompletion ? (
            <Trophy size={160} weight="duotone" />
          ) : (
            <Fire size={160} weight="duotone" />
          )}
        </div>

        <div className="summary-hero-copy">
          <span className="summary-hero-status">{statusLabel}</span>
          <h2 className="summary-hero-title">{session.name}</h2>
          <p className="summary-hero-headline">{headline}</p>
          <small className="summary-hero-meta">
            {dateLabel(session.day)} · {stats.completed} of {stats.total} exercises completed
            {stats.skipped > 0 ? ` · ${stats.skipped} skipped` : ''}
          </small>
        </div>

        <div className="summary-hero-ring-wrap">
          {animateEntry && isFullCompletion && (
            <div className="summary-particles" aria-hidden="true">
              {CELEBRATION_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  className="summary-particle"
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                  animate={{ opacity: [0, 1, 0], x: p.x, y: p.y, scale: [0.5, 1.1, 0.4] }}
                  transition={{
                    duration: 0.85,
                    delay: p.delay,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                />
              ))}
            </div>
          )}

          <div className="summary-ring">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--muted)"
                strokeWidth="9"
                opacity={0.2}
              />
              <motion.circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--accent-ring-stroke)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={
                  animateEntry
                    ? { strokeDashoffset: circumference }
                    : { strokeDashoffset: targetOffset }
                }
                animate={{ strokeDashoffset: targetOffset }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 0.95, ease: [0.23, 1, 0.32, 1] }
                }
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="summary-ring-center">
              <strong className="summary-hero-pct">{animatedPercent}%</strong>
              {isFullCompletion && (
                <motion.span
                  className="summary-ring-check"
                  aria-label="All exercises completed"
                  initial={animateEntry ? { opacity: 0, scale: 0.7 } : false}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.28, delay: animateEntry ? 0.55 : 0, ease: [0.23, 1, 0.32, 1] }
                  }
                >
                  <Check size={16} weight="bold" aria-hidden="true" />
                </motion.span>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      <section className="summary-stats-grid" aria-label="Workout statistics">
        {statCards.map((card, idx) => (
          <motion.div
            key={card.id}
            className="panel summary-stat-card"
            initial={animateEntry ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.28, delay: 0.08 + idx * 0.06, ease: [0.23, 1, 0.32, 1] }
            }
          >
            <span className="summary-stat-watermark" aria-hidden="true">
              {card.watermark}
            </span>
            <small className="summary-stat-label">{card.label}</small>
            <strong className="summary-figure">{card.value}</strong>
            {card.detail && <small className="summary-stat-detail">{card.detail}</small>}
          </motion.div>
        ))}
      </section>

      <div className="summary-columns">
        <section className="stack summary-breakdown" aria-label="Exercise breakdown">
          <div className="row summary-section-head">
            <h3>Exercise breakdown</h3>
            <small>{session.items.length} exercises</small>
          </div>
          {session.items.length === 0 ? (
            <div className="panel">
              <p>No exercise records in this session.</p>
            </div>
          ) : (
            <div className="stack summary-exercise-list">
              {session.items.map((move, idx) => (
                <ExerciseCard
                  key={`${move.name}-${idx}`}
                  move={move}
                  index={idx}
                  expanded={Boolean(expanded[idx])}
                  onToggle={() =>
                    setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  reduced={reduced}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="stack summary-sidebar" aria-label="Session highlights and actions">
          {stats.achievements.length > 0 && (
            <section className="panel stack" aria-label="Personal records and improvements">
              <h3>Highlights</h3>
              {stats.achievements.map((ach, idx) => (
                <div key={idx} className="row">
                  <span>
                    <strong>{ach.name}</strong> · <small>{ach.detail}</small>
                  </span>
                  <span className="badge">{ach.badge}</span>
                </div>
              ))}
            </section>
          )}

          <section className="panel summary-motivation" aria-label="Motivation">
            <strong>{motivationalNote.title}</strong>
            <p>{motivationalNote.body}</p>
          </section>

          <div className="stack summary-actions">
            <Link className="button primary summary-primary-btn" to="/today">
              Back to Today
            </Link>
            <div className="actions summary-secondary-actions">
              <Link className="button" to="/workout">
                <ClockCounterClockwise size={18} weight="bold" aria-hidden="true" />
                Workout history
              </Link>
              {canUndo && (
                <Button type="button" onClick={onUndo}>
                  <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
                  Undo last exercise
                </Button>
              )}
            </div>
          </div>

          <div className="summary-danger-zone">
            <Confirm
              label="Delete session"
              className="danger summary-delete-btn"
              icon={<Trash size={18} weight="bold" aria-hidden="true" />}
              act={onDelete}
            />
          </div>
        </aside>
      </div>
    </section>
  )
}
