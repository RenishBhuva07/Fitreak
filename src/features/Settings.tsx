import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import {
  Bell,
  CaretRight,
  Check,
  Desktop,
  Devices,
  DownloadSimple,
  EnvelopeSimple,
  Info,
  Key,
  Moon,
  SignOut,
  SpeakerHigh,
  Sun,
  Trash,
  Vibrate,
} from '@phosphor-icons/react'
import { LayoutGroup, motion } from 'motion/react'
import { useFit } from '../app/context'
import {
  clearPendingGoal,
  clearPendingWrite,
  readPendingGoal,
  readPendingWrite,
} from '../app/pendingWrites'
import { Button, Disclosure, Field, Header, PasswordField, Sheet, Switch } from '../shared/ui'
import { disable } from '../services/push'
import { db, write } from '../services/db'
import {
  readAppearance,
  resolveAppearance,
  writeAppearance,
  type AccentTheme,
  type Appearance,
} from '../shared/theme'

type AccountSheet = 'email' | 'password' | 'signOut' | 'globalSignOut' | 'delete' | null

function AccountManagement() {
  const { data, notice, today } = useFit()
  const [email, setEmail] = useState<string>('')
  const [sheet, setSheet] = useState<AccountSheet>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const userId = data.profiles[0]?.user_id ?? ''

  useEffect(() => {
    let mounted = true
    void db?.auth.getUser().then(({ data: res }) => {
      if (mounted && res.user?.email) setEmail(res.user.email)
    })
    return () => {
      mounted = false
    }
  }, [])

  function closeSheet() {
    if (submitting) return
    setSheet(null)
    setErrorMsg('')
  }

  async function reauthenticate(currentPassword: string): Promise<boolean> {
    if (!db || !email) {
      setErrorMsg('Unable to verify your current email session.')
      return false
    }
    const { error } = await db.auth.signInWithPassword({ email, password: currentPassword })
    if (error) {
      setErrorMsg('Current password is incorrect.')
      return false
    }
    return true
  }

  async function handleSignOut(scope: 'local' | 'global') {
    setSubmitting(true)
    setErrorMsg('')
    try {
      if (userId) {
        const pendingGoal = readPendingGoal(userId)
        if (pendingGoal && navigator.onLine) {
          try {
            await write('goal_history', pendingGoal, today, userId)
            clearPendingGoal(userId)
          } catch {
            /* keep user-scoped pendingGoal for next sign-in */
          }
        }
        if (readPendingWrite(userId) || readPendingGoal(userId)) {
          notice('Unconfirmed changes were kept for your next sign-in.')
        }
      }
      try {
        await disable()
      } catch {
        notice('Check device notification permissions.')
      }
      const { error } = await db!.auth.signOut({ scope })
      if (error) throw error
      setSheet(null)
    } catch {
      if (scope === 'global') setErrorMsg('Couldn’t sign out all devices. Retry.')
      else notice('Couldn’t sign out. Retry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="settings-section" aria-label="Account settings">
      <h2 className="settings-heading">Account</h2>

      {email && (
        <div className="settings-card settings-account-identity">
          <span className="settings-row-icon" aria-hidden="true">
            <EnvelopeSimple size={18} />
          </span>
          <div className="settings-row-text">
            <small>Signed in as</small>
            <strong>{email}</strong>
          </div>
        </div>
      )}

      <div className="settings-card settings-group">
        <Button
          type="button"
          className="settings-action-row"
          onClick={() => setSheet('email')}
        >
          <span className="settings-row-icon" aria-hidden="true">
            <EnvelopeSimple size={18} />
          </span>
          <span className="settings-row-label">Update email</span>
          <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          className="settings-action-row"
          onClick={() => setSheet('password')}
        >
          <span className="settings-row-icon" aria-hidden="true">
            <Key size={18} />
          </span>
          <span className="settings-row-label">Change password</span>
          <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
        </Button>
      </div>

      <div className="settings-card settings-group">
        <Button
          type="button"
          className="settings-action-row"
          onClick={() => setSheet('signOut')}
        >
          <span className="settings-row-icon" aria-hidden="true">
            <SignOut size={18} />
          </span>
          <span className="settings-row-label">Sign out</span>
          <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          className="settings-action-row"
          onClick={() => setSheet('globalSignOut')}
        >
          <span className="settings-row-icon" aria-hidden="true">
            <Devices size={18} />
          </span>
          <span className="settings-row-label">Sign out all devices</span>
          <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
        </Button>
      </div>

      <div className="settings-card settings-group">
        <Button
          type="button"
          className="settings-action-row danger-row"
          onClick={() => setSheet('delete')}
        >
          <span className="settings-row-icon" aria-hidden="true">
            <Trash size={18} />
          </span>
          <span className="settings-row-label">Delete account</span>
          <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
        </Button>
      </div>

      {sheet === 'signOut' && (
        <Sheet title="Sign out?" close={closeSheet}>
          <Button
            disabled={submitting}
            onClick={() => {
              void handleSignOut('local')
            }}
          >
            Confirm
          </Button>
        </Sheet>
      )}

      {sheet === 'email' && (
        <Sheet title="Update email" close={closeSheet}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (submitting || !db) return
              const newEmail = String(new FormData(e.currentTarget).get('newEmail') ?? '').trim()
              setSubmitting(true)
              setErrorMsg('')
              try {
                const { error } = await db.auth.updateUser({ email: newEmail })
                if (error) throw error
                notice('Confirmation links sent to verify your email change.')
                closeSheet()
              } catch {
                setErrorMsg('Couldn’t start email update. Check the address and retry.')
              } finally {
                setSubmitting(false)
              }
            }}
          >
            <Field
              type="email"
              label="New email"
              name="newEmail"
              autoComplete="email"
              pattern={undefined}
              maxLength={254}
              defaultValue={email}
            />
            {errorMsg && <p role="alert">{errorMsg}</p>}
            <Button disabled={submitting} className="primary">
              {submitting ? 'Sending…' : 'Send verification'}
            </Button>
          </form>
        </Sheet>
      )}

      {sheet === 'password' && (
        <Sheet title="Change password" close={closeSheet}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (submitting || !db) return
              const f = new FormData(e.currentTarget)
              const currentPassword = String(f.get('currentPassword') ?? '')
              const newPassword = String(f.get('newPassword') ?? '')
              setSubmitting(true)
              setErrorMsg('')
              try {
                if (!(await reauthenticate(currentPassword))) return
                const { error } = await db.auth.updateUser({ password: newPassword })
                if (error) throw error
                notice('Password updated.')
                setSheet(null)
              } catch {
                setErrorMsg('Couldn’t update password. Use at least 8 characters and retry.')
              } finally {
                setSubmitting(false)
              }
            }}
          >
            <PasswordField
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              minLength={1}
            />
            <PasswordField
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              minLength={8}
            />
            {errorMsg && <p role="alert">{errorMsg}</p>}
            <Button disabled={submitting} className="primary">
              {submitting ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </Sheet>
      )}

      {sheet === 'globalSignOut' && (
        <Sheet title="Sign out all devices?" close={closeSheet}>
          <p>
            This revokes active sessions and refresh tokens across all signed-in devices. Existing
            short-lived access tokens on other devices expire automatically.
          </p>
          {errorMsg && <p role="alert">{errorMsg}</p>}
          <Button
            disabled={submitting}
            className="primary"
            onClick={() => handleSignOut('global')}
          >
            {submitting ? 'Signing out…' : 'Confirm sign out everywhere'}
          </Button>
        </Sheet>
      )}

      {sheet === 'delete' && (
        <Sheet title="Delete account?" close={closeSheet}>
          <p>
            This permanently deletes your Fitreak profile, training plans, workout history, water,
            nutrition, supplements, treadmill logs, weight records, and notification subscriptions.
            This action cannot be undone.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (submitting || !db) return
              const f = new FormData(e.currentTarget)
              const currentPassword = String(f.get('currentPassword') ?? '')
              const confirmText = String(f.get('confirmText') ?? '').trim()
              if (confirmText !== 'DELETE') {
                setErrorMsg('Type DELETE in uppercase to confirm.')
                return
              }
              setSubmitting(true)
              setErrorMsg('')
              try {
                if (!(await reauthenticate(currentPassword))) return
                try {
                  await disable()
                } catch {
                  /* non-fatal cleanup */
                }
                const { data: res, error } = await db.functions.invoke('delete-account', {
                  body: { confirm: 'DELETE' },
                })
                if (error || !(res as { deleted?: boolean } | null)?.deleted) {
                  throw error || Error('Deletion failed')
                }
                if (userId) {
                  clearPendingWrite(userId)
                  clearPendingGoal(userId)
                }
                await db.auth.signOut({ scope: 'local' })
                setSheet(null)
              } catch {
                setErrorMsg(
                  'Account deletion failed. Verify your connection and server deployment, then retry.',
                )
              } finally {
                setSubmitting(false)
              }
            }}
          >
            <PasswordField
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              minLength={1}
            />
            <Field label="Type DELETE to confirm" name="confirmText" placeholder="DELETE" />
            {errorMsg && <p role="alert">{errorMsg}</p>}
            <Button disabled={submitting} className="danger">
              {submitting ? 'Deleting…' : 'Permanently delete account'}
            </Button>
          </form>
        </Sheet>
      )}
    </section>
  )
}

