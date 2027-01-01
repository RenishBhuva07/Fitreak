import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  Barbell,
  CalendarBlank,
  CheckCircle,
  Drop,
  Flame,
  ForkKnife,
  Minus,
  Pill,
  Scales,
  Timer,
  TrendDown,
  TrendUp,
} from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { activity, dayStatus, done, doses, eligibleDays, joinDay, qualifyingSessions } from '../shared/activity'
import { liftingExercises, liftingSeries } from '../shared/progression'
import { periodComparison } from '../shared/reports'
import { days, formatDayCount, on, percent, shift, sum, week, weekday } from '../shared/model'
import {
  ComparisonUnavailable,
  EmptyMetric,
  Header,
  MonthPicker,
  Ring,
  Select,
  Tabs,
} from '../shared/ui'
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
  const selectedWeekDays = tab < 2 ? week(shift(today, -7 * tab)) : []
  const range = eligibleDays(start, today, tab === 2 ? calendar : selectedWeekDays)
  const sessions = qualifyingSessions(d.sessions, range),
    items = sessions.flatMap((x) => x.items)
  const training = range.filter((x) => weekday(x) !== 6),
    trained = training.filter((x) => a.dates.has(x)).length
  const anchor = tab === 1 ? shift(today, -7) : today
  const comp = tab < 2 ? periodComparison(d, anchor, shift(anchor, -7), today) : null
  const weekLabels = tab < 2 ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : undefined
  const emptyPeriodLabel =
    tab === 0
      ? 'This week'
      : tab === 1
        ? 'Last week'
        : new Date(month + '-01T12:00').toLocaleDateString('en', {
            month: 'long',
            year: 'numeric',
          })
  function chart(
    title: string,
    unit: string,
    fn: (day: string) => number | undefined,
    {
      line = false,
      key = title,
      icon,
      hasRecords = true,
      emptyMessage,
    }: {
      line?: boolean
      key?: string
      icon?: ReactNode
      hasRecords?: boolean
      emptyMessage?: string
    } = {},
  ) {
    const points = hasRecords
      ? range.flatMap((day) => {
          const v = fn(day)
          return v === undefined ? [] : [[day, v] as [string, number]]
        })
      : []
    return (
      <Chart
        key={key}
        title={title}
        unit={unit}
        line={line}
        icon={icon}
        emptyPeriodLabel={emptyPeriodLabel}
        emptyLabels={weekLabels}
        emptyMessage={emptyMessage}
        points={points}
      />
    )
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
          <section className="hero progress-streak-hero">
            <h2 className="progress-streak-label">Current streak</h2>
            <div className="progress-streak-metric">
              <span className="progress-streak-number">{a.current}</span>
              <span className="progress-streak-unit">{a.current === 1 ? 'day' : 'days'}</span>
            </div>
            <p className="progress-streak-longest">Longest · {formatDayCount(a.longest)}</p>
          </section>
          {tab < 2 ? (
            <div
              className="calendar"
              role="group"
              aria-label={tab === 0 ? 'This week activity' : 'Last week activity'}
            >
              {days.map((day) => (
                <small key={day}>{day.slice(0, 3)}</small>
              ))}
              {selectedWeekDays.map((day) => {
                const status = dayStatus(d, day, today)
                const isToday = day === today
                const isCompleted = status === 'Complete' || status === 'Recovery'
                const isPreJoin = status === 'PreJoin'
                const isFuture = status === 'Future'
                const statusLabel = isPreJoin
                  ? 'Before joining'
                  : isFuture
                    ? 'Upcoming'
                    : isToday
                      ? isCompleted
                        ? 'Today, completed'
                        : 'Today, not completed'
                      : isCompleted
                        ? 'Completed'
                        : 'Not completed'
                const fullDate = new Date(day + 'T12:00').toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })
                const colLabel = `${fullDate} — ${statusLabel}`
                const stateClass = isCompleted
                  ? isToday
                    ? 'primary calendar-today'
                    : 'primary'
                  : isToday
                    ? 'calendar-today-incomplete'
                    : isPreJoin || isFuture
                      ? 'calendar-muted'
                      : ''
                return (
                  <span
                    key={day}
                    role="img"
                    aria-label={colLabel}
                    title={colLabel}
                    className={stateClass || undefined}
                  >
                    {day.slice(-2)}
                  </span>
                )
              })}
            </div>
          ) : (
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
          )}
          <section className="panel">
            {training.length > 0 ? (
              <>
                <div className="row">
                  <Ring value={trained} total={training.length}>
                    {percent(trained, training.length)}%
                  </Ring>
                  <b>
                    {trained} of {training.length} training {training.length === 1 ? 'day' : 'days'}
                  </b>
                </div>
                <p>
                  {sessions.length} workouts · {done(items)} of {items.length} exercises done
                </p>
              </>
            ) : (
              <div className="stack">
                <EmptyMetric unit="%" label="Training adherence" />
                <small>No eligible training days in this period.</small>
              </div>
            )}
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
                <ComparisonUnavailable description="Previous week has no eligible days to compare yet." />
              )}
            </section>
          )}
          {chart(
            'Workout completion',
            '%',
            (day) => {
              const moves = on(sessions, day).flatMap((x) => x.items)
              return moves.length ? percent(done(moves), moves.length) : undefined
            },
            { icon: <CheckCircle size={20} weight="duotone" /> },
          )}
          {lifts.length > 0 ? (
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
                icon={<Barbell size={20} weight="duotone" />}
                points={liftingSeries(selectedLift, d.sessions)}
              />
            </section>
          ) : (
            <Chart
              title="Lifting progression"
              unit="kg"
              line
              icon={<Barbell size={20} weight="duotone" />}
              emptyMessage="No lifting data yet"
              points={[]}
            />
          )}
          {chart('Treadmill time', 'min', (x) => sum(on(d.treadmill, x), (r) => r.minutes), {
            icon: <Timer size={20} weight="duotone" />,
            hasRecords: range.some((x) => on(d.treadmill, x).length > 0),
          })}
          {chart('Treadmill expenditure', 'kcal', (x) => sum(on(d.treadmill, x), (r) => r.kcal), {
            icon: <Flame size={20} weight="duotone" />,
            hasRecords: range.some((x) => on(d.treadmill, x).length > 0),
          })}
        </section>
        <section>
          {chart('Water logged', 'ml', (x) => sum(on(d.water, x), (r) => r.ml), {
            icon: <Drop size={20} weight="duotone" />,
            hasRecords: range.some((x) => on(d.water, x).length > 0),
          })}
          {chart('Calories logged', 'kcal', (x) => sum(on(d.nutrition, x), (r) => r.kcal), {
            icon: <ForkKnife size={20} weight="duotone" />,
            hasRecords: range.some((x) => on(d.nutrition, x).length > 0),
          })}
          {chart(
            'Weight',
            'kg',
            (x) =>
              on(d.weights, x).sort((a, b) => Date.parse(b.measured) - Date.parse(a.measured))[0]
                ?.kg,
            { line: true, icon: <Scales size={20} weight="duotone" /> },
          )}
          {d.supplements.map((s) =>
            chart(
              s.name,
              '%',
              (x) => {
                const l = doses(d, x).filter((z) => z.s.id === s.id)
                return l.length ? percent(l.filter((z) => z.log).length, l.length) : undefined
              },
              { key: s.id, icon: <Pill size={20} weight="duotone" /> },
            ),
          )}
        </section>
      </div>
    </>
  )
}
