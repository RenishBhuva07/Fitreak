import { useState } from 'react'
import { useFit } from '../app/context'
import { activity, done, doses } from '../shared/activity'
import { days, on, percent, shift, sum, week, weekday } from '../shared/model'
import { Header, Tabs, Field, Ring } from '../shared/ui'
import { Chart } from '../shared/Chart'
export default function Progress() {
  const { data: d, today } = useFit(),
    a = activity(d, today),
    [tab, set] = useState(0),
    [month, choose] = useState(today.slice(0, 7))
  const first = month + '-01',
    calendar = Array.from({ length: 31 }, (_, i) => shift(first, i)).filter((x) =>
      x.startsWith(month),
    )
  const range = (tab === 2 ? calendar : week(shift(today, -7 * tab))).filter((x) => x <= today)
  const sessions = d.sessions.filter((x) => x.finished && range.includes(x.day)),
    items = sessions.flatMap((x) => x.items)
  const training = range.filter((x) => weekday(x) !== 6),
    trained = training.filter((x) => a.dates.has(x)).length
  function chart(
    title: string,
    unit: string,
    fn: (day: string) => number | undefined,
    line = false,
    key = title,
  ) {
    const points = range.flatMap((day) => {
      const v = fn(day)
      return v === undefined ? [] : [[day, v] as [string, number]]
    })
    const empty = unit !== '%' && !line && points.every(([, n]) => n === 0)
    return <Chart key={key} title={title} unit={unit} line={line} points={empty ? [] : points} />
  }
  return (
    <>
      <Header title="Progress" />
      <Tabs options={['This week', 'Last week', 'Month']} value={tab} change={set} />
      {tab === 2 && (
        <Field
          label="Month"
          type="month"
          max={today.slice(0, 7)}
          value={month}
          onChange={(e) => {
            if (e.target.validity.valid && /^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value))
              choose(e.target.value)
          }}
        />
      )}
      <div className="wide">
        <section>
          <section className="hero">
            <h2>Current streak</h2>
            <div className="score">{a.current} days</div>Longest · {a.longest} days
          </section>
          <div className="calendar">
            {days.map((day) => (
              <small key={day}>{day.slice(0, 3)}</small>
            ))}
            {range.map((x, i) => (
              <span
                key={x}
                style={!i ? { gridColumnStart: weekday(x) + 1 } : undefined}
                title={x}
                aria-label={x + (a.dates.has(x) ? ' active' : ' unlogged')}
                className={a.dates.has(x) ? 'primary' : ''}
              >
                {x.slice(-2)}
              </span>
            ))}
          </div>
          <section className="panel">
            <div className="row">
              <Ring value={trained} total={training.length}>
                {percent(trained, training.length)}%
              </Ring>
              <b>
                {trained} of {training.length} training days
              </b>
            </div>
            <p>
              {sessions.length} workouts · {done(items)} of {items.length} exercises done
            </p>
          </section>
          {chart('Workout completion', '%', (day) => {
            const moves = on(sessions, day).flatMap((x) => x.items)
            return moves.length ? percent(done(moves), moves.length) : undefined
          })}
          {chart('Treadmill time', 'min', (x) => sum(on(d.treadmill, x), (r) => r.minutes))}
          {chart('Treadmill expenditure', 'kcal', (x) => sum(on(d.treadmill, x), (r) => r.kcal))}
        </section>
        <section>
          {chart('Water logged', 'ml', (x) => sum(on(d.water, x), (r) => r.ml))}
          {chart('Calories logged', 'kcal', (x) => sum(on(d.nutrition, x), (r) => r.kcal))}
          {chart(
            'Weight',
            'kg',
            (x) =>
              on(d.weights, x).sort((a, b) => Date.parse(b.measured) - Date.parse(a.measured))[0]
                ?.kg,
            true,
          )}
          {d.supplements.map((s) =>
            chart(
              s.name,
              '%',
              (x) => {
                const l = doses(d, x).filter((z) => z.s.id === s.id)
                return l.length ? percent(l.filter((z) => z.log).length, l.length) : undefined
              },
              false,
              s.id,
            ),
          )}
        </section>
      </div>
    </>
  )
}
