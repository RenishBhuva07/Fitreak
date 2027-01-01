import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { formatWeekDateRange, formatWeekNavigatorLabel } from './weeklyReportHelpers'

const NAV_TRANSITION = {
  duration: 0.2,
  ease: [0.23, 1, 0.32, 1] as const,
}

const navVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 16 : -16,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -16 : 16,
    opacity: 0,
  }),
}

export interface WeeklyReportNavigatorProps {
  weekStart: string
  weekEnd: string
  currentWeekStart: string
  direction: number
  canGoBack: boolean
  canGoForward: boolean
  onPrev: () => void
  onNext: () => void
}

export function WeeklyReportNavigator({
  weekStart,
  weekEnd,
  currentWeekStart,
  direction,
  canGoBack,
  canGoForward,
  onPrev,
  onNext,
}: WeeklyReportNavigatorProps) {
  const prefersReducedMotion = useReducedMotion()
  const appReduced =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  const reduceMotion = Boolean(prefersReducedMotion || appReduced)

  const primaryLabel = formatWeekNavigatorLabel(weekStart, currentWeekStart)
  const dateRange = formatWeekDateRange(weekStart, weekEnd)

  return (
    <nav className="date-nav report-week-nav" aria-label="Week selector">
      <button
        type="button"
        className="icon date-nav-btn"
        aria-label="Previous week"
        disabled={!canGoBack}
        onClick={onPrev}
      >
        <CaretLeft size={18} weight="bold" aria-hidden="true" />
      </button>

      <div className="date-nav-center" aria-live="polite">
        {reduceMotion ? (
          <div className="date-nav-label">
            <strong className="date-nav-primary">{primaryLabel}</strong>
            <span className="date-nav-secondary">{dateRange}</span>
          </div>
        ) : (
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={weekStart}
              custom={direction}
              variants={navVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={NAV_TRANSITION}
              className="date-nav-label"
            >
              <strong className="date-nav-primary">{primaryLabel}</strong>
              <span className="date-nav-secondary">{dateRange}</span>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <button
        type="button"
        className="icon date-nav-btn"
        aria-label="Next week"
        disabled={!canGoForward}
        onClick={onNext}
      >
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </button>
    </nav>
  )
}
