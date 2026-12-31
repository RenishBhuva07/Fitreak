import { createClient } from '@supabase/supabase-js'
import type { Database, Input, Table, Row } from '../shared/model'
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env
async function request(input: RequestInfo | URL, init?: RequestInit) {
  try {
    const signals = [AbortSignal.timeout(20000), ...(init?.signal ? [init.signal] : [])]
    return await fetch(input, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.any?.(signals) ?? signals[0],
    })
  } catch (error) {
    if (!init?.signal?.aborted) window.dispatchEvent(new Event('fitreak:check-network'))
    throw error
  }
}
export const db =
  /^(https:\/\/[\w.-]+|http:\/\/(localhost|127\.0\.0\.1))(:\d+)?\/?$/.test(url) &&
  /^sb_publishable_[\w-]+$/.test(key)
    ? createClient<Database>(url, key, { global: { fetch: request } })
    : null
export async function read() {
  const { data, error } = await db!.rpc('snapshot', {})
  if (error?.code === 'PGRST301' || error?.code === '42501') throw Error('Access denied')
  if (error || !data) throw Error('Load failed')
  return data
}
export async function write<K extends Table>(
  table: K,
  v: Input<K>,
  today: string,
  user: string,
  remove = false,
) {
  const { id, version, ...fields } = v
  delete fields.created_at
  const values = { ...fields, user_id: user, day: v.day || today }
  const from = db!.from(table as Table)
  // Generic PostgREST overloads cannot resolve a union of insert shapes.
  const insertId = id || crypto.randomUUID()
  const query =
    version && id
      ? (remove ? from.delete() : from.update({ ...values, version: version + 1 } as never))
          .eq('id', id)
          .eq('version', version)
          .eq('user_id', user)
      : from.insert({ ...values, id: insertId } as never)
  const result = await query.select().single()
  if (result.error && !version && result.error.code === '23505') {
    const existing = await from.select().eq('id', insertId).eq('user_id', user).maybeSingle()
    const row = existing.data as Record<string, unknown> | null
    if (
      row &&
      row.day === values.day &&
      Object.entries(fields).every(
        ([k, val]) => val === undefined || JSON.stringify(row[k]) === JSON.stringify(val),
      )
    ) {
      return row as unknown as Row<K>
    }
  }
  if (result.error || !result.data) throw Error('Save failed')
  return result.data as unknown as Row<K>
}

export async function saveProfileWithGoalHistory(
  v: Input<'profiles'>,
  today: string,
): Promise<{ profile: Row<'profiles'>; goal_history: Row<'goal_history'> | null }> {
  if (!v.id || !v.version) throw Error('Save failed')
  const { id, version, ...fields } = v
  delete fields.created_at
  delete fields.user_id
  delete fields.day
  const { data, error } = await db!.rpc('save_profile_with_goal_history', {
    profile_id: id,
    expected_version: version,
    goal_day: today,
    fields,
  })
  if (error || !data) throw Error('Save failed')
  return data
}
