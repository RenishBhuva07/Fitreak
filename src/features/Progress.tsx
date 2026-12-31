import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarBlank, Minus, TrendDown, TrendUp } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { activity, done, doses, eligibleDays, joinDay, qualifyingSessions } from '../shared/activity'
import { liftingExercises, liftingSeries } from '../shared/progression'
import { periodComparison } from '../shared/reports'
import { days, on, percent, shift, sum, week, weekday } from '../shared/model'
import { Header, MonthPicker, Ring, Select, Tabs } from '../shared/ui'
import { Chart } from '../shared/Chart'
export default function Progress() {
  const { data: d, today } = useFit(),
    a = activity(d, today),
    [tab, set] = useState(0),
    [month, choose] = useState(today.slice(0, 7)),
    lifts = liftingExercises(d.sessions),
    [lift, setLift] = useState('')
  const selectedLift = lifts.includes(lift) ? lift : (lifts[0] ?? '')
  const first = month + '-01',
    calendar = Array.from({ length: 31 }, (_, i) => shift(first, i)).filter((x) =>
      x.startsWith(month),
    )
  const start = joinDay(d, today)
  const range = eligibleDays(start, today, tab === 2 ? calendar : week(shift(today, -7 * tab)))
  const sessions = qualifyingSessions(d.sessions, range),
    items = sessions.flatMap((x) => x.items)
  const training = range.filter((x) => weekday(x) !== 6),
    trained = training.filter((x) => a.dates.has(x)).length
  const anchor = tab === 1 ? shift(today, -7) : today
  const comp = tab < 2 ? periodComparison(d, anchor, shift(anchor, -7), today) : null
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
      <Header title="Progress" to={null}>
        <Link className="button" to="/progress/report">
          <CalendarBlank size={18} weight="bold" />
          Weekly report
        </Link>
      </Header>
      <Tabs
        id="progress-range"
        options={['This week', 'Last week', 'Month']}
        value={tab}
        change={set}
      />
      {tab === 2 && (
        <MonthPicker
          label="Month"
          max={today.slice(0, 7)}
          value={month}
          onChange={choose}
        />
      )}
      <div
        className="wide tab-fade"
        key={tab}
        role="tabpanel"
        id={`progress-range-panel-${tab}`}
        aria-labelledby={`progress-range-tab-${tab}`}
      >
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
          {comp && (
            <section className="panel stack" aria-label="Period comparison">
              <h2>vs. previous week</h2>
              {comp.hasPrevious ? (
                <div className="grid">
                  {[
                    ['Adherence', comp.adherenceDelta, '%'],
                    ['Workouts', comp.workoutsDelta, ''],
                    ['Volume', comp.volumeDelta, ' kg'],
                    ['Running', comp.runningMinutesDelta, ' min'],
                  ].map(([label, delta, suffix]) => {
                    const num = Number(delta)
                    const Icon = num > 0 ? TrendUp : num < 0 ? TrendDown : Minus
                    return (
                      <div key={String(label)} className="row">
                        <small>{label}</small>
                        <strong className={num > 0 ? 'accent row' : 'row'}>
                          <Icon size={16} weight="bold" />
                          {num > 0 ? '+' : ''}
                          {num}
                          {suffix}
                        </strong>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <small>Previous week has no eligible days to compare yet.</small>
              )}
            </section>
          )}
          {chart('Workout completion', '%', (day) => {
            const moves = on(sessions, day).flatMap((x) => x.items)
            return moves.length ? percent(done(moves), moves.length) : undefined
          })}
          {lifts.length > 0 && (
            <section className="panel stack">
              <Select
                label="Lifting progression"
                value={selectedLift}
                onChange={setLift}
                searchable={lifts.length > 8}
                options={lifts.map((name) => ({ value: name, label: name }))}
              />
              <Chart
                title={selectedLift + ' working weight'}
                unit="kg"
                line
                points={liftingSeries(selectedLift, d.sessions)}
              />
            </section>
          )}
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
