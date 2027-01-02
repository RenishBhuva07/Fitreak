import type { AccentTheme } from './theme'

export interface BrandAssets {
  primaryColor: string
  faviconSvg: string
  faviconIco: string
  appleTouchIcon: string
  notificationIcon: string
  manifest: string
}

export const BRAND_ASSETS: Record<AccentTheme, BrandAssets> = {
  mint: {
    primaryColor: '#27f2be',
    faviconSvg: '/icons/favicon.svg',
    faviconIco: '/icons/favicon.ico',
    appleTouchIcon: '/icons/180.png',
    notificationIcon: '/icons/192.png',
    manifest: '/manifest.webmanifest',
  },
  volt: {
    primaryColor: '#ddf730',
    faviconSvg: '/icons/favicon-volt.svg',
    faviconIco: '/icons/favicon-volt.ico',
    appleTouchIcon: '/icons/180-volt.png',
    notificationIcon: '/icons/192-volt.png',
    manifest: '/manifest-volt.webmanifest',
  },
}

let latestTheme: AccentTheme = 'mint'
let swControllerRef: ServiceWorkerContainer | null = null
let readyPending = false

function handleControllerChange() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.controller?.postMessage({ type: 'SET_THEME', theme: latestTheme })
}

export function resetBrandingSyncForTests(): void {
  if (swControllerRef) {
    swControllerRef.removeEventListener('controllerchange', handleControllerChange)
    swControllerRef = null
  }
  readyPending = false
  latestTheme = 'mint'
}

function upsertHeadLink(id: string, rel: string, href: string, type?: string): void {
  if (typeof document === 'undefined' || !document.head) return

  const byId = document.getElementById(id) as HTMLLinkElement | null
  const byRel = Array.from(
    document.head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`),
  )
  const existing = byId ?? byRel[0] ?? null

  // Remove any duplicate links for this rel so only one element exists per role.
  for (const el of byRel) {
    if (el !== existing) el.remove()
  }

  if (
    existing &&
    existing.id === id &&
    existing.getAttribute('href') === href &&
    (type == null || existing.getAttribute('type') === type)
  ) {
    return
  }

  const fresh = document.createElement('link')
  fresh.id = id
  fresh.rel = rel
  if (type) fresh.type = type
  const sizes = existing?.getAttribute('sizes')
  if (sizes) fresh.setAttribute('sizes', sizes)
  fresh.setAttribute('href', href)

  if (existing) {
    existing.replaceWith(fresh)
  } else {
    document.head.appendChild(fresh)
  }
}

function syncServiceWorkerTheme(theme: AccentTheme): void {
  latestTheme = theme
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker

  if (swControllerRef !== sw) {
    swControllerRef?.removeEventListener('controllerchange', handleControllerChange)
    sw.addEventListener('controllerchange', handleControllerChange)
    swControllerRef = sw
  }

  sw.controller?.postMessage({ type: 'SET_THEME', theme: latestTheme })

  if (!readyPending && sw.ready) {
    readyPending = true
    sw.ready
      .then((registration) => {
        registration.active?.postMessage({ type: 'SET_THEME', theme: latestTheme })
      })
      .catch(() => {})
      .finally(() => {
        readyPending = false
      })
  }
}

export function syncDocumentBranding(theme: AccentTheme | string): void {
  const safeTheme: AccentTheme = theme === 'volt' ? 'volt' : 'mint'
  if (typeof document !== 'undefined') {
    const assets = BRAND_ASSETS[safeTheme]
    upsertHeadLink('fitreak-favicon-svg', 'icon', assets.faviconSvg, 'image/svg+xml')
    upsertHeadLink('fitreak-favicon-ico', 'alternate icon', assets.faviconIco, 'image/x-icon')
    upsertHeadLink('fitreak-apple-icon', 'apple-touch-icon', assets.appleTouchIcon)
    upsertHeadLink('fitreak-manifest', 'manifest', assets.manifest)
  }
  syncServiceWorkerTheme(safeTheme)
}
