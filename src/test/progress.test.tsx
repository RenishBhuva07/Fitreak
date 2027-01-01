// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Row } from '../shared/model'
import Progress from '../features/Progress'

beforeEach(() => {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function makeData(overrides: Partial<Data> = {}): Data {
  const base: Data = {
    profiles: [
      {
        ...(blank() as unknown as Row<'profiles'>),
        day: '2026-12-29',
        step: 11,
      },
    ],
    goal_history: [],
    plans: [],
    sessions: [
      {
        id: 's1',
        user_id: 'u1',
        day: '2026-12-31',
        created_at: '2026-12-31T10:00:00Z',
        version: 1,
        name: 'Push',
        finished: '2026-12-31T10:30:00Z',
        items: [{ name: 'Bench Press', sets: 3, reps: 10, kg: 60, seconds: 0, result: 'done' }],
      },
    ],
    recoveries: [],
    water: [],
    nutrition: [],
    meals: [],
    remembered_foods: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
    ...overrides,
  }
  return { ...base, ...overrides }
}

function renderProgress(data = makeData(), today = '2027-01-01') {
  const store: Store = {
    data,
    p: { ...blank(), step: 11 },
    today,
    busy: false,
    failure: '',
    save: vi.fn().mockResolvedValue(true),
    applyStarter: vi.fn().mockResolvedValue(true),
    notice: vi.fn(),
  }
  return render(
    <Context.Provider value={store}>
      <MemoryRouter initialEntries={['/progress']}>
        <Routes>
          <Route path="/progress" element={<Progress />} />
        </Routes>
      </MemoryRouter>
    </Context.Provider>,
  )
}

describe('Progress weekly activity strip and streak labels', () => {
  it('displays all seven calendar dates across month/year transitions with distinct activity states and singular/plural day labels', () => {
    renderProgress(makeData(), '2027-01-01')

    // Singular "1 day" for both current and longest streak
    expect(screen.getByText('1')).toBeTruthy()
    expect(screen.getByText('day')).toBeTruthy()
    expect(screen.getByText('Longest · 1 day')).toBeTruthy()

    // All 7 dates for week of 2027-01-01: Dec 28..31, Jan 01..03
    for (const d of ['28', '29', '30', '31', '01', '02', '03']) {
      expect(screen.getByText(d)).toBeTruthy()
    }

    // Accessible status labels for pre-join, missed, completed, today-incomplete, and upcoming
    expect(screen.getByRole('img', { name: 'Monday, December 28 — Before joining' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Wednesday, December 30 — Not completed' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Thursday, December 31 — Completed' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Friday, January 1 — Today, not completed' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Saturday, January 2 — Upcoming' })).toBeTruthy()
  })

  it('shows today completed marker and hides current-day marker when viewing Last week', () => {
    const data = makeData({
      sessions: [
        {
          id: 's1',
          user_id: 'u1',
          day: '2026-12-31',
          created_at: '2026-12-31T10:00:00Z',
          version: 1,
          name: 'Push',
          finished: '2026-12-31T10:30:00Z',
          items: [{ name: 'Bench', sets: 3, reps: 10, kg: 60, seconds: 0, result: 'done' }],
        },
        {
          id: 's2',
          user_id: 'u1',
          day: '2027-01-01',
          created_at: '2027-01-01T10:00:00Z',
          version: 1,
          name: 'Pull',
          finished: '2026-12-31T10:30:00Z',
          items: [{ name: 'Row', sets: 3, reps: 10, kg: 60, seconds: 0, result: 'done' }],
        },
      ],
    })
    const { container } = renderProgress(data, '2027-01-01')

    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getByText('days')).toBeTruthy()
    expect(screen.getByText('Longest · 2 days')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Friday, January 1 — Today, completed' })).toBeTruthy()
    expect(container.querySelectorAll('.calendar-today')).toHaveLength(1)

    fireEvent.click(screen.getByRole('tab', { name: 'Last week' }))
    expect(container.querySelectorAll('.calendar-today')).toHaveLength(0)
    expect(container.querySelectorAll('.calendar-today-incomplete')).toHaveLength(0)
  })
})
