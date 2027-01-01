export type Move = {
  name: string
  sets: number
  reps: number | null
  kg: number | null
  seconds: number | null
  kind?: 'strength' | 'bodyweight' | 'run'
  series?: { reps: number; kg: number | null }[]
  speed?: number | null
  incline?: number | null
  result?: 'done' | 'skip'
}
export type Alerts = { Workout: string; Water: string; Sunday: string; Supplements: boolean }
export type Profile = {
  starter_weekdays?: number[]
  name: string
  height: number
  baseline: number
  objective: string
  target: number
  water: number
  calories: number
  focus: string[]
  step: number
  theme: 'mint' | 'volt'
  sound: boolean
  vibrate: boolean
  reduce: boolean
  zone: string
  alerts: Alerts
  mobile_number?: string | null
}
export type Food = { name: string; kcal: number; quantity: number; unit: string; category: string }
export type Schedule = { from: string; days: number[]; times: string[] }
export type RecordsByTable = {
  profiles: Profile
  goal_history: { water: number; calories: number }
  plans: { weekday: number; name: string; items: Move[] }
  sessions: { name: string; items: Move[]; finished: string | null }
  recoveries: Record<never, never>
  water: { ml: number }
  nutrition: Food
  meals: { name: string; foods: Food[] }
  remembered_foods: Food & { updated_at?: string }
  supplements: {
    name: string
    dose: string
    history: Schedule[]
    archived: boolean
    remind: boolean
  }
  intakes: { supplement_id: string; slot: string }
  weights: { kg: number; measured: string }
  treadmill: {
    minutes: number
    kcal: number
    distance: number | null
    speed?: number | null
    incline?: number | null
  }
}
export type Table = keyof RecordsByTable
type Base = { id: string; day: string; created_at: string; version: number; user_id: string }
export type Row<K extends Table> = RecordsByTable[K] & Base
export type Data = { [K in Exclude<Table, 'remembered_foods'>]: Row<K>[] } & {
  remembered_foods?: Row<'remembered_foods'>[]
}
export type Input<K extends Table> = RecordsByTable[K] & Partial<Base>
type Subscription = { endpoint: string; keys: Record<string, string> }
type Device = {
  Row: Subscription & { user_id: string; id: string }
  Insert: Subscription
  Update: Partial<Subscription>
  Relationships: []
}
export type Database = {
  public: {
    Tables: {
      [K in Table]: { Row: Row<K>; Insert: Input<K>; Update: Partial<Row<K>>; Relationships: [] }
    } & { push_subscriptions: Device }
    Views: Record<never, never>
    Functions: {
      apply_starter_routine: {
        Args: {
          template: RecordsByTable['plans'][]
          selected_days: number[]
          finish_onboarding: boolean
        }
        Returns: undefined
      }
      save_profile_with_goal_history: {
        Args: {
          profile_id: string
          expected_version: number
          goal_day: string
          fields: Partial<Profile>
        }
        Returns: {
          profile: Row<'profiles'>
          goal_history: Row<'goal_history'> | null
        }
      }
      snapshot: { Args: Record<never, never>; Returns: Data }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
function formatWithZone(d: Date, tz: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat(options.hour ? 'en-GB' : 'sv-SE', {
      ...options,
      timeZone: tz,
    }).format(d)
  } catch {
    return new Intl.DateTimeFormat(options.hour ? 'en-GB' : 'sv-SE', {
      ...options,
      timeZone: zone(),
    }).format(d)
  }
}
export function local(d = new Date(), tz = zone()) {
  return formatWithZone(d, tz, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}
export function localTime(d = new Date(), tz = zone()) {
  return formatWithZone(d, tz, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
}
export function shift(day: string, n: number) {
  const d = new Date(day + 'T12:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const weekday = (day: string) => (new Date(day + 'T12:00Z').getUTCDay() + 6) % 7
export const week = (day: string) =>
  Array.from({ length: 7 }, (_, i) => shift(day, i - weekday(day)))
export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const dateLabel = (day: string) =>
  new Date(day + 'T12:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })
export const formatDayCount = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`
export const sum = <T>(rows: T[], fn: (x: T) => number) =>
  Math.round(rows.reduce((a, b) => a + fn(b), 0) * 100) / 100
export const on = <T extends { day: string }>(rows: T[], day: string) =>
  rows.filter((x) => x.day === day)
export const percent = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)
export const blank = (): Profile => ({
  name: '',
  height: 0,
  baseline: 0,
  objective: '',
  target: 0,
  water: 0,
  calories: 0,
  focus: days.slice(0, 6).map(() => ''),
  step: 0,
  theme: 'mint',
  sound: false,
  vibrate: false,
  reduce: false,
  zone: zone(),
  alerts: { Workout: '', Sunday: '', Water: '', Supplements: false },
  mobile_number: null,
})
