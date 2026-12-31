import { Link, useNavigate } from 'react-router'
import { Play } from '@phosphor-icons/react'
import { suggestLoads } from '../features/starterRoutine'
import { useFit } from '../app/context'
import { resolveWorkoutContext } from './activity'
import { weekday } from './model'
import { Button } from './ui'

export default function StartWorkout({ review = false }: { review?: boolean }) {
  const { today, data, save } = useFit()
  const go = useNavigate()
  const { activeSession, todaySession, plan } = resolveWorkoutContext(data, today)
  const icon = <Play size={18} weight="fill" />

  if (activeSession) {
    return (
      <Link className="button dark" to="/workout/session">
        {icon}Continue workout
      </Link>
    )
  }
  if (review && todaySession) {
    return (
      <Link className="button dark" to={'/workout/summary?id=' + todaySession.id}>
        View summary
      </Link>
    )
  }
  if (weekday(today) === 6) return <Link to="/today">View recovery</Link>
  if (!plan?.items.length) {
    return (
      <Link className="button dark" to="/workout/plan">
        Plan workout
      </Link>
    )
  }
  return (
    <Button
      className="dark"
      onClick={async () => {
        if (
          await save(
            'sessions',
            {
              name: plan.name,
              items: suggestLoads(plan.items, data.sessions),
              finished: null,
            },
            'start',
          )
        ) {
          go('/workout/session')
        }
      }}
    >
      {icon}Start workout
    </Button>
  )
}
