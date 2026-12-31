import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { db } from '../services/db'

export type AuthUserStatus = 'loading' | 'ready' | 'error'

export interface AuthUserState {
  status: AuthUserStatus
  email: string
}

const DEFAULT_KEY = '__default__'
const cache = new Map<string, AuthUserState>()
const inflight = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

const LOADING_SNAPSHOT: AuthUserState = {
  status: 'loading',
  email: '',
}

const SERVER_SNAPSHOT: AuthUserState = {
  status: 'ready',
  email: '',
}

function cacheKey(userId?: string): string {
  return userId || DEFAULT_KEY
}

function emit() {
  for (const listener of listeners) listener()
}

function getInitialState(userId?: string): AuthUserState {
  if (!db) return SERVER_SNAPSHOT
  return cache.get(cacheKey(userId)) ?? LOADING_SNAPSHOT
}

export function resetAuthUserCache(): void {
  cache.clear()
  inflight.clear()
  emit()
}

export function setAuthUserSnapshot(userId: string | undefined, email: string): void {
  cache.set(cacheKey(userId), { status: 'ready', email })
  emit()
}

export async function fetchAuthUser(userId?: string, force = false): Promise<void> {
  if (!db) {
    cache.set(cacheKey(userId), { status: 'ready', email: '' })
    emit()
    return
  }

  const key = cacheKey(userId)
  const existing = cache.get(key)
  if (!force && existing?.status === 'ready') return
  if (inflight.has(key)) return inflight.get(key)

  if (!existing || existing.status === 'error') {
    cache.set(key, {
      status: 'loading',
      email: existing?.email ?? '',
    })
    emit()
  }

  const task = db.auth
    .getUser()
    .then(({ data, error }) => {
      if (error) throw error
      cache.set(key, {
        status: 'ready',
        email: data.user?.email ?? '',
      })
    })
    .catch(() => {
      const prev = cache.get(key)
      cache.set(key, {
        status: 'error',
        email: prev?.email ?? '',
      })
    })
    .finally(() => {
      inflight.delete(key)
      emit()
    })

  inflight.set(key, task)
  return task
}

/** Shares authenticated email without duplicate fetches. */
export function useAuthUser(userId?: string): AuthUserState & { refresh: () => Promise<void> } {
  const key = cacheKey(userId)

  const state = useSyncExternalStore(
    (onStoreChange) => {
      listeners.add(onStoreChange)
      return () => {
        listeners.delete(onStoreChange)
      }
    },
    () => getInitialState(userId),
    () => SERVER_SNAPSHOT,
  )

  useEffect(() => {
    void fetchAuthUser(userId, false)
    if (!db) return
    const { data: listener } = db.auth.onAuthStateChange((event) => {
      if (event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        void fetchAuthUser(userId, true)
      }
    })
    return () => {
      listener.subscription.unsubscribe()
    }
  }, [userId, key])

  const refresh = useCallback(() => fetchAuthUser(userId, true), [userId])

  return { ...state, refresh }
}
