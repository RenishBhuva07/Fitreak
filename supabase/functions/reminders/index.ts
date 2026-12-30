import { createClient } from 'npm:@supabase/supabase-js@2.121.0'
import webpush from 'npm:web-push@3.6.7'
const env = (name: string) => Deno.env.get(name)!
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
const hosts = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
])
function valid(endpoint: string) {
  const u = new URL(endpoint)
  return (
    u.protocol === 'https:' &&
    !u.port &&
    !u.username &&
    !u.password &&
    (hosts.has(u.hostname) ||
      u.hostname.endsWith('.notify.windows.com') ||
      u.hostname.endsWith('.push.apple.com'))
  )
}
Deno.serve(async (req) => {
  if (
    req.method !== 'POST' ||
    !env('CRON_SECRET') ||
    req.headers.get('x-cron-secret') !== env('CRON_SECRET')
  )
    return new Response(null, { status: 403 })
  webpush.setVapidDetails(env('VAPID_CONTACT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))
  const now = new Date()
  let failed = 0,
    sent = 0
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db
      .from('push_subscriptions')
      .select('*')
      .order('id')
      .range(offset, offset + 99)
    if (error) return new Response(null, { status: 503 })
    for (const sub of data) {
      try {
        if (!valid(sub.endpoint)) continue
        const { data: profile, error: problem } = await db
          .from('profiles')
          .select('zone,alerts')
          .eq('user_id', sub.user_id)
          .eq('step', 11)
          .maybeSingle()
        if (problem) throw problem
        if (!profile) continue
        const { zone, alerts } = profile
        const day = now.toLocaleDateString('sv-SE', { timeZone: zone })
        const time = now.toLocaleTimeString('en-GB', {
          timeZone: zone,
          hour: '2-digit',
          minute: '2-digit',
        })
        const index = (new Date(day + 'T12:00Z').getUTCDay() + 6) % 7
        const messages: string[] = []
        if (index === 6 && alerts.Sunday === time) {
          const monday = new Date(Date.parse(day) - 6 * 86400000).toISOString().slice(0, 10)
          const [sessions, recovery] = await Promise.all([
            db
              .from('sessions')
              .select('day')
              .eq('user_id', sub.user_id)
              .gte('day', monday)
              .lte('day', day)
              .not('finished', 'is', null)
              .contains('items', [{ result: 'done' }]),
            db.from('recoveries').select('day').eq('user_id', sub.user_id).eq('day', day),
          ])
          if (sessions.error || recovery.error) throw Error()
          messages.push(
            'Weekly progress · ' +
              new Set([...sessions.data, ...recovery.data].map((r) => r.day)).size +
              ' active days',
          )
        }
        if (index !== 6 && alerts.Workout === time) {
          const result = await db
            .from('sessions')
            .select('id')
            .eq('user_id', sub.user_id)
            .eq('day', day)
            .not('finished', 'is', null)
          if (result.data?.length === 0) messages.push('Review today’s workout')
        }
        if (alerts.Water === time) messages.push('Review your water log')
        if (alerts.Supplements) {
          const result = await db
            .from('supplements')
            .select('id,history')
            .eq('user_id', sub.user_id)
            .eq('remind', true)
            .eq('archived', false)
          const ids =
            result.data
              ?.filter((r) => {
                const slot = r.history.findLast((x: { from: string }) => x.from <= day)
                return slot?.days.includes(index) && slot.times.includes(time)
              })
              .map((r) => r.id) ?? []
          if (ids.length) {
            const logged = await db
              .from('intakes')
              .select('id')
              .eq('user_id', sub.user_id)
              .eq('day', day)
              .eq('slot', time)
              .in('supplement_id', ids)
            if (logged.data && logged.data.length < ids.length)
              messages.push('Review scheduled supplements')
          }
        }
        if (!messages.length) continue
        const event = day + '-' + time
        const claim = await db
          .from('notification_deliveries')
          .insert({ subscription_id: sub.id, event })
        if (claim.error?.code === '23505') continue
        if (claim.error) throw claim.error
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify({ body: messages.join(' · '), tag: event }),
          { TTL: 300, timeout: 5000 },
        )
        sent++
      } catch (e) {
        failed++
        if ([404, 410].includes((e as { statusCode: number }).statusCode))
          await db.from('push_subscriptions').delete().eq('id', sub.id)
      }
    }
    if (data.length < 100) break
  }
  return Response.json({ sent, failed })
})
