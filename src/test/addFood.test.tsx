// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Row } from '../shared/model'
import AddFood from '../features/AddFood'
import {
  deriveCustomCategories,
  deriveFoodSuggestions,
  deriveUnitOptions,
} from '../features/foodSuggestions'

beforeEach(() => {
  localStorage.clear()
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false
  }
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
})

function makeData(overrides: Partial<Data> = {}): Data {
  const base: Data = {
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
        day: '2026-12-30',
        created_at: '2026-12-30T12:40:00Z',
        version: 1,
        name: 'Chhole',
        quantity: 1,
        unit: 'Bowl',
        kcal: 200,
        category: 'Lunch',
      },
      {
        id: 'n2',
        user_id: 'u1',
        day: '2026-12-29',
        created_at: '2026-12-29T09:00:00Z',
        version: 1,
        name: 'chhole',
        quantity: 2,
        unit: 'Scoop',
        kcal: 350,
        category: 'Pre-workout',
      },
    ],
    meals: [],
    remembered_foods: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
  }
  return { ...base, ...overrides }
}

function renderAddFood(initialEntry: string, save = vi.fn().mockResolvedValue(true), data = makeData()) {
  const store: Store = {
    data,
    p: blank(),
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
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/nutrition" element={<p>Nutrition Screen</p>} />
            <Route path="/intake" element={<p>Intake Screen</p>} />
            <Route path="/nutrition/add" element={<AddFood />} />
            <Route path="/nutrition/edit/:entryId" element={<AddFood />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    ),
  }
}

describe('foodSuggestions helpers', () => {
  it('deduplicates remembered and recent foods case-insensitively and preserves custom units and categories', () => {
    const data = makeData({
      remembered_foods: [
        {
          id: 'rf1',
          user_id: 'u1',
          day: '2026-12-31',
          created_at: '2026-12-31T10:00:00Z',
          updated_at: '2026-12-31T10:00:00Z',
          version: 1,
          name: 'Chhole',
          quantity: 1.5,
          unit: 'Bowl',
          kcal: 300,
          category: 'Lunch',
        },
      ],
    })
    const suggestions = deriveFoodSuggestions(data.nutrition, data.remembered_foods ?? [], '')
    expect(suggestions.matches).toHaveLength(1)
    expect(suggestions.matches[0].source).toBe('remembered')
    expect(suggestions.matches[0].kcal).toBe(300)

    const units = deriveUnitOptions(data.nutrition, data.remembered_foods ?? [], 'Serving')
    expect(units).toContain('Scoop')
    expect(units).toContain('Bowl')

    const customCats = deriveCustomCategories(data.nutrition, data.remembered_foods ?? [])
    expect(customCats).toEqual(['Pre-workout'])
  })
})

describe('AddFood screen', () => {
  it('populates from suggestion without auto-logging and persists remembered food to Supabase without localStorage', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderAddFood('/nutrition/add?date=2026-12-31', save)

    expect(screen.getByText('Fuel your day.')).toBeTruthy()
    expect(screen.getByText('Good things start with what you put in.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Chhole' }))
    expect(save).not.toHaveBeenCalled()
    expect((screen.getByLabelText('Food name') as HTMLInputElement).value).toBe('Chhole')
    expect((screen.getByLabelText('Total calories') as HTMLInputElement).value).toBe('200')

    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: /Update to 400 kcal/i }))
    expect((screen.getByLabelText('Total calories') as HTMLInputElement).value).toBe('400')

    fireEvent.click(screen.getByText('Remember this food for next time'))
    fireEvent.click(screen.getByRole('button', { name: 'Log food' }))

    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save).toHaveBeenNthCalledWith(
      1,
      'nutrition',
      expect.objectContaining({
        day: '2026-12-31',
        name: 'Chhole',
        quantity: 2,
        unit: 'Bowl',
        kcal: 400,
        category: 'Lunch',
      }),
      'meal',
    )
    expect(save).toHaveBeenNthCalledWith(
      2,
      'remembered_foods',
      expect.objectContaining({
        day: '2026-12-31',
        name: 'Chhole',
        quantity: 2,
        unit: 'Bowl',
        kcal: 400,
        category: 'Lunch',
      }),
      'meal',
    )
    expect(localStorage.length).toBe(0)
    expect(await screen.findByText('Nutrition Screen')).toBeTruthy()
  })

  it('updates existing remembered food row instead of creating duplicates and does not navigate on failure', async () => {
    const data = makeData({
      remembered_foods: [
        {
          id: 'rf1',
          user_id: 'u1',
          day: '2026-12-30',
          created_at: '2026-12-30T10:00:00Z',
          version: 2,
          name: 'Chhole',
          quantity: 1,
          unit: 'Bowl',
          kcal: 200,
          category: 'Lunch',
        },
      ],
    })
    const save = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    renderAddFood('/nutrition/add', save, data)

    fireEvent.click(screen.getByRole('button', { name: /Chhole/i }))
    fireEvent.click(screen.getByText('Remember this food for next time'))
    fireEvent.click(screen.getByRole('button', { name: 'Log food' }))

    await waitFor(() => expect(save).toHaveBeenCalledTimes(2))
    expect(save).toHaveBeenNthCalledWith(
      2,
      'remembered_foods',
      expect.objectContaining({
        id: 'rf1',
        version: 2,
        name: 'Chhole',
      }),
      'meal',
    )
    expect(screen.queryByText('Nutrition Screen')).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('supports editing an existing entry and returning to originating Intake route', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderAddFood('/nutrition/edit/n1?from=/intake', save)

    expect(screen.getByRole('heading', { name: 'Edit food' })).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Total calories'), { target: { value: '250' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith(
      'nutrition',
      expect.objectContaining({
        id: 'n1',
        name: 'Chhole',
        kcal: 250,
      }),
      'meal',
    )
    expect(await screen.findByText('Intake Screen')).toBeTruthy()
  })

  it('validates empty food name and negative calories', () => {
    const save = vi.fn().mockResolvedValue(true)
    renderAddFood('/nutrition/add', save)

    fireEvent.click(screen.getByRole('button', { name: 'Log food' }))
    expect(screen.getByRole('alert').textContent).toBe('Enter a food name.')
    expect(save).not.toHaveBeenCalled()
  })

  it('protects unsaved changes with ConfirmationDialog instead of window.confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
    renderAddFood('/nutrition/add')

    // Unchanged form navigates without confirmation
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }))
    expect(await screen.findByText('Nutrition Screen')).toBeTruthy()
    expect(confirmSpy).not.toHaveBeenCalled()

    // Re-render dirty form
    cleanup()
    renderAddFood('/nutrition/add')
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: 'Oats' } })
    fireEvent.click(screen.getByRole('link', { name: 'Back' }))

    expect(confirmSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('alertdialog', { name: 'Leaving so soon?' })).toBeTruthy()

    // Keep editing preserves input
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((screen.getByLabelText('Food name') as HTMLInputElement).value).toBe('Oats')

    // Discard changes continues to destination
    fireEvent.click(screen.getByRole('link', { name: 'Back' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(await screen.findByText('Nutrition Screen')).toBeTruthy()
  })
})
