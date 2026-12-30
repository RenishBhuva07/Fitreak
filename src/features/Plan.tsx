import Prescription from './Prescription'
import { useState } from 'react'
import { Link } from 'react-router'
import { useFit } from '../app/context'
import { days, weekday, type Move } from '../shared/model'
import { Button, Field, Header, Num, Tabs, Confirm } from '../shared/ui'
import { starterExerciseNames, starterMove } from './starterRoutine'
import { catalog } from './catalog'
function Editor({ day }: { day: number }) {
  const { data, p, save } = useFit(),
    plan = data.plans.find((x) => x.weekday === day)
  const [items, set] = useState<Move[]>(plan?.items ?? []),
    [name, title] = useState(catalog[0].name)
  function move(i: number, by: number) {
    const next = items.slice()
    next.splice(i + by, 0, ...next.splice(i, 1))
    set(next)
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void save('plans', {
          ...plan,
          weekday: day,
          name: String(new FormData(e.currentTarget).get('name')).trim(),
          items,
        })
      }}
    >
      <Field
        label={days[day] + ' workout name'}
        name="name"
        defaultValue={plan?.name || p.focus[day]}
      />
      {items.map((x, i) => (
        <section key={i} className="panel">
          <h2>
            {i + 1}. {x.name}
          </h2>
          {x.kind ? (
            <Prescription
              move={x}
              change={(value) => set(items.map((item, j) => (j === i ? value : item)))}
            />
          ) : (
            <div className="grid">
              {(['sets', 'reps', 'kg', 'seconds'] as const).map((k) => (
                <Num
                  key={k}
                  label={
                    { sets: 'Sets', reps: 'Reps', kg: 'Weight (kg)', seconds: 'Duration (s)' }[k]
                  }
                  min={k === 'sets' ? 1 : 0}
                  step={k === 'kg' ? 0.01 : 1}
                  required={k === 'sets'}
                  value={x[k] || ''}
                  onChange={(e) =>
                    set(items.map((y, j) => (j === i ? { ...y, [k]: +e.target.value } : y)))
                  }
                />
              ))}
            </div>
          )}
          <div className="actions">
            <button type="button" disabled={!i} onClick={() => move(i, -1)}>
              Up
            </button>
            <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
              Down
            </button>
            <Confirm label="Remove" act={() => set(items.filter((_, j) => i !== j))} />
          </div>
        </section>
      ))}
      <label>
        Exercise
        <select value={name} onChange={(e) => title(e.target.value)}>
          {starterExerciseNames.map((exercise) => (
            <option key={exercise} value={exercise}>
              {exercise}
            </option>
          ))}
          {catalog.map((x) => (
            <option key={x.name} value={x.name}>
              {x.name} · {x.group}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() =>
          set([
            ...items,
            starterExerciseNames.some((n) => n === name)
              ? starterMove(name)
              : { name, sets: 1, reps: 0, kg: 0, seconds: 0 },
          ])
        }
      >
        Add exercise
      </button>
      <Button className="primary">Save plan</Button>
      <Link to="/exercises">Browse demonstrations</Link>
    </form>
  )
}
export default function Plan() {
  const [day, set] = useState(weekday(useFit().today) % 6)
  return (
    <>
      <Header title="Training plan" to="/workout" />
      <Tabs options={days.slice(0, 6).map((x) => x.slice(0, 3))} value={day} change={set} />
      {days.slice(0, 6).map((d, i) => (
        <div key={d} hidden={day !== i}>
          <Editor day={i} />
        </div>
      ))}
    </>
  )
}
