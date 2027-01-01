// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Move } from '../shared/model'
import { periodComparison, weeklyReport } from '../shared/reports'
import { feedback } from '../shared/feedback'
import WeeklyReport from '../features/WeeklyReport'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const lift = (name: string, kg: number, reps = 10, result: 'done' | 'skip' = 'done'): Move => ({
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

function sampleData(): Data {
  const p = { ...blank(), name: 'Maya', step: 11, water: 2000, calories: 2200 }
  return {
    profiles: [
      { ...p, id: 'p1', day: '2026-12-14', created_at: '2026-12-14T08:00:00Z', version: 1, user_id: 'u1' },
    ],
    goal_history: [
      { id: 'g1', day: '2026-12-14', created_at: '2026-12-14T08:00:00Z', version: 1, user_id: 'u1', water: 2000, calories: 2200 },
      { id: 'g2', day: '2026-12-28', created_at: '2026-12-28T08:00:00Z', version: 1, user_id: 'u1', water: 2500, calories: 2200 },
    ],
    plans: [],
    sessions: [
      {
        id: 's-prev',
        day: '2026-12-21',
        created_at: '2026-12-21T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper',
        items: [lift('Bench', 40, 10, 'done')],
        finished: '2026-12-21T09:30:00Z',
      },
      {
        id: 's-curr',
        day: '2026-12-28',
        created_at: '2026-12-28T09:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Upper',
        items: [lift('Bench', 45, 10, 'done')],
        finished: '2026-12-28T09:40:00Z',
      },
    ],
    recoveries: [],
    water: [
      { id: 'w1', day: '2026-12-28', created_at: '2026-12-28T10:00:00Z', version: 1, user_id: 'u1', ml: 2600 },
    ],
    nutrition: [
      { id: 'n1', day: '2026-12-28', created_at: '2026-12-28T12:00:00Z', version: 1, user_id: 'u1', name: 'Lunch', kcal: 1800, quantity: 1, unit: 'meal', category: '' },
    ],
    meals: [],
    supplements: [
      {
        id: 'sup1',
        day: '2026-12-14',
        created_at: '2026-12-14T08:00:00Z',
        version: 1,
        user_id: 'u1',
        name: 'Creatine',
        dose: '5g',
        history: [{ from: '2026-12-14', days: [0, 1, 2], times: ['08:00'] }],
        archived: false,
        remind: false,
      },
    ],
    intakes: [
      { id: 'in1', day: '2026-12-28', created_at: '2026-12-28T08:05:00Z', version: 1, user_id: 'u1', supplement_id: 'sup1', slot: '08:00' },
    ],
    weights: [],
    treadmill: [
      { id: 't1', day: '2026-12-29', created_at: '2026-12-29T18:00:00Z', version: 1, user_id: 'u1', minutes: 30, kcal: 240, distance: 4.5, speed: 9, incline: 1 },
    ],
  }
}

describe('weeklyReport and periodComparison', () => {
  it('computes adherence, volume, running, effective-dated goals, supplements, and PRs', () => {
    const data = sampleData()
    const today = '2026-12-30' // Wednesday
    const report = weeklyReport(data, today, today)

    expect(report.range).toEqual(['2026-12-28', '2026-12-29', '2026-12-30'])
    expect(report.trainingDays).toBe(3)
    expect(report.activeTrainingDays).toBe(1)
    expect(report.workoutAdherencePercent).toBe(33)
    expect(report.workoutsCompleted).toBe(1)
    expect(report.totalDurationSeconds).toBe(2400)
    expect(report.totalVolumeKg).toBe(1350)
    expect(report.runningMinutes).toBe(30)
    expect(report.runningDistanceKm).toBe(4.5)
    expect(report.waterGoalDays).toBe(1)
    expect(report.nutritionGoalDays).toBe(1)
    expect(report.supplementTaken).toBe(1)
    expect(report.supplementScheduled).toBe(3)
    expect(report.supplementAdherencePercent).toBe(33)
    expect(report.personalRecords).toHaveLength(1)
    expect(report.personalRecords[0].name).toBe('Bench')
  })

  it('compares current week against previous week and handles pre-join empty weeks', () => {
    const data = sampleData()
    const comp = periodComparison(data, '2026-12-30', '2026-12-23', '2026-12-30')
    expect(comp.hasPrevious).toBe(true)
    expect(comp.volumeDelta).toBe(150) // 1350 - 1200
    expect(comp.runningMinutesDelta).toBe(30)

    const noPrev = periodComparison(data, '2026-12-16', '2026-12-09', '2026-12-30')
    expect(noPrev.hasPrevious).toBe(false)
  })
})

describe('WeeklyReport UI & feedback patterns', () => {
  it('renders WeeklyReport and navigates to previous week', () => {
    const data = sampleData()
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
        <MemoryRouter>
          <WeeklyReport />
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('Weekly report')).toBeTruthy()
    expect(screen.getByText('Personal records')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(screen.getByText('Last week')).toBeTruthy()
  })

  it('dispatches distinct vibration patterns for record and start cues', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    const p = { ...blank(), vibrate: true, sound: false }
    vi.spyOn(Date, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(2000)

    feedback('start', p)
    expect(vibrate).toHaveBeenCalledWith(18)

    feedback('record', p)
    expect(vibrate).toHaveBeenCalledWith([20, 35, 32])
  })
})
