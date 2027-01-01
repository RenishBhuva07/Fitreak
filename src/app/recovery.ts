import { hasPendingPersistence } from './pendingWrites'

const CHUNK_RELOAD_KEY = 'fitreak:chunk-reload'
const RELOAD_COOLDOWN_MS = 60_000

export type ReloadBlockReason =
  | 'workout'
  | 'dirty-form'
  | 'pending-write'
  | 'loop-prevented'

export interface ReloadAttemptResult {
  reloaded: boolean
  reason: ReloadBlockReason | null
}

interface StoredReloadRecord {
  signature: string
  at: number
}

export function isActiveWorkoutRoute(pathname: string): boolean {
  return pathname.startsWith('/workout/session')
}

export function hasDirtyFormInDom(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.querySelector('form[data-dirty="true"]'))
}

export function getReloadBlockReason(pathname: string): Exclude<ReloadBlockReason, 'loop-prevented'> | null {
  if (isActiveWorkoutRoute(pathname)) return 'workout'
  if (hasDirtyFormInDom()) return 'dirty-form'
  if (hasPendingPersistence()) return 'pending-write'
  return null
}

export function getReloadSignature(pathname: string, error: unknown): string {
  const rawMessage =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'unknown'
  // Strip Vite HMR ?t=... cache-busting query strings so repeated failures for the same module match.
  const normalized = rawMessage.replace(/\?[^\s)]+/g, '')
  return `${pathname}::${normalized}`
}

export function hasReloadedForFailure(signature: string, now = Date.now()): boolean {
  try {
    const raw = sessionStorage.getItem(CHUNK_RELOAD_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as Partial<StoredReloadRecord>
    if (typeof parsed.signature !== 'string' || typeof parsed.at !== 'number') return false
    return parsed.signature === signature && now - parsed.at < RELOAD_COOLDOWN_MS
  } catch {
    return false
  }
}

export function recordReloadForFailure(signature: string, now = Date.now()): void {
  try {
    const record: StoredReloadRecord = { signature, at: now }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, JSON.stringify(record))
  } catch {
    /* sessionStorage unavailable */
  }
}

export function clearReloadRecord(): void {
  try {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY)
  } catch {
    /* sessionStorage unavailable */
  }
}

export function getReloadBlockedMessage(reason: ReloadBlockReason | null): string | undefined {
  switch (reason) {
    case 'workout':
      return 'Finish or exit your active workout before reloading.'
    case 'dirty-form':
      return 'Save or discard your unsaved changes before reloading.'
    case 'pending-write':
      return 'A save is still syncing. Wait a moment before reloading.'
    case 'loop-prevented':
      return 'Still unable to load this screen. Try again in a moment or return to Today.'
    default:
      return undefined
  }
}

export function attemptSafeReload({
  pathname,
  error,
  reload = () => window.location.reload(),
  now = Date.now(),
}: {
  pathname: string
  error: unknown
  reload?: () => void
  now?: number
}): ReloadAttemptResult {
  const blockReason = getReloadBlockReason(pathname)
  if (blockReason) {
    return { reloaded: false, reason: blockReason }
  }

  const signature = getReloadSignature(pathname, error)
  if (hasReloadedForFailure(signature, now)) {
    return { reloaded: false, reason: 'loop-prevented' }
  }

  recordReloadForFailure(signature, now)
  reload()
  return { reloaded: true, reason: null }
}
