import StartWorkout from '../shared/StartWorkout'
import { Link } from 'react-router'
import {
  ArrowUpRight,
  Check,
  Drop,
  ForkKnife,
  Leaf,
  Pill,
  Scales,
  SneakerMove,
  TrendUp,
} from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Bar, Button, ProfileAvatar, Ring, StreakIcon } from '../shared/ui'
import { days, weekday, week, sum, on, dateLabel } from '../shared/model'
import {
  activity,
  dayStatus,
  done,
  doses,
  goalForDay,
  resolveWorkoutContext,
  weight,
} from '../shared/activity'
export default function Today() {
  const { data: d, p, today, save } = useFit(),
    i = weekday(today),
    a = activity(d, today),
    { activeSession, session, plan, items } = resolveWorkoutContext(d, today),
    n = done(items),
    goals = goalForDay(d.goal_history, p, today),
    water = sum(on(d.water, today), (x) => x.ml),
    food = sum(on(d.nutrition, today), (x) => x.kcal),
    supp = doses(d, today).filter((x) => !x.s.archived),
    count = week(today).filter((x) => a.dates.has(x)).length
  const tiles = [
    ['Water', Drop, water, 'ml', goals.water],
    ['Nutrition', ForkKnife, food, 'kcal', goals.calories],
    ['Treadmill', SneakerMove, sum(on(d.treadmill, today), (x) => x.minutes), 'min', 0],
    ['Supplements', Pill, supp.filter((x) => x.log).length, 'of ' + supp.length, supp.length],
    ['Weight', Scales, weight(d.weights, p.baseline), 'kg', 0],
    ['Progress', TrendUp, count, 'days', 7],
  ] as const
  return (
    <>
      <header>
        <div>
          <time>
            {days[i]}, {dateLabel(today)}
          </time>
          <h1>Hello, {p.name}</h1>
        </div>
        <Link to="/progress" className="accent row streak" aria-label={a.current + ' day streak'}>
          <StreakIcon />
          {a.current}
        </Link>
        <Link to="/profile" aria-label="Open profile" className="profile-avatar-link">
          <ProfileAvatar name={p.name} variant="header" />
        </Link>
      </header>
      <div className="wide">
        <section>
          <div className="week">
            {week(today).map((day, j) => {
              const state = dayStatus(d, day, today)
              return (
                <div
                  key={day}
                  aria-label={days[j] + ' ' + state}
                  className={day === today ? 'current' : ''}
                >
                  {days[j][0]}
                  <b className={state}>
                    {state === 'Complete' ? (
                      <Check size={16} weight="bold" />
                    ) : state === 'Recovery' ? (
                      <Leaf size={16} weight="fill" />
                    ) : (
                      day.slice(-2)
                    )}
                  </b>
                </div>
              )
            })}
          </div>
          <section className="hero training">
            {i === 6 && !activeSession ? (
              <>
                <Leaf size={36} weight="duotone" />
                <h2>Recovery Sunday</h2>
                <div className="score">{count} / 7</div>Active days this week
                {a.dates.has(today) ? (
                  <b>Recovery logged</b>
                ) : (
                  <Button
                    className="dark"
                    onClick={() =>
                      save('recoveries', {}, (a.current + 1) % 7 === 0 ? 'milestone' : 'goal')
                    }
                  >
                    Log Recovery
                  </Button>
                )}
                <Link className="inline-action" to="/workout/plan">
                  Monday · {d.plans.find((x) => !x.weekday)?.name || p.focus[0] || 'Plan training'}
                </Link>
              </>
            ) : (
              <>
                <div className="row">
                  {activeSession && activeSession.day !== today
                    ? `In progress · ${dateLabel(activeSession.day)}`
                    : 'Today’s workout'}{' '}
                  <Link className="editplan" aria-label="Edit plan" to="/workout/plan">
                    <ArrowUpRight size={18} weight="bold" />
                  </Link>
                </div>
                <h2>{session?.name || plan?.name || p.focus[i] || 'Build your plan'}</h2>
                {items.length === 0 ? (
                  <p>
                    {plan
                      ? 'This day has no assigned exercises.'
                      : 'Your workout for this day hasn’t been set up.'}
                  </p>
                ) : (
                  <div className="row">
                    <div>
                      <div className="score tally">
                        {n} <span>/ {items.length}</span>
                      </div>
                      Exercises done
                    </div>
                    <Ring value={n} total={items.length}>
                      {items.length ? Math.round((n / items.length) * 100) : 0}%
                    </Ring>
                  </div>
                )}
                <StartWorkout review />
                {i === 5 && !d.weights.some((w) => week(today).includes(w.day)) && (
                  <Link className="inline-action" to="/weight">
                    Saturday check-in · Log weekly weight
                  </Link>
                )}
                {!plan && !session && (
                  <Link className="inline-action" to="/workout">
                    View routine options
                  </Link>
                )}
              </>
            )}
          </section>
        </section>
        <section>
          <h2>Daily log</h2>
          <div className="grid">
            {tiles.map(([label, Icon, value, unit, total]) => (
              <Link className="tile stack" key={label} to={'/' + label.toLowerCase()}>
                <div className="row">
                  <Icon size={22} />
                  {label}
                </div>
                <div className="score">
                  {value} <small>{unit}</small>
                </div>
                {total > 0 && <Bar value={value} total={total} />}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
