import { useState } from 'react'
import { useFit } from '../app/context'
import { Bar, Button, Confirm, Disclosure, EmptyState, Field, Header, Sheet, Switch } from '../shared/ui'
import { ClockCounterClockwise, Pill } from '@phosphor-icons/react'
import { Chart } from '../shared/Chart'
import { days, percent, shift, type Row } from '../shared/model'
import { doses } from '../shared/activity'
export default function Supplements() {
  const { data, today, save } = useFit(),
    [edit, set] = useState<Row<'supplements'> | null>(),
    [error, fail] = useState('')
  const schedule = edit?.history.at(-1),
    range = Array.from({ length: 14 }, (_, i) => shift(today, i - 13)),
    history = range.map((day) => doses(data, day))
  return (
    <>
      <Header title="Supplements" />
      <button className="primary" onClick={() => set(null)}>
        Add supplement
      </button>
      {!data.supplements.length && (
        <EmptyState
          icon={<Pill size={32} weight="duotone" />}
          title="No supplements scheduled"
          description="Add a supplement to track daily doses and consistency."
        />
      )}
      {data.supplements.map((s) => {
        const daily = history.map((list) => list.filter((x) => x.s.id === s.id)),
          all = daily.flat(),
          taken = all.filter((x) => x.log).length
        return (
          <section className="panel" key={s.id}>
            <h2>
              {s.name}
              {s.archived ? ' · Archived' : ''}
            </h2>
            <p>{s.dose}</p>
            {!s.archived &&
              daily.at(-1)!.map(({ slot, log }) => (
                <Button
                  key={slot}
                  aria-pressed={!!log}
                  onClick={() =>
                    log
                      ? save('intakes', log, 'undo', true)
                      : save('intakes', { slot, supplement_id: s.id }, 'taken')
                  }
                >
                  {slot} · {log ? 'Taken · Undo' : 'Mark taken'}
                </Button>
              ))}
            <Bar value={taken} total={all.length} />
            <p>
              {taken} of {all.length} scheduled over 14 days
            </p>
            <Chart
              title={s.name + ' consistency'}
              unit="%"
              aggregation="completion"
              emptyPeriodLabel="Last 14 days"
              icon={<Pill size={20} weight="duotone" />}
              emptyMessage="No scheduled doses in last 14 days"
              points={daily.flatMap((list, i) =>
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
                {(() => {
                  const intakes = data.intakes.filter((x) => x.supplement_id === s.id)
                  return intakes.length > 0 ? (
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
                  )
                })()}
              </div>
            </Disclosure>
            {!s.archived && (
              <div className="actions">
                <button onClick={() => set(s)}>Edit</button>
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
        )
      })}
      {edit !== undefined && (
        <Sheet
          title="Supplement schedule"
          close={() => {
            set(undefined)
            fail('')
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget),
                times = [
                  ...new Set(
                    String(f.get('times'))
                      .split(',')
                      .map((x) => x.trim()),
                  ),
                ].sort(),
                days = f.getAll('days').map(Number)
              if (!days.length || !times.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
                return fail('Select days and use 24-hour times separated by commas.')
              const from = edit ? shift(today, 1) : today,
                history = [
                  ...(edit?.history ?? []).filter((x) => x.from < from),
                  { days, times, from },
                ]
              if (
                await save('supplements', {
                  ...edit,
                  history,
                  name: String(f.get('name')),
                  dose: String(f.get('dose')),
                  archived: false,
                  remind: f.has('remind'),
                })
              ) {
                set(undefined)
                fail('')
              }
            }}
          >
            <Field label="Supplement name" name="name" defaultValue={edit?.name} />
            <Field
              label="Personal dose label (optional)"
              required={false}
              name="dose"
              defaultValue={edit?.dose}
            />
            {days.map((d, i) => (
              <Switch
                label={d}
                key={d}
                name="days"
                value={i}
                defaultChecked={schedule?.days.includes(i) ?? true}
              />
            ))}
            <Field
              label="Times (HH:MM, HH:MM)"
              name="times"
              defaultValue={schedule?.times.join(', ')}
            />
            <Switch label="Remind at these times" name="remind" defaultChecked={edit?.remind} />
            {edit && <p>Schedule changes begin tomorrow.</p>}
            {error && <p role="alert">{error}</p>}
            <Button className="primary">Save schedule</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
