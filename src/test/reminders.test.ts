import { expect, it } from 'vitest'
import { due } from '../shared/reminders'
import type { Data } from '../shared/model'
const alerts = { Workout: '08:00', Water: '10:00', Sunday: '08:00', Supplements: true }
const data = {
  recoveries: [{ day: '2026-12-27' }],
  sessions: [],
  intakes: [],
  supplements: [
    { id: '1', remind: true, history: [{ from: '2026-12-24', days: [0], times: ['09:00'] }] },
  ],
} as unknown as Data
it('schedules by local minute and summarizes explicit recoveries', () => {
  expect(due(alerts, data, '2026-12-27', '08:00')).toEqual(['Weekly progress · 1 active days'])
  expect(due(alerts, data, '2026-12-28', '08:00')).toEqual(['Review today’s workout'])
  expect(due(alerts, data, '2026-12-28', '08:01')).toEqual([])
  expect(due(alerts, data, '2026-12-28', '09:00')).toEqual(['Review scheduled supplements'])
  expect(due(alerts, data, '2026-12-28', '10:00')).toEqual(['Review your water log'])
})
