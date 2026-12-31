import { it, expect } from 'vitest'
import { activity, change, done, slots, swipe, weight } from '../shared/activity'
import { local, percent, sum, type Data, type Row } from '../shared/model'
import { parse } from '../services/recognition'
const calc = (today: string, days: string[], recoveries: string[] = []) =>
  activity(
    {
      sessions: days.map((day) => ({ day, finished: 'yes', items: [{ result: 'done' }] })),
      recoveries: recoveries.map((day) => ({ day })),
    } as unknown as Data,
    today,
  )
it.each([
  ['2026-12-30', ['2026-12-28', '2026-12-29'], [], 2],
  ['2026-12-30', ['2026-12-28'], [], 0],
  ['2026-12-28', ['2026-12-26'], ['2026-12-27'], 2],
  ['2026-12-28', ['2026-12-26', '2026-12-27'], [], 0],
  ['2026-12-27', ['2026-12-26'], [], 1],
  ['2027-01-01', ['2026-12-31', '2027-01-01'], [], 2],
  ['2024-03-01', ['2024-02-28', '2024-02-29', '2024-03-01'], [], 3],
  ['2024-03-01', ['2024-02-28', '2024-03-01'], [], 1],
  ['2024-03-01', ['2024-03-01', '2024-03-01', '2024-03-02'], [], 1],
] as [string, string[], string[], number][])('calendar %s %j', (today, days, r, n) =>
  expect(calc(today, days, r).current).toBe(n),
)
it('recomputes longest after deletion', () => {
  const d = ['2024-02-28', '2024-02-29', '2024-03-01']
  expect(calc(d[2], d).longest).toBe(3)
  d.splice(1, 1)
  expect(calc(d[1], d).longest).toBe(1)
})
it('handles timezone and midnight', () => {
  const d = new Date('2024-01-01T01:00Z')
  expect(local(d, 'America/New_York')).toBe('2023-12-31')
  expect(local(d, 'Asia/Kolkata')).toBe('2024-01-01')
})
it('does not qualify skipped or unfinished', () =>
  expect(
    activity(
      {
        sessions: [
          { day: '2024-03-01', items: [{ result: 'skip' }], finished: 'x' },
          { day: '2024-03-01', items: [{ result: 'done' }] },
        ],
        recoveries: [],
      } as unknown as Data,
      '2024-03-01',
    ).current,
  ).toBe(0))
it('gesture cancellation, fast release, immutable snapshot and undo', () => {
  expect([swipe(-99, 0), swipe(40, 600), swipe(20, 40)]).toEqual(['skip', 'done', null])
  const plan = [{ name: 'Curl', sets: 1, reps: 2, kg: 0, seconds: 0 }],
    s = change(plan, 0, 'done')
  plan[0].name = 'Row'
  expect(s[0].name).toBe('Curl')
  expect(done(change(s, 0))).toBe(0)
})
it('preserves previous schedule', () => {
  const h = [
    { from: '2026-12-01', days: [2], times: ['08:00', '10:00'] },
    { from: '2026-12-31', days: [], times: [] },
  ]
  expect(slots(h, '2026-12-30')).toHaveLength(2)
  expect(slots(h, '2027-01-06')).toHaveLength(0)
})
it('water and calorie amounts', () => {
  expect(percent(1200, 1000)).toBe(120)
  expect(sum([12.4, 0.2], (x) => x)).toBe(12.6)
})
it('selects latest measurement without changing baseline', () => {
  expect(weight([], 70)).toBe(70)
  expect(
    weight(
      [
        { measured: '2020-02-02', kg: 65 },
        { measured: '2020-01-01', kg: 68 },
      ] as Row<'weights'>[],
      70,
    ),
  ).toBe(65)
})
it('parses OCR and leaves ambiguity for review', () => {
  const parsed = parse('TIME 1:10:30 CAL 234 SPEED 7,5')
  expect(parsed).toMatchObject({
    minutes: 70.5,
    kcal: 234,
  })
  expect(parsed).not.toHaveProperty('speed')
  expect(parsed).not.toHaveProperty('incline')
  expect(parse('12:30').minutes).toBe(12.5)
  expect(parse('123 45').kcal).toBeUndefined()
})
