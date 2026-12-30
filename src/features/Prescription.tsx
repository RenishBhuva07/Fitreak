import type { Move } from '../shared/model'
import { Num } from '../shared/ui'

export default function Prescription({
  move,
  change,
}: {
  move: Move
  change: (move: Move) => void
}) {
  if (move.kind === 'run')
    return (
      <div className="grid">
        {(['seconds', 'speed', 'incline'] as const).map((key) => (
          <Num
            key={key}
            required={key === 'seconds'}
            label={
              { seconds: 'Duration (minutes)', speed: 'Speed (km/h)', incline: 'Incline (%)' }[key]
            }
            min={key === 'incline' ? -100 : key === 'seconds' ? 0.01 : 0}
            value={
              key === 'seconds'
                ? move.seconds == null
                  ? ''
                  : move.seconds / 60
                : (move[key] ?? '')
            }
            onChange={(e) =>
              change({
                ...move,
                [key]:
                  e.target.value === ''
                    ? null
                    : e.target.valueAsNumber * (key === 'seconds' ? 60 : 1),
              })
            }
          />
        ))}
      </div>
    )
  const series = move.series ?? []
  return (
    <>
      <Num
        label="Sets"
        min={1}
        max={100}
        step={1}
        value={move.sets}
        onChange={(e) => {
          const count = e.target.valueAsNumber
          if (Number.isInteger(count) && count >= 1 && count <= 100)
            change({
              ...move,
              sets: count,
              series: Array.from({ length: count }, (_, i) => series[i] ?? { reps: 12, kg: null }),
            })
        }}
      />
      {series.map((set, i) => (
        <div className="grid" key={i}>
          <Num
            label={'Set ' + (i + 1) + ' reps'}
            min={1}
            step={1}
            value={set.reps || ''}
            onChange={(e) =>
              change({
                ...move,
                series: series.map((s, j) =>
                  j === i ? { ...s, reps: Number(e.target.value) } : s,
                ),
              })
            }
          />
          {move.kind === 'strength' && (
            <Num
              required={false}
              label={'Set ' + (i + 1) + ' weight (kg)'}
              min={0}
              value={set.kg ?? ''}
              onChange={(e) =>
                change({
                  ...move,
                  series: series.map((s, j) =>
                    j === i
                      ? { ...s, kg: e.target.value === '' ? null : e.target.valueAsNumber }
                      : s,
                  ),
                })
              }
            />
          )}
        </div>
      ))}
    </>
  )
}
