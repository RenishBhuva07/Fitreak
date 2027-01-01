import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BookmarkSimple, ForkKnife } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import {
  Bar,
  Button,
  Confirm,
  DateNavigator,
  EmptyState,
  Field,
  Header,
  Metric,
  Sheet,
  Switch,
} from '../shared/ui'
import { goalForDay } from '../shared/activity'
import { on, sum, type Food } from '../shared/model'
export default function Nutrition() {
  const { data, p, today, save } = useFit(),
    [searchParams, setSearchParams] = useSearchParams(),
    [meal, open] = useState(false)
  const paramDate = searchParams.get('date')
  const day =
    paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) && paramDate <= today ? paramDate : today
  function setDay(next: string) {
    if (next === today) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('date')
      setSearchParams(nextParams, { replace: true })
    } else {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.set('date', next)
      setSearchParams(nextParams, { replace: true })
    }
  }
  const { calories: calorieGoal } = goalForDay(data.goal_history, p, day)
  const [invalid, warn] = useState(false)
  const logs = on(data.nutrition, day),
    kcal = sum(logs, (x) => x.kcal)
  const recent = [...new Map(data.nutrition.map((x) => [x.name.toLowerCase(), x.name])).keys()]
    .slice(0, 6)
    .map((name) => data.nutrition.find((x) => x.name.toLowerCase() === name)!)
  function log(foods: Food[]) {
    return save(
      'nutrition',
      {
        day,
        name: foods.map((x) => x.name).join(' + '),
        quantity: foods.length === 1 ? foods[0].quantity : 1,
        kcal: sum(foods, (x) => x.kcal),
        unit: foods.length === 1 ? foods[0].unit : 'meal',
        category: foods[0].category,
      },
      'meal',
    )
  }
  return (
    <>
      <Header title="Nutrition" />
      <DateNavigator value={day} onChange={setDay} today={today} max={today} />
      <section className="hero">
        <Metric value={kcal} unit="kcal" />
        <Bar value={kcal} total={calorieGoal} />
        <p>
          {Math.max(0, calorieGoal - kcal)} remaining · Goal {calorieGoal} kcal
        </p>
        <Link
          className="button primary"
          to={day === today ? '/nutrition/add' : `/nutrition/add?date=${day}`}
        >
          Add food
        </Link>
      </section>
      <p>All values are entered by you for the full portion.</p>
      {!logs.length && (
        <EmptyState
          variant="compact"
          icon={<ForkKnife size={22} weight="duotone" />}
          title="Nothing on the menu yet."
          description="Log your first meal and start fueling your day."
        />
      )}
      {logs.map((x) => (
        <section className="panel" key={x.id}>
          <h3>
            {x.name} · {x.kcal} kcal
          </h3>
          <p>
            {x.quantity} {x.unit} {x.category}
          </p>
          <div className="actions">
            <Link className="button" to={`/nutrition/edit/${x.id}?date=${day}`}>
              Edit
            </Link>
            <Button onClick={() => log([x])}>Duplicate</Button>
            <Confirm label="Delete" act={() => save('nutrition', x, 'undo', true)} />
          </div>
        </section>
      ))}
      {logs.length > 0 && <button onClick={() => open(true)}>Save meal</button>}
      <h2>Saved meals</h2>
      {data.meals.length > 0 ? (
        data.meals.map((x) => (
          <Button key={x.id} onClick={() => log(x.foods)}>
            + {x.name} · {sum(x.foods, (f) => f.kcal)} kcal
          </Button>
        ))
      ) : (
        <EmptyState
          variant="compact"
          icon={<BookmarkSimple size={22} weight="duotone" />}
          title="No saved meals yet"
          description="Log foods for a day, then tap Save meal to reuse them."
        />
      )}
      {recent.length > 0 && <h2>Recent foods</h2>}
      {recent.map((x) => (
        <Button key={x.id} onClick={() => log([x])}>
          + {x.name} · {x.kcal} kcal
        </Button>
      ))}
      {meal && (
        <Sheet title="Save a meal" close={() => open(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget),
                foods = logs
                  .filter((x) => f.has(x.id))
                  .map(({ name, kcal, quantity, unit, category }) => ({
                    name,
                    kcal,
                    quantity,
                    unit,
                    category,
                  }))
              warn(!foods.length)
              if (foods.length && (await save('meals', { name: String(f.get('name')), foods })))
                open(false)
            }}
          >
            <Field name="name" label="Meal name" />
            {logs.map((x, i) => (
              <Switch
                key={x.id}
                name={x.id}
                label={x.name}
                defaultChecked
                required={i === 0 && logs.length === 1}
              />
            ))}
            {invalid && <p role="alert">Choose at least one food.</p>}
            <Button>Save selected foods</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
