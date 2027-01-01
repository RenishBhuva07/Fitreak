// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data } from '../shared/model'
import { Chart } from '../shared/Chart'
import { ComparisonUnavailable, EmptyChart, EmptyMetric, EmptyState } from '../shared/EmptyState'
import Treadmill from '../features/Treadmill'
import Progress from '../features/Progress'
import WeeklyReport from '../features/WeeklyReport'
import Library from '../features/Library'
import Supplements from '../features/Supplements'
import Nutrition from '../features/Nutrition'
import Weight from '../features/Weight'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function makeData(overrides: Partial<Data> = {}): Data {
  const p = { ...blank(), name: 'Maya', step: 11, water: 2000, calories: 2200, baseline: 65 }
  return {
    profiles: [
      {
        ...p,
        id: 'p1',
        day: '2026-12-28',
        created_at: '2026-12-28T08:00:00Z',
        version: 1,
        user_id: 'u1',
      },
    ],
    goal_history: [
      {
        id: 'g1',
        day: '2026-12-28',
        created_at: '2026-12-28T08:00:00Z',
        version: 1,
        user_id: 'u1',
        water: 2000,
        calories: 2200,
      },
    ],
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
    ...overrides,
  }
}

function makeStore(data: Data, today = '2026-12-30'): Store {
  return {
    data,
    p: data.profiles[0],
    today,
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(true),
    notice: vi.fn(),
  }
}

describe('Shared empty-state components', () => {
  it('renders EmptyChart statically without sliders or tooltips', () => {
    render(
      <EmptyChart
        title="Duration"
        unit="min"
        labels={['M', 'T', 'W', 'T', 'F', 'S', 'S']}
      />,
    )
    expect(screen.getByText('Duration')).toBeTruthy()
    expect(screen.getByText('—')).toBeTruthy()
    expect(screen.getByText('min')).toBeTruthy()
    expect(screen.getByText('No recorded data')).toBeTruthy()
    expect(screen.getAllByText('M')).toHaveLength(1)
    expect(screen.queryByRole('slider')).toBeNull()
  })

  it('transitions Chart from empty to single point to multi-point with keyboard scrubbing', () => {
    const { rerender } = render(<Chart title="Weight" unit="kg" line points={[]} />)
    expect(screen.getByText('No recorded data')).toBeTruthy()
    expect(screen.queryByRole('slider')).toBeNull()

    rerender(<Chart title="Weight" unit="kg" line points={[['2026-12-30', 65]]} />)
    expect(screen.queryByText('No recorded data')).toBeNull()
    expect(screen.getAllByText('65 kg').length).toBeGreaterThan(0)
    const singleSlider = screen.getByRole('slider', { name: 'Weight data points' })
    expect(singleSlider.getAttribute('aria-valuemax')).toBe('0')

    rerender(
      <Chart
        title="Weight"
        unit="kg"
        line
        points={[
          ['2026-12-29', 65.4],
          ['2026-12-30', 65],
        ]}
      />,
    )
    const slider = screen.getByRole('slider', { name: 'Weight data points' })
    expect(slider.getAttribute('aria-valuenow')).toBe('1')
    expect(screen.getByText('Latest measurement · Dec 29–30, 2026')).toBeTruthy()

    fireEvent.keyDown(slider, { key: 'ArrowLeft' })
    expect(slider.getAttribute('aria-valuenow')).toBe('0')
    expect(screen.getByText('65.4 kg')).toBeTruthy()

    fireEvent.keyDown(slider, { key: 'End' })
    expect(slider.getAttribute('aria-valuenow')).toBe('1')
  })

  it('renders EmptyState standard and compact variants, EmptyMetric, and ComparisonUnavailable', () => {
    const { container } = render(
      <>
        <EmptyState title="Nothing here" description="Add an item." />
        <EmptyState variant="compact" title="Compact empty" description="Nested item." />
        <EmptyMetric unit="%" label="Adherence" />
        <ComparisonUnavailable />
      </>,
    )
    expect(screen.getByText('Nothing here')).toBeTruthy()
    expect(screen.getByText('Compact empty')).toBeTruthy()
    expect(container.querySelector('.empty-state-compact')).toBeTruthy()
    expect(screen.getByLabelText('Adherence: unavailable')).toBeTruthy()
    expect(screen.getByText('Comparison unavailable')).toBeTruthy()
  })
})

