import { starterPlans } from '../features/starterRoutine'
import { due } from '../shared/reminders'
import { useState, useEffect, useMemo, useRef, useLayoutEffect, useCallback } from 'react'
import { useLocation } from 'react-router'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { db, read, saveProfileWithGoalHistory, write } from '../services/db'
import {
  clearPendingGoal,
  clearPendingWrite,
  readPendingGoal,
  readPendingWrite,
  reconcilePendingWrite,
  writePendingGoal,
  writePendingWrite,
} from './pendingWrites'
import { local, blank, type Data, type Row } from '../shared/model'
import { feedback, stopFeedback, unlock } from '../shared/feedback'
import { APPEARANCE_EVENT, applyThemeAttributes, readAppearance, readTheme } from '../shared/theme'
import { WarningCircle } from '@phosphor-icons/react'
import { AuthSkeleton, Brand, RouteSkeleton, State } from '../shared/ui'
import { ErrorState } from '../shared/ErrorState'
import { classifyError } from '../shared/errorClassification'
import { Context, type Store } from './context'
import AppShell from './AppShell'
import Auth from './Auth'
import Screens from './Routes'

function hasStoredSession(): boolean {
  try {
    return Object.keys(localStorage).some(
      (k) => k.startsWith('sb-') && k.endsWith('-auth-token') && Boolean(localStorage.getItem(k)),
    )
  } catch {
    return false
  }
}

