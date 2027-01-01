// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Context, type Store } from '../app/context'
import WeeklyReport from '../features/WeeklyReport'
import {
  formatHydrationTotal,
  formatTrainingTime,
  formatWeekDateRange,
  formatWeekNavigatorLabel,
} from '../features/report/weeklyReportHelpers'
import { blank, type Data, type Move } from '../shared/model'
import { periodComparison } from '../shared/reports'

afterEach(() => {
  cleanup()
})

function makeLift(name: string, kg: number, reps = 10, result: 'done' | 'skip' = 'done'): Move {
  return {
    name,
    kind: 'strength',
    sets: 3,
    reps: null,
    kg: null,
    seconds: null,
    series: [
      { reps, kg },
      { reps, kg },
      { reps, kg },
    ],
    result,
  }
}

function makeReportData(): Data {
  const profile = {
    ...blank(),
    name: 'Jordan',
    step: 11,
    water: 2500,
    calories: 2200,
  }
  return {
    profiles: [
      {
        ...profile,
        id: 'prof-1',
        day: '2026-12-07',
        created_at: '2026-12-07T08:00:00Z',
        version: 1,
        user_id: 'u1',
      },
    ],
    goal_history: [
      {
        id: 'g-1',
        day: '2026-12-07',
        created_at: '2026-12-07T08:00:00Z',
        version: 1,
        user_id: 'u1',
        water: 2000,
        calories: 2200,
      },
      {
        id: 'g-2',
        day: '2026-12-28',
        created_at: '2026-12-28T08:00:00Z',
        version: 1,
        user_id: 'u1',
        water: 2500,
        calories: 2200,
      },
    ],
    plans: [],
    sessions: [
      {
        id: 's-prev-1',
        day: '2026-12-21',
        created_at: '2026-12-21T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper A',
        items: [makeLift('Front Squat', 55)],
        finished: '2026-12-21T09:40:00Z',
      },
      {
        id: 's-prev-late',
        day: '2026-12-26', // Saturday — excluded from equivalent Mon-Wed elapsed comparison!
        created_at: '2026-12-26T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Lower A',
        items: [makeLift('Deadlift', 100)],
        finished: '2026-12-26T09:50:00Z',
      },
      {
        id: 's-curr-1',
        day: '2026-12-28',
        created_at: '2026-12-28T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper B',
        items: [makeLift('Front Squat', 60)],
        finished: '2026-12-28T08:45:00Z',
      },
      {
        id: 's-curr-2',
        day: '2026-12-28', // Same day, distinct legitimate session
        created_at: '2026-12-28T17:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Conditioning',
        items: [makeLift('Pull-Up', 0, 10)],
        finished: '2026-12-28T17:35:39Z',
      },
    ],
    recoveries: [],
    water: [
      {
        id: 'w-1',
        day: '2026-12-28',
        created_at: '2026-12-28T10:00:00Z',
        version: 1,
        user_id: 'u1',
        ml: 2600,
      },
      {
        id: 'w-2',
        day: '2026-12-29',
        created_at: '2026-12-29T10:00:00Z',
        version: 1,
        user_id: 'u1',
        ml: 1100,
      },
    ],
    nutrition: [],
    meals: [],
    supplements: [
      {
        id: 'sup-1',
        day: '2026-12-07',
        created_at: '2026-12-07T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Creatine',
        dose: '5g',
        history: [{ from: '2026-12-07', days: [0, 1, 2], times: ['08:00'] }],
        archived: false,
        remind: false,
      },
    ],
    intakes: [
      {
        id: 'in-1',
        day: '2026-12-28',
        created_at: '2026-12-28T08:05:00Z',
        version: 1,
        user_id: 'u1',
        supplement_id: 'sup-1',
        slot: '08:00',
      },
    ],
    weights: [],
    treadmill: [],
    remembered_foods: [],
  }
}

function renderReport(data: Data, today = '2026-12-30') {
  const store: Store = {
    data,
    p: data.profiles[0],
    today,
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(true),
    notice: vi.fn(),
  }
  return render(
    <Context.Provider value={store}>
      <MemoryRouter>
        <WeeklyReport />
      </MemoryRouter>
    </Context.Provider>,
  )
}

