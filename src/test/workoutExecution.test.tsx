// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Context, type Store } from '../app/context'
import Session from '../features/Session'
import { blank, type Data, type Move, type Row } from '../shared/model'
import {
  elapsedSeconds,
  exerciseHistory,
  formatDuration,
  liftingExercises,
  liftingSeries,
  sessionSummaryStats,
} from '../shared/progression'
import { feedback, stopFeedback, unlock } from '../shared/feedback'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
  class MockIntersectionObserver {
    observe = vi.fn()
    disconnect = vi.fn()
    unobserve = vi.fn()
  }
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function makeData(sessions: Row<'sessions'>[]): Data {
  const p = { ...blank(), name: 'Maya', step: 11, water: 2000, calories: 2200 }
  return {
    profiles: [
      { ...p, id: 'p1', day: '2026-12-01', created_at: '2026-12-01T08:00:00Z', version: 1, user_id: 'u1' },
    ],
    goal_history: [],
    plans: [],
    sessions,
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

const strengthMove = (name: string, kg: number | null, reps = 10, result?: 'done' | 'skip'): Move => ({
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
})

const bodyweightMove = (name: string, reps = 12, result?: 'done' | 'skip'): Move => ({
  name,
  kind: 'bodyweight',
  sets: 3,
  reps: null,
  kg: null,
  seconds: null,
  series: [
    { reps, kg: null },
    { reps, kg: null },
    { reps, kg: null },
  ],
  result,
})

const runMove = (seconds = 900, result?: 'done' | 'skip'): Move => ({
  name: 'Treadmill Run',
  kind: 'run',
  sets: 1,
  reps: null,
  kg: null,
  seconds,
  result,
})

describe('progression and workout duration calculations', () => {
  it('computes elapsed duration across refreshes and midnight transitions without a rest timer', () => {
    const started = '2026-12-30T23:50:00Z'
    const afterMidnight = Date.parse('2026-12-31T00:05:30Z')
    expect(elapsedSeconds(started, null, afterMidnight)).toBe(930)
    expect(formatDuration(930)).toBe('15:30')
    expect(formatDuration(3665)).toBe('1:01:05')
  })

  it('ignores skipped exercises and incompatible configurations in exercise history', () => {
    const sessions: Row<'sessions'>[] = [
      {
        id: 's-old',
        day: '2026-12-20',
        created_at: '2026-12-20T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper A',
        items: [strengthMove('Incline Dumbbell Press', 20, 10, 'done')],
        finished: '2026-12-20T09:40:00Z',
      },
      {
        id: 's-skipped',
        day: '2026-12-25',
        created_at: '2026-12-25T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper A',
        items: [
          strengthMove('Incline Dumbbell Press', 30, 10, 'skip'),
          bodyweightMove('Incline Dumbbell Press', 15, 'done'),
        ],
        finished: '2026-12-25T09:30:00Z',
      },
    ]

    const current = strengthMove('Incline Dumbbell Press', 22.5, 10)
    const hist = exerciseHistory(current, sessions)
    expect(hist.previous?.sessionId).toBe('s-old')
    expect(hist.previous?.metrics.maxKg).toBe(20)
    expect(hist.personalBest?.metrics.maxKg).toBe(20)
    expect(hist.kgDelta).toBe(2.5)
    expect(hist.recent).toHaveLength(1)
  })

  it('calculates personal records, training volume, and lifting series accurately', () => {
    const s1: Row<'sessions'> = {
      id: 's1',
      day: '2026-12-20',
      created_at: '2026-12-20T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Upper A',
      items: [strengthMove('Bench', 40, 10, 'done'), bodyweightMove('Pull-Up', 8, 'done')],
      finished: '2026-12-20T09:30:00Z',
    }
    const s2: Row<'sessions'> = {
      id: 's2',
      day: '2026-12-27',
      created_at: '2026-12-27T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Upper A',
      items: [
        strengthMove('Bench', 45, 10, 'done'),
        bodyweightMove('Pull-Up', 8, 'skip'),
        runMove(1200, 'done'),
      ],
      finished: '2026-12-27T09:45:00Z',
    }

    const stats = sessionSummaryStats(s2, [s2, s1])
    expect(stats.completed).toBe(2)
    expect(stats.skipped).toBe(1)
    expect(stats.completionPercent).toBe(67)
    expect(stats.durationSeconds).toBe(2700)
    expect(stats.totalSets).toBe(3)
    expect(stats.totalReps).toBe(30)
    expect(stats.totalVolume).toBe(1350) // 3 * 10 * 45
    expect(stats.achievements).toEqual([
      { name: 'Bench', badge: 'New best', detail: '45 kg (+5 kg)' },
    ])
    expect(liftingExercises([s2, s1])).toEqual(['Bench'])
    expect(liftingSeries('Bench', [s2, s1])).toEqual([
      ['2026-12-20', 40],
      ['2026-12-27', 45],
    ])
  })
})

describe('Session UI, queue, single heading, and duplicate completion prevention', () => {
  it('renders live elapsed timer, upcoming queue, progression, single h1, and prevents duplicate completion', async () => {
    const active: Row<'sessions'> = {
      id: 'active-1',
      day: '2026-12-30',
      created_at: new Date(Date.now() - 125_000).toISOString(),
      version: 1,
      user_id: 'u1',
      name: 'Push Day',
      items: [
        strengthMove('Incline Dumbbell Press', 20, 10, 'done'),
        strengthMove('Machine Chest Fly', 35, 12),
        runMove(900),
      ],
      finished: null,
    }
    const prior: Row<'sessions'> = {
      id: 'prior-1',
      day: '2026-12-23',
      created_at: '2026-12-23T09:00:00Z',
      version: 1,
      user_id: 'u1',
      name: 'Push Day',
      items: [strengthMove('Machine Chest Fly', 30, 12, 'done')],
      finished: '2026-12-23T09:40:00Z',
    }
    const data = makeData([active, prior])
    const save = vi.fn().mockResolvedValue(true)
    const store: Store = {
      data,
      p: data.profiles[0],
      today: '2026-12-30',
      busy: false,
      applyStarter: vi.fn().mockResolvedValue(true),
      save,
      notice: vi.fn(),
    }

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/workout/session']}>
          <Routes>
            <Route path="/workout/session" element={<Session />} />
            <Route path="/workout/summary" element={<Session />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByLabelText('Elapsed workout duration')).toBeTruthy()
    expect(screen.getByText(/Up next: Treadmill Run/)).toBeTruthy()
    expect(screen.getByText(/Workout queue \(2 of 3\)/)).toBeTruthy()
    expect(screen.getByText(/35 kg \(\+5 kg\)/)).toBeTruthy()
    expect(screen.queryByText(/rest timer/i)).toBeNull()

    // Edit working weight and verify 'weight' cue is dispatched
    fireEvent.click(screen.getByRole('button', { name: 'Edit this exercise' }))
    const set1Input = screen.getByLabelText('Set 1 weight (kg)')
    fireEvent.change(set1Input, { target: { value: '37.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save exercise' }))

    await waitFor(() => expect(save).toHaveBeenCalled())
    expect(save.mock.calls[0][2]).toBe('weight')
  })

  it('prevents re-finalizing an already finished session on summary', () => {
    const finished: Row<'sessions'> = {
      id: 'done-1',
      day: '2026-12-30',
      created_at: '2026-12-30T09:00:00Z',
      version: 2,
      user_id: 'u1',
      name: 'Push Day',
      items: [strengthMove('Machine Chest Fly', 35, 12, 'done')],
      finished: '2026-12-30T09:20:00Z',
    }
    const data = makeData([finished])
    const save = vi.fn().mockResolvedValue(true)
    const store: Store = {
      data,
      p: data.profiles[0],
      today: '2026-12-30',
      busy: false,
      applyStarter: vi.fn().mockResolvedValue(true),
      save,
      notice: vi.fn(),
    }

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/workout/summary?id=done-1']}>
          <Routes>
            <Route path="/workout/summary" element={<Session />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('Workout summary')).toBeTruthy()
    expect(screen.getByText('20:00')).toBeTruthy()
    expect(screen.getByText(/1260 kg/)).toBeTruthy()
    expect(screen.getByText('Session complete')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to Today' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Workout history/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Delete session/ })).toBeTruthy()

    // Exercise breakdown is collapsed by default and expands on click to show per-set details
    const toggleBtn = screen.getByRole('button', { name: /Machine Chest Fly/ })
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggleBtn)
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('columnheader', { name: 'Set' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Reps' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Weight' })).toBeTruthy()
    expect(screen.getByText('01')).toBeTruthy()
    expect(screen.getAllByText('35 kg')).toHaveLength(3)
  })

  it('renders partial completion, skipped exercises, cardio duration, and missing session state cleanly', () => {
    const partial: Row<'sessions'> = {
      id: 'partial-1',
      day: '2026-12-30',
      created_at: '2026-12-30T09:00:00Z',
      version: 2,
      user_id: 'u1',
      name: 'Hybrid Day',
      items: [
        {
          name: 'Pull-up',
          sets: 2,
          reps: 8,
          kg: 0,
          seconds: 0,
          kind: 'bodyweight',
          series: [
            { reps: 8, kg: null },
            { reps: 6, kg: null },
          ],
          result: 'done',
        },
        {
          name: 'Treadmill Run',
          sets: 1,
          reps: 0,
          kg: 0,
          seconds: 900,
          kind: 'run',
          result: 'skip',
        },
      ],
      finished: '2026-12-30T09:30:00Z',
    }
    const data = makeData([partial])
    const store: Store = {
      data,
      p: data.profiles[0],
      today: '2026-12-30',
      busy: false,
      applyStarter: vi.fn().mockResolvedValue(true),
      save: vi.fn().mockResolvedValue(true),
      notice: vi.fn(),
    }

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/workout/summary?id=partial-1']}>
          <Routes>
            <Route path="/workout/summary" element={<Session />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('Partial session')).toBeTruthy()
    expect(screen.getByText('1/2')).toBeTruthy()
    expect(screen.getByText('1 skipped')).toBeTruthy()
    expect(screen.getByText('50%')).toBeTruthy()

    const runBtn = screen.getByRole('button', { name: /Treadmill Run/ })
    fireEvent.click(runBtn)
    expect(screen.getByText('Marked as skipped during this session.')).toBeTruthy()
    expect(screen.getByText('15:00')).toBeTruthy()
    expect(screen.queryByText(/Speed/i)).toBeNull()
    expect(screen.queryByText(/Incline/i)).toBeNull()
  })
})

describe('feedback cleanup isolation and weight cue', () => {
  it('isolates stopFeedback cleanup calls when osc.stop throws', () => {
    const close = vi.fn().mockResolvedValue(undefined)
    const vibrate = vi.fn()
    const oscMock = {
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn().mockReturnThis(),
      start: vi.fn(),
      stop: vi.fn().mockImplementation(() => {
        throw new Error('InvalidStateError')
      }),
    }
    const gainMock = {
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn().mockReturnThis(),
    }
    class MockAudioContext {
      state = 'running'
      currentTime = 0
      destination = {}
      resume = vi.fn().mockResolvedValue(undefined)
      close = close
      createOscillator = () => oscMock
      createGain = () => gainMock
    }
    vi.stubGlobal('AudioContext', MockAudioContext)
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })

    unlock()
    const profile = { ...blank(), sound: true, vibrate: true }
    feedback('weight', profile)
    expect(() => stopFeedback()).not.toThrow()
    expect(close).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledWith(0)
  })
})
