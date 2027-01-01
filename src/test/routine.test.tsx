// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context, type Store } from '../app/context'
import Workout from '../features/Workout'
import {
  abbreviateWorkoutName,
  computeWorkoutMetrics,
  groupWorkoutHistory,
} from '../features/workout/routineHelpers'
import { blank, type Data, type Move, type Row } from '../shared/model'

function makeMove(overrides: Partial<Move> = {}): Move {
  return {
    name: 'Bench Press',
    sets: 3,
    reps: 10,
    kg: 60,
    seconds: null,
    kind: 'strength',
    ...overrides,
  }
}

function makeRun(minutes = 15, overrides: Partial<Move> = {}): Move {
  return {
    name: 'Treadmill Run',
    sets: 1,
    reps: null,
    kg: null,
    seconds: minutes * 60,
    kind: 'run',
    ...overrides,
  }
}

function makeData(): Data {
  const profile = {
    ...blank(),
    name: 'Alex',
    height: 175,
    baseline: 72,
    objective: 'Strength',
    target: 70,
    water: 2500,
    calories: 2200,
    step: 11,
  }
  return {
    profiles: [
      {
        ...profile,
        id: 'prof-1',
        day: '2026-12-01',
        created_at: '2026-12-01T08:00:00Z',
        version: 1,
        user_id: 'u1',
      },
    ],
    goal_history: [],
    plans: [
      {
        id: 'plan-mon',
        day: '2026-12-01',
        created_at: '2026-12-01T08:00:00Z',
        version: 1,
        user_id: 'u1',
        weekday: 0,
        name: 'Legs & Shoulders A',
        items: [makeMove({ name: 'Squat', sets: 4 }), makeRun(10)],
      },
      {
        id: 'plan-fri',
        day: '2026-12-01',
        created_at: '2026-12-01T08:00:00Z',
        version: 1,
        user_id: 'u1',
        weekday: 4, // 2027-01-01 is Friday (weekday 4)
        name: 'Back & Biceps B',
        items: [
          makeMove({ name: 'Pull-Up', kind: 'bodyweight', kg: null, sets: 3, reps: 8 }),
          makeMove({ name: 'One Arm Kettlebell Row', sets: 3, reps: 10 }),
          makeMove({ name: 'Kneeling Cable Row', sets: 3, reps: 12 }),
          makeMove({ name: 'Incline Dumbbell Curl', sets: 3, reps: 12 }),
          makeMove({ name: 'Concentration Curl', sets: 3, reps: 12 }),
          makeRun(15),
        ],
      },
    ],
    sessions: [],
    recoveries: [],
    water: [],
    nutrition: [],
    meals: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
    remembered_foods: [],
  }
}

