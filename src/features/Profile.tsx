import { Link, useLocation } from 'react-router'
import { useFit } from '../app/context'
import { Button, Confirm, Field, Header, Num, Switch } from '../shared/ui'
import { activity, weight } from '../shared/activity'
import { disable } from '../services/push'
import { db } from '../services/db'
export default function Profile() {
  const { data, p, today, save, notice } = useFit(),
    settings = useLocation().pathname === '/settings'
  if (settings)
    return (
      <>
        <Header title="Settings" to="/profile" />
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            void save('profiles', {
              ...p,
              name: String(f.get('name')),
              objective: String(f.get('objective')),
              height: Number(f.get('height')),
              target: Number(f.get('target')),
              water: Number(f.get('water')),
              calories: Number(f.get('calories')),
            })
          }}
        >
          <Field label="Display name" name="name" defaultValue={p.name} />
          <Field label="Personal objective" name="objective" defaultValue={p.objective} />
          <Num label="Height (cm)" name="height" defaultValue={p.height} />
          <Num
            label="Target weight (kg, optional)"
            required={false}
            name="target"
            defaultValue={p.target || ''}
          />
          <Num label="Water (ml)" step={1} min={1} name="water" defaultValue={p.water} />
          <Num label="Calories (kcal)" step={1} min={1} name="calories" defaultValue={p.calories} />
          <Button className="primary">Save profile</Button>
        </form>
      </>
    )
  return (
    <>
      <Header title="Profile" />
      <section className="hero">
        <h1>{p.name}</h1>
        <b>{p.objective}</b>
        <div className="score">{weight(data.weights, p.baseline)} kg</div>
        <div>
          Started at {p.baseline} kg · {activity(data, today).current} day streak
        </div>
        Joined {data.profiles[0].day}
        <Link to="/settings" className="button dark">
          Edit profile and goals
        </Link>
      </section>
      <div className="actions">
        <Link className="button" to="/workout/plan">
          Schedule
        </Link>
        <Link className="button" to="/notifications">
          Reminders
        </Link>
      </div>
      <h2>Appearance</h2>
      <div className="grid">
        {(['mint', 'volt'] as const).map((t) => (
          <Button
            key={t}
            data-theme={t}
            className="preview"
            aria-pressed={p.theme === t}
            onClick={() => save('profiles', { ...p, theme: t })}
          >
            {t === 'mint' ? 'Mint Pulse' : 'Volt'}
          </Button>
        ))}
      </div>
      {(['sound', 'vibrate', 'reduce'] as const).map((k, i) => (
        <Switch
          key={k}
          label={['Sound effects', 'Vibration where supported', 'Reduce motion'][i]}
          checked={p[k]}
          onChange={(e) => save('profiles', { ...p, [k]: e.target.checked })}
        />
      ))}
      <details>
        <summary>Install Fitreak</summary>
        <p>
          On iPhone, open Safari, tap Share and choose Add to Home Screen. In supported desktop or
          Android browsers use Install app in the browser menu. An internet connection is required
          for records.
        </p>
      </details>
      <Confirm
        label="Sign out"
        act={async () => {
          try {
            await disable()
          } catch {
            notice('Check device notification permissions.')
          }
          const { error } = await db!.auth.signOut({ scope: 'local' })
          if (error) notice('Couldn’t sign out. Retry.')
        }}
      />
    </>
  )
}
