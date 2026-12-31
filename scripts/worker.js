/* global shell,version */
let activeTheme = 'mint'
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((c) => c.addAll(shell))),
)
self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
  else if (event.data && event.data.type === 'SET_THEME') {
    activeTheme = event.data.theme === 'volt' ? 'volt' : 'mint'
  }
})
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith('fitreak-') && k !== version) await caches.delete(k)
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
  const icon = activeTheme === 'volt' ? '/icons/192-volt.png' : '/icons/192.png'
  event.waitUntil(
    self.registration.showNotification('Fitreak', { body, tag, icon }),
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
