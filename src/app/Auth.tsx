import { useState } from 'react'
import { db } from '../services/db'
import { Brand, Field } from '../shared/ui'
export default function Auth({
  reset = false,
  complete,
}: {
  reset?: boolean
  complete?: () => void
}) {
  const [mode, set] = useState(reset ? 'New password' : 'Sign in'),
    [message, msg] = useState(''),
    [busy, lock] = useState(false)
  const signup = mode === 'Create account',
    forgot = mode === 'Reset password'
  return (
    <main className="center">
      <Brand />
      <h1>{mode}</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          const f = new FormData(e.currentTarget),
            email = String(f.get('email')).trim(),
            password = String(f.get('password'))
          lock(true)
          msg('')
          try {
            const auth = db!.auth
            const res = reset
              ? await auth.updateUser({ password })
              : forgot
                ? await auth.resetPasswordForEmail(email, {
                    redirectTo: location.origin + '/auth?reset=1',
                  })
                : signup
                  ? await auth.signUp({
                      email,
                      password,
                      options: { emailRedirectTo: location.origin },
                    })
                  : await auth.signInWithPassword({ email, password })
            if (res.error) throw res.error
            if (reset) complete?.()
            else if (signup || forgot) msg('Check your email for a link.')
          } catch {
            msg('Couldn’t complete this request. Check your details and connection, then retry.')
          } finally {
            lock(false)
          }
        }}
      >
        {!reset && (
          <Field
            type="email"
            label="Email"
            name="email"
            autoComplete="email"
            pattern={undefined}
            maxLength={254}
          />
        )}
        {!forgot && (
          <Field
            label="Password"
            name="password"
            type="password"
            minLength={signup || reset ? 8 : 1}
            pattern={undefined}
            autoComplete={signup || reset ? 'new-password' : 'current-password'}
          />
        )}
        <button disabled={busy} className="primary">
          {busy ? 'Please wait…' : mode}
        </button>
      </form>
      <p role="status">{message}</p>
      {!reset &&
        ['Sign in', 'Create account', 'Reset password']
          .filter((x) => x !== mode)
          .map((x) => (
            <button
              disabled={busy}
              key={x}
              onClick={() => {
                set(x)
                msg('')
              }}
            >
              {x}
            </button>
          ))}
    </main>
  )
}
