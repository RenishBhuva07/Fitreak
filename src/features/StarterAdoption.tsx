import { useState } from 'react'
import { useFit } from '../app/context'
import { days } from '../shared/model'
import { Button, Sheet } from '../shared/ui'
import { starterRoutine } from './starterRoutine'

export default function StarterAdoption() {
  const { data, p, applyStarter } = useFit()
  const available = starterRoutine.filter(
    (d) =>
      !data.plans.some((plan) => plan.weekday === d.weekday) &&
      !p.starter_weekdays?.includes(d.weekday),
  )
  const [selected, setSelected] = useState<number[] | null>(null)
  if (!available.length) return null
  return (
    <>
      <Button onClick={() => setSelected(available.map((d) => d.weekday))}>
        Load starter routine
      </Button>
      {selected && (
        <Sheet title="Load starter routine?" close={() => setSelected(null)}>
          <p>Choose the unscheduled days to add to your plan.</p>
          {available.map((d) => (
            <label key={d.weekday}>
              <input
                type="checkbox"
                checked={selected.includes(d.weekday)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, d.weekday]
                      : selected.filter((n) => n !== d.weekday),
                  )
                }
              />
              {days[d.weekday]} · {d.name}
              <small>{d.exercises.join(' · ')}</small>
            </label>
          ))}
          <Button
            disabled={!selected.length}
            onClick={async () => {
              if (await applyStarter(selected, false)) setSelected(null)
            }}
          >
            Confirm selected days
          </Button>
        </Sheet>
      )}
    </>
  )
}
