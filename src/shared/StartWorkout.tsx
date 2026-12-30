import { suggestLoads } from '../features/starterRoutine'
import { Link, useNavigate } from 'react-router'
import { Play } from 'lucide-react'
import { useFit } from '../app/context'
import { weekday, on } from './model'
import { Button } from './ui'
export default function StartWorkout({ review = false }: { review?: boolean }) {
  const { today, data, save } = useFit(),
    go = useNavigate()
  const plan = data.plans.find((x) => x.weekday === weekday(today)),
    active = data.sessions.some((x) => !x.finished),
    session = on(data.sessions, today)[0]
  const icon = <Play size={18} fill="currentColor" />
  if (active)
    return (
      <Link className="button dark" to="/workout/session">
        {icon}Continue workout
      </Link>
    )
  if (review && session)
    return (
      <Link className="button dark" to={'/workout/summary?id=' + session.id}>
        View summary
      </Link>
    )
  if (weekday(today) === 6) return <Link to="/today">View recovery</Link>
  if (!plan?.items.length)
    return (
      <Link className="button dark" to="/workout/plan">
        Plan workout
      </Link>
    )
  return (
    <Button
      className="dark"
      onClick={async () => {
        if (
          await save('sessions', {
            name: plan.name,
            items: suggestLoads(plan.items, data.sessions),
            finished: null,
          })
        )
          go('/workout/session')
      }}
    >
      {icon}Start workout
    </Button>
  )
}
