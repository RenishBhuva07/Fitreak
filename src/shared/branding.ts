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

function upsertHeadLink(
  id: string,
  rel: string,
  href: string,
  type?: string,
): void {
  if (typeof document === 'undefined' || !document.head) return
  let link =
    (document.getElementById(id) as HTMLLinkElement | null) ??
    (document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null)
  if (!link) {
    link = document.createElement('link')
    link.id = id
    link.rel = rel
    if (type) link.type = type
    document.head.appendChild(link)
  } else {
    if (!link.id) link.id = id
    if (type && link.getAttribute('type') !== type) link.setAttribute('type', type)
  }
  if (link.getAttribute('href') !== href) {
    link.setAttribute('href', href)
  }
}

export function syncDocumentBranding(theme: AccentTheme): void {
  if (typeof document === 'undefined') return
  const assets = BRAND_ASSETS[theme]
  upsertHeadLink('fitreak-favicon-svg', 'icon', assets.faviconSvg, 'image/svg+xml')
  upsertHeadLink('fitreak-favicon-ico', 'alternate icon', assets.faviconIco, 'image/x-icon')
  upsertHeadLink('fitreak-apple-icon', 'apple-touch-icon', assets.appleTouchIcon)
  upsertHeadLink('fitreak-manifest', 'manifest', assets.manifest)

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.controller?.postMessage({ type: 'SET_THEME', theme })
  }
}
