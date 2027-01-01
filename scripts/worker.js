/* global shell,version */
const THEME_CACHE = 'fitreak-branding-v1'
const THEME_KEY = '/__fitreak_theme__'
let activeTheme = 'mint'

function normalizeTheme(theme) {
  return theme === 'volt' ? 'volt' : 'mint'
}

async function persistTheme(theme) {
  const safe = normalizeTheme(theme)
  activeTheme = safe
  try {
    const cache = await caches.open(THEME_CACHE)
    await cache.put(
      THEME_KEY,
      new Response(safe, { headers: { 'Content-Type': 'text/plain' } }),
    )
  } catch {
    /* ignore storage failures */
  }
}

async function resolveTheme() {
  try {
    const cache = await caches.open(THEME_CACHE)
    const match = await cache.match(THEME_KEY)
    if (match) {
      const value = (await match.text()).trim()
      if (value === 'volt' || value === 'mint') {
        activeTheme = value
        return value
      }
    }
  } catch {
    /* fall back safely */
  }
  return normalizeTheme(activeTheme)
}

self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((c) => c.addAll(shell))),
)
self.addEventListener('message', (event) => {
  if (event.data === 'activate') {
    event.waitUntil(self.skipWaiting())
  } else if (
    event.data &&
    event.data.type === 'SET_THEME' &&
    (event.data.theme === 'mint' || event.data.theme === 'volt')
  ) {
    event.waitUntil(persistTheme(event.data.theme))
  }
})
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith('fitreak-') && k !== version && k !== THEME_CACHE) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const r = event.request,
    url = new URL(r.url)
  if (r.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/'))
    return
  const file =
    r.mode === 'navigate'
      ? '/index.html'
      : shell.includes(url.pathname) && !url.search
        ? url.pathname
        : null
  if (file)
    event.respondWith(
      caches.open(version).then(async (cache) => (await cache.match(file)) || fetch(file)),
    )
})
self.addEventListener('push', (event) => {
  const { body, tag } = event.data.json()
  event.waitUntil(
    (async () => {
      const theme = await resolveTheme()
      const icon = theme === 'volt' ? '/icons/192-volt.png' : '/icons/192.png'
      await self.registration.showNotification('Fitreak', { body, tag, icon })
    })(),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const tag = String(event.notification.tag || '').toLowerCase()
  const target = tag.includes('sunday') || tag.includes('report') ? '/progress/report' : '/today'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          void client.navigate?.(target)
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
