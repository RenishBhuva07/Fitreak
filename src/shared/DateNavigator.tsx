import { useRef, useState } from 'react'
import { CalendarBlank, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { DateCalendarDialog } from './Pickers'
import { days, local, shift, weekday } from './model'

export interface DateNavigatorProps {
  value: string
  onChange: (day: string) => void
  today?: string
  min?: string
  max?: string
  className?: string
}

const DATE_TRANSITION = {
  duration: 0.2,
  ease: [0.23, 1, 0.32, 1] as const,
}

const dateVariants = {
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

function formatPrimaryLabel(day: string, today: string): string {
  if (day === today) return 'Today'
  if (day === shift(today, -1)) return 'Yesterday'
  if (day === shift(today, 1)) return 'Tomorrow'
  return days[weekday(day)]
}

function formatSecondaryDate(day: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day
  const d = new Date(`${day}T12:00:00Z`)
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

export function DateNavigator({
  value,
  onChange,
  today: todayProp,
  min,
  max,
  className = '',
}: DateNavigatorProps) {
  const todayStr = todayProp ?? local()
  const [prevValue, setPrevValue] = useState(value)
  const [direction, setDirection] = useState<1 | -1>(1)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const calendarTriggerRef = useRef<HTMLButtonElement>(null)
  const prefersReducedMotion = useReducedMotion()

  if (value !== prevValue) {
    setDirection(value >= prevValue ? 1 : -1)
    setPrevValue(value)
  }

  const appReduced =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  const reduceMotion = Boolean(prefersReducedMotion || appReduced)

  const prevDay = shift(value, -1)
  const nextDay = shift(value, 1)
  const canPrev = !min || prevDay >= min
  const canNext = !max || nextDay <= max

  const primaryLabel = formatPrimaryLabel(value, todayStr)
  const secondaryLabel = formatSecondaryDate(value)

  function handleStep(delta: -1 | 1) {
    const target = shift(value, delta)
    if (delta < 0 && min && target < min) return
    if (delta > 0 && max && target > max) return
    setDirection(delta)
    onChange(target)
  }

  return (
    <nav
      className={`date-nav${className ? ` ${className}` : ''}`}
      aria-label="Date navigation"
    >
      <button
        type="button"
        className="icon date-nav-btn"
        aria-label="Previous day"
        disabled={!canPrev}
        onClick={() => handleStep(-1)}
      >
        <CaretLeft size={18} weight="bold" aria-hidden="true" />
      </button>

      <div className="date-nav-center" aria-live="polite">
        {reduceMotion ? (
          <div className="date-nav-label">
            <strong className="date-nav-primary">{primaryLabel}</strong>
            <span className="date-nav-secondary">{secondaryLabel}</span>
          </div>
        ) : (
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={value}
              custom={direction}
              variants={dateVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={DATE_TRANSITION}
              className="date-nav-label"
            >
              <strong className="date-nav-primary">{primaryLabel}</strong>
              <span className="date-nav-secondary">{secondaryLabel}</span>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className="date-nav-right">
        <button
          type="button"
          className="icon date-nav-btn"
          aria-label="Next day"
          disabled={!canNext}
          onClick={() => handleStep(1)}
        >
          <CaretRight size={18} weight="bold" aria-hidden="true" />
        </button>

        <button
          ref={calendarTriggerRef}
          type="button"
          className="icon date-nav-btn"
          aria-label="Choose date"
          aria-haspopup="dialog"
          aria-expanded={calendarOpen}
          onClick={() => setCalendarOpen(true)}
        >
          <CalendarBlank size={18} weight="bold" aria-hidden="true" />
        </button>
      </div>

      <DateCalendarDialog
        open={calendarOpen}
        title="Choose date"
        value={value}
        onChange={onChange}
        onClose={() => setCalendarOpen(false)}
        triggerRef={calendarTriggerRef}
        min={min}
        max={max}
        today={todayStr}
      />
    </nav>
  )
}
