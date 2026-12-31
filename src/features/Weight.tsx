import { useState } from 'react'
import { Scales } from '@phosphor-icons/react'
import { useFit } from '../app/context'
import { Button, DatePicker, EmptyState, Header, Metric, Num, Sheet, TimePicker } from '../shared/ui'
import { Chart } from '../shared/Chart'
import { weight } from '../shared/activity'
import { local, week, type Row } from '../shared/model'

const timeOf = (d: Date) => d.toTimeString().slice(0, 5)

function WeightSheet({
  edit,
  today,
  close,
  save,
}: {
  edit: Row<'weights'> | null
  today: string
  close: () => void
  save: ReturnType<typeof useFit>['save']
}) {
  const initialDate = edit ? new Date(edit.measured) : new Date()
  const [measuredDate, setMeasuredDate] = useState(() => local(initialDate))
  const [measuredTime, setMeasuredTime] = useState(() => timeOf(initialDate))
  const [error, setError] = useState('')
  const nowTime = timeOf(new Date())

  return (
    <Sheet title="Measurement" close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const date = new Date(`${measuredDate}T${measuredTime || '00:00'}:00`)
          if (Number.isNaN(date.getTime()) || date.getTime() > Date.now()) {
            setError('Choose a valid date and time that is not in the future.')
            return
          }
          setError('')
          if (
            await save('weights', {
              ...edit,
              day: local(date),
              measured: date.toISOString(),
              kg: Number(f.get('kg')),
            })
          )
            close()
        }}
      >
        <Num label="Weight (kg)" name="kg" defaultValue={edit?.kg} />
        <div className="grid">
          <DatePicker
            label="Measured date"
            value={measuredDate}
            max={today}
            onChange={(d) => {
              setMeasuredDate(d)
              if (d === today && measuredTime > nowTime) setMeasuredTime(nowTime)
            }}
          />
          <TimePicker
            label="Measured time"
            required
            value={measuredTime}
            max={measuredDate === today ? nowTime : undefined}
            onChange={setMeasuredTime}
          />
        </div>
        {error && <p role="alert">{error}</p>}
        <Button className="primary">Save weight</Button>
      </form>
    </Sheet>
  )
}

export default function Weight() {
  const { data, p, today, save } = useFit(),
    [edit, set] = useState<Row<'weights'> | null>(),
    current = weight(data.weights, p.baseline)
  const logs = data.weights.toSorted((a, b) => Date.parse(b.measured) - Date.parse(a.measured))
  const previous = logs[1]
  const vsPrevious = previous ? +(current - previous.kg).toFixed(2) : null
  return (
    <>
      <Header title="Weight" />
      <Metric value={current} unit="kg" />
      <p>
        Starting {p.baseline} kg · Change {+(current - p.baseline).toFixed(2)} kg
        {vsPrevious !== null && ` · vs. previous ${vsPrevious > 0 ? '+' : ''}${vsPrevious} kg`}
        {p.target ? ' · Target ' + p.target + ' kg' : ''}
      </p>
      <button className="primary" onClick={() => set(null)}>
        {logs.some((x) => week(today).includes(x.day)) ? 'Add measurement' : 'Log weekly weight'}
      </button>
      <Chart
        title="Weight history"
        line
        unit="kg"
        aggregation="latest"
        emptyPeriodLabel="All time"
        icon={<Scales size={20} />}
        emptyMessage="No weight entries recorded"
        emptyHint="Log a measurement above to track your weight trend."
        points={logs.map((x) => [x.day, x.kg] as [string, number]).reverse()}
      />
      {logs.length === 0 ? (
        <EmptyState
          compact
          icon={<Scales size={18} />}
          title="No weight measurements yet"
          description="Your logged weigh-ins will appear here for editing."
        />
      ) : (
        logs.map((x) => (
          <button key={x.id} onClick={() => set(x)}>
            Edit {x.kg} kg · {new Date(x.measured).toLocaleString()}
          </button>
        ))
      )}
      {edit !== undefined && (
        <WeightSheet edit={edit} today={today} close={() => set(undefined)} save={save} />
      )}
    </>
  )
}
