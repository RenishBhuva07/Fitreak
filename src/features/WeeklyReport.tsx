import { useState } from 'react'
import { CaretLeft, CaretRight, Sparkle, Trophy } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { dateLabel, on, shift, week } from '../shared/model'
import { joinDay } from '../shared/activity'
import { formatDuration } from '../shared/progression'
import { periodComparison } from '../shared/reports'
import { ComparisonUnavailable, EmptyMetric, EmptyState, Header, Metric, Ring } from '../shared/ui'

function DeltaBadge({ delta, unit }: { delta: number; unit: string }) {
  if (delta === 0) return <small>Same as prior week</small>
  const sign = delta > 0 ? '+' : ''
  return (
    <small className={delta > 0 ? 'accent' : ''}>
      {sign}
      {delta} {unit} vs prior week
    </small>
  )
}

export default function WeeklyReport() {
  const { data, today } = useFit()
  const [anchor, setAnchor] = useState(today)
  const [dir, setDir] = useState(1)
  const start = joinDay(data, today)
  const currentWeekStart = week(today)[0]
  const comparison = periodComparison(data, anchor, shift(anchor, -7), today)
  const report = comparison.current

  const canGoBack = shift(report.weekStart, -1) >= week(start)[0]
  const canGoForward = report.weekStart < currentWeekStart
  const hasRunning = report.range.some((d) => on(data.treadmill, d).length > 0)

  return (
    <>
      <Header title="Weekly report" to="/progress" />
      <section className="panel row" aria-label="Week selector">
        <button
          type="button"
          className="icon"
          aria-label="Previous week"
          disabled={!canGoBack}
          onClick={() => {
            setDir(-1)
            setAnchor((d) => shift(d, -7))
          }}
        >
          <CaretLeft size={20} weight="bold" />
        </button>
        <div style={{ textAlign: 'center' }}>
          <strong>
            {dateLabel(report.weekStart)} – {dateLabel(report.weekEnd)}
          </strong>
          <div>
            <small>{report.isCurrentWeek ? 'This week' : 'Past week'}</small>
          </div>
        </div>
        <button
          type="button"
          className="icon"
          aria-label="Next week"
          disabled={!canGoForward}
          onClick={() => {
            setDir(1)
            setAnchor((d) => shift(d, 7))
          }}
        >
          <CaretRight size={20} weight="bold" />
        </button>
      </section>

      <div key={report.weekStart} className={`stack tab-switch ${dir < 0 ? 'back' : 'forward'}`}>
      <section className="hero">
        <div className="row">
          <div>
            <small>Workout adherence</small>
            {report.trainingDays > 0 ? (
              <>
                <Metric value={report.workoutAdherencePercent} unit="%" />
                <p>
                  {report.activeTrainingDays} of {report.trainingDays} training days
                  {report.recoveryLogged ? ' · Recovery logged' : ''}
                </p>
              </>
            ) : (
              <>
                <EmptyMetric variant="metric" unit="%" label="Workout adherence" />
                <p>
                  No eligible training days in this week
                  {report.recoveryLogged ? ' · Recovery logged' : ''}
                </p>
              </>
            )}
          </div>
          <Ring value={report.activeTrainingDays} total={report.trainingDays}>
            {report.trainingDays > 0 ? `${report.activeTrainingDays}/${report.trainingDays}` : '—'}
          </Ring>
        </div>
      </section>

      <div className="grid">
        <section className="panel">
          <small>Workouts</small>
          {report.range.length > 0 ? (
            <>
              <div className="score">{report.workoutsCompleted}</div>
              <small>{report.exercisesCompleted} exercises done</small>
            </>
          ) : (
            <>
              <EmptyMetric label="Workouts" />
              <small>No eligible days</small>
            </>
          )}
          {comparison.hasPrevious ? (
            <DeltaBadge delta={comparison.workoutsDelta} unit="workouts" />
          ) : (
            <ComparisonUnavailable compact description="No prior week to compare" />
          )}
        </section>
        <section className="panel">
          <small>Total duration</small>
          {report.workoutsCompleted > 0 ? (
            <>
              <div className="score">{formatDuration(report.totalDurationSeconds)}</div>
              <small>Active session time</small>
            </>
          ) : (
            <>
              <EmptyMetric label="Total duration" />
              <small>No completed workouts</small>
            </>
          )}
        </section>
        <section className="panel">
          <small>Training volume</small>
          {report.workoutsCompleted > 0 ? (
            <>
              <div className="score">
                {report.totalVolumeKg} <small>kg</small>
              </div>
              {comparison.hasPrevious ? (
                <DeltaBadge delta={comparison.volumeDelta} unit="kg" />
              ) : (
                <small>Weighted sets</small>
              )}
            </>
          ) : (
            <>
              <EmptyMetric unit="kg" label="Training volume" />
              <small>No weighted sets logged</small>
            </>
          )}
        </section>
        <section className="panel">
          <small>Running</small>
          {hasRunning ? (
            <>
              <div className="score">
                {report.runningMinutes} <small>min</small>
              </div>
              <small>
                {report.runningDistanceKm > 0
                  ? `${report.runningDistanceKm} km`
                  : 'No distance logged'}
              </small>
            </>
          ) : (
            <>
              <EmptyMetric unit="min" label="Running" />
              <small>No treadmill sessions logged</small>
            </>
          )}
        </section>
      </div>

      <div className="grid">
        <section className="panel">
          <small>Water goal</small>
          {report.range.length > 0 ? (
            <>
              <div className="score">
                {report.waterGoalDays} <small>/ {report.range.length} days</small>
              </div>
              <small>{report.waterTotalMl} ml total</small>
            </>
          ) : (
            <>
              <EmptyMetric unit="days" label="Water goal" />
              <small>No eligible days</small>
            </>
          )}
        </section>
        <section className="panel">
          <small>Nutrition</small>
          {report.nutritionLoggedDays > 0 ? (
            <>
              <div className="score">
                {report.nutritionGoalDays} <small>/ {report.nutritionLoggedDays} logged</small>
              </div>
              <small>Avg {report.nutritionAvgKcal} kcal/day</small>
            </>
          ) : (
            <>
              <EmptyMetric unit="days" label="Nutrition" />
              <small>No meals logged</small>
            </>
          )}
        </section>
        <section className="panel">
          <small>Supplements</small>
          {report.supplementScheduled > 0 ? (
            <>
              <div className="score">
                {report.supplementAdherencePercent}
                <small>%</small>
              </div>
              <small>
                {report.supplementTaken} of {report.supplementScheduled} doses
              </small>
            </>
          ) : (
            <>
              <EmptyMetric unit="%" label="Supplements" />
              <small>No scheduled doses</small>
            </>
          )}
        </section>
      </div>

      <section className="panel stack" aria-label="Personal records this week">
        <div className="row">
          <h2>Personal records</h2>
          {report.personalRecords.length > 0 && (
            <Trophy size={22} weight="fill" className="accent" />
          )}
        </div>
        {report.personalRecords.length > 0 ? (
          report.personalRecords.map((pr, idx) => (
            <div key={idx} className="row">
              <span>
                <strong>{pr.name}</strong> · <small>{dateLabel(pr.day)}</small>
              </span>
              <span className="badge">{pr.detail}</span>
            </div>
          ))
        ) : (
          <EmptyState
            inline
            variant="compact"
            icon={<Trophy size={20} weight="duotone" />}
            title="No personal records this week"
            description="Beat a previous best weight, reps, or duration to set a new record."
          />
        )}
      </section>

      <section className="panel stack" aria-label="Weekly highlights">
        <h2>Highlights</h2>
        {report.highlights.length > 0 ? (
          <ul className="guidance-list">
            {report.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        ) : (
          <EmptyState
            inline
            variant="compact"
            icon={<Sparkle size={20} weight="duotone" />}
            title="No completed activities logged"
            description="Log a workout, treadmill session, water, or supplements to see highlights."
          />
        )}
      </section>
      </div>
    </>
  )
}
