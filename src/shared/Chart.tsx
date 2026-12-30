import { useState } from 'react'
import { dateLabel } from './model'
export function Chart({
  title,
  points,
  unit,
  line = false,
}: {
  title: string
  points: [string, number][]
  unit: string
  line?: boolean
}) {
  const [selected, set] = useState(-1)
  const index = points[selected] ? selected : points.length - 1
  const max = unit === '%' ? 100 : points.reduce((m, p) => Math.max(m, p[1]), 1),
    width = 300 / Math.max(1, points.length)
  const totals = points.reduce((a, p) => a + p[1], 0)
  const pos = (n: number) => 100 - (n / max) * 96
  return (
    <figure>
      <h2>{title}</h2>
      {!points.length ? (
        <p>No entries in this period.</p>
      ) : (
        <>
          <small>
            {!line && unit !== '%' && (
              <b>
                {+totals.toFixed(2)} {unit} total ·{' '}
              </b>
            )}
            Scale 0–{max} {unit} · {points.length} {line ? 'measurements' : 'days'}
          </small>
          <svg
            className="chart"
            aria-hidden
            viewBox="0 0 300 110"
            onPointerDown={(e) =>
              set(
                Math.floor(
                  ((e.clientX - e.currentTarget.getBoundingClientRect().left) /
                    e.currentTarget.clientWidth) *
                    points.length,
                ),
              )
            }
          >
            {[4, 52, 100].map((y) => (
              <path key={y} d={'M0 ' + y + 'H300'} stroke="currentColor" opacity=".18" />
            ))}
            {line && (
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                points={points.map(([, n], i) => [(i + 0.5) * width, pos(n)].join(',')).join(' ')}
              />
            )}
            {points.map(([, n], i) =>
              line ? (
                <circle
                  key={i}
                  cx={(i + 0.5) * width}
                  cy={pos(n)}
                  r={i === index ? 5 : 3}
                  fill="currentColor"
                />
              ) : (
                <rect
                  key={i}
                  x={(i + 0.15) * width}
                  y={pos(n)}
                  width={width * 0.7}
                  height={100 - pos(n)}
                  rx="3"
                  fill="currentColor"
                  opacity={i === index ? 1 : 0.55}
                />
              ),
            )}
          </svg>
          <div aria-live="polite">
            {dateLabel(points[index][0])} ·{' '}
            <strong>
              {points[index][1]} {unit}
            </strong>
          </div>
          {points.length > 1 && (
            <label>
              {points[0][0]} — {points.at(-1)![0]}
              <input
                aria-label={title + ' date'}
                type="range"
                min="0"
                max={points.length - 1}
                value={index}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
          )}
        </>
      )}
    </figure>
  )
}
