import { useState } from 'react'
import { db } from '../services/db'
import { Brand, Field, PasswordField } from '../shared/ui'
import { friendlyAuthError } from './authErrors'

function readLinkError(): string {
  const params = new URLSearchParams(location.search)
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''))
  const desc = params.get('error_description') || hash.get('error_description')
  const code = params.get('error') || hash.get('error')
  if (desc || code) {
    return friendlyAuthError(desc || code || 'expired')
  }
  return ''
}

export default function Auth({
  reset = false,
  notice = '',
  complete,
}: {
  reset?: boolean
  notice?: string
  complete?: () => void
}) {
  const [mode, set] = useState(reset ? 'New password' : 'Sign in')
  const [message, msg] = useState(() => notice || readLinkError())
  const [isError, setIsError] = useState(() => Boolean(!notice && readLinkError()))
  const [busy, lock] = useState(false)
  const [pendingEmail, setPendingEmail] = useState('')

  const activeMode = reset ? 'New password' : mode
  const signup = activeMode === 'Create account'
  const forgot = activeMode === 'Reset password'

  async function resendConfirmation() {
    if (busy || !pendingEmail || !db) return
    lock(true)
    setIsError(false)
    try {
      const { error } = await db.auth.resend({
        type: 'signup',
        email: pendingEmail,
        options: { emailRedirectTo: location.origin },
      })
      if (error) throw error
      msg('Confirmation email resent. Check your inbox.')
    } catch (err) {
      setIsError(true)
      msg(friendlyAuthError(err))
    } finally {
      lock(false)
    }
  }

  return (
    <main className="center">
      <Brand />
      <h1>{activeMode}</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          const f = new FormData(e.currentTarget)
          const email = String(f.get('email') ?? '').trim()
          const password = String(f.get('password') ?? '')
          lock(true)
          msg('')
          setIsError(false)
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
            if (reset) {
              complete?.()
            } else if (signup) {
              setPendingEmail(email)
              msg('Check your email for a confirmation link.')
            } else if (forgot) {
              msg('If an account exists for that email, a reset link has been sent.')
            }
          } catch (err) {
            setIsError(true)
            msg(friendlyAuthError(err))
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
          <PasswordField
            label="Password"
            name="password"
            minLength={signup || reset ? 8 : 1}
            autoComplete={signup || reset ? 'new-password' : 'current-password'}
          />
        )}
        <button disabled={busy} className="primary">
          {busy ? 'Please wait…' : activeMode}
        </button>
      </form>
      {message && (
        <p role={isError ? 'alert' : 'status'} className={isError ? 'toast failure' : ''}>
          {message}
        </p>
      )}
      {signup && pendingEmail && (
        <button type="button" disabled={busy} onClick={resendConfirmation}>
          Resend confirmation email
        </button>
      )}
      {!reset &&
        ['Sign in', 'Create account', 'Reset password']
          .filter((x) => x !== mode)
          .map((x) => (
            <button
              type="button"
              disabled={busy}
              key={x}
              onClick={() => {
                set(x)
                msg('')
                setIsError(false)
                setPendingEmail('')
              }}
            >
              {x}
            </button>
          ))}
    </main>
  )
}
