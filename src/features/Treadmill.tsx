import { useEffect, useRef, useState } from 'react'
import { useFit } from '../app/context'
import { Button, Header, Num, DateSelect } from '../shared/ui'
import { Chart } from '../shared/Chart'
import { week, sum, on } from '../shared/model'
import { recognize, type parse } from '../services/recognition'
export default function Treadmill() {
  const { today, data, save } = useFit(),
    [selected, date] = useState<string>(),
    [scan, set] = useState<Partial<ReturnType<typeof parse>>>({}),
    [status, message] = useState(''),
    [reading, lock] = useState(false),
    controller = useRef<AbortController | null>(null)
  const day = selected ?? today
  useEffect(() => () => controller.current?.abort(), [])
  async function read(file?: File) {
    if (!file) return
    set({})
    const c = new AbortController()
    controller.current = c
    lock(true)
    message('Reading locally…')
    const timeout = setTimeout(() => c.abort(), 45000)
    try {
      const result = await Promise.race([
        recognize(file, c.signal),
        new Promise<never>((_, reject) =>
          c.signal.addEventListener('abort', () => reject(Error())),
        ),
      ])
      set(result)
      message(
        result.candidates
          ? 'Check units and values before saving. Detected numbers · ' + result.candidates
          : 'No clear numbers. Enter manually.',
      )
    } catch {
      message('Couldn’t read the photo. Try another or enter manually.')
    } finally {
      clearTimeout(timeout)
      lock(false)
    }
  }
  return (
    <>
      <Header title="Treadmill" />
      <div className="wide">
        <section>
          {[true, false].map((camera) => (
            <label key={String(camera)}>
              {camera ? 'Scan Treadmill' : 'Choose a photo'}
              <input
                type="file"
                accept="image/*"
                disabled={reading}
                capture={camera ? 'environment' : undefined}
                onChange={(e) => {
                  void read(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          ))}
          <p role="status">
            {status ||
              'If camera access is blocked, choose a photo or enter manually. Photos stay on this device.'}
          </p>
          <form
            key={status}
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget,
                f = new FormData(form),
                optional = (k: string) => (f.get(k) ? Number(f.get(k)) : null)
              if (
                await save('treadmill', {
                  day,
                  minutes: Number(f.get('minutes')),
                  kcal: Number(f.get('kcal')),
                  distance: optional('distance'),
                  speed: optional('speed'),
                  incline: optional('incline'),
                })
              ) {
                form.reset()
                set({})
                message('')
              }
            }}
          >
            <DateSelect value={day} change={date} />
            {(['minutes', 'kcal', 'distance', 'speed', 'incline'] as const).map((k, i) => (
              <Num
                key={k}
                name={k}
                label={
                  [
                    'Duration (minutes)',
                    'Burned (kcal)',
                    'Distance (km)',
                    'Speed (km/h)',
                    'Incline (%)',
                  ][i]
                }
                required={i < 2}
                min={i === 0 ? 0.01 : i === 4 ? -100 : 0}
                defaultValue={scan[k]}
              />
            ))}
            <Button disabled={reading} className="primary">
              Confirm and save
            </Button>
          </form>
        </section>
        <section>
          {(['minutes', 'kcal', 'sessions'] as const).map((key, i) => (
            <Chart
              key={key}
              title={['Duration', 'Calories burned', 'Training frequency'][i]}
              unit={key}
              points={
                data.treadmill.some((x) => week(day).includes(x.day))
                  ? week(day)
                      .filter((x) => x <= today)
                      .map((d) => [
                        d,
                        sum(on(data.treadmill, d), (x) => (key === 'sessions' ? 1 : x[key])),
                      ])
                  : []
              }
            />
          ))}
        </section>
      </div>
    </>
  )
}
