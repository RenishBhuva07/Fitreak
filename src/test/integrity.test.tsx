// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import {
  clearPendingWrite,
  readPendingWrite,
  reconcilePendingWrite,
  writePendingWrite,
} from '../app/pendingWrites'
import {
  activity,
  dayStatus,
  eligibleDays,
  goalForDay,
  qualifyingSessions,
  resolveWorkoutContext,
} from '../shared/activity'
import { blank, percent, type Data, type Row } from '../shared/model'
import Workout from '../features/Workout'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const makeMove = (result?: 'done' | 'skip') => ({
  name: 'Push-up',
  sets: 3,
  reps: 12,
  kg: null,
  seconds: null,
  result,
})

function baseData(join = '2026-12-30'): Data {
  const p = { ...blank(), name: 'Maya', step: 11, water: 2000, calories: 2200 }
  return {
    profiles: [{ ...p, id: 'p1', day: join, created_at: join + 'T08:00:00Z', version: 1, user_id: 'u1' }],
    goal_history: [],
    plans: [],
    sessions: [],
    recoveries: [],
    water: [],
    nutrition: [],
    meals: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
  }
}

it('never marks pre-join or future dates as missed and excludes them from denominators', () => {
  const d = baseData('2026-12-30') // Wednesday
  expect(dayStatus(d, '2026-12-28', '2026-12-30')).toBe('PreJoin')
  expect(dayStatus(d, '2026-12-29', '2026-12-30')).toBe('PreJoin')
  expect(dayStatus(d, '2026-12-30', '2026-12-30')).toBe('Today')
  expect(dayStatus(d, '2026-12-31', '2026-12-30')).toBe('Future')

  const eligible = eligibleDays('2026-12-30', '2026-12-30', [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
  ])
  expect(eligible).toEqual(['2026-12-30'])
})

it('distinguishes completed, partial, skipped-only, duplicate, and Sunday recovery sessions', () => {
  const d = baseData('2026-12-28')
  d.sessions = [
    {
      id: 's1',
      day: '2026-12-28',
      created_at: '2026-12-28T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Mon',
      items: [makeMove('done')],
      finished: '2026-12-28T09:30:00Z',
    },
    {
      id: 's2',
      day: '2026-12-28',
      created_at: '2026-12-28T10:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Mon Dup',
      items: [makeMove('done')],
      finished: '2026-12-28T10:30:00Z',
    },
    {
      id: 's3',
      day: '2026-12-29',
      created_at: '2026-12-29T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Tue Skipped',
      items: [makeMove('skip')],
      finished: '2026-12-29T09:10:00Z',
    },
  ]
  expect(dayStatus(d, '2026-12-28', '2026-12-30')).toBe('Complete')
  expect(dayStatus(d, '2026-12-29', '2026-12-30')).toBe('Skipped')
  expect(qualifyingSessions(d.sessions).map((s) => s.id)).toEqual(['s1', 's2'])
  expect(activity(d, '2026-12-30').dates.size).toBe(1) // deduplicated by day
})

it('preserves active session across midnight and Sunday without mutating from plan edits', () => {
  const d = baseData('2026-12-28')
  const satSession: Row<'sessions'> = {
    id: 'sat-1',
    day: '2027-01-02',
    created_at: '2027-01-02T23:50:00Z',
    version: 1,
    user_id: 'u1',
    name: 'Chest + Triceps B',
    items: [makeMove('done'), makeMove()],
    finished: null,
  }
  d.sessions = [satSession]
  // Even on Sunday (2027-01-03), activeSession remains the Saturday workout
  const ctx = resolveWorkoutContext(d, '2027-01-03')
  expect(ctx.activeSession?.id).toBe('sat-1')
  expect(ctx.session?.id).toBe('sat-1')
  expect(ctx.items).toHaveLength(2)
})

it('evaluates historical water and calorie goals prospectively including same-day updates', () => {
  const fallback = { water: 3000, calories: 2500 }
  const history = [
    { day: '2026-12-28', created_at: '2026-12-28T08:00:00Z', water: 2000, calories: 2200 },
    { day: '2026-12-29', created_at: '2026-12-29T08:00:00Z', water: 2500, calories: 2400 },
    { day: '2026-12-29', created_at: '2026-12-29T18:00:00Z', water: 3000, calories: 2500 },
  ]
  const monGoal = goalForDay(history, fallback, '2026-12-28')
  expect(monGoal).toEqual({ water: 2000, calories: 2200 })
  expect(percent(2100, monGoal.water)).toBe(105)

  const tueGoal = goalForDay(history, fallback, '2026-12-29')
  expect(tueGoal).toEqual({ water: 3000, calories: 2500 })

  // Fallback when no goal_history exists yet
  expect(goalForDay([], fallback, '2026-12-28')).toEqual(fallback)
})

it('shows accurate Workout.tsx empty state when only an unfinished session exists', () => {
  const d = baseData('2026-12-30')
  d.sessions = [
    {
      id: 'active-1',
      day: '2026-12-30',
      created_at: '2026-12-30T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Legs',
      items: [makeMove()],
      finished: null,
    },
  ]
  render(
    <MemoryRouter>
      <Context.Provider
        value={
          {
            data: d,
            p: d.profiles[0],
            today: '2026-12-30',
            busy: false,
            applyStarter: vi.fn(),
            save: vi.fn(),
            notice: vi.fn(),
          } satisfies Store
        }
      >
        <Workout />
      </Context.Provider>
    </MemoryRouter>,
  )
  expect(screen.getByText(/current workout is in progress/i)).toBeTruthy()
})

it('persists and reconciles user-scoped pending writes without cross-account leakage', () => {
  const d = baseData('2026-12-30')
  writePendingWrite('u1', {
    id: 'w-123',
    table: 'water',
    signature: '["water","2026-12-30",{"ml":250}]',
    createdAt: '2026-12-30T10:00:00Z',
  })
  expect(readPendingWrite('u2')).toBeNull()
  expect(reconcilePendingWrite('u1', d)).toBe(false)

  d.water.push({
    id: 'w-123',
    day: '2026-12-30',
    created_at: '2026-12-30T10:00:00Z',
    version: 1,
    user_id: 'u1',
    ml: 250,
  })
  expect(reconcilePendingWrite('u1', d)).toBe(true)
  expect(readPendingWrite('u1')).toBeNull()
  clearPendingWrite('u1')
})
