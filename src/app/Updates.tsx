import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { UpdateDialog } from './UpdateDialog'
import { hasPendingPersistence } from './pendingWrites'
import { hasDirtyFormInDom } from './recovery'

const REOFFER_COOLDOWN_MS = 60_000
const ACTIVATION_TIMEOUT_MS = 8_000

function hasOtherOpenDialog(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.querySelector('dialog[open]:not([data-update-dialog])'))
}

function isProtectedRoute(pathname: string): boolean {
  return pathname.startsWith('/workout/session')
}

export default function Updates() {
  const [worker, setWorker] = useState<ServiceWorker | null>(null)
  const [dismissedWorker, setDismissedWorker] = useState<ServiceWorker | null>(null)
  const [dismissedAt, setDismissedAt] = useState(0)
  const [dirtyPath, setDirtyPath] = useState<string | null>(null)
  const [otherDialogOpen, setOtherDialogOpen] = useState(false)
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState('')
  const { pathname } = useLocation()

  const userRequested = useRef(false)
  const reloaded = useRef(false)
  const applyingRef = useRef(false)
  const activationTimer = useRef<number | null>(null)
  const prevPath = useRef(pathname)

  const dirty = dirtyPath === pathname || hasDirtyFormInDom()

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

    function handleControllerChange() {
      if (!userRequested.current || reloaded.current) return
      reloaded.current = true
      if (activationTimer.current !== null) {
        window.clearTimeout(activationTimer.current)
        activationTimer.current = null
      }
      location.reload()
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        function offer() {
          if (registration.waiting && navigator.serviceWorker.controller) {
            setWorker(registration.waiting)
          }
        }
        offer()
        registration.addEventListener('updatefound', () => {
          const next = registration.installing
          next?.addEventListener('statechange', () => {
            if (next.state === 'installed') offer()
          })
        })
      })
      .catch(() => {})

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
      if (activationTimer.current !== null) {
        window.clearTimeout(activationTimer.current)
        activationTimer.current = null
      }
    }
  }, [])

  // Track unsaved form edits and other open dialogs while an update is waiting.
  useEffect(() => {
    if (!worker) return

    const onInput = (e: Event) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      const form = target.closest('form')
      if (!form) return
      if (target instanceof HTMLInputElement && target.type === 'search') return
      setDirtyPath(pathname)
    }
    const onFormClear = () => setDirtyPath(null)
    const syncDialog = () => setOtherDialogOpen(hasOtherOpenDialog())

    syncDialog()
    const observer = new MutationObserver(syncDialog)
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
      childList: true,
    })

    document.addEventListener('input', onInput, true)
    document.addEventListener('change', onInput, true)
    document.addEventListener('submit', onFormClear, true)
    document.addEventListener('reset', onFormClear, true)

    return () => {
      observer.disconnect()
      document.removeEventListener('input', onInput, true)
      document.removeEventListener('change', onInput, true)
      document.removeEventListener('submit', onFormClear, true)
      document.removeEventListener('reset', onFormClear, true)
    }
  }, [worker, pathname])

  // Re-offer a dismissed update at a safe opportunity after cooldown.
  useEffect(() => {
    const routeChanged = prevPath.current !== pathname
    prevPath.current = pathname
    if (routeChanged) {
      setDirtyPath(null)
    }
    if (
      routeChanged &&
      worker &&
      dismissedWorker === worker &&
      Date.now() - dismissedAt >= REOFFER_COOLDOWN_MS
    ) {
      setDismissedWorker(null)
    }
  }, [pathname, worker, dismissedWorker, dismissedAt])

  useEffect(() => {
    if (!worker || dismissedWorker !== worker) return
    const onVisible = () => {
      if (!document.hidden && Date.now() - dismissedAt >= REOFFER_COOLDOWN_MS) {
        setDismissedWorker(null)
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [worker, dismissedWorker, dismissedAt])

  const blocked =
    !worker ||
    dismissedWorker === worker ||
    isProtectedRoute(pathname) ||
    dirty ||
    otherDialogOpen ||
    hasPendingPersistence()

  function handleApply() {
    if (
      !worker ||
      applyingRef.current ||
      isProtectedRoute(pathname) ||
      dirty ||
      hasOtherOpenDialog() ||
      hasPendingPersistence()
    ) {
      return
    }

    applyingRef.current = true
    userRequested.current = true
    setApplying(true)
    setError('')

    try {
      worker.postMessage('activate')
    } catch {
      applyingRef.current = false
      userRequested.current = false
      setApplying(false)
      setError('Couldn’t apply the update right now. Try again.')
      return
    }

    activationTimer.current = window.setTimeout(() => {
      if (reloaded.current) return
      applyingRef.current = false
      userRequested.current = false
      setApplying(false)
      setError('Update is taking longer than expected. Please try again.')
    }, ACTIVATION_TIMEOUT_MS)
  }

  function handleDismiss() {
    if (applyingRef.current) return
    setError('')
    setDismissedWorker(worker)
    setDismissedAt(Date.now())
  }

  return (
    <UpdateDialog
      open={!blocked}
      applying={applying}
      error={error}
      onApply={handleApply}
      onDismiss={handleDismiss}
    />
  )
}