function Workspace({ user }: { user: string }) {
  const client = useQueryClient()
  const key = useMemo(() => ['account', user], [user])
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
  const reconcilingGoal = useRef(false)
  const migratingRememberedFoods = useRef(false)
  useEffect(() => {
    if (!data) return
    reconcilePendingWrite(user, data)
    if (Array.isArray(data.remembered_foods) && !migratingRememberedFoods.current) {
      const legacyKey = `fitreak:remembered-foods:${user}`
      try {
        const raw = localStorage.getItem(legacyKey)
        if (raw) {
          const parsed = JSON.parse(raw)
          const existingNames = new Set(
            data.remembered_foods.map((item) => item.name.trim().toLowerCase()),
          )
          const toTransfer = Array.isArray(parsed)
            ? parsed.filter(
                (item): item is {
                  name: string
                  quantity: number
                  unit: string
                  kcal: number
                  category: string
                } =>
                  Boolean(item) &&
                  typeof item.name === 'string' &&
                  item.name.trim().length > 0 &&
                  typeof item.quantity === 'number' &&
                  Number.isFinite(item.quantity) &&
                  item.quantity > 0 &&
                  typeof item.kcal === 'number' &&
                  Number.isFinite(item.kcal) &&
                  item.kcal >= 0 &&
                  typeof item.unit === 'string' &&
                  typeof item.category === 'string' &&
                  !existingNames.has(item.name.trim().toLowerCase()),
              )
            : []
          if (toTransfer.length === 0) {
            localStorage.removeItem(legacyKey)
          } else {
            migratingRememberedFoods.current = true
            void Promise.all(
              toTransfer.map((item) =>
                write(
                  'remembered_foods',
                  {
                    day: today,
                    name: item.name.trim(),
                    quantity: item.quantity,
                    unit: item.unit.trim() || 'Serving',
                    kcal: item.kcal,
                    category: item.category.trim(),
                  },
                  today,
                  user,
                ),
              ),
            )
              .then((inserted) => {
                localStorage.removeItem(legacyKey)
                client.setQueryData<Data>(key, (prev) =>
                  prev
                    ? {
                        ...prev,
                        remembered_foods: [...inserted, ...(prev.remembered_foods ?? [])],
                      }
                    : prev,
                )
              })
              .catch(() => {
                /* keep legacy key until Supabase transfer succeeds */
              })
              .finally(() => {
                migratingRememberedFoods.current = false
              })
          }
        }
      } catch {
        localStorage.removeItem(legacyKey)
      }
    }
    const pendingGoal = readPendingGoal(user)
    if (!pendingGoal || reconcilingGoal.current) return
    const alreadySaved = data.goal_history?.some(
      (g) =>
        g.day === pendingGoal.day &&
        g.water === pendingGoal.water &&
        g.calories === pendingGoal.calories,
    )
    if (alreadySaved) {
      clearPendingGoal(user)
      return
    }
    reconcilingGoal.current = true
    void write('goal_history', pendingGoal, today, user)
      .then((goalRow) => {
        clearPendingGoal(user)
        client.setQueryData<Data>(key, (prev) =>
          prev
            ? {
                ...prev,
                goal_history: [goalRow, ...(prev.goal_history ?? [])].sort(
                  (a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at),
                ),
              }
            : prev,
        )
      })
      .catch(() => {
        /* retry on next load */
      })
      .finally(() => {
        reconcilingGoal.current = false
      })
  }, [data, user, today, client, key])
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
    const colorScheme = matchMedia('(prefers-color-scheme: light)')
    const sync = () => {
      root.dataset.reduce = String(motion.matches)
      applyThemeAttributes(readAppearance(), p.theme)
    }
    sync()
    motion.addEventListener('change', sync)
    colorScheme.addEventListener('change', sync)
    window.addEventListener(APPEARANCE_EVENT, sync)
    return () => {
      motion.removeEventListener('change', sync)
      colorScheme.removeEventListener('change', sync)
      window.removeEventListener(APPEARANCE_EVENT, sync)
    }
  }, [data, p.theme])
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
  const { pathname } = useLocation()
  const activeRoute = pathname === '/' ? '/today' : pathname
  if (!data) {
    const isAuthError = query.error?.message === 'Access denied'
    const errorKind = isAuthError ? 'session-expired' : classifyError(query.error)
    return query.isError ? (
      <AppShell directionClass="">
        <ErrorState
          kind={errorKind}
          retrying={query.isFetching}
          onPrimaryAction={
            isAuthError
              ? () => void db!.auth.signOut({ scope: 'local' })
              : () => void query.refetch()
          }
          secondaryLabel={isAuthError ? undefined : 'Sign out'}
          onSecondaryAction={
            isAuthError ? undefined : () => void db!.auth.signOut({ scope: 'local' })
          }
        />
      </AppShell>
    ) : (
      <AppShell directionClass="">
        <RouteSkeleton pathname={activeRoute} />
      </AppShell>
    )
  }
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
      // Retry an ambiguous insert with the same UUID across reloads so a lost response cannot double count.
      const signature = JSON.stringify([k, today, v])
      const storedPending = !v.id ? readPendingWrite(user) : null
      const id =
        v.id ??
        (pending.current?.key === signature
          ? pending.current.id
          : storedPending?.signature === signature
            ? storedPending.id
            : crypto.randomUUID())
      if (!v.id) {
        pending.current = { key: signature, id }
        writePendingWrite(user, {
          id,
          table: k,
          signature,
          createdAt: new Date().toISOString(),
        })
      }
      const isGoalProfileUpdate =
        k === 'profiles' &&
        !remove &&
        (v as Data['profiles'][number]).step === 11 &&
        (v as Data['profiles'][number]).water > 0 &&
        (v as Data['profiles'][number]).calories > 0 &&
        (p.water !== (v as Data['profiles'][number]).water ||
          p.calories !== (v as Data['profiles'][number]).calories ||
          !(data.goal_history?.length))

      let row: Row<typeof k>
      let atomicGoalRow: Data['goal_history'][number] | null = null
      if (isGoalProfileUpdate && v.id && v.version) {
        const res = await saveProfileWithGoalHistory(v as Data['profiles'][number], today)
        row = res.profile as unknown as Row<typeof k>
        atomicGoalRow = res.goal_history
        clearPendingGoal(user)
      } else {
        if (isGoalProfileUpdate) {
          writePendingGoal(user, {
            day: today,
            water: (v as Data['profiles'][number]).water,
            calories: (v as Data['profiles'][number]).calories,
          })
        }
        row = (await write(k, { ...v, id }, today, user, remove)) as unknown as Row<typeof k>
      }
      pending.current = undefined
      if (!v.id) clearPendingWrite(user)
      client.setQueryData<Data>(key, (prev) => {
        if (!prev) return prev
        const existingRows = (prev[k] ?? []) as Array<Row<typeof k>>
        const others = existingRows.filter((r) => r.id !== row.id)
        const nextGoalHistory = atomicGoalRow
          ? [atomicGoalRow, ...(prev.goal_history ?? [])].sort(
              (a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at),
            )
          : prev.goal_history
        return {
          ...prev,
          goal_history: nextGoalHistory,
          [k]: remove
            ? others
            : [row, ...others].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        }
      })
      if (k === 'profiles' && !remove && isGoalProfileUpdate && !atomicGoalRow) {
        const savedProfile = row as unknown as Data['profiles'][number]
        try {
          const goalRow = await write(
            'goal_history',
            { day: today, water: savedProfile.water, calories: savedProfile.calories },
            today,
            user,
          )
          clearPendingGoal(user)
          client.setQueryData<Data>(key, (prev) =>
            prev
              ? {
                  ...prev,
                  goal_history: [goalRow, ...(prev.goal_history ?? [])].sort(
                    (a, b) => b.day.localeCompare(a.day) || b.created_at.localeCompare(a.created_at),
                  ),
                }
              : prev,
          )
        } catch {
          /* pendingGoal remains in localStorage for automatic reconciliation */
        }
      }
      feedback(cue, p)
      msg(
        {
          error: 'Error',
          start: 'Workout started',
          goal: 'Goal reached',
          record: 'New personal best!',
          milestone: 'Streak milestone!',
          undo: 'Undone',
          weight: 'Weight updated',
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
      {query.isError && (
        <div className="error-banner" role="alert">
          <span className="error-banner-copy">
            <WarningCircle size={18} weight="bold" aria-hidden="true" />
            <span>Couldn’t refresh latest data.</span>
          </span>
          <button type="button" onClick={() => query.refetch()}>
            Retry
          </button>
        </div>
      )}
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
  const { pathname } = useLocation()
  const [user, set] = useState<string | null>()
  const [reset, recover] = useState(location.search.includes('reset=1'))
  const [authNotice, setAuthNotice] = useState('')
  const prevUser = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user.id ?? null
      if (prevUser.current && !nextUser && event === 'SIGNED_OUT') {
        setAuthNotice('You have been signed out.')
      } else if (nextUser) {
        setAuthNotice('')
      }
      prevUser.current = nextUser
      set(nextUser)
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
  if (user === undefined) {
    if (hasStoredSession()) {
      return (
        <AppShell directionClass="">
          <RouteSkeleton pathname={pathname === '/' ? '/today' : pathname} />
        </AppShell>
      )
    }
    return <AuthSkeleton />
  }
  if (!user || reset)
    return (
      <Auth
        reset={!!user && reset}
        notice={authNotice}
        complete={() => {
          recover(false)
          history.replaceState(null, '', '/today')
        }}
      />
    )
  return <Account key={user} user={user} />
}
export default function App() {
  const [offline, set] = useState(!navigator.onLine),
    [retry, status] = useState(''),
    [probing, setProbing] = useState(false)
  const probingRef = useRef(false)
  const probe = useCallback(async () => {
    if (probingRef.current) return
    if (!navigator.onLine) {
      set(true)
      status('Still offline')
      return
    }
    probingRef.current = true
    setProbing(true)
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
    } finally {
      probingRef.current = false
      setProbing(false)
    }
  }, [])
  useLayoutEffect(() => {
    const root = document.documentElement
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const colorScheme = matchMedia('(prefers-color-scheme: light)')
    const sync = () => {
      root.dataset.reduce = String(motion.matches)
      applyThemeAttributes(readAppearance(), readTheme())
    }
    sync()
    motion.addEventListener('change', sync)
    colorScheme.addEventListener('change', sync)
    window.addEventListener(APPEARANCE_EVENT, sync)
    return () => {
      motion.removeEventListener('change', sync)
      colorScheme.removeEventListener('change', sync)
      window.removeEventListener(APPEARANCE_EVENT, sync)
    }
  }, [])
  useEffect(() => {
    const sync = () => {
      set(!navigator.onLine)
      status('')
    }
    const onCheckNetwork = () => {
      void probe()
    }
    window.addEventListener('fitreak:check-network', onCheckNetwork)
    window.addEventListener('offline', sync)
    window.addEventListener('online', sync)
    return () => {
      window.removeEventListener('fitreak:check-network', onCheckNetwork)
      window.removeEventListener('offline', sync)
      window.removeEventListener('online', sync)
    }
  }, [probe])
  useEffect(() => {
    if (!offline) return
    const id = setInterval(() => {
      void probe()
    }, 10000)
    return () => clearInterval(id)
  }, [offline, probe])
  return (
    <>
      <div hidden={offline} inert={offline}>
        <Gate />
      </div>
      {offline && (
        <main className="error-state-shell">
          <ErrorState
            kind="offline"
            retrying={probing}
            statusMessage={retry}
            onPrimaryAction={() => void probe()}
          />
        </main>
      )}
    </>
  )
}
