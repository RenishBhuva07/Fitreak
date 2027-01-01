import { Link, useParams } from 'react-router'
import { ClockCounterClockwise, Pill } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Bar, Confirm, Disclosure, EmptyState, Header } from '../shared/ui'
import { Chart } from '../shared/Chart'
import { ErrorState } from '../shared/ErrorState'
import { doses } from '../shared/activity'
import { days, percent, shift, type Row } from '../shared/model'

function formatScheduleText(s: Row<'supplements'>): string {
  const latest = s.history.at(-1)
  if (!latest || !latest.days.length || !latest.times.length) return 'No active schedule'
  const dayNames =
    latest.days.length === 7
      ? 'Every day'
      : latest.days.map((d) => days[d]?.slice(0, 3) ?? '').filter(Boolean).join(', ')
  const times = latest.times.map((t) => t.slice(0, 5)).join(', ')
  return `${dayNames} · ${times}`
}

export default function SupplementDetail() {
  const { supplementId } = useParams()
  const { data, today, save } = useFit()

  const s = data.supplements.find((item) => item.id === supplementId)
  if (!s) {
    return (
      <ErrorState
        kind="not-found"
        title="Supplement not found."
        description="This supplement may have been removed."
        primaryLabel="Back to Supplements"
        primaryTo="/supplements"
      />
    )
  }

  const range = Array.from({ length: 14 }, (_, i) => shift(today, i - 13))
  const history = range.map((day) => doses(data, day).filter((x) => x.s.id === s.id))
  const all = history.flat()
  const taken = all.filter((x) => x.log).length
  const consistency = percent(taken, all.length)
  const intakes = data.intakes.filter((x) => x.supplement_id === s.id)

  return (
    <div className="stack">
      <Header title={s.name} to="/supplements" />

      <section className="panel stack">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="stack" style={{ gap: '4px' }}>
            <strong>{s.dose || 'Daily supplement'}</strong>
            <small>{formatScheduleText(s)}</small>
          </div>
          {s.archived && <span className="supplements-archived-pill">Archived</span>}
        </div>

        <div className="score">
          {consistency}% <small>14-day consistency</small>
        </div>
        <Bar value={taken} total={all.length} />
        <p>
          {taken} of {all.length} scheduled doses over the last 14 days
        </p>

        {!s.archived && (
          <div className="actions">
            <Link className="button" to={`/supplements/${s.id}/edit`}>
              Edit schedule
            </Link>
            <Confirm
              label="Archive"
              act={() =>
                save('supplements', {
                  ...s,
                  archived: true,
                  history: [
                    ...s.history.filter((h) => h.from <= today),
                    { from: shift(today, 1), days: [], times: [] },
                  ],
                })
              }
            />
          </div>
        )}
      </section>

      <Chart
        title={`${s.name} consistency`}
        unit="%"
        aggregation="completion"
        emptyPeriodLabel="Last 14 days"
        icon={<Pill size={20} weight="duotone" />}
        emptyMessage="No scheduled doses in last 14 days"
        points={history.flatMap((list, i) =>
          list.length
            ? [
                [range[i], percent(list.filter((x) => x.log).length, list.length)] as [
                  string,
                  number,
                ],
              ]
            : [],
        )}
      />

      <Disclosure
        variant="subtle"
        icon={<ClockCounterClockwise size={16} aria-hidden="true" />}
        title="Intake history"
      >
        <div className="stack">
          {intakes.length > 0 ? (
            intakes.map((x) => (
              <p key={x.id}>
                {x.day} · {x.slot.slice(0, 5)}
              </p>
            ))
          ) : (
            <EmptyState
              inline
              variant="compact"
              icon={<ClockCounterClockwise size={20} weight="duotone" />}
              title="No intakes recorded yet"
            />
          )}
        </div>
      </Disclosure>
    </div>
  )
}
