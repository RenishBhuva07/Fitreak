// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Context, type Store } from '../app/context'
import ExerciseDetail from '../features/ExerciseDetail'
import Session from '../features/Session'
import { blank, type Data, type Move, type Row } from '../shared/model'
import { Disclosure, Select } from '../shared/ui'

beforeEach(() => {
  class MockIntersectionObserver {
    observe = vi.fn()
    disconnect = vi.fn()
    unobserve = vi.fn()
  }
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  sessionStorage.clear()
})

function makeStore(sessions: Row<'sessions'>[], save = vi.fn().mockResolvedValue(true)): Store {
  const p = { ...blank(), name: 'Maya', step: 11, water: 2000, calories: 2200 }
  const data: Data = {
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
  return {
    data,
    p: data.profiles[0],
    today: '2026-12-30',
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save,
    notice: vi.fn(),
  }
}

const move = (name: string): Move => ({
  name,
  kind: 'strength',
  sets: 3,
  reps: null,
  kg: null,
  seconds: null,
  series: [
    { reps: 10, kg: 40 },
    { reps: 10, kg: 40 },
    { reps: 10, kg: 40 },
  ],
})

describe('Batch 12.5: Disclosure, Select, Session navigation, ExerciseDetail', () => {
  it('Disclosure toggles aria-expanded, inert state, and preserves inner form state', async () => {
    const user = userEvent.setup()
    render(
      <Disclosure title="Workout queue">
        <input aria-label="Note" defaultValue="keep-me" />
      </Disclosure>,
    )

    const trigger = screen.getByRole('button', { name: 'Workout queue' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    const region = document.getElementById(trigger.getAttribute('aria-controls')!)!
    expect(region.getAttribute('aria-hidden')).toBe('true')

    await user.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(region.getAttribute('aria-hidden')).toBe('false')
    const input = screen.getByLabelText('Note') as HTMLInputElement
    await user.type(input, '-updated')

    await user.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    await user.click(trigger)
    expect((screen.getByLabelText('Note') as HTMLInputElement).value).toBe('keep-me-updated')
  })

  it('Select renders mobile bottom sheet for searchable lists on narrow viewports', async () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 })
    fireEvent(window, new Event('resize'))
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <Select
        label="Exercise"
        value="Front Squat"
        onChange={onChange}
        searchable
        options={[
          { value: 'Front Squat', label: 'Front Squat', description: 'Legs' },
          { value: 'Push-up', label: 'Push-up', description: 'Chest' },
        ]}
      />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Exercise' }))
    const dialog = screen.getByRole('dialog', { name: 'Exercise' })
    expect(dialog).toBeTruthy()
    await user.type(screen.getByLabelText('Filter Exercise'), 'zzz')
    expect(screen.getByText('No matching options')).toBeTruthy()
    await user.clear(screen.getByLabelText('Filter Exercise'))
    await user.click(screen.getByRole('option', { name: /Push-up/i }))
    expect(onChange).toHaveBeenCalledWith('Push-up')
  })

  it('Session navigates exercises with buttons and keyboard without implicit completion or skipping', async () => {
    const active: Row<'sessions'> = {
      id: 's1',
      day: '2026-12-30',
      created_at: new Date().toISOString(),
      version: 1,
      user_id: 'u1',
      name: 'Upper',
      items: [move('Front Squat'), move('Push-up'), move('Plank')],
      finished: null,
    }
    const save = vi.fn().mockResolvedValue(true)
    const store = makeStore([active], save)

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/workout/session']}>
          <Routes>
            <Route path="/workout/session" element={<Session />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText('Exercise 1 of 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next exercise' }))
    await waitFor(() => expect(screen.getByText('Exercise 2 of 3')).toBeTruthy())
    expect(save).not.toHaveBeenCalled()

    const region = screen.getByRole('region', { name: 'Active exercise' })
    fireEvent.keyDown(region, { key: 'ArrowRight' })
    await waitFor(() => expect(screen.getByText('Exercise 3 of 3')).toBeTruthy())
    fireEvent.keyDown(region, { key: 'ArrowLeft' })
    await waitFor(() => expect(screen.getByText('Exercise 2 of 3')).toBeTruthy())
    expect(save).not.toHaveBeenCalled()
  })

  it('ExerciseDetail renders structured 01-03 steps, muscles, mistakes, safety, and handles invalid IDs', () => {
    const store = makeStore([])
    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/exercises/front-squat']}>
          <Routes>
            <Route path="/exercises/:exerciseId" element={<ExerciseDetail />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Front Squat' })).toBeTruthy()
    expect(screen.getByText('01 — Starting position')).toBeTruthy()
    expect(screen.getByText('02 — Execution')).toBeTruthy()
    expect(screen.getByText('03 — Breathing')).toBeTruthy()
    expect(screen.getByText('Primary muscles')).toBeTruthy()
    expect(screen.getByText('Secondary muscles')).toBeTruthy()
    expect(screen.getByText('Common mistakes')).toBeTruthy()
    expect(screen.getByText('Safety guidance')).toBeTruthy()
    expect(screen.getByText(/Fitreak Original/)).toBeTruthy()

    cleanup()
    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/exercises/unknown-id']}>
          <Routes>
            <Route path="/exercises/:exerciseId" element={<ExerciseDetail />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )
    expect(screen.getByText('Exercise not found')).toBeTruthy()
  })
})
