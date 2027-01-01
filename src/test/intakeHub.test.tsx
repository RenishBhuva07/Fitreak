// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Row } from '../shared/model'
import Intake from '../features/Intake'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function makeData(overrides: Partial<Data> = {}): Data {
  return {
    profiles: [blank() as unknown as Row<'profiles'>],
    goal_history: [],
    plans: [],
    sessions: [],
    recoveries: [],
    water: [],
    nutrition: [
      {
        id: 'n1',
        user_id: 'u1',
        day: '2027-01-01',
        created_at: '2027-01-01T07:10:00Z',
        version: 1,
        name: 'Chhole',
        quantity: 1,
        unit: 'Bowl',
        kcal: 200,
        category: 'Lunch',
      },
    ],
    meals: [],
    remembered_foods: [],
    supplements: [
      {
        id: 's1',
        user_id: 'u1',
        day: '2026-12-01',
        created_at: '2026-12-01T00:00:00Z',
        version: 1,
        name: 'Vitamin D3',
        dose: '2000 IU',
        archived: false,
        remind: true,
        history: [{ from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['08:00', '23:55'] }],
      },
    ],
    intakes: [],
    weights: [],
    treadmill: [],
    ...overrides,
  }
}

function renderIntake(data = makeData(), save = vi.fn().mockResolvedValue(true)) {
  const store: Store = {
    data,
    p: { ...blank(), water: 4000, calories: 1500, zone: 'UTC' },
    today: '2027-01-01',
    busy: false,
    failure: '',
    save,
    applyStarter: vi.fn().mockResolvedValue(true),
    notice: vi.fn(),
  }
  return {
    save,
    ...render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/intake']}>
          <Intake />
        </MemoryRouter>
      </Context.Provider>,
    ),
  }
}

describe('Intake hub', () => {
  it('renders Water, Nutrition, Supplements, and IntakeActivityFeed with direct actions', () => {
    renderIntake()

    expect(screen.getByText('Fuel. Hydrate. Recover.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open water tracker' }).getAttribute('href')).toBe(
      '/water',
    )
    expect(screen.getByRole('link', { name: 'Open nutrition tracker' }).getAttribute('href')).toBe(
      '/nutrition',
    )
    expect(screen.getByRole('link', { name: 'Open supplements' }).getAttribute('href')).toBe(
      '/supplements',
    )
    expect(screen.getByRole('link', { name: 'Add food' }).getAttribute('href')).toBe(
      '/nutrition/add?from=/intake',
    )
    expect(screen.getByText('Chhole')).toBeTruthy()
    expect(screen.getByText('200 kcal')).toBeTruthy()
  })

  it('logs +250 ml water directly without duplicate writes and rolls back on failure', async () => {
    const save = vi.fn().mockResolvedValue(false)
    renderIntake(makeData(), save)

    const waterBtn = screen.getByRole('button', { name: /250 ml/i })
    fireEvent.click(waterBtn)

    // Optimistic update shows 250 immediately
    expect(screen.getAllByText('250').length).toBeGreaterThan(0)

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith('water', { day: '2027-01-01', ml: 250 }, 'water')
    // Rolled back to 0 when save resolves false
    expect(screen.getAllByText('0').length).toBeGreaterThan(0)
  })

  it('supports direct supplement dose logging and upcoming-dose restriction', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderIntake(makeData(), save)

    const pendingTile = screen.getByRole('button', { name: /Vitamin D3 at 08:00, pending/i })
    const upcomingTile = screen.getByRole('button', {
      name: /Vitamin D3 at 23:55, upcoming/i,
    }) as HTMLButtonElement
    expect(upcomingTile.disabled).toBe(true)

    fireEvent.click(pendingTile)
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith(
      'intakes',
      { slot: '08:00', supplement_id: 's1' },
      'taken',
    )
  })
})
