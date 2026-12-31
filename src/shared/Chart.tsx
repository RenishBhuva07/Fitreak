import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { ChartBar } from '@phosphor-icons/react'
import { dateLabel } from './model'
import { EmptyChart } from './EmptyState'

export { EmptyChart }

export type ChartAggregation = 'total' | 'average' | 'latest' | 'completion'

export interface ChartProps {
  title: string
  points: [string, number][]
  unit: string
  line?: boolean
  icon?: ReactNode
  aggregation?: ChartAggregation
  periodLabel?: string
  emptyPeriodLabel?: string
  emptyMessage?: string
  emptyHint?: string
  emptyLabels?: readonly string[]
  emptyAction?: ReactNode
}

function formatStat(n: number): string {
  return new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(
    Math.round(n * 100) / 100,
  )
}

function formatPeriodRange(startDay: string, endDay: string): string {
  const s = new Date(startDay + 'T12:00')
  const e = new Date(endDay + 'T12:00')
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return `${startDay} – ${endDay}`
  }
  const sMonth = s.toLocaleDateString('en', { month: 'short' })
  const eMonth = e.toLocaleDateString('en', { month: 'short' })
  const sDay = s.getDate()
  const eDay = e.getDate()
  const sYear = s.getFullYear()
  const eYear = e.getFullYear()

  if (startDay === endDay) return `${sMonth} ${sDay}, ${sYear}`
  if (sYear === eYear && sMonth === eMonth) return `${sMonth} ${sDay}–${eDay}, ${sYear}`
  if (sYear === eYear) return `${sMonth} ${sDay} – ${eMonth} ${eDay}, ${sYear}`
  return `${sMonth} ${sDay}, ${sYear} – ${eMonth} ${eDay}, ${eYear}`
}

function niceStep(rawStep: number): number {
  if (rawStep <= 0 || !Number.isFinite(rawStep)) return 1
  const exp = Math.floor(Math.log10(rawStep))
  const mag = Math.pow(10, exp)
  const norm = rawStep / mag
  if (norm <= 1) return 1 * mag
  if (norm <= 1.5) return 1.5 * mag
  if (norm <= 2) return 2 * mag
  if (norm <= 2.5) return 2.5 * mag
  if (norm <= 5) return 5 * mag
  return 10 * mag
}

function computeScale(values: number[], line: boolean, unit: string) {
  if (unit === '%') {
    return { min: 0, max: 100, ticks: [100, 67, 33, 0] }
  }
  if (!line) {
    const rawMax = Math.max(...values, 0)
    if (rawMax === 0) {
      return { min: 0, max: 3, ticks: [3, 2, 1, 0] }
    }
    const step = niceStep(rawMax / 3)
    const max = step * 3
    return {
      min: 0,
      max,
      ticks: [
        Math.round(max * 100) / 100,
        Math.round(step * 2 * 100) / 100,
        Math.round(step * 100) / 100,
        0,
      ],
    }
  }

  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  if (rawMin === rawMax) {
    const pad = rawMin === 0 ? 1 : Math.max(0.5, niceStep(Math.abs(rawMin) * 0.05))
    const min = Math.max(0, Math.round((rawMin - pad * 1.5) * 100) / 100)
    const step = Math.round(pad * 100) / 100
    const max = Math.round((min + step * 3) * 100) / 100
    return {
      min,
      max,
      ticks: [
        max,
        Math.round((min + step * 2) * 100) / 100,
        Math.round((min + step) * 100) / 100,
        min,
      ],
    }
  }

  const step = niceStep((rawMax - rawMin) / 2.6)
  const min = Math.floor(rawMin / step) * step
  let max = min + step * 3
  if (max < rawMax) max = min + step * 4
  const actualStep = (max - min) / 3
  return {
    min,
    max,
    ticks: [
      Math.round(max * 100) / 100,
      Math.round((min + actualStep * 2) * 100) / 100,
      Math.round((min + actualStep) * 100) / 100,
      Math.round(min * 100) / 100,
    ],
  }
}

