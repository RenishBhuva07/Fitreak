import { useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowUpRight,
  Check,
  Drop,
  ForkKnife,
  Leaf,
  PersonSimpleRun,
  Pill,
  Scales,
  TrendUp,
} from '@phosphor-icons/react'
import { useFit } from '../app/context'
import {
  Bar,
  Button,
  EmptyMetric,
  EmptyState,
  ProfileAvatar,
  Ring,
  StreakIcon,
} from '../shared/ui'
import StartWorkout from '../shared/StartWorkout'
import { RollingNumber } from '../shared/RollingNumber'
import { WaterLiquid } from '../shared/WaterLiquid'
import { WeeklyStrip } from '../shared/WeeklyStrip'
import {
  days,
  weekday,
  week,
  sum,
  on,
  dateLabel,
  localTime,
  percent,
  type Row,
} from '../shared/model'
import {
  activity,
  dayStatus,
  done,
  doses,
  goalForDay,
  resolveWorkoutContext,
  treadmillSummary,
  weightSummary,
} from '../shared/activity'

export default function Today() {
  const { data: d, p, today, save } = useFit()
  const [optimisticIntakes, setOptimisticIntakes] = useState<Record<string, boolean>>({})
  const [savingDoses, setSavingDoses] = useState<Set<string>>(() => new Set())
  const savingRef = useRef<Set<string>>(new Set())

  const i = weekday(today)
  const a = activity(d, today)
  const { activeSession, session, plan, items } = resolveWorkoutContext(d, today)
  const n = done(items)
  const goals = goalForDay(d.goal_history, p, today)
  const water = sum(on(d.water, today), (x) => x.ml)
  const waterPct = goals.water > 0 ? percent(water, goals.water) : 0
  const foodLogs = on(d.nutrition, today)
  const food = sum(foodLogs, (x) => x.kcal)
  const foodPct = goals.calories > 0 ? percent(food, goals.calories) : 0
  const treadmill = treadmillSummary(d.treadmill, today)
  const supp = doses(d, today).filter((x) => !x.s.archived)
  const weightInfo = weightSummary(d.weights, p.baseline)
  const nowTime = localTime(new Date(), p.zone || undefined)

  const resolvedDoses = supp.map(({ s, slot, log }) => {
    const doseKey = `${s.id}:${slot}`
    const isTaken = doseKey in optimisticIntakes ? optimisticIntakes[doseKey] : Boolean(log)
    const isUpcoming = !isTaken && slot.slice(0, 5) > nowTime
    const isSaving = savingDoses.has(doseKey)
    return { s, slot, log, doseKey, isTaken, isUpcoming, isSaving }
  })

  const takenCount = resolvedDoses.filter((x) => x.isTaken).length
  const weekDays = week(today)
  const weekSet = new Set(weekDays)
  const count = weekDays.filter((x) => a.dates.has(x)).length
  const weeklyWeighInDone = d.weights.some((w) => weekSet.has(w.day))

  const weightStripDays = weekDays.map((day, idx) => ({
    key: day,
    label: days[idx][0],
    indicator:
      idx === 5 ? (
        <span className={`weekly-scale-badge${weeklyWeighInDone ? ' is-done' : ''}`}>
          <Scales size={13} weight={weeklyWeighInDone ? 'fill' : 'regular'} />
        </span>
      ) : null,
  }))

  const progressStripDays = weekDays.map((day, idx) => {
    const isDone = a.dates.has(day)
    const isUpcoming = day > today
    const stateLabel = isDone ? 'completed' : isUpcoming ? 'upcoming' : 'incomplete'
    return {
      key: day,
      label: days[idx][0],
      ariaLabel: `${days[idx]}: ${stateLabel}`,
      indicator: (
        <span className={`weekly-streak-icon${isDone ? ' is-done' : ''}`}>
          <StreakIcon size={17} filled={isDone} />
        </span>
      ),
    }
  })

  async function toggleDose(
    doseKey: string,
    supplementId: string,
    slot: string,
    log: Row<'intakes'> | undefined,
    currentlyTaken: boolean,
  ) {
    if (savingRef.current.has(doseKey)) return
    savingRef.current.add(doseKey)
    setSavingDoses((prev) => new Set(prev).add(doseKey))
    setOptimisticIntakes((prev) => ({ ...prev, [doseKey]: !currentlyTaken }))
    try {
      if (currentlyTaken) {
        if (log) await save('intakes', log, 'undo', true)
      } else {
        await save('intakes', { slot, supplement_id: supplementId }, 'taken')
      }
    } finally {
      setOptimisticIntakes((prev) => {
        if (!(doseKey in prev)) return prev
        const next = { ...prev }
        delete next[doseKey]
        return next
      })
      savingRef.current.delete(doseKey)
      setSavingDoses((prev) => {
        const next = new Set(prev)
        next.delete(doseKey)
        return next
      })
    }
  }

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
          <div className="grid daily-log-grid">
            <Link className="tile tile-water stack" to="/water">
              <WaterLiquid ml={water} goal={goals.water} variant="card" />
              <span className="tile-watermark" aria-hidden="true">
                <Drop size={104} weight="duotone" />
              </span>
              <div className="tile-content stack">
                <div className="row tile-heading">
                  <Drop size={22} aria-hidden="true" />
                  Water
                </div>
                <div className="score">
                  {water} <small>ml</small>
                </div>
                <p className="tile-meta">
                  {goals.water > 0 ? `${waterPct}% of ${goals.water} ml` : 'No daily goal'}
                </p>
              </div>
            </Link>

            <Link className="tile tile-nutrition stack" to="/nutrition">
              <span className="tile-watermark" aria-hidden="true">
                <ForkKnife size={104} weight="duotone" />
              </span>
              <div className="tile-content stack">
                <div className="row tile-heading">
                  <ForkKnife size={22} aria-hidden="true" />
                  Nutrition
                </div>
                <div className="score">
                  {food} <small>kcal</small>
                </div>
                {goals.calories > 0 && <Bar value={food} total={goals.calories} />}
                <p className="tile-meta">
                  {foodLogs.length === 0
                    ? goals.calories > 0
                      ? `Goal ${goals.calories} kcal`
                      : 'No foods logged'
                    : goals.calories > 0
                      ? `${foodPct}% of ${goals.calories} kcal`
                      : `${foodLogs.length} ${foodLogs.length === 1 ? 'entry' : 'entries'}`}
                </p>
              </div>
            </Link>

            <Link className="tile tile-full tile-treadmill stack" to="/treadmill">
              <span className="tile-watermark tile-watermark-lg" aria-hidden="true">
                <PersonSimpleRun size={128} weight="duotone" />
              </span>
              <div className="tile-content stack">
                <div className="row tile-heading">
                  <PersonSimpleRun size={22} aria-hidden="true" />
                  Treadmill
                </div>
                <div className="treadmill-metrics">
                  <div className="treadmill-metric">
                    {!treadmill.hasSessions ? (
                      <div className="score">
                        0 <small>min</small>
                      </div>
                    ) : treadmill.minutes !== null ? (
                      <div className="score">
                        {treadmill.minutes} <small>min</small>
                      </div>
                    ) : (
                      <EmptyMetric unit="min" label="Duration" />
                    )}
                    <span className="treadmill-label">Duration</span>
                  </div>
                  <div className="treadmill-metric">
                    {!treadmill.hasSessions ? (
                      <div className="score">
                        0 <small>km</small>
                      </div>
                    ) : treadmill.distance !== null ? (
                      <div className="score">
                        {treadmill.distance} <small>km</small>
                      </div>
                    ) : (
                      <EmptyMetric unit="km" label="Distance" />
                    )}
                    <span className="treadmill-label">Distance</span>
                  </div>
                  <div className="treadmill-metric">
                    {!treadmill.hasSessions ? (
                      <div className="score">
                        0 <small>kcal</small>
                      </div>
                    ) : treadmill.kcal !== null ? (
                      <div className="score">
                        {treadmill.kcal} <small>kcal</small>
                      </div>
                    ) : (
                      <EmptyMetric unit="kcal" label="Calories" />
                    )}
                    <span className="treadmill-label">Calories</span>
                  </div>
                </div>
                {treadmill.hasSessions && (
                  <p className="tile-meta">
                    {`${treadmill.sessionCount} ${treadmill.sessionCount === 1 ? 'session' : 'sessions'} logged`}
                  </p>
                )}
              </div>
            </Link>

            <section className="tile tile-full tile-supplements stack" aria-label="Supplements">
              <span className="tile-watermark tile-watermark-lg" aria-hidden="true">
                <Pill size={128} weight="duotone" />
              </span>
              <div className="tile-content stack">
                <div className="tile-header-row">
                  <div className="row tile-heading">
                    <Pill size={22} aria-hidden="true" />
                    Supplements
                  </div>
                  <Link
                    to="/supplements"
                    className="tile-nav-link"
                    aria-label="Open supplements"
                  >
                    <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
                  </Link>
                </div>
                {supp.length === 0 ? (
                  <>
                    <div className="score">
                      0 <small>of 0</small>
                    </div>
                    <EmptyState
                      inline
                      variant="compact"
                      icon={<Pill size={20} weight="duotone" />}
                      title="No supplements scheduled"
                      description="Add a supplement schedule to log daily doses here."
                    />
                  </>
                ) : (
                  <>
                    <div className="score">
                      <RollingNumber value={takenCount} /> <small>of {supp.length}</small>
                    </div>
                    <Bar value={takenCount} total={supp.length} />
                    <div
                      className="supplement-tiles"
                      data-count={resolvedDoses.length <= 3 ? resolvedDoses.length : undefined}
                    >
                      {resolvedDoses.map(
                        ({ s, slot, log, doseKey, isTaken, isUpcoming, isSaving }) => (
                          <button
                            key={doseKey}
                            type="button"
                            className={`supplement-tile${isUpcoming ? ' is-upcoming' : ''}`}
                            aria-pressed={isUpcoming ? undefined : isTaken}
                            aria-busy={isSaving || undefined}
                            aria-label={
                              isUpcoming
                                ? `${s.name} at ${slot.slice(0, 5)}, upcoming`
                                : isTaken
                                  ? `${s.name} at ${slot.slice(0, 5)}, taken. Tap to undo`
                                  : `${s.name} at ${slot.slice(0, 5)}, pending. Tap to mark taken`
                            }
                            disabled={isSaving || isUpcoming}
                            onClick={() => void toggleDose(doseKey, s.id, slot, log, isTaken)}
                          >
                            <span className="supplement-tile-icon" aria-hidden="true">
                              <Pill size={18} weight={isTaken ? 'fill' : 'duotone'} />
                            </span>
                            <span className="supplement-tile-body">
                              <span className="supplement-tile-name">{s.name}</span>
                              <span className="supplement-tile-meta">
                                {isUpcoming ? `${slot.slice(0, 5)} · Upcoming` : slot.slice(0, 5)}
                              </span>
                            </span>
                            <span className="supplement-tile-check" aria-hidden="true">
                              <Check size={13} weight="bold" />
                            </span>
                          </button>
                        ),
                      )}
                    </div>
                  </>
                )}
              </div>
            </section>

            <Link className="tile tile-weight stack" to="/weight">
              <span className="tile-watermark" aria-hidden="true">
                <Scales size={104} weight="duotone" />
              </span>
              <div className="tile-content stack">
                <div className="row tile-heading">
                  <Scales size={22} aria-hidden="true" />
                  Weight
                </div>
                {weightInfo.current > 0 || weightInfo.hasLogs ? (
                  <div className="score">
                    {weightInfo.current} <small>kg</small>
                  </div>
                ) : (
                  <EmptyMetric unit="kg" label="Weight" />
                )}
                <p className="tile-meta">
                  {!weightInfo.hasLogs
                    ? 'Starting weight'
                    : weightInfo.delta !== null
                      ? weightInfo.delta === 0
                        ? 'No change vs. previous'
                        : `${weightInfo.delta > 0 ? '+' : ''}${weightInfo.delta} kg vs. previous`
                      : 'Latest logged'}
                </p>
                <WeeklyStrip
                  days={weightStripDays}
                  ariaLabel={`Weekly weigh-in every Saturday: ${weeklyWeighInDone ? 'completed this week' : 'pending this week'}`}
                />
              </div>
            </Link>

            <Link className="tile tile-progress stack" to="/progress">
              <span className="tile-watermark" aria-hidden="true">
                <StreakIcon size={104} />
              </span>
              <div className="tile-content stack">
                <div className="row tile-heading">
                  <TrendUp size={22} aria-hidden="true" />
                  Progress
                </div>
                <div className="score">
                  {a.current} <small>{a.current === 1 ? 'day' : 'days'}</small>
                </div>
                <p className="tile-meta">Current streak</p>
                <WeeklyStrip days={progressStripDays} ariaLabel="Seven-day streak" />
              </div>
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
