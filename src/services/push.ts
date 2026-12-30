import { db } from './db'
function subscriptions() {
  return db!.from('push_subscriptions')
}
export const supported = () =>
  'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
export async function enable() {
  if (!supported()) throw Error()
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw Error()
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg) throw Error()
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
  })
  const { error } = await subscriptions().upsert(
    { endpoint: sub.endpoint, keys: sub.toJSON().keys! },
    { onConflict: 'endpoint' },
  )
  if (error) {
    await sub.unsubscribe()
    throw error
  }
}
export async function disable() {
  if (!supported()) return
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
  if (!sub) return
  if (!(await sub.unsubscribe())) throw Error()
  const { error } = await subscriptions().delete().eq('endpoint', sub.endpoint)
  if (error) throw error
}
