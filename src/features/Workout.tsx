import { Link } from 'react-router'
import { ClockCounterClockwise } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { days, weekday, dateLabel } from '../shared/model'
import { done } from '../shared/activity'
import { EmptyState, Header } from '../shared/ui'
import StarterAdoption from './StarterAdoption'
import StartWorkout from '../shared/StartWorkout'

export default function Workout() {
  const { today, data } = useFit()
  const i = weekday(today)
  const plan = data.plans.find((x) => x.weekday === i)
  const finished = data.sessions.filter((x) => x.finished)
  const hasActive = data.sessions.some((x) => !x.finished)

  return (
    <>
      <Header title="Routine" to={null} />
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
      {finished.length ? (
        <div className="stack">
          {finished.map((x) => {
            const completedCount = done(x.items)
            return (
              <Link key={x.id} className="panel row" to={'/workout/summary?id=' + x.id}>
                <div>
                  <strong>{x.name}</strong>
                  <div>
                    <small>
                      {completedCount > 0
                        ? `${completedCount} of ${x.items.length} done`
                        : 'Skipped'}
                    </small>
                  </div>
                </div>
                <time>{dateLabel(x.day)}</time>
              </Link>
            )
          })}
        </div>
      ) : (
        <EmptyState
          variant="compact"
          icon={<ClockCounterClockwise size={22} weight="duotone" />}
          title={hasActive ? 'Workout in progress' : 'No completed workouts yet'}
          description={
            hasActive
              ? 'Finish your active session to see it in your history.'
              : 'Start a session or customize your routine to build workout history.'
          }
          action={
            hasActive ? (
              <Link className="button primary" to="/workout/session">
                Resume workout
              </Link>
            ) : undefined
          }
        />
      )}
    </>
  )
}
