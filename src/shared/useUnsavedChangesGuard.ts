import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

export interface UnsavedChangesGuardOptions {
  dirty: boolean
  disabled?: boolean
  onDiscard?: () => void
}

export function useUnsavedChangesGuard({
  dirty,
  disabled = false,
  onDiscard,
}: UnsavedChangesGuardOptions) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingTo, setPendingTo] = useState<string | null>(null)
  const bypassRef = useRef(false)

  const currentUrl = `${pathname}${search}`

  useEffect(() => {
    bypassRef.current = false
  }, [currentUrl])

  useEffect(() => {
    if (!dirty || disabled) return

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypassRef.current) return
      e.preventDefault()
    }

    const onDocumentClick = (e: MouseEvent) => {
      if (bypassRef.current || e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const anchor = (e.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== '_self') return
      if (anchor.hasAttribute('download')) return

      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/') || href.startsWith('//')) return
      if (href === currentUrl) return

      e.preventDefault()
      e.stopPropagation()
      setPendingTo(href)
      setConfirmOpen(true)
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onDocumentClick, { capture: true })
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onDocumentClick, { capture: true })
    }
  }, [dirty, disabled, currentUrl])

  const requestNavigation = useCallback(
    (to: string, options?: { replace?: boolean }) => {
      if (disabled) return
      if (dirty && !bypassRef.current) {
        setPendingTo(to)
        setConfirmOpen(true)
        return
      }
      navigate(to, options)
    },
    [dirty, disabled, navigate],
  )

  const keepEditing = useCallback(() => {
    setConfirmOpen(false)
    setPendingTo(null)
  }, [])

  const discardAndLeave = useCallback(
    (fallbackTo: string) => {
      const destination = pendingTo ?? fallbackTo
      bypassRef.current = true
      setConfirmOpen(false)
      setPendingTo(null)
      onDiscard?.()
      navigate(destination)
    },
    [pendingTo, onDiscard, navigate],
  )

  const allowNextNavigation = useCallback(() => {
    bypassRef.current = true
  }, [])

  return {
    confirmOpen,
    requestNavigation,
    keepEditing,
    discardAndLeave,
    allowNextNavigation,
  }
}
