import { on, shift, weekday, type Data, type Move, type Schedule, type Row } from './model'
export const done = (items: Move[]) => items.filter((x) => x.result === 'done').length
export function activity(data: Pick<Data, 'sessions' | 'recoveries'>, today: string) {
  const dates = new Set(
    [
      ...data.sessions.filter((x) => x.finished && done(x.items) && weekday(x.day) !== 6),
      ...data.recoveries.filter((x) => weekday(x.day) === 6),
    ]
      .map((x) => x.day)
      .filter((d) => d <= today),
  )
  let last = '',
    current = 0,
    longest = 0
  for (const d of [...dates].sort()) {
    current = last && shift(last, 1) === d ? current + 1 : 1
    longest = Math.max(current, longest)
    last = d
  }
  if (last < shift(today, -1)) current = 0
  return { current, longest, dates }
}
export function slots(history: Schedule[], day: string) {
  const s = history.findLast((s) => s.from <= day)
  return s?.days.includes(weekday(day)) ? s.times : []
}
export function doses(data: Pick<Data, 'supplements' | 'intakes'>, day: string) {
  return data.supplements.flatMap((s) =>
    slots(s.history, day).map((slot) => ({
      s,
      slot,
      log: on(data.intakes, day).find(
        (x) => x.supplement_id === s.id && x.slot.slice(0, 5) === slot,
      ),
    })),
  )
}
export function weight(rows: Row<'weights'>[], base: number) {
  return rows.toSorted((a, b) => Date.parse(b.measured) - Date.parse(a.measured))[0]?.kg ?? base
}
export const swipe = (x: number, v: number) =>
  Math.abs(x) > 85 || (Math.abs(x) > 24 && v * Math.sign(x) > 500)
    ? x > 0
      ? 'done'
      : 'skip'
    : null
export function change(items: Move[], i: number, result?: Move['result']) {
  return items.map((x, j) => (i === j ? { ...x, result } : x))
}
