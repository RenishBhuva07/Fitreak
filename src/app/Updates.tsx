import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

function hasOpenDialog(): boolean {
  if (typeof document === 'undefined') return false
  return Boolean(document.querySelector('dialog[open]'))
}

export default function Updates() {
  const [worker, set] = useState<ServiceWorker>()
  const [dirtyPath, setDirtyPath] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const { pathname } = useLocation()
  const dirty = dirtyPath === pathname
  const userRequested = useRef(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    function reload() {
      if (userRequested.current) location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', reload)
    navigator.serviceWorker
      .register('/sw.js')
      .then((r) => {
        function offer() {
          if (r.waiting && navigator.serviceWorker.controller) {
            set(r.waiting)
          }
        }
        offer()
        r.addEventListener('updatefound', () => {
          const next = r.installing
          next?.addEventListener('statechange', () => {
            if (next.state === 'installed') offer()
          })
        })
      })
      .catch(() => {})
    return () => navigator.serviceWorker.removeEventListener('controllerchange', reload)
  }, [])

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
    const onSubmit = () => setDirtyPath(null)
    const syncDialog = () => setDialogOpen(hasOpenDialog())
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
    document.addEventListener('submit', onSubmit, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('input', onInput, true)
      document.removeEventListener('change', onInput, true)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, [worker, pathname])

  // Defer update prompt during active workout execution, open dialogs, or unsaved form drafts.
  if (!worker || pathname.startsWith('/workout/session') || dirty || dialogOpen) return null

  return (
    <button
      type="button"
      onClick={() => {
        if (dirty || hasOpenDialog()) return
        userRequested.current = true
        worker.postMessage('activate')
      }}
    >
      Update Fitreak and reload
    </button>
  )
}