describe('WeeklyReport helpers', () => {
  it('formats week labels and cross-year date ranges accurately', () => {
    expect(formatWeekNavigatorLabel('2026-12-28', '2026-12-28')).toBe('This week')
    expect(formatWeekNavigatorLabel('2026-12-21', '2026-12-28')).toBe('Last week')
    expect(formatWeekNavigatorLabel('2026-12-14', '2026-12-28')).toBe('Week of 14 Dec')
    expect(formatWeekDateRange('2026-12-28', '2027-01-03')).toBe('28 Dec 2026 – 3 Jan 2027')
  })

  it('formats training durations across seconds, minutes, and hours+minutes', () => {
    expect(formatTrainingTime(45).accessible).toBe('45 seconds')
    expect(formatTrainingTime(2400).accessible).toBe('40 minutes')
    expect(formatTrainingTime(4839)).toEqual({
      parts: [
        { value: 1, unit: 'h' },
        { value: 20, unit: 'm' },
      ],
      accessible: '1 hour 20 minutes',
    })
  })

  it('formats hydration in liters when >= 1000 ml and ml otherwise', () => {
    expect(formatHydrationTotal(3700)).toEqual({ value: 3.7, unit: 'L' })
    expect(formatHydrationTotal(750)).toEqual({ value: 750, unit: 'ml' })
  })

  it('compares equivalent elapsed days for the current unfinished week', () => {
    const data = makeReportData()
    // today = Wednesday 2026-12-30 (3 elapsed days: Mon-Wed).
    // Previous week's Saturday 2026-12-26 session must NOT be counted in equivalent elapsed comparison.
    const comp = periodComparison(data, '2026-12-30', '2026-12-23', '2026-12-30')
    expect(comp.isEquivalentElapsed).toBe(true)
    expect(comp.previous.workoutsCompleted).toBe(1)
    expect(comp.current.workoutsCompleted).toBe(2)
    expect(comp.workoutsDelta).toBe(1)
  })
})

describe('WeeklyReport screen', () => {
  it('renders all redesigned sections with accurate metrics, comparisons, PRs, and review', () => {
    const data = makeReportData()
    renderReport(data, '2026-12-30')

    // Navigator
    expect(screen.getByText('This week')).toBeTruthy()
    expect(screen.getByText('28 Dec 2026 – 3 Jan 2027')).toBeTruthy()
    const nextBtn = screen.getByRole('button', { name: 'Next week' }) as HTMLButtonElement
    expect(nextBtn.disabled).toBe(true)

    // Training consistency hero (2 sessions on Mon 28 Dec = 1 training day of 3 eligible days = 33%)
    expect(screen.getByText('Training consistency')).toBeTruthy()
    expect(screen.getByText('1 of 3 training days')).toBeTruthy()

    // Training section (2 workouts, 1h 20m, equivalent comparison)
    expect(screen.getByRole('heading', { name: 'Training' })).toBeTruthy()
    expect(screen.getByText('2 exercises done')).toBeTruthy()
    expect(screen.getByText('+1 workout vs. last week so far')).toBeTruthy()
    expect(screen.getByLabelText('1 hour 20 minutes')).toBeTruthy()

    // Daily habits (3.7 L hydration, 0 days nutrition, 33% supplements full-width)
    expect(screen.getByRole('heading', { name: 'Daily habits' })).toBeTruthy()
    expect(screen.getByText('Total water intake')).toBeTruthy()
    expect(screen.getByText('1 of 3 daily goals reached')).toBeTruthy()
    expect(screen.getByText('No meals logged yet')).toBeTruthy()
    expect(screen.getByText('Supplement consistency')).toBeTruthy()
    expect(screen.getByText('1 of 3 doses')).toBeTruthy()

    // Personal records
    expect(screen.getByRole('heading', { name: 'Personal records' })).toBeTruthy()
    expect(screen.getByText('New personal bests')).toBeTruthy()
    expect(screen.getByText('Front Squat')).toBeTruthy()
    expect(screen.getByText('60 kg (+5 kg)')).toBeTruthy()

    // Your week in review
    expect(screen.getByRole('heading', { name: 'Your week in review' })).toBeTruthy()
    expect(screen.getByText('Stronger than before.')).toBeTruthy()
    expect(screen.getByText('Next focus')).toBeTruthy()

    // Navigate to Last week -> Week of 7 Dec -> Previous disabled at join week
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(screen.getByText('Last week')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(screen.getByText('Week of 14 Dec')).toBeTruthy()
  })
})
