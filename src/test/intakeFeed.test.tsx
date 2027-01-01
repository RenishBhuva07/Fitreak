// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { blank, type Data, type Row } from '../shared/model'
import { buildIntakeFeed, formatIntakeTime } from '../shared/intakeFeed'
import { IntakeActivityFeed } from '../shared/IntakeActivityFeed'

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
    nutrition: [],
    meals: [],
    remembered_foods: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
    ...overrides,
  }
}

describe('buildIntakeFeed & formatIntakeTime', () => {
  it('sorts newest first, uses actual supplement created_at instead of scheduled slot, and avoids duplicate entries', () => {
    const data = makeData({
      water: [
        {
          id: 'w1',
          user_id: 'u1',
          day: '2027-01-01',
          created_at: '2027-01-01T07:55:00Z',
          version: 1,
          ml: 250,
        },
      ],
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
      supplements: [
        {
          id: 's1',
          user_id: 'u1',
          day: '2027-01-01',
          created_at: '2026-12-01T00:00:00Z',
          version: 1,
          name: 'Vitamin D3',
          dose: '2000 IU',
          archived: false,
          remind: true,
          history: [{ from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['09:00'] }],
        },
      ],
      intakes: [
        {
          id: 'i1',
          user_id: 'u1',
          day: '2027-01-01',
          created_at: '2027-01-01T03:35:00Z',
          version: 1,
          supplement_id: 's1',
          slot: '09:00',
        },
      ],
    })

    const items = buildIntakeFeed(data, '2027-01-01', 'Asia/Kolkata')
    expect(items.map((x) => x.title)).toEqual(['Water', 'Chhole', 'Vitamin D3'])
    expect(items.map((x) => x.amount)).toEqual(['+250 ml', '200 kcal', 'Taken'])
    // Scheduled slot 09:00 must NOT be used when actual created_at is 03:35Z (09:05 AM IST)
    expect(items[2].timeLabel).toMatch(/09:05/i)
  })

  it('omits time cleanly when timestamp is invalid rather than fabricating midnight', () => {
    expect(formatIntakeTime('not-a-timestamp', 'UTC')).toBeNull()
  })
})

describe('IntakeActivityFeed', () => {
  it('renders approved empty state when no entries exist', () => {
    render(
      <MemoryRouter>
        <IntakeActivityFeed items={[]} />
      </MemoryRouter>,
    )
    expect(screen.getByText('A fresh start. Make it count.')).toBeTruthy()
    expect(screen.getByText('Your water, meals, and supplements will appear here.')).toBeTruthy()
  })

  it('renders chronological rows with entry count and links', () => {
    const data = makeData({
      water: [
        {
          id: 'w1',
          user_id: 'u1',
          day: '2027-01-01',
          created_at: '2027-01-01T07:55:00Z',
          version: 1,
          ml: 250,
        },
      ],
    })
    const items = buildIntakeFeed(data, '2027-01-01', 'UTC')

    render(
      <MemoryRouter>
        <IntakeActivityFeed items={items} />
      </MemoryRouter>,
    )

    expect(screen.getByText('1 entry')).toBeTruthy()
    expect(screen.getByText('Water')).toBeTruthy()
    expect(screen.getByText('+250 ml')).toBeTruthy()
    expect(screen.getByRole('link').getAttribute('href')).toBe('/water')
  })
})
