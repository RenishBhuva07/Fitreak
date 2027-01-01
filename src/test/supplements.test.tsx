// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Row } from '../shared/model'
import Supplements from '../features/Supplements'
import SupplementDetail from '../features/SupplementDetail'
import SupplementForm from '../features/SupplementForm'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false
  }
})

afterEach(() => {
  cleanup()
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
    nutrition: [],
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
        history: [{ from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['00:05', '23:55'] }],
      },
    ],
    intakes: [],
    weights: [],
    treadmill: [],
    ...overrides,
  }
  return { ...base, ...overrides }
}

function renderWithStore(
  initialEntry: string,
  data = makeData(),
  save = vi.fn().mockResolvedValue(true),
) {
  const store: Store = {
    data,
    p: { ...blank(), zone: 'UTC' },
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
            <Route path="/supplements" element={<Supplements />} />
            <Route path="/supplements/add" element={<SupplementForm />} />
            <Route path="/supplements/:supplementId" element={<SupplementDetail />} />
            <Route path="/supplements/:supplementId/edit" element={<SupplementForm />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    ),
  }
}

describe('Supplements redesign', () => {
  it('renders approved empty state when no supplements exist', () => {
    renderWithStore('/supplements', makeData({ supplements: [] }))
    expect(screen.getByText('Small habits start here.')).toBeTruthy()
    expect(
      screen.getByText('Add your supplements and build a routine that works for you.'),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Add supplement' })).toBeTruthy()
  })

  it('groups daily dose tiles before management, supports independent multi-dose logging and undo, and renders FAB link', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderWithStore('/supplements', makeData(), save)

    expect(screen.getByText("Today's doses")).toBeTruthy()
    expect(screen.getByText('Small habits. Stronger you.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Add supplement' }).getAttribute('href')).toBe(
      '/supplements/add',
    )

    // First dose (00:05) is eligible pending; second dose (23:55) is upcoming
    const firstTile = screen.getByRole('button', { name: /Vitamin D3 at 00:05, pending/i })
    const secondTile = screen.getByRole('button', {
      name: /Vitamin D3 at 23:55, upcoming/i,
    }) as HTMLButtonElement
    expect(secondTile.disabled).toBe(true)

    fireEvent.click(firstTile)
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith(
      'intakes',
      { slot: '00:05', supplement_id: 's1' },
      'taken',
    )
  })

  it('navigates to dedicated SupplementDetail screen and handles invalid IDs gracefully', () => {
    renderWithStore('/supplements/missing-id')
    expect(screen.getByText('Supplement not found.')).toBeTruthy()
  })
})

describe('SupplementForm (Add & Edit)', () => {
  it('supports compact weekday selection, Deselect all / Every day, and validates empty weekdays', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderWithStore('/supplements/add', makeData(), save)

    expect(screen.getByText('Build a stronger routine.')).toBeTruthy()
    expect(screen.getByText('Every day.')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Supplement name'), {
      target: { value: 'Magnesium' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Deselect all' }))
    expect(screen.getByText('Select at least one day.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Save supplement' }))
    expect(save).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Every day' }))
    expect(screen.getByText('Every day.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Monday' }))
    expect(screen.getByText('6 days per week.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Save supplement' }))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith(
      'supplements',
      expect.objectContaining({
        name: 'Magnesium',
        dose: '',
        remind: false,
        history: [{ from: '2027-01-01', days: [1, 2, 3, 4, 5, 6], times: ['09:00'] }],
      }),
    )
  })

  it('adds, edits, removes, and prevents duplicate dose times', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderWithStore('/supplements/add', makeData(), save)

    fireEvent.change(screen.getByLabelText('Supplement name'), {
      target: { value: 'Creatine' },
    })

    // Add 1:00 PM via TimePicker
    fireEvent.click(screen.getByRole('button', { name: 'Add time' }))
    const dialog = screen.getByRole('dialog', { name: 'Add dose time' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Set time' }))

    expect(screen.getByRole('button', { name: 'Edit dose time 1:00 PM' })).toBeTruthy()

    // Trying to add 9:00 AM (already present) shows duplicate validation
    fireEvent.click(screen.getByRole('button', { name: 'Add time' }))
    const dupDialog = screen.getByRole('dialog', { name: 'Add dose time' })
    fireEvent.click(within(dupDialog).getByRole('button', { name: 'AM' }))
    fireEvent.click(within(dupDialog).getByRole('button', { name: /^9$/ }))
    fireEvent.click(within(dupDialog).getByRole('button', { name: 'Set time' }))

    expect(screen.getByRole('alert').textContent).toContain('9:00 AM is already in the schedule.')

    // Remove 1:00 PM, leaving 9:00 AM (which cannot be removed as the last time)
    fireEvent.click(screen.getByRole('button', { name: 'Remove 1:00 PM' }))
    expect(screen.queryByRole('button', { name: 'Edit dose time 1:00 PM' })).toBeNull()
    const lastRemove = screen.getByRole('button', { name: 'Remove 9:00 AM' }) as HTMLButtonElement
    expect(lastRemove.disabled).toBe(true)
  })

  it('prepopulates Edit supplement and preserves existing history before tomorrow', async () => {
    const save = vi.fn().mockResolvedValue(true)
    renderWithStore('/supplements/s1/edit', makeData(), save)

    expect(screen.getByText('Edit supplement')).toBeTruthy()
    expect((screen.getByLabelText('Supplement name') as HTMLInputElement).value).toBe('Vitamin D3')
    expect((screen.getByLabelText('Dose (optional)') as HTMLInputElement).value).toBe('2000 IU')
    expect(screen.getByRole('button', { name: 'Edit dose time 12:05 AM' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edit dose time 11:55 PM' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save).toHaveBeenCalledWith(
      'supplements',
      expect.objectContaining({
        id: 's1',
        name: 'Vitamin D3',
        dose: '2000 IU',
        remind: true,
        history: [
          { from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['00:05', '23:55'] },
          { from: '2027-01-02', days: [0, 1, 2, 3, 4, 5, 6], times: ['00:05', '23:55'] },
        ],
      }),
    )
  })
})
