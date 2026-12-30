import StartWorkout from '../shared/StartWorkout'
import { Link } from 'react-router'
import {
  Flame,
  Droplet,
  Utensils,
  Footprints,
  Pill,
  Scale,
  TrendingUp,
  ArrowUpRight,
  Check,
  Leaf,
} from 'lucide-react'
import { useFit } from '../app/context'
import { Bar, Button, Ring } from '../shared/ui'
import { days, weekday, week, sum, on, dateLabel } from '../shared/model'
import { activity, done, doses, weight } from '../shared/activity'
export default function Today() {
  const { data: d, p, today, save } = useFit(),
    i = weekday(today),
    a = activity(d, today),
    plan = d.plans.find((x) => x.weekday === i),
    session = d.sessions.find((workout) => !workout.finished) ?? on(d.sessions, today)[0],
    items = session?.items ?? plan?.items ?? [],
    n = done(items),
    water = sum(on(d.water, today), (x) => x.ml),
    food = sum(on(d.nutrition, today), (x) => x.kcal),
    supp = doses(d, today).filter((x) => !x.s.archived),
    count = week(today).filter((x) => a.dates.has(x)).length
  const tiles = [
    ['Water', Droplet, water, 'ml', p.water],
    ['Nutrition', Utensils, food, 'kcal', p.calories],
    ['Treadmill', Footprints, sum(on(d.treadmill, today), (x) => x.minutes), 'min', 0],
    ['Supplements', Pill, supp.filter((x) => x.log).length, 'of ' + supp.length, supp.length],
    ['Weight', Scale, weight(d.weights, p.baseline), 'kg', 0],
    ['Progress', TrendingUp, count, 'days', 7],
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
          <Flame />
          {a.current}
        </Link>
        <Link to="/profile" aria-label="Open profile" className="icon">
          {p.name.slice(0, 1).toUpperCase()}
        </Link>
      </header>
      <div className="wide">
        <section>
          <div className="week">
            {week(today).map((day, j) => {
              const state = a.dates.has(day)
                ? j === 6
                  ? 'Recovery'
                  : 'Complete'
                : day > today
                  ? 'Future'
                  : on(d.sessions, day).length
                    ? 'Partial'
                    : day === today
                      ? 'Today'
                      : 'Missed'
              return (
                <div
                  key={day}
                  aria-label={days[j] + ' ' + state}
                  className={day === today ? 'current' : ''}
                >
                  {days[j][0]}
                  <b className={state}>
                    {state === 'Complete' ? (
                      <Check size={17} />
                    ) : state === 'Recovery' ? (
                      <Leaf size={17} />
                    ) : (
                      day.slice(-2)
                    )}
                  </b>
                </div>
              )
            })}
          </div>
          <section className="hero training">
            {i === 6 ? (
              <>
                <Leaf size={40} />
                <h1>Recovery Sunday</h1>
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
                <Link to="/workout/plan">
                  Monday · {d.plans.find((x) => !x.weekday)?.name || p.focus[0] || 'Plan training'}
                </Link>
              </>
            ) : (
              <>
                <div className="row">
                  Today’s workout{' '}
                  <Link className="editplan" aria-label="Edit plan" to="/workout/plan">
                    <ArrowUpRight />
                  </Link>
                </div>
                <h1>{session?.name || plan?.name || p.focus[i] || 'Build your plan'}</h1>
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
                {!plan && !session && <Link to="/workout">View routine options</Link>}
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
