import { starterRoutine } from './starterRoutine'
import { useState } from 'react'
import { useFit } from '../app/context'
import { Bar, Brand, Button, Field, Num, Switch } from '../shared/ui'
import { days } from '../shared/model'
const titles = [
  'Welcome to Fitreak',
  'What should we call you?',
  'How tall are you?',
  'What’s your starting weight?',
  'What’s your objective?',
  'Have a target weight?',
  'Your daily water goal?',
  'Your daily calorie goal?',
  'What will you train?',
  'Want reminders?',
  'You’re all set.',
]
export default function Onboarding() {
  const { p, data, save, applyStarter } = useFit(),
    [draft, set] = useState(p),
    [back, dir] = useState(false)
  const i = draft.step
  async function go(n: number) {
    if (n === 11) {
      await applyStarter(
        starterRoutine.map((day) => day.weekday),
        true,
      )
      return
    }
    const next = { ...draft, step: n }
    if (
      await save('profiles', {
        ...next,
        id: data.profiles[0]?.id,
        version: data.profiles[0]?.version,
      })
    ) {
      dir(n < i)
      set({ ...draft, step: n })
    }
  }
  function num(
    key: 'height' | 'baseline' | 'target' | 'water' | 'calories',
    label: string,
    step = 0.1,
  ) {
    return (
      <Num
        label={label}
        step={step}
        min={step}
        required={key !== 'target'}
        value={draft[key] || ''}
        onChange={(e) => set({ ...draft, [key]: +e.target.value })}
      />
    )
  }
  return (
    <div className="center">
      <Brand />
      <Bar value={i + 1} total={11} />
      <form
        key={i}
        className={back ? 'slide back' : 'slide'}
        onSubmit={(e) => {
          e.preventDefault()
          void go(i + 1)
        }}
      >
        <h1>{titles[i]}</h1>
        {
          [
            <p>Set your own goals and build your week.</p>,
            <Field
              label="Display name"
              autoComplete="given-name"
              value={draft.name}
              onChange={(e) => set({ ...draft, name: e.target.value })}
            />,
            num('height', 'Height (cm)'),
            num('baseline', 'Starting weight (kg)'),
            <Field
              label="Personal objective"
              value={draft.objective}
              onChange={(e) => set({ ...draft, objective: e.target.value })}
            />,
            num('target', 'Target (kg, optional)'),
            num('water', 'Water (ml)', 1),
            num('calories', 'Energy (kcal)', 1),
            <section>
              <p>Optional focus notes for each training day. Sunday is for recovery.</p>
              {draft.focus.map((x, j) => (
                <Field
                  key={j}
                  label={days[j]}
                  required={false}
                  value={x}
                  onChange={(e) =>
                    set({
                      ...draft,
                      focus: draft.focus.map((y, k) => (j === k ? e.target.value : y)),
                    })
                  }
                />
              ))}
            </section>,
            <section>
              <p>Choose in-app reminder times or leave blank. Enable push later in Profile.</p>
              {(['Workout', 'Water', 'Sunday'] as const).map((k) => (
                <Field
                  key={k}
                  type="time"
                  required={false}
                  label={k}
                  value={draft.alerts[k]}
                  onChange={(e) =>
                    set({ ...draft, alerts: { ...draft.alerts, [k]: e.target.value } })
                  }
                />
              ))}
              <Switch
                label="Supplement reminders"
                checked={draft.alerts.Supplements}
                onChange={(e) =>
                  set({ ...draft, alerts: { ...draft.alerts, Supplements: e.target.checked } })
                }
              />
            </section>,
            <p>
              Your editable starter week includes 34 exercises across six training days.{' '}
              {draft.name}, your starting weight of {draft.baseline} kg will stay separate from
              future entries.
            </p>,
          ][i]
        }
        <Button className="primary">
          {i === 0 ? 'Get started' : i === 10 ? 'Open Today' : 'Continue'}
        </Button>
        {i > 0 && (
          <Button type="button" onClick={() => go(i - 1)}>
            Back
          </Button>
        )}
      </form>
    </div>
  )
}
