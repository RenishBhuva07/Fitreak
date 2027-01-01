import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

const ROLL_TRANSITION = {
  duration: 0.26,
  ease: [0.22, 1, 0.36, 1] as const,
}

const rollVariants = {
  enter: (direction: number) => ({
    y: direction > 0 ? '100%' : '-100%',
  }),
  center: {
    y: '0%',
  },
  exit: (direction: number) => ({
    y: direction > 0 ? '-100%' : '100%',
  }),
}

export interface RollingNumberProps {
  value: number
  className?: string
  format?: (value: number) => string
}

/**
 * Odometer-style vertical rolling number for primary numeric metrics.
 * Animates upward on increase and downward on decrease using transform only.
 */
export function RollingNumber({ value, className, format }: RollingNumberProps) {
  const safeValue = Number.isFinite(value) ? value : 0
  const [prevValue, setPrevValue] = useState(safeValue)
  const [direction, setDirection] = useState<1 | -1>(1)
  const prefersReducedMotion = useReducedMotion()

  if (!Object.is(safeValue, prevValue)) {
    setDirection(safeValue > prevValue ? 1 : -1)
    setPrevValue(safeValue)
  }

  const appReduced =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  const reduceMotion = Boolean(prefersReducedMotion || appReduced)
  const display = format ? format(safeValue) : String(safeValue)
  const rootClassName = className ? `rolling-number ${className}` : 'rolling-number'

  if (reduceMotion) {
    return (
      <span className={rootClassName}>
        <span className="rolling-number-static">{display}</span>
      </span>
    )
  }

  return (
    <span className={rootClassName}>
      <span className="sr-only">{display}</span>
      <span className="rolling-number-sizer" aria-hidden="true">
        {display}
      </span>
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={safeValue}
          custom={direction}
          variants={rollVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={ROLL_TRANSITION}
          className="rolling-number-value"
          aria-hidden="true"
        >
          {display}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
