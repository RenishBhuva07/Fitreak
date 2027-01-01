import { Link } from 'react-router'
import { ArrowUpRight, Barbell, CalendarCheck } from '@phosphor-icons/react'

export function RoutineAccessCards() {
  return (
    <div className="routine-access-grid">
      <Link to="/workout/plan" className="panel routine-access-card">
        <span className="routine-access-watermark" aria-hidden="true">
          <CalendarCheck size={72} weight="duotone" />
        </span>
        <div className="routine-access-top">
          <span className="routine-access-icon" aria-hidden="true">
            <CalendarCheck size={20} weight="duotone" />
          </span>
          <span className="tile-nav-link" aria-hidden="true">
            <ArrowUpRight size={16} weight="bold" />
          </span>
        </div>
        <div className="routine-access-copy">
          <strong>Edit plan</strong>
          <small>Shape your training</small>
        </div>
      </Link>

      <Link to="/exercises" className="panel routine-access-card">
        <span className="routine-access-watermark" aria-hidden="true">
          <Barbell size={72} weight="duotone" />
        </span>
        <div className="routine-access-top">
          <span className="routine-access-icon" aria-hidden="true">
            <Barbell size={20} weight="duotone" />
          </span>
          <span className="tile-nav-link" aria-hidden="true">
            <ArrowUpRight size={16} weight="bold" />
          </span>
        </div>
        <div className="routine-access-copy">
          <strong>Exercises</strong>
          <small>Explore movements</small>
        </div>
      </Link>
    </div>
  )
}