describe('Treadmill and Weight empty and valid zero states', () => {
  it('renders EmptyChart cards without duplicate footers when treadmill data is empty', () => {
    const store = makeStore(makeData())
    const { container } = render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Treadmill />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getAllByText('No recorded data')).toHaveLength(3)
    expect(container.querySelectorAll('.empty-chart-footer')).toHaveLength(0)
    expect(screen.queryByRole('slider')).toBeNull()
  })

  it('renders only EmptyChart on Weight when no measurements exist', () => {
    const store = makeStore(makeData())
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Weight />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('No weight entries recorded')).toBeTruthy()
    expect(screen.queryByText('No weight measurements yet')).toBeNull()
    expect(screen.queryByRole('slider')).toBeNull()
  })

  it('renders populated chart when a valid 0 kcal treadmill session is logged', () => {
    const store = makeStore(
      makeData({
        treadmill: [
          {
            id: 't1',
            day: '2026-12-30',
            created_at: '2026-12-30T10:00:00Z',
            version: 1,
            user_id: 'u1',
            minutes: 20,
            kcal: 0,
            distance: null,
          },
        ],
      }),
    )
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Treadmill />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.queryByText('No recorded data')).toBeNull()
    expect(screen.getAllByText('0 kcal').length).toBeGreaterThan(0)
  })
})

describe('Progress and WeeklyReport data-state accuracy', () => {
  it('shows ComparisonUnavailable and EmptyChart on Progress when joined this week and handles filter tabs', () => {
    const store = makeStore(
      makeData({
        supplements: [
          {
            id: 'sup1',
            day: '2026-12-28',
            created_at: '2026-12-28T08:00:00Z',
            version: 1,
            user_id: 'u1',
            name: 'Creatine',
            dose: '5g',
            history: [{ from: '2026-12-28', days: [0, 1, 2], times: ['08:00'] }],
            archived: false,
            remind: false,
          },
        ],
      }),
    )
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Progress />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('Comparison unavailable')).toBeTruthy()
    expect(screen.getByText('No lifting data yet')).toBeTruthy()
    // Scheduled supplement with 0 taken is a genuine 0%, not missing data
    expect(screen.getAllByText('0 %').length).toBeGreaterThan(0)

    // Switch to Last week (pre-join -> no eligible days)
    fireEvent.click(screen.getByRole('tab', { name: 'Last week' }))
    expect(screen.getByText('No eligible training days in this period.')).toBeTruthy()
  })

  it('distinguishes unscheduled supplements from 0% adherence in WeeklyReport', () => {
    const store = makeStore(makeData())
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <WeeklyReport />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('No scheduled doses')).toBeTruthy()
    expect(screen.getByLabelText('Supplements: unavailable')).toBeTruthy()
    expect(screen.getByLabelText('Nutrition: unavailable')).toBeTruthy()
    expect(screen.getByText('No personal records this week')).toBeTruthy()
    expect(screen.getByText('No completed activities logged')).toBeTruthy()
  })
})

describe('Contextual empty states across Nutrition, Supplements, and Library', () => {
  it('renders empty states for Nutrition and Supplements', () => {
    const store = makeStore(makeData())
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Nutrition />
          <Supplements />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('No foods logged for this date')).toBeTruthy()
    expect(screen.getByText('No saved meals yet')).toBeTruthy()
    expect(screen.getByText('No supplements scheduled')).toBeTruthy()
  })

  it('renders Library search empty state and clears filters on click', () => {
    const store = makeStore(makeData())
    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Library />
        </MemoryRouter>
      </Context.Provider>,
    )

    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: 'zzzznonexistent' } })
    expect(screen.getByText('No matching exercises')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.queryByText('No matching exercises')).toBeNull()
  })
})
