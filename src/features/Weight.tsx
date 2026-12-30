import { useState } from 'react'
import { useFit } from '../app/context'
import { Button, Field, Header, Metric, Num, Sheet } from '../shared/ui'
import { Chart } from '../shared/Chart'
import { weight } from '../shared/activity'
import { local, week, type Row } from '../shared/model'
const stamp = (d: Date) => local(d) + 'T' + d.toTimeString().slice(0, 5)
export default function Weight() {
  const { data, p, today, save } = useFit(),
    [edit, set] = useState<Row<'weights'> | null>(),
    current = weight(data.weights, p.baseline)
  const logs = data.weights.toSorted((a, b) => Date.parse(b.measured) - Date.parse(a.measured))
  return (
    <>
      <Header title="Weight" />
      <Metric value={current} unit="kg" />
      <p>
        Starting {p.baseline} kg · Change {+(current - p.baseline).toFixed(2)} kg{' '}
        {p.target ? '· Target ' + p.target + ' kg' : ''}
      </p>
      <button className="primary" onClick={() => set(null)}>
        {logs.some((x) => week(today).includes(x.day)) ? 'Add measurement' : 'Log weekly weight'}
      </button>
      <Chart
        title="Weight history"
        line
        unit="kg"
        points={logs.map((x) => [x.day, x.kg] as [string, number]).reverse()}
      />
      {logs.map((x) => (
        <button key={x.id} onClick={() => set(x)}>
          Edit {x.kg} kg · {new Date(x.measured).toLocaleString()}
        </button>
      ))}
      {edit !== undefined && (
        <Sheet title="Measurement" close={() => set(undefined)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget),
                date = new Date(String(f.get('measured')))
              if (
                await save('weights', {
                  ...edit,
                  day: local(date),
                  measured: date.toISOString(),
                  kg: Number(f.get('kg')),
                })
              )
                set(undefined)
            }}
          >
            <Num label="Weight (kg)" name="kg" defaultValue={edit?.kg} />
            <Field
              type="datetime-local"
              label="Measured at"
              name="measured"
              max={stamp(new Date())}
              defaultValue={stamp(edit ? new Date(edit.measured) : new Date())}
            />
            <Button className="primary">Save weight</Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