const APPEARANCE_MODES: readonly {
  id: Appearance
  label: string
  Icon: typeof Desktop
}[] = [
  { id: 'system', label: 'System', Icon: Desktop },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'light', label: 'Light', Icon: Sun },
]

const THEME_OPTIONS: readonly { id: AccentTheme; label: string }[] = [
  { id: 'mint', label: 'Mint Pulse' },
  { id: 'volt', label: 'Volt' },
]

function ThemePreferences() {
  const { p, save } = useFit()
  const [appearance, setAppearance] = useState<Appearance>(readAppearance)
  const resolved = resolveAppearance(appearance)
  const segId = useId()
  const reduce =
    typeof document !== 'undefined' && document.documentElement.dataset.reduce === 'true'
  return (
    <section className="settings-section" aria-label="Appearance settings">
      <h2 className="settings-heading">Appearance</h2>
      <div className="settings-card settings-appearance-card">
        <LayoutGroup id={segId}>
          <div className="segmented" role="group" aria-label="Appearance mode">
            {APPEARANCE_MODES.map(({ id: mode, label, Icon }) => {
              const active = appearance === mode
              return (
                <button
                  key={mode}
                  type="button"
                  className={`segmented-btn${active ? ' active' : ''}`}
                  aria-pressed={active}
                  onClick={() => {
                    setAppearance(mode)
                    writeAppearance(mode)
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="appearance-pill"
                      className="segmented-indicator"
                      transition={
                        reduce ? { duration: 0 } : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }
                      }
                    />
                  )}
                  <span className="segmented-label">
                    <Icon size={16} weight={active ? 'bold' : 'regular'} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </LayoutGroup>
        <div className="theme-swatches" role="group" aria-label="Theme">
          {THEME_OPTIONS.map((t) => {
            const selected = p.theme === t.id
            return (
              <Button
                key={t.id}
                type="button"
                className={`theme-swatch-btn${selected ? ' selected' : ''}`}
                aria-pressed={selected}
                onClick={() => save('profiles', { ...p, theme: t.id })}
              >
                <span
                  className="theme-swatch-circle"
                  data-theme={t.id}
                  data-appearance={resolved}
                  aria-hidden="true"
                >
                  <span className="theme-swatch-check">
                    <Check size={17} weight="bold" />
                  </span>
                </span>
                <span className="theme-swatch-name">{t.label}</span>
              </Button>
            )
          })}
        </div>
      </div>
    </section>
  )
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true
  )
}

function InstallGuidance() {
  const [standalone, setStandalone] = useState(isStandaloneMode)
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)')
    const syncStandalone = () => setStandalone(isStandaloneMode())
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPromptEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setPromptEvent(null)
      setStandalone(true)
    }
    mq?.addEventListener?.('change', syncStandalone)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      mq?.removeEventListener?.('change', syncStandalone)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (standalone) return null

  return (
    <Disclosure variant="row" icon={<DownloadSimple size={18} />} title="Install Fitreak">
      {promptEvent && (
        <Button
          type="button"
          className="primary settings-install-btn"
          onClick={async () => {
            await promptEvent.prompt()
            const choice = await promptEvent.userChoice
            if (choice.outcome === 'accepted') setPromptEvent(null)
          }}
        >
          Install Fitreak
        </Button>
      )}
      <p>
        On iPhone, open Safari, tap Share and choose Add to Home Screen. On Android or desktop
        Chrome, use Install Fitreak above or Install app in the browser menu.
      </p>
    </Disclosure>
  )
}

