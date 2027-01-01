import type { ReactNode } from 'react'

export interface WeeklyStripDay {
  key: string
  label: string
  ariaLabel?: string
  indicator: ReactNode
}

export interface WeeklyStripProps {
  days: WeeklyStripDay[]
  ariaLabel: string
}

/**
 * Shared 7-column Monday–Sunday indicator strip for Today Weight and Progress cards.
 * Ensures identical column widths, indicator slot height, and bottom alignment.
 */
export function WeeklyStrip({ days, ariaLabel }: WeeklyStripProps) {
  return (
    <div className="weekly-strip" role="group" aria-label={ariaLabel}>
      {days.map((day) => (
        <div
          key={day.key}
          className="weekly-strip-col"
          role={day.ariaLabel ? 'img' : undefined}
          aria-label={day.ariaLabel}
        >
          <span className="weekly-strip-slot" aria-hidden="true">
            {day.indicator}
          </span>
          <span className="weekly-strip-day" aria-hidden="true">
            {day.label}
          </span>
        </div>
      ))}
    </div>
  )
}
