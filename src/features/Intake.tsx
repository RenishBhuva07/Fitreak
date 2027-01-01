import { Link } from 'react-router'
import { ClipboardText, Drop, ForkKnife, Pill } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { on, sum } from '../shared/model'
import { doses, goalForDay } from '../shared/activity'
import { Bar, EmptyState, Header } from '../shared/ui'

interface ActivityEntry {
  id: string
  kind: 'Water' | 'Nutrition' | 'Supplement'
  label: string
  detail: string
  createdAt: string
  to: string
}

export default function Intake() {
  const { data, p, today } = useFit()
  const waterRows = on(data.water, today)
  const nutritionRows = on(data.nutrition, today)
  const suppRows = doses(data, today).filter((x) => !x.s.archived)
  const waterTotal = sum(waterRows, (x) => x.ml)
  const calorieTotal = sum(nutritionRows, (x) => x.kcal)
  const suppTaken = suppRows.filter((x) => x.log).length
  const goals = goalForDay(data.goal_history, p, today)

  const cards = [
    {
      label: 'Water',
      to: '/water',
      icon: Drop,
      value: waterTotal,
      unit: `/ ${goals.water} ml`,
      total: goals.water,
    },
    {
      label: 'Nutrition',
      to: '/nutrition',
      icon: ForkKnife,
      value: calorieTotal,
      unit: `/ ${goals.calories} kcal`,
      total: goals.calories,
    },
    {
      label: 'Supplements',
      to: '/supplements',
      icon: Pill,
      value: suppTaken,
      unit: `of ${suppRows.length}`,
      total: suppRows.length,
    },
  ] as const

  const recent: ActivityEntry[] = [
    ...waterRows.map((row) => ({
      id: `water-${row.id}`,
      kind: 'Water' as const,
      label: `${row.ml} ml`,
      detail: 'Water',
      createdAt: row.created_at,
      to: '/water',
    })),
    ...nutritionRows.map((row) => ({
      id: `nutrition-${row.id}`,
      kind: 'Nutrition' as const,
      label: row.name,
      detail: `${row.kcal} kcal`,
      createdAt: row.created_at,
      to: '/nutrition',
    })),
    ...suppRows
      .filter((x) => x.log)
      .map((x) => ({
        id: `supp-${x.log!.id}`,
        kind: 'Supplement' as const,
        label: x.s.name,
        detail: x.slot,
        createdAt: x.log!.created_at,
        to: '/supplements',
      })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10)

  return (
    <>
      <Header title="Intake" to={null} />
      <div className="grid">
        {cards.map(({ label, to, icon: Icon, value, unit, total }) => (
          <Link key={label} className="tile stack" to={to}>
            <div className="row">
              <Icon size={26} weight="duotone" />
              {label}
            </div>
            <div className="score">
              {value} <small>{unit}</small>
            </div>
            {total > 0 && <Bar value={value} total={total} />}
          </Link>
        ))}
      </div>
      <h2>Today’s intake log</h2>
      {recent.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={<ClipboardText size={22} weight="duotone" />}
          title="Nothing logged today"
          description="Log water, a meal, or a supplement to see today’s intake."
        />
      ) : (
        <div className="stack">
          {recent.map((item) => (
            <Link key={item.id} className="panel row" to={item.to}>
              <div>
                <strong>{item.label}</strong>
                <div>
                  <small>{item.kind}</small>
                </div>
              </div>
              <small>{item.detail}</small>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
