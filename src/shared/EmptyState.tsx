import type { ReactNode } from 'react'
import { ArrowsLeftRight, ChartBar } from '@phosphor-icons/react'

export type EmptyStateVariant = 'standard' | 'compact'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  variant?: EmptyStateVariant
  compact?: boolean
  inline?: boolean
  className?: string
  role?: 'status' | 'alert'
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  variant,
  compact = false,
  inline = false,
  className = '',
  role,
}: EmptyStateProps) {
  const isCompact = variant ? variant === 'compact' : compact
  const classes = [
    inline ? 'empty-state-inline' : 'panel empty-state',
    isCompact ? 'empty-state-compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} role={role}>
      {icon && (
        <span className="empty-state-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="empty-state-body">
        <strong className="empty-state-title">{title}</strong>
        {description && <p className="empty-state-description">{description}</p>}
      </div>
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  )
}

export interface EmptyMetricProps {
  unit?: string
  label?: string
  variant?: 'metric' | 'score'
  className?: string
}

export function EmptyMetric({
  unit,
  label,
  variant = 'score',
  className = '',
}: EmptyMetricProps) {
  const accessibleText = label ? `${label}: unavailable` : 'Unavailable'
  return (
    <div
      className={[variant === 'metric' ? 'metric' : 'score', 'empty-metric', className]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="sr-only">{accessibleText}</span>
      <span aria-hidden="true">—</span>
      {unit && (
        <span aria-hidden="true">
          {' '}
          <small>{unit}</small>
        </span>
      )}
    </div>
  )
}

export interface ComparisonUnavailableProps {
  title?: string
  description?: string
  compact?: boolean
  icon?: ReactNode
}

export function ComparisonUnavailable({
  title = 'Comparison unavailable',
  description = 'Previous period has no eligible days to compare yet.',
  compact = false,
  icon,
}: ComparisonUnavailableProps) {
  return (
    <div
      className={compact ? 'comparison-unavailable compact' : 'comparison-unavailable'}
      role="status"
    >
      <span className="comparison-unavailable-icon" aria-hidden="true">
        {icon ?? <ArrowsLeftRight size={compact ? 14 : 18} weight="duotone" />}
      </span>
      <div className="comparison-unavailable-copy">
        {!compact && <strong>{title}</strong>}
        <small>{description}</small>
      </div>
    </div>
  )
}

export interface EmptyChartProps {
  title: string
  unit: string
  icon?: ReactNode
  periodLabel?: string
  message?: string
  labels?: readonly string[]
  action?: ReactNode
}

export function EmptyChart({
  title,
  unit,
  icon,
  periodLabel = 'Last 7 days',
  message = 'No recorded data',
  labels,
  action,
}: EmptyChartProps) {
  return (
    <figure className="chart-card empty-chart" aria-label={`${title}: ${message}`}>
      <div className="chart-header">
        <h2>{title}</h2>
        {icon && (
          <span className="chart-header-icon" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <div className="chart-metric">
        <span className="chart-metric-value empty" aria-hidden="true">
          —
        </span>
        {unit && <small className="chart-metric-unit">{unit}</small>}
      </div>
      {periodLabel && <p className="chart-period">{periodLabel}</p>}
      <div className="empty-chart-canvas">
        <svg
          className="empty-chart-svg"
          aria-hidden="true"
          viewBox="0 0 300 108"
          preserveAspectRatio="none"
        >
          {[12, 40, 68, 96].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="300"
              y2={y}
              className="chart-gridline"
              strokeWidth="1.25"
              strokeDasharray="5 5"
            />
          ))}
        </svg>
        <div className="empty-chart-center">
          <span className="empty-chart-icon" aria-hidden="true">
            {icon ?? <ChartBar size={20} weight="duotone" />}
          </span>
          <p className="empty-chart-message">{message}</p>
        </div>
      </div>
      {labels && labels.length > 0 && (
        <div
          className="chart-x-axis"
          aria-hidden="true"
          style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}
        >
          {labels.map((label, idx) => (
            <span key={`${label}-${idx}`}>{label}</span>
          ))}
        </div>
      )}
      {action && <div className="empty-chart-action">{action}</div>}
    </figure>
  )
}
