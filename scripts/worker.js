/* global shell,version */
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((c) => c.addAll(shell))),
)
self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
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
  event.waitUntil(
    self.registration.showNotification('Fitreak', { body, tag, icon: '/icons/192.png' }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/today'))
})