export default function Settings() {
  const { p, save } = useFit()
  const vibrateSupported = typeof navigator !== 'undefined' && 'vibrate' in navigator

  return (
    <>
      <Header title="Settings" to={null} />
      <div className="settings-sections">
        <ThemePreferences />

        <section className="settings-section" aria-label="Interaction and feedback settings">
          <h2 className="settings-heading">Interaction &amp; Feedback</h2>
          <div className="settings-card settings-group">
            <div className="settings-switch-row">
              <span className="settings-row-icon" aria-hidden="true">
                <SpeakerHigh size={18} />
              </span>
              <Switch
                label="Sound effects"
                checked={p.sound}
                onChange={(e) => save('profiles', { ...p, sound: e.target.checked })}
              />
            </div>

            <div className="settings-switch-row">
              <span className="settings-row-icon" aria-hidden="true">
                <Vibrate size={18} />
              </span>
              <div className="settings-switch-content">
                <Switch
                  label="Vibration"
                  checked={p.vibrate}
                  onChange={(e) => save('profiles', { ...p, vibrate: e.target.checked })}
                />
                {!vibrateSupported && (
                  <small className="settings-hint">Unavailable on this browser or device.</small>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section" aria-label="Notifications settings">
          <h2 className="settings-heading">Notifications</h2>
          <div className="settings-card settings-group">
            <Link to="/notifications" className="settings-action-row">
              <span className="settings-row-icon" aria-hidden="true">
                <Bell size={18} />
              </span>
              <span className="settings-row-label">Reminders</span>
              <CaretRight size={16} className="settings-row-chevron" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="settings-section" aria-label="About Fitreak">
          <h2 className="settings-heading">About Fitreak</h2>
          <div className="settings-card settings-group">
            <InstallGuidance />
            <Disclosure variant="row" icon={<Info size={18} />} title="Exercise media & licenses">
              <p>
                All 31 exercise demonstrations are Fitreak Original project-controlled vector diagrams
                created for movement reference. No third-party copyrighted exercise media is bundled.
              </p>
            </Disclosure>
          </div>
        </section>

        <AccountManagement />
      </div>
    </>
  )
}
