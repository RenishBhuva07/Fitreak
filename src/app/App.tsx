import { starterPlans } from '../features/starterRoutine'
import { due } from '../shared/reminders'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { db, read, write } from '../services/db'
import { local, blank, type Data } from '../shared/model'
import { feedback, stopFeedback, unlock } from '../shared/feedback'
import { Brand, Skeleton, State } from '../shared/ui'
import { Context, type Store } from './context'
import Auth from './Auth'
import Screens from './Routes'

function Workspace({ user }: { user: string }) {
  const client = useQueryClient(),
    key = ['account', user]
  const query = useQuery({ queryKey: key, queryFn: read, retry: 1, staleTime: 15000 })
  const [busy, lock] = useState(false),
    guard = useRef(false),
    [message, msg] = useState(''),
    [today, date] = useState(() => local())
  const data = query.data,
    p = data?.profiles[0] ?? blank()
  const alerted = useRef('')
  const pending = useRef<{ key: string; id: string } | undefined>(undefined)
  const [failure, failed] = useState('')
  useEffect(() => {
    function check() {
      if (document.hidden || !query.data) return
      const time = new Date().toTimeString().slice(0, 5)
      if (alerted.current === today + time) return
      const alerts = due(p.alerts, query.data, today, time)
      if (alerts.length) {
        alerted.current = today + time
        msg(alerts.join(' · '))
      }
    }
    const timer = setInterval(check, 10000)
    return () => clearInterval(timer)
  })
  useLayoutEffect(() => {
    const root = document.documentElement
    if (!data) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      root.dataset.reduce = String(motion.matches || p.reduce)
    }
    sync()
    motion.addEventListener('change', sync)
    root.dataset.theme = p.theme
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim())
    try {
      localStorage.setItem('theme', p.theme)
    } catch {
      /* storage blocked */
    }
    return () => motion.removeEventListener('change', sync)
  }, [data, p.theme, p.reduce])
  useEffect(() => {
    const refresh = () => {
      date(local())
      document.documentElement.dataset.hidden = String(document.hidden)
      if (document.hidden) stopFeedback()
    }
    const id = setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
      stopFeedback()
      client.clear()
    }
  }, [client])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => msg(''), 3600)
    return () => clearTimeout(timer)
  }, [message])
  if (!data)
    return query.isError ? (
      <main>
        <State
          title={
            query.error.message === 'Access denied'
              ? 'Access denied. Check your session.'
              : 'Couldn’t reach your account'
          }
        >
          <button onClick={() => query.refetch()}>Retry</button>
          <button onClick={() => db!.auth.signOut({ scope: 'local' })}>Sign out</button>
        </State>
      </main>
    ) : (
      <Skeleton />
    )
  const applyStarter: Store['applyStarter'] = async (days, finish) => {
    if (guard.current || !navigator.onLine) return false
    guard.current = true
    lock(true)
    failed('')
    try {
      await client.cancelQueries({ queryKey: key })
      const { error } = await db!.rpc('apply_starter_routine', {
        template: starterPlans(),
        selected_days: days,
        finish_onboarding: finish,
      })
      if (error) throw error
      await query.refetch({ throwOnError: true })
      msg('Starter routine loaded')
      return true
    } catch {
      const latest = await query.refetch()
      const profile = latest.data?.profiles[0]
      if (
        latest.isSuccess &&
        profile?.step === 11 &&
        days.every((day) => profile.starter_weekdays?.includes(day))
      ) {
        msg('Starter routine loaded')
        return true
      }
      failed('Starter setup unconfirmed. Retry to check your routine.')
      return false
    } finally {
      guard.current = false
      lock(false)
    }
  }
  const save: Store['save'] = async (k, v, cue = 'action', remove = false) => {
    if (guard.current || !navigator.onLine) return false
    guard.current = true
    lock(true)
    msg('')
    failed('')
    if (p.sound) unlock()
    try {
      await client.cancelQueries({ queryKey: key })
      // Retry an ambiguous insert with the same UUID so a lost response cannot double count.
      const signature = JSON.stringify([k, today, v])
      const id =
        v.id ?? (pending.current?.key === signature ? pending.current.id : crypto.randomUUID())
      if (!v.id) pending.current = { key: signature, id }
      const row = await write(k, { ...v, id }, today, user, remove)
      pending.current = undefined
      client.setQueryData<Data>(key, (prev) => {
        if (!prev) return prev
        const others = prev[k].filter((r) => r.id !== row.id)
        return {
          ...prev,
          [k]: remove
            ? others
            : [row, ...others].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        }
      })
      feedback(cue, p)
      msg(
        {
          error: 'Error',
          goal: 'Goal reached',
          milestone: 'Streak milestone!',
          undo: 'Undone',
          done: 'Exercise complete',
          skip: 'Skipped',
          finish: 'Workout saved',
          water: 'Water added',
          meal: 'Food logged',
          taken: 'Intake logged',
          action: 'Saved',
        }[cue],
      )
      return true
    } catch {
      feedback('error', p)
      failed('Save unconfirmed. Check your connection and latest entries before retrying.')
      void query.refetch()
      return false
    } finally {
      guard.current = false
      lock(false)
    }
  }
  return (
    <Context.Provider value={{ data, p, today, busy, save, applyStarter, failure, notice: msg }}>
      {query.isError && <button onClick={() => query.refetch()}>Refresh failed · Retry</button>}
      <Screens />
      {failure && (
        <div role="alert" className="toast failure row">
          {failure}
          <button className="icon" aria-label="Dismiss" onClick={() => failed('')}>
            ×
          </button>
        </div>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </Context.Provider>
  )
}
function Account({ user }: { user: string }) {
  const [client] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={client}>
      <Workspace user={user} />
    </QueryClientProvider>
  )
}
function Gate() {
  const [user, set] = useState<string | null>(),
    [reset, recover] = useState(location.search.includes('reset=1'))
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((event, session) => {
      set(session?.user.id ?? null)
      if (event === 'PASSWORD_RECOVERY') recover(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  if (!db)
    return (
      <main className="center">
        <Brand />
        <State title="Connect Supabase">
          <p>
            Set the project URL and publishable key in .env.local and restart Fitreak. See
            docs/SETUP.md.
          </p>
        </State>
      </main>
    )
  if (user === undefined) return <Skeleton />
  if (!user || reset)
    return (
      <Auth
        reset={!!user && reset}
        complete={() => {
          recover(false)
          history.replaceState(null, '', '/')
        }}
      />
    )
  return <Account key={user} user={user} />
}
export default function App() {
  const [offline, set] = useState(!navigator.onLine),
    [retry, status] = useState('')
  async function probe() {
    if (!navigator.onLine) {
      set(true)
      status('Still offline')
      return
    }
    try {
      await fetch('/manifest.webmanifest?connectivity', {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      })
      set(false)
      status('')
    } catch {
      set(true)
      status('Network unreachable')
    }
  }
  useEffect(() => {
    const sync = () => {
      set(!navigator.onLine)
      status('')
    }
    window.addEventListener('fitreak:check-network', probe)
    window.addEventListener('offline', sync)
    window.addEventListener('online', sync)
    return () => {
      window.removeEventListener('fitreak:check-network', probe)
      window.removeEventListener('offline', sync)
      window.removeEventListener('online', sync)
    }
  }, [])
  useEffect(() => {
    if (!offline) return
    const id = setInterval(probe, 10000)
    return () => clearInterval(id)
  }, [offline])
  return (
    <>
      <div hidden={offline} inert={offline}>
        <Gate />
      </div>
      {offline && (
        <main className="center">
          <Brand />
          <h1>No internet</h1>
          <p>Reconnect to access your records. Changes can’t be saved offline.</p>
          <button className="primary" onClick={probe}>
            Retry
          </button>
          <p role="status">{retry}</p>
        </main>
      )}
    </>
  )
}
