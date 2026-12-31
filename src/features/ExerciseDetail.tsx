import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import {
  ArrowLeft,
  Barbell,
  Pause,
  Play,
  ShieldWarning,
  Target,
  Warning,
} from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import { catalog } from './catalog'
import Demo from '../shared/Demo'
import { Header, State } from '../shared/ui'

export default function ExerciseDetail() {
  const { exerciseId } = useParams<{ exerciseId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const navState = location.state as { from?: string } | null
  const osReduced = useReducedMotion()

  const [docReduced, setDocReduced] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true',
  )
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const sync = () =>
      setDocReduced(document.documentElement.dataset.reduce === 'true')
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-reduce'],
    })
    return () => observer.disconnect()
  }, [])

  const reduced = Boolean(osReduced) || docReduced
  const exercise = catalog.find((x) => x.id === exerciseId)

  function handleBack() {
    if (navState?.from === '/workout/session') {
      navigate('/workout/session')
      return
    }
    if (navState?.from && window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/exercises')
  }

  if (!exercise) {
    return (
      <>
        <Header title="Exercise" to="/exercises" />
        <State title="Exercise not found">
          <p>This exercise could not be found in the Fitreak library.</p>
          <div className="actions">
            <Link className="button primary" to="/exercises">
              Browse exercises
            </Link>
          </div>
        </State>
      </>
    )
  }

  const steps = [
    { num: '01', title: 'Starting position', body: exercise.guidance.startPosition },
    { num: '02', title: 'Execution', body: exercise.guidance.execution },
    { num: '03', title: 'Breathing', body: exercise.guidance.breathing },
  ]

  return (
    <article className="exercise-detail stack">
      <header className="exercise-detail-header">
        <button
          type="button"
          className="icon"
          aria-label="Back"
          onClick={handleBack}
        >
          <ArrowLeft size={20} weight="bold" aria-hidden="true" />
        </button>
        <div className="exercise-detail-heading">
          <h1>{exercise.name}</h1>
          <div className="exercise-detail-badges">
            <span className="badge">{exercise.group}</span>
            <span className="exercise-detail-equipment">{exercise.equipment}</span>
          </div>
        </div>
      </header>

      <section className="panel exercise-detail-media" aria-label="Exercise demonstration">
        <div className="exercise-detail-stage">
          <Demo
            name={exercise.name}
            mode="detail"
            compact
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
          />
        </div>
        <div className="exercise-detail-controls">
          <button
            type="button"
            className="exercise-detail-playback"
            disabled={reduced}
            aria-pressed={!paused && !reduced}
            onClick={() => setPaused((p) => !p)}
          >
            {reduced ? (
              <>
                <Pause size={16} weight="fill" aria-hidden="true" />
                Motion reduced
              </>
            ) : paused ? (
              <>
                <Play size={16} weight="fill" aria-hidden="true" />
                Play demo
              </>
            ) : (
              <>
                <Pause size={16} weight="fill" aria-hidden="true" />
                Pause demo
              </>
            )}
          </button>
        </div>
      </section>

      <section className="exercise-detail-muscles" aria-label="Muscle information">
        <div className="panel exercise-detail-muscle-card">
          <div className="exercise-detail-card-head">
            <span className="exercise-detail-icon" aria-hidden="true">
              <Target size={18} weight="bold" />
            </span>
            <small>Primary muscles</small>
          </div>
          <strong>{exercise.primaryMuscles.join(', ')}</strong>
        </div>
        <div className="panel exercise-detail-muscle-card">
          <div className="exercise-detail-card-head">
            <span className="exercise-detail-icon muted" aria-hidden="true">
              <Barbell size={18} weight="bold" />
            </span>
            <small>Secondary muscles</small>
          </div>
          <strong>
            {exercise.secondaryMuscles.length > 0
              ? exercise.secondaryMuscles.join(', ')
              : 'None'}
          </strong>
        </div>
      </section>

      <section className="panel stack" aria-label="How to perform">
        <h2>How to perform</h2>
        <ol className="exercise-detail-steps">
          {steps.map((step) => (
            <li key={step.num} className="exercise-detail-step">
              <span className="exercise-detail-step-num" aria-hidden="true">
                {step.num}
              </span>
              <div className="exercise-detail-step-body">
                <h3>
                  {step.num} — {step.title}
                </h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {exercise.guidance.mistakes.length > 0 && (
        <section className="panel stack" aria-label="Common mistakes">
          <div className="exercise-detail-card-head">
            <span className="exercise-detail-icon" aria-hidden="true">
              <Warning size={18} weight="bold" />
            </span>
            <h2>Common mistakes</h2>
          </div>
          <ul className="guidance-list">
            {exercise.guidance.mistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </section>
      )}

      {exercise.guidance.safety && (
        <section className="panel exercise-detail-safety" aria-label="Safety guidance">
          <div className="exercise-detail-card-head">
            <span className="exercise-detail-icon" aria-hidden="true">
              <ShieldWarning size={18} weight="bold" />
            </span>
            <h2>Safety guidance</h2>
          </div>
          <p>{exercise.guidance.safety}</p>
        </section>
      )}

      <footer className="exercise-detail-attribution">
        <small>
          Media: {exercise.attribution.source} · {exercise.attribution.license} ·{' '}
          {exercise.attribution.note}
        </small>
      </footer>
    </article>
  )
}