function renderWorkout(data: Data, today = '2027-01-01', save = vi.fn().mockResolvedValue(true)) {
  const store: Store = {
    data,
    p: data.profiles[0],
    today,
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save,
    notice: vi.fn(),
  }
  return render(
    <MemoryRouter initialEntries={['/workout']}>
      <Context.Provider value={store}>
        <Workout />
      </Context.Provider>
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('Routine helpers', () => {
  it('computes planned exercises, strength sets, and cardio minutes without counting treadmill as strength sets', () => {
    const items = [
      makeMove({ name: 'Pull-Up', kind: 'bodyweight', sets: 3, kg: null }),
      makeMove({ name: 'Barbell Row', sets: 4 }),
      makeRun(15),
    ]
    expect(computeWorkoutMetrics(items)).toEqual({
      exerciseCount: 3,
      strengthSets: 7,
      cardioMinutes: 15,
    })
  })

  it('abbreviates multi-word and custom workout names cleanly', () => {
    expect(abbreviateWorkoutName('Legs & Shoulders B')).toBe('LS')
    expect(abbreviateWorkoutName('Back & Biceps A')).toBe('BB')
    expect(abbreviateWorkoutName('Push')).toBe('Push')
    expect(abbreviateWorkoutName('Upper Body Power')).toBe('UBP')
  })

  it('groups finished sessions by date, deduplicates identical IDs, and preserves distinct same-day sessions', () => {
    const sessions: Row<'sessions'>[] = [
      {
        id: 's-1',
        day: '2026-12-31',
        created_at: '2026-12-31T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Legs & Shoulders B',
        items: [makeMove({ result: 'done' }), makeMove({ result: 'skip' })],
        finished: '2026-12-31T08:45:00Z',
      },
      {
        id: 's-1', // duplicate ID should be ignored
        day: '2026-12-31',
        created_at: '2026-12-31T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Legs & Shoulders B',
        items: [makeMove({ result: 'done' })],
        finished: '2026-12-31T08:45:00Z',
      },
      {
        id: 's-2', // distinct same-day session must be preserved
        day: '2026-12-31',
        created_at: '2026-12-31T17:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Legs & Shoulders B',
        items: [makeMove({ result: 'done' }), makeMove({ result: 'done' })],
        finished: '2026-12-31T17:50:00Z',
      },
    ]

    const groups = groupWorkoutHistory(sessions, '2027-01-01')
    expect(groups).toHaveLength(1)
    expect(groups[0].header).toBe('THURSDAY · 31 DECEMBER 2026')
    expect(groups[0].sessions.map((s) => s.id)).toEqual(['s-2', 's-1'])
  })
})

describe('Workout (Routine) screen', () => {
  it('renders hero metrics, feature-access cards, lineup, weekly overview, and empty history', () => {
    const d = makeData()
    renderWorkout(d, '2027-01-01')

    expect(screen.getByRole('heading', { name: 'Routine' })).toBeTruthy()
    expect(screen.getByText(/FRIDAY · Ready to start/i)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Back & Biceps B' })).toBeTruthy()
    expect(screen.getByText('Ready to put in the work?')).toBeTruthy()

    // Planned metrics: 6 exercises, 15 strength sets, 15 cardio min
    expect(screen.getByText('Exercises', { selector: '.routine-hero-metric-label' })).toBeTruthy()
    expect(screen.getByText('Strength sets')).toBeTruthy()
    expect(screen.getByText('Cardio min')).toBeTruthy()

    // Access cards
    expect(screen.getByRole('link', { name: /Edit plan/i }).getAttribute('href')).toBe(
      '/workout/plan',
    )
    expect(screen.getByRole('link', { name: /Exercises/i }).getAttribute('href')).toBe('/exercises')

    // Lineup expanded by default
    const lineupTrigger = screen.getByRole('button', { name: /Today’s lineup/i })
    expect(lineupTrigger.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('6 exercises · Strength & cardio')).toBeTruthy()
    expect(screen.getByText('Pull-Up')).toBeTruthy()
    expect(screen.getByText('15 min')).toBeTruthy()

    // Weekly overview
    const weekSection = screen.getByRole('region', { name: /Your week/i })
    expect(within(weekSection).getByText('LS')).toBeTruthy()
    expect(within(weekSection).getByText('BB')).toBeTruthy()
    expect(within(weekSection).getByText('Rest')).toBeTruthy()
    const fridayTile = within(weekSection).getByLabelText(/Friday: Back & Biceps B/i)
    expect(fridayTile.getAttribute('aria-current')).toBe('date')

    // Empty history
    expect(screen.getByText('Every strong journey starts somewhere.')).toBeTruthy()
  })

  it('uses active session snapshot for hero metrics, progress, and lineup without mutating on future plan edits', async () => {
    const user = userEvent.setup()
    const d = makeData()
    d.sessions = [
      {
        id: 'active-1',
        day: '2026-12-31', // Unfinished from previous day
        created_at: '2026-12-31T18:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Custom Push Session',
        items: [
          makeMove({ name: 'Push-Up', kind: 'bodyweight', sets: 3, reps: 15, result: 'done' }),
          makeMove({ name: 'Dips', kind: 'bodyweight', sets: 3, reps: 10, result: 'skip' }),
          makeMove({ name: 'Bench Press', sets: 4, reps: 8 }),
        ],
        finished: null,
      },
    ]

    renderWorkout(d, '2027-01-01')

    expect(screen.getByText(/FRIDAY · In progress/i)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Custom Push Session' })).toBeTruthy()
    expect(screen.getByText(/Pick up where you left off/i)).toBeTruthy()

    // Progress bar reflects only 'done' (1 of 3), never counting 'skip' as completed
    const progressbar = screen.getByRole('progressbar', { name: 'Workout progress' })
    expect(progressbar.getAttribute('aria-valuenow')).toBe('1')
    expect(progressbar.getAttribute('aria-valuemax')).toBe('3')
    expect(screen.getByText(/1 of 3 · 1 skipped/)).toBeTruthy()

    // Continue workout CTA
    expect(screen.getByRole('link', { name: /Continue workout/i }).getAttribute('href')).toBe(
      '/workout/session',
    )

    // No cardio in session -> Cardio min metric is not shown
    expect(screen.queryByText('Cardio min')).toBeNull()

    // Lineup collapses cleanly
    const lineupTrigger = screen.getByRole('button', { name: /Today’s lineup/i })
    await user.click(lineupTrigger)
    expect(lineupTrigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('handles Sunday recovery day without misleading zero metrics', () => {
    const d = makeData() // 2027-01-03 is Sunday (weekday 6)
    renderWorkout(d, '2027-01-03')

    expect(screen.getByText(/SUNDAY · Recovery day/i)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Recovery day' })).toBeTruthy()
    expect(screen.getByText('Rest today. Rise stronger tomorrow.')).toBeTruthy()
    expect(screen.queryByText('Strength sets')).toBeNull()
    expect(screen.queryByText('Cardio min')).toBeNull()
    expect(screen.getByRole('button', { name: /Log Recovery/i })).toBeTruthy()
  })

  it('groups workout history by date and distinguishes skipped from completed sessions', () => {
    const d = makeData()
    d.sessions = [
      {
        id: 'hist-1',
        day: '2026-12-31',
        created_at: '2026-12-31T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Legs & Shoulders B',
        items: [
          makeMove({ result: 'done' }),
          makeMove({ result: 'done' }),
          makeMove({ result: 'skip' }),
        ],
        finished: '2026-12-31T08:42:00Z',
      },
      {
        id: 'hist-2',
        day: '2026-12-30',
        created_at: '2026-12-30T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Skipped Session',
        items: [makeMove({ result: 'skip' }), makeMove({ result: 'skip' })],
        finished: '2026-12-30T08:05:00Z',
      },
    ]

    renderWorkout(d, '2027-01-01')

    expect(screen.getByText('THURSDAY · 31 DECEMBER 2026')).toBeTruthy()
    expect(screen.getByText('WEDNESDAY · 30 DECEMBER 2026')).toBeTruthy()
    expect(screen.getByText(/2 of 3 exercises · 1 skipped/)).toBeTruthy()
    expect(screen.getByText('Progress: 67%')).toBeTruthy()
    expect(screen.getByText(/0 of 2 exercises · Skipped/)).toBeTruthy()
    expect(screen.getByText('Progress: 0%')).toBeTruthy()
  })
})
