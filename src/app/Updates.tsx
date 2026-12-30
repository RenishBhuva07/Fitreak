import { useEffect, useState } from 'react'
export default function Updates() {
  const [worker, set] = useState<ServiceWorker>()
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let updating = false
    function reload() {
      if (updating) location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', reload)
    navigator.serviceWorker
      .register('/sw.js')
      .then((r) => {
        function offer() {
          if (r.waiting && navigator.serviceWorker.controller) {
            updating = true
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
  return worker ? (
    <button onClick={() => worker.postMessage('activate')}>Update Fitreak and reload</button>
  ) : null
}
