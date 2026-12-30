import StarterAdoption from './StarterAdoption'
import StartWorkout from '../shared/StartWorkout'
import { Link } from 'react-router'
import { useFit } from '../app/context'
import { days, weekday, dateLabel } from '../shared/model'
import { Header } from '../shared/ui'
export default function Workout() {
  const { today, data } = useFit(),
    i = weekday(today),
    plan = data.plans.find((x) => x.weekday === i)
  return (
    <>
      <Header title="Workout" />
      <section className="hero">
        <b>{days[i]}</b>
        <h1>{i === 6 ? 'Recovery day' : plan?.name || 'Plan your training'}</h1>
        {plan?.items.map((x, j) => (
          <div key={j}>
            {x.sets} × {x.name}
          </div>
        ))}
        <StartWorkout />
      </section>
      <div className="actions">
        <Link to="/workout/plan" className="button">
          Edit plan
        </Link>
        <Link to="/exercises" className="button">
          Exercises
        </Link>
      </div>
      <StarterAdoption />
      <h2>History</h2>
      {data.sessions
        .filter((x) => x.finished)
        .map((x) => (
          <Link key={x.id} className="panel row" to={'/workout/summary?id=' + x.id}>
            {x.name}
            <time>{dateLabel(x.day)}</time>
          </Link>
        ))}
      {!data.sessions.length && <p>No workouts logged.</p>}
    </>
  )
}
