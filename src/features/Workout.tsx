import { Header } from '../shared/ui'
import StarterAdoption from './StarterAdoption'
import { RoutineHero } from './workout/RoutineHero'
import { RoutineAccessCards } from './workout/RoutineAccessCards'
import { WorkoutLineup } from './workout/WorkoutLineup'
import { WeeklyTrainingOverview } from './workout/WeeklyTrainingOverview'
import { WorkoutHistorySection } from './workout/WorkoutHistorySection'

export default function Workout() {
  return (
    <div className="routine-page">
      <Header title="Routine" to={null} />
      <RoutineHero />
      <RoutineAccessCards />
      <StarterAdoption />
      <WorkoutLineup />
      <WeeklyTrainingOverview />
      <WorkoutHistorySection />
    </div>
  )
}
