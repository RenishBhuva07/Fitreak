import { doses } from './activity'
import { on, zone, type Data } from './model'

export type IntakeFeedKind = 'water' | 'nutrition' | 'supplement'

export interface IntakeFeedItem {
  id: string
  kind: IntakeFeedKind
  title: string
  amount: string
  createdAt: string
  timestampMs: number
  timeLabel: string | null
  to: string
}

export function formatIntakeTime(iso: string, tz = zone()): string | null {
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return null
  const date = new Date(ms)
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: tz || zone(),
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: zone(),
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date)
  }
}

export function buildIntakeFeed(
  data: Data,
  day: string,
  tz = zone(),
  limit = 20,
): IntakeFeedItem[] {
  const seen = new Set<string>()
  const items: IntakeFeedItem[] = []

  for (const row of on(data.water, day)) {
    const id = `water-${row.id}`
    if (seen.has(id)) continue
    seen.add(id)
    const ms = Date.parse(row.created_at)
    items.push({
      id,
      kind: 'water',
      title: 'Water',
      amount: `+${row.ml} ml`,
      createdAt: row.created_at,
      timestampMs: Number.isFinite(ms) ? ms : -1,
      timeLabel: formatIntakeTime(row.created_at, tz),
      to: '/water',
    })
  }

  for (const row of on(data.nutrition, day)) {
    const id = `nutrition-${row.id}`
    if (seen.has(id)) continue
    seen.add(id)
    const ms = Date.parse(row.created_at)
    items.push({
      id,
      kind: 'nutrition',
      title: row.name,
      amount: `${row.kcal} kcal`,
      createdAt: row.created_at,
      timestampMs: Number.isFinite(ms) ? ms : -1,
      timeLabel: formatIntakeTime(row.created_at, tz),
      to: `/nutrition/edit/${row.id}?date=${day}&from=/intake`,
    })
  }

  for (const { s, log } of doses(data, day)) {
    if (s.archived || !log) continue
    const id = `supplement-${log.id}`
    if (seen.has(id)) continue
    seen.add(id)
    const ms = Date.parse(log.created_at)
    items.push({
      id,
      kind: 'supplement',
      title: s.name,
      amount: 'Taken',
      createdAt: log.created_at,
      timestampMs: Number.isFinite(ms) ? ms : -1,
      timeLabel: formatIntakeTime(log.created_at, tz),
      to: '/supplements',
    })
  }

  return items
    .sort((a, b) => b.timestampMs - a.timestampMs || b.id.localeCompare(a.id))
    .slice(0, limit)
}
