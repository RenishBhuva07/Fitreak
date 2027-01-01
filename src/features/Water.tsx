import { useState } from 'react'
import { useFit } from '../app/context'
import {
  Header,
  Metric,
  Num,
  DateNavigator,
  Button,
  Disclosure,
  EmptyState,
  Sheet,
} from '../shared/ui'
import { WaterLiquid } from '../shared/WaterLiquid'
import { ClockCounterClockwise, Drop } from '@phosphor-icons/react'
import { goalForDay } from '../shared/activity'
import { sum, on, type Row } from '../shared/model'
export default function Water() {
  const { data, p, today, save } = useFit(),
    [selected, date] = useState<string>(),
    [edit, set] = useState<Row<'water'> | null>()
  const day = selected ?? today
  const { water: waterGoal } = goalForDay(data.goal_history, p, day)
  const safeGoal = Math.max(1, waterGoal)
  const logs = on(data.water, day),
    ml = sum(logs, (x) => x.ml),
    pct = Math.floor((ml * 100) / safeGoal)
  async function add(n: number, row?: Row<'water'> | null) {
    const goal = ml < safeGoal && ml + n - (row?.ml ?? 0) >= safeGoal
    if (await save('water', { ...row, day, ml: n }, goal ? 'goal' : 'water')) set(undefined)
  }
  return (
    <div className="water">
      <WaterLiquid ml={ml} goal={safeGoal} />
      <Header title="Water" />
      <DateNavigator value={day} onChange={date} today={today} max={today} />
      <div className="stack readout">
        <Metric value={ml} unit="ml" />
        <p>
          {pct}% of {waterGoal} ml
        </p>
        <strong key={pct >= 100 ? 'goal' : 'remaining'} className={pct >= 100 ? 'celebrate' : ''}>
          {pct >= 100 ? 'Hydration, nailed.' : waterGoal - ml + ' ml remaining'}
        </strong>
      </div>
      <section className="panel">
        <div className="actions">
          {[100, 250, 500].map((n) => (
            <Button className="primary" key={n} onClick={() => add(n)}>
              +{n} ml
            </Button>
          ))}
        </div>
        <div className="actions">
          <Button onClick={() => set(null)}>Custom</Button>
          <Button disabled={!logs.length} onClick={() => save('water', logs[0], 'undo', true)}>
            Undo last
          </Button>
        </div>
        <Disclosure
          variant="subtle"
          icon={<ClockCounterClockwise size={16} aria-hidden="true" />}
          title={`History & edits · ${day}`}
        >
          <section>
            {logs.length === 0 ? (
              <EmptyState
                inline
                variant="compact"
                icon={<Drop size={20} weight="duotone" />}
                title="No water logged for this date"
                description="Use the quick-add buttons or pick another date."
              />
            ) : (
              logs.map((x) => (
                <Button key={x.id} onClick={() => set(x)}>
                  {new Date(x.created_at).toLocaleTimeString()} · Edit {x.ml} ml
                </Button>
              ))
            )}
          </section>
        </Disclosure>
      </section>
      {edit !== undefined && (
        <Sheet title={edit ? 'Edit entry' : 'Custom intake'} close={() => set(undefined)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void add(Number(new FormData(e.currentTarget).get('ml')), edit)
            }}
          >
            <Num step={1} min={1} label="Amount (ml)" name="ml" defaultValue={edit?.ml} />
            <Button className="primary">Save water</Button>
          </form>
        </Sheet>
      )}
    </div>
  )
}
