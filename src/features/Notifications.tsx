import { useState } from 'react'
import { useFit } from '../app/context'
import { Button, Field, Header, Switch } from '../shared/ui'
import { enable, disable, supported } from '../services/push'
import { zone } from '../shared/model'
export default function Notifications() {
  const { p, save } = useFit(),
    [a, set] = useState(p.alerts),
    [status, msg] = useState(''),
    [working, lock] = useState(false)
  async function toggle(on: boolean) {
    lock(true)
    try {
      if (on) await enable()
      else await disable()
      msg(on ? 'Push enabled on this device.' : 'Push disabled on this device.')
    } catch {
      msg('Couldn’t change push. Check permissions and installation.')
    } finally {
      lock(false)
    }
  }
  return (
    <>
      <Header title="Reminders" to="/profile" />
      <p>
        Times use {zone()}. Save again after changing time zones. Clear a time to disable that
        reminder.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save('profiles', { ...p, alerts: a, zone: zone() })
        }}
      >
        {(['Workout', 'Water', 'Sunday'] as const).map((k) => (
          <Field
            key={k}
            type="time"
            label={k === 'Sunday' ? 'Sunday progress' : k}
            required={false}
            value={a[k]}
            onChange={(e) => set({ ...a, [k]: e.target.value })}
          />
        ))}
        <Switch
          label="Supplement reminders"
          checked={a.Supplements}
          onChange={(e) => set({ ...a, Supplements: e.target.checked })}
        />
        <p>Set individual times under Supplements.</p>
        <Button className="primary">Save reminders</Button>
      </form>
      <h2>Device notifications</h2>
      <p>
        In-app reminders appear while Fitreak is open. Push can show weekly activity on your lock
        screen.
      </p>
      {!supported() ? (
        <p>Push unavailable. On iPhone, add to Home Screen and launch from there.</p>
      ) : Notification.permission === 'denied' ? (
        <p>Notifications blocked. Allow them in browser settings.</p>
      ) : import.meta.env.VITE_VAPID_PUBLIC_KEY && import.meta.env.PROD ? (
        <>
          <button disabled={working} onClick={() => toggle(true)}>
            Enable push
          </button>
          <button disabled={working} onClick={() => toggle(false)}>
            Disable push
          </button>
        </>
      ) : (
        <p>Push requires a configured production build.</p>
      )}
      <p role="status">{status}</p>
    </>
  )
}