export function Chart({
  title,
  points,
  unit,
  line = false,
  icon,
  aggregation,
  periodLabel,
  emptyPeriodLabel = 'Last 7 days',
  emptyMessage,
  emptyHint,
  emptyLabels,
  emptyAction,
}: ChartProps) {
  const [selected, setSelected] = useState(-1)
  const [scrubbing, setScrubbing] = useState(false)
  const gradId = useId()

  if (!points.length) {
    return (
      <EmptyChart
        title={title}
        unit={unit}
        icon={icon ?? <ChartBar size={20} />}
        periodLabel={emptyPeriodLabel}
        message={emptyMessage}
        hint={emptyHint}
        labels={emptyLabels}
        action={emptyAction}
      />
    )
  }

  const index = points[selected] ? selected : points.length - 1
  const values = points.map(([, v]) => v)
  const scale = computeScale(values, line, unit)
  const span = Math.max(0.0001, scale.max - scale.min)
  const topY = 12
  const bottomY = 96
  const plotHeight = bottomY - topY
  const pos = (n: number) => bottomY - ((n - scale.min) / span) * plotHeight
  const width = 300 / Math.max(1, points.length)
  const barWidth = Math.min(width * 0.56, 44)

  const resolvedAgg: ChartAggregation =
    aggregation ?? (line ? 'latest' : unit === '%' ? 'completion' : 'total')
  const totals = values.reduce((a, b) => a + b, 0)
  const primaryValue =
    resolvedAgg === 'latest'
      ? points[points.length - 1][1]
      : resolvedAgg === 'average' || resolvedAgg === 'completion'
        ? totals / points.length
        : totals

  const aggLabel = {
    total: 'Total',
    average: 'Average',
    latest: 'Latest measurement',
    completion: 'Completion',
  }[resolvedAgg]

  const periodText =
    periodLabel ?? formatPeriodRange(points[0][0], points[points.length - 1][0])

  const labelStep = points.length <= 7 ? 1 : Math.ceil(points.length / 5)
  const gridYs = [12, 40, 68, 96]

  function indexFromPointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return points.length - 1
    const ratio = (e.clientX - rect.left) / rect.width
    return Math.max(0, Math.min(points.length - 1, Math.floor(ratio * points.length)))
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    let next = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(points.length - 1, index + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(0, index - 1)
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = points.length - 1
    }
    if (next === -1) return
    e.preventDefault()
    setSelected(next)
  }

  const selectedX = (index + 0.5) * width
  const selectedDay = points[index][0]
  const selectedVal = points[index][1]
  const footerLeft =
    line && selected === -1 ? 'Latest reading' : dateLabel(selectedDay)

  return (
    <figure className="chart-card">
      <div className="chart-header">
        <h2>{title}</h2>
        {icon && (
          <span className="chart-header-icon" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <div className="chart-metric">
        <span className="chart-metric-value">{formatStat(primaryValue)}</span>
        {unit && <small className="chart-metric-unit">{unit}</small>}
      </div>

      <p className="chart-period">
        {aggLabel} · {periodText}
      </p>

      <div
        className="chart-plot-wrap"
        tabIndex={0}
        role="slider"
        aria-label={`${title} data points`}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={index}
        aria-valuetext={`${dateLabel(selectedDay)}: ${formatStat(selectedVal)} ${unit}`}
        onKeyDown={onKeyDown}
      >
        <div className="chart-plot-area">
          <svg
            className="chart"
            aria-hidden="true"
            viewBox="0 0 300 108"
            onPointerDown={(e) => {
              setScrubbing(true)
              setSelected(indexFromPointer(e))
            }}
            onPointerMove={(e) => {
              if (scrubbing || e.pointerType === 'mouse') {
                setSelected(indexFromPointer(e))
              }
            }}
            onPointerUp={() => setScrubbing(false)}
            onPointerCancel={() => setScrubbing(false)}
            onPointerLeave={(e) => {
              setScrubbing(false)
              if (e.pointerType === 'mouse') setSelected(-1)
            }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {gridYs.map((y) => (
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

            {points.length > 0 && (
              <line
                x1={selectedX}
                y1={topY - 4}
                x2={selectedX}
                y2={bottomY}
                className="chart-guide"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
            )}

            {line && points.length > 1 && (
              <polygon
                fill={`url(#${gradId})`}
                points={[
                  `${0.5 * width},${bottomY}`,
                  ...points.map(([, n], i) => `${(i + 0.5) * width},${pos(n)}`),
                  `${(points.length - 0.5) * width},${bottomY}`,
                ].join(' ')}
              />
            )}

            {line && points.length > 1 && (
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={points.map(([, n], i) => `${(i + 0.5) * width},${pos(n)}`).join(' ')}
              />
            )}

            {points.map(([, n], i) => {
              const cx = (i + 0.5) * width
              const y = pos(n)
              const isSelected = i === index
              if (line) {
                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={y}
                    r={isSelected ? 5 : 3.75}
                    className={isSelected ? 'chart-point active' : 'chart-point'}
                  />
                )
              }
              const h = Math.max(0, bottomY - y)
              // Show a subtle 2px baseline marker for genuine 0 values so they remain visible
              const barY = h === 0 ? bottomY - 2 : y
              const barH = h === 0 ? 2 : h
              return (
                <rect
                  key={i}
                  x={cx - barWidth / 2}
                  y={barY}
                  width={barWidth}
                  height={barH}
                  rx="4"
                  className={isSelected ? 'chart-bar active' : 'chart-bar'}
                />
              )
            })}
          </svg>

          <div className="chart-y-axis" aria-hidden="true">
            {scale.ticks.map((tick, idx) => (
              <span key={`${tick}-${idx}`}>{formatStat(tick)}</span>
            ))}
          </div>
        </div>

        <div
          className="chart-x-axis"
          aria-hidden="true"
          style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
        >
          {points.map(([d], i) => {
            const show =
              i === 0 || i === points.length - 1 || i % labelStep === 0 || i === index
            return (
              <span key={d} className={i === index ? 'active' : ''}>
                {show ? dateLabel(d) : ''}
              </span>
            )
          })}
        </div>
      </div>

      <div className="chart-footer" aria-live="polite">
        <span className="chart-footer-label">{footerLeft}</span>
        <strong className="chart-footer-value">
          {formatStat(selectedVal)} {unit}
        </strong>
      </div>
    </figure>
  )
}
