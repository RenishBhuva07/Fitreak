import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, Drop, ForkKnife, Pill, Plus } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { on, sum } from '../shared/model'
import { goalForDay } from '../shared/activity'
import { buildIntakeFeed } from '../shared/intakeFeed'
import { IntakeActivityFeed } from '../shared/IntakeActivityFeed'
import { RollingNumber } from '../shared/RollingNumber'
import { SupplementDoseTile } from '../shared/SupplementDoseTile'
import { useSupplementLogging } from '../shared/useSupplementLogging'
import { WaterLiquid } from '../shared/WaterLiquid'
import { Bar, EmptyState, Header } from '../shared/ui'

const QUICK_ADD_WATER_ML = 250

export default function Intake() {
  const { data, p, today, busy, save } = useFit()
  const [optimisticWaterDelta, setOptimisticWaterDelta] = useState(0)
  const [addingWater, setAddingWater] = useState(false)
  const waterGuardRef = useRef(false)

  const waterRows = on(data.water, today)
  const nutritionRows = on(data.nutrition, today)
  const goals = goalForDay(data.goal_history, p, today)
  const safeWaterGoal = Math.max(1, goals.water)

  const baseWaterTotal = sum(waterRows, (x) => x.ml)
  const waterTotal = baseWaterTotal + optimisticWaterDelta
  const calorieTotal = sum(nutritionRows, (x) => x.kcal)

  const {
    resolvedDoses,
    takenCount,
    totalCount: suppCount,
    toggleDose,
  } = useSupplementLogging(data, p, today, save)

  const feedItems = buildIntakeFeed(data, today, p.zone || undefined)

  async function handleQuickAddWater() {
    if (waterGuardRef.current || busy) return
    waterGuardRef.current = true
    setAddingWater(true)
    setOptimisticWaterDelta((prev) => prev + QUICK_ADD_WATER_ML)
    const crossedGoal =
      baseWaterTotal < safeWaterGoal && baseWaterTotal + QUICK_ADD_WATER_ML >= safeWaterGoal
    try {
      await save(
        'water',
        { day: today, ml: QUICK_ADD_WATER_ML },
        crossedGoal ? 'goal' : 'water',
      )
    } finally {
      setOptimisticWaterDelta(0)
      waterGuardRef.current = false
      setAddingWater(false)
    }
  }

  return (
    <div className="intake-hub-page">
      <Header title="Intake" to={null} />
      <p className="intake-hub-subtitle">Fuel. Hydrate. Recover.</p>

      <div className="grid intake-hub-grid">
        <section className="tile tile-water intake-hub-card stack" aria-label="Water">
          <WaterLiquid ml={waterTotal} goal={safeWaterGoal} variant="card" />
          <span className="tile-watermark" aria-hidden="true">
            <Drop size={104} weight="duotone" />
          </span>
          <div className="tile-content stack">
            <div className="tile-header-row">
              <div className="row tile-heading">
                <Drop size={22} aria-hidden="true" />
                Water
              </div>
              <Link
                to="/water"
                className="tile-nav-link"
                aria-label="Open water tracker"
              >
                <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="score">
              <RollingNumber value={waterTotal} />{' '}
              <small>{goals.water > 0 ? `of ${goals.water} ml` : 'ml'}</small>
            </div>

            <button
              type="button"
              className="primary intake-hub-action"
              disabled={addingWater || busy}
              aria-busy={addingWater || undefined}
              onClick={() => void handleQuickAddWater()}
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>{QUICK_ADD_WATER_ML} ml</span>
            </button>
          </div>
        </section>

        <section className="tile tile-nutrition intake-hub-card stack" aria-label="Nutrition">
          <span className="tile-watermark" aria-hidden="true">
            <ForkKnife size={104} weight="duotone" />
          </span>
          <div className="tile-content stack">
            <div className="tile-header-row">
              <div className="row tile-heading">
                <ForkKnife size={22} aria-hidden="true" />
                Nutrition
              </div>
              <Link
                to="/nutrition"
                className="tile-nav-link"
                aria-label="Open nutrition tracker"
              >
                <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <div className="score">
              {calorieTotal} <small>{goals.calories > 0 ? `of ${goals.calories} kcal` : 'kcal'}</small>
            </div>
            {goals.calories > 0 && <Bar value={calorieTotal} total={goals.calories} />}

            <Link
              to="/nutrition/add?from=/intake"
              className="button primary intake-hub-action"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Add food</span>
            </Link>
          </div>
        </section>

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

            {suppCount === 0 ? (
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
                  <RollingNumber value={takenCount} /> <small>of {suppCount}</small>
                </div>
                <Bar value={takenCount} total={suppCount} />
                <div
                  className="supplement-tiles"
                  data-count={resolvedDoses.length <= 3 ? resolvedDoses.length : undefined}
                >
                  {resolvedDoses.map((dose) => (
                    <SupplementDoseTile
                      key={dose.doseKey}
                      dose={dose}
                      onToggle={(item) => void toggleDose(item)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <IntakeActivityFeed items={feedItems} />
    </div>
  )
}
