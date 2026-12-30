import { useState } from 'react'
import { useFit } from '../app/context'
import { Header, Metric, Num, DateSelect, Button, Sheet } from '../shared/ui'
import { sum, on, type Row } from '../shared/model'
export default function Water() {
  const { data, p, today, save } = useFit(),
    [selected, date] = useState<string>(),
    [edit, set] = useState<Row<'water'> | null>()
  const day = selected ?? today
  const logs = on(data.water, day),
    ml = sum(logs, (x) => x.ml),
    pct = Math.floor((ml * 100) / p.water)
  async function add(n: number, row?: Row<'water'> | null) {
    const goal = ml < p.water && ml + n - (row?.ml ?? 0) >= p.water
    if (await save('water', { ...row, day, ml: n }, goal ? 'goal' : 'water')) set(undefined)
  }
  return (
    <div className="water">
      <div className="tank" aria-hidden>
        <div
          className="liquid"
          hidden={!ml}
          style={{ transform: 'translateY(' + Math.max(0, 100 - (ml * 100) / p.water) + '%)' }}
        >
          <svg viewBox="0 0 400 40" preserveAspectRatio="none">
            <path d="M0 20Q50 0 100 20T200 20T300 20T400 20V40H0Z" />
          </svg>
        </div>
      </div>
      <Header title="Water" />
      <div className="stack readout">
        <Metric value={ml} unit="ml" />
        <p>
          {pct}% of {p.water} ml
        </p>
        <strong key={pct >= 100 ? 'goal' : 'remaining'} className={pct >= 100 ? 'celebrate' : ''}>
          {pct >= 100 ? 'Goal reached' : p.water - ml + ' ml remaining'}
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
        <details>
          <summary>History & edits · {day}</summary>
          <section>
            <DateSelect value={day} change={date} />
            {logs.map((x) => (
              <Button key={x.id} onClick={() => set(x)}>
                {new Date(x.created_at).toLocaleTimeString()} · Edit {x.ml} ml
              </Button>
            ))}
          </section>
        </details>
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
