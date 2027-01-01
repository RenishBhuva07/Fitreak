// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data, type Row } from '../shared/model'
import { treadmillSummary } from '../shared/activity'
import Today from '../features/Today'
import { RollingNumber } from '../shared/RollingNumber'
import { TodaySkeleton } from '../shared/Skeleton'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function makeData(overrides: Partial<Data> = {}): Data {
  return {
    profiles: [{ ...blank(), name: 'Alex', water: 2000, calories: 2200, baseline: 72, day: '2026-12-01' }],
    goal_history: [],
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
  } as unknown as Data
}

function renderToday(data: Data, save: Store['save'] = vi.fn().mockResolvedValue(true)) {
  const p = data.profiles[0]
  return render(
    <MemoryRouter>
      <Context.Provider
        value={{
          data,
          p,
          today: '2026-12-30',
          busy: false,
          applyStarter: vi.fn().mockResolvedValue(true),
          save,
          notice: vi.fn(),
        }}
      >
        <Today />
      </Context.Provider>
    </MemoryRouter>,
  )
}

describe('Today Daily log dashboard', () => {
  it('renders all six Daily log cards with theme-aware watermarks and full-width spans', () => {
    const data = makeData({
      water: [{ id: 'w1', day: '2026-12-30', ml: 1000, created_at: '2026-12-30T08:00:00Z' } as Row<'water'>],
    })
    const { container } = renderToday(data)
    const grid = container.querySelector('.daily-log-grid')!
    const tiles = [...grid.children]
    expect(tiles).toHaveLength(6)
    expect(tiles[0].className).toContain('tile-water')
    expect(tiles[1].className).toContain('tile-nutrition')
    expect(tiles[2].className).toContain('tile-full')
    expect(tiles[2].className).toContain('tile-treadmill')
    expect(tiles[3].className).toContain('tile-full')
    expect(tiles[3].className).toContain('tile-supplements')
    expect(tiles[4].className).toContain('tile-weight')
    expect(tiles[5].className).toContain('tile-progress')

    const watermarks = container.querySelectorAll('.daily-log-grid .tile-watermark')
    expect(watermarks).toHaveLength(6)
    watermarks.forEach((wm) => {
      expect(wm.getAttribute('aria-hidden')).toBe('true')
    })
    expect(container.querySelector('.tile-progress .tile-watermark .streak-icon')).toBeTruthy()
  })

  it('reuses WaterLiquid animation, clamps fill 0-100%, hides empty liquid, and has no bar', () => {
    const empty = renderToday(makeData())
    const emptyLiquid = empty.container.querySelector('.tile-water-tank .liquid') as HTMLElement
    expect(emptyLiquid.hidden).toBe(true)
    expect(empty.container.querySelector('.tile-water .bar')).toBeNull()
    cleanup()

    const exceeded = renderToday(
      makeData({
        water: [{ id: 'w1', day: '2026-12-30', ml: 2600, created_at: '2026-12-30T10:00:00Z' } as Row<'water'>],
      }),
    )
    const filledLiquid = exceeded.container.querySelector('.tile-water-tank .liquid') as HTMLElement
    expect(filledLiquid.hidden).toBe(false)
    expect(filledLiquid.style.transform).toBe('translateY(0%)')
    expect(exceeded.container.querySelector('.tile-water-tank svg path')?.getAttribute('d')).toBe(
      'M0 20Q50 0 100 20T200 20T300 20T400 20V40H0Z',
    )
    expect(screen.getByText('2600')).toBeTruthy()
    expect(screen.getByText('130% of 2000 ml')).toBeTruthy()
  })

  it('distinguishes missing nutrition records from valid 0 kcal entries', () => {
    const noCalProfile = {
      ...blank(),
      name: 'Alex',
      water: 2000,
      calories: 0,
      baseline: 72,
      day: '2026-12-01',
    } as Row<'profiles'>
    const emptyView = renderToday(makeData({ profiles: [noCalProfile] }))
    expect(emptyView.getByText('No foods logged')).toBeTruthy()
    cleanup()

    const zeroView = renderToday(
      makeData({
        profiles: [noCalProfile],
        nutrition: [
          {
            id: 'n1',
            day: '2026-12-30',
            name: 'Black coffee',
            kcal: 0,
            quantity: 1,
            unit: 'cup',
            category: 'Drink',
          } as Row<'nutrition'>,
        ],
      }),
    )
    expect(zeroView.getByText('1 entry')).toBeTruthy()
  })

  it('displays zero treadmill totals when no sessions exist and em dash for unavailable distance in existing sessions', () => {
    const emptyView = renderToday(makeData())
    const emptyTile = emptyView.container.querySelector('.tile-treadmill')!
    expect(emptyTile.textContent).toContain('0 min')
    expect(emptyTile.textContent).toContain('0 km')
    expect(emptyTile.textContent).toContain('0 kcal')
    expect(emptyTile.textContent).not.toContain('No sessions logged today')
    expect(emptyTile.querySelector('.tile-meta')).toBeNull()
    cleanup()

    const rows = [
      { id: 't1', day: '2026-12-30', minutes: 20, kcal: 180, distance: null },
      { id: 't1', day: '2026-12-30', minutes: 20, kcal: 180, distance: null },
      { id: 't2', day: '2026-12-30', minutes: 15, kcal: 120, distance: 2.5 },
    ] as Row<'treadmill'>[]
    expect(treadmillSummary(rows, '2026-12-30')).toEqual({
      sessionCount: 2,
      hasSessions: true,
      minutes: 35,
      distance: 2.5,
      kcal: 300,
    })

    const missingDistanceRows = [
      { id: 't1', day: '2026-12-30', minutes: 30, kcal: 0, distance: null },
    ] as Row<'treadmill'>[]
    const { container } = renderToday(makeData({ treadmill: missingDistanceRows }))
    const treadmillTile = container.querySelector('.tile-treadmill')!
    expect(treadmillTile.textContent).toContain('30 min')
    expect(treadmillTile.textContent).toContain('— km')
    expect(treadmillTile.textContent).toContain('0 kcal')
    const firstMetric = treadmillTile.querySelector('.treadmill-metric')!
    expect(firstMetric.firstElementChild?.className).toContain('score')
    expect(firstMetric.lastElementChild?.className).toContain('treadmill-label')
    expect(screen.queryByRole('button', { name: /log treadmill/i })).toBeNull()
  })

  it('logs and undoes individual supplement doses, blocks upcoming doses, and rolls back on failure', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-30T12:00:00'))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    const suppRow = {
      id: 's1',
      name: 'Creatine',
      dose: '5g',
      archived: false,
      remind: false,
      history: [{ from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['08:00', '20:00'] }],
    } as unknown as Row<'supplements'>
    const morningLog = {
      id: 'i1',
      day: '2026-12-30',
      supplement_id: 's1',
      slot: '08:00',
    } as Row<'intakes'>

    const save = vi.fn().mockResolvedValue(true)
    renderToday(makeData({ supplements: [suppRow], intakes: [morningLog] }), save)

    const morningBtn = screen.getByRole('button', { name: /Creatine at 08:00, taken/i })
    const eveningBtn = screen.getByRole('button', { name: /Creatine at 20:00, upcoming/i })
    expect(morningBtn.getAttribute('aria-pressed')).toBe('true')
    expect((eveningBtn as HTMLButtonElement).disabled).toBe(true)
    expect(morningBtn.querySelector('.supplement-tile-icon')).toBeTruthy()
    expect(morningBtn.querySelector('.supplement-tile-body')).toBeTruthy()
    expect(morningBtn.querySelector('.supplement-tile-check')).toBeTruthy()
    expect(morningBtn.textContent).not.toContain('Taken')
    expect(eveningBtn.textContent).toContain('20:00 · Upcoming')

    await user.click(morningBtn)
    expect(save).toHaveBeenCalledWith('intakes', morningLog, 'undo', true)

    // Test failure rollback on pending dose
    cleanup()
    const failSave = vi.fn().mockResolvedValue(false)
    renderToday(makeData({ supplements: [suppRow], intakes: [] }), failSave)
    const pendingBtn = screen.getByRole('button', { name: /Creatine at 08:00, pending/i })
    expect(pendingBtn.getAttribute('aria-pressed')).toBe('false')
    expect(pendingBtn.textContent).not.toContain('Pending')
    await user.click(pendingBtn)
    expect(failSave).toHaveBeenCalledWith('intakes', { slot: '08:00', supplement_id: 's1' }, 'taken')
    await waitFor(() => {
      expect(pendingBtn.getAttribute('aria-pressed')).toBe('false')
    })
  })

  it('prevents duplicate rapid taps on the same supplement tile', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-12-30T12:00:00'))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

    let resolveSave!: (v: boolean) => void
    const save = vi.fn().mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolveSave = resolve
        }),
    )
    const suppRow = {
      id: 's1',
      name: 'Vitamin D',
      dose: '2000 IU',
      archived: false,
      remind: false,
      history: [{ from: '2026-12-01', days: [0, 1, 2, 3, 4, 5, 6], times: ['09:00'] }],
    } as unknown as Row<'supplements'>

    renderToday(makeData({ supplements: [suppRow] }), save)
    const btn = screen.getByRole('button', { name: /Vitamin D at 09:00, pending/i })
    await user.click(btn)
    await user.click(btn)
    expect(save).toHaveBeenCalledTimes(1)
    resolveSave(true)
  })

  it('formats Weight delta and singular/plural Progress days with Current streak context', () => {
    // 2026-12-30 is Wednesday (Mon 2026-12-28 .. Sun 2027-01-03)
    const data = makeData({
      sessions: [
        { id: 'ses1', day: '2026-12-30', finished: 'yes', items: [{ result: 'done' }] } as unknown as Row<'sessions'>,
      ],
      weights: [
        { id: 'wt2', day: '2026-12-30', measured: '2026-12-30T08:00:00Z', kg: 71.4 } as Row<'weights'>,
        { id: 'wt1', day: '2026-12-23', measured: '2026-12-23T08:00:00Z', kg: 72.0 } as Row<'weights'>,
      ],
    })
    const { container } = renderToday(data)
    const weightTile = container.querySelector('.tile-weight')!
    expect(weightTile.textContent).toContain('-0.6 kg vs. previous')

    // Weight Saturday indicator: 7 columns, Saturday (index 5) only, completed from earlier-week log
    const weightCols = weightTile.querySelectorAll('.weekly-strip-col')
    expect(weightCols).toHaveLength(7)
    expect([...weightCols].map((c) => c.querySelector('.weekly-strip-day')?.textContent)).toEqual([
      'M',
      'T',
      'W',
      'T',
      'F',
      'S',
      'S',
    ])
    weightCols.forEach((col, idx) => {
      const badge = col.querySelector('.weekly-scale-badge')
      if (idx === 5) expect(badge?.className).toContain('is-done')
      else expect(badge).toBeNull()
    })

    const progressTile = container.querySelector('.tile-progress')!
    expect(progressTile.textContent).toContain('1 day')
    expect(progressTile.textContent).toContain('Current streak')
    expect(progressTile.querySelector('.bar')).toBeNull()

    // Progress 7-day streak: Wednesday completed (filled), Monday/Tuesday incomplete (unfilled), Thu-Sun upcoming (unfilled)
    const progressCols = progressTile.querySelectorAll('.weekly-strip-col')
    expect(progressCols).toHaveLength(7)
    const wedSvg = progressCols[2].querySelector('svg')
    const monSvg = progressCols[0].querySelector('svg')
    expect(progressCols[2].getAttribute('aria-label')).toBe('Wednesday: completed')
    expect(wedSvg?.getAttribute('fill')).toBe('currentColor')
    expect(progressCols[0].getAttribute('aria-label')).toBe('Monday: incomplete')
    expect(monSvg?.getAttribute('fill')).toBe('none')
    expect(progressCols[6].getAttribute('aria-label')).toBe('Sunday: upcoming')

    // Baseline alone does not mark Saturday weekly weigh-in as completed
    cleanup()
    const baselineOnly = renderToday(makeData())
    const satBadge = baselineOnly.container.querySelectorAll('.tile-weight .weekly-strip-col')[5]?.querySelector('.weekly-scale-badge')
    expect(satBadge).toBeTruthy()
    expect(satBadge?.className).not.toContain('is-done')
  })

  it('renders TodaySkeleton matching the 6-card layout with full-width Treadmill and Supplements', () => {
    const { container } = render(<TodaySkeleton />)
    const grid = container.querySelector('.daily-log-grid')!
    const tiles = [...grid.children]
    expect(tiles).toHaveLength(6)
    expect(tiles[2].className).toContain('tile-full')
    expect(tiles[3].className).toContain('tile-full')
    expect(tiles[3].querySelector('.supplement-tiles')).toBeTruthy()
  })

  it('renders RollingNumber with accessible single value, directional updates, and reduced-motion support', () => {
    const { container, rerender } = render(<RollingNumber value={0} />)
    const srOnly = () => container.querySelector('.sr-only')?.textContent
    expect(srOnly()).toBe('0')
    expect(container.querySelector('.rolling-number-sizer')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.rolling-number-value')?.getAttribute('aria-hidden')).toBe('true')

    rerender(<RollingNumber value={1} />)
    expect(srOnly()).toBe('1')

    rerender(<RollingNumber value={0} />)
    expect(srOnly()).toBe('0')

    document.documentElement.dataset.reduce = 'true'
    try {
      rerender(<RollingNumber value={2} />)
      expect(container.querySelector('.rolling-number-static')?.textContent).toBe('2')
      expect(container.querySelector('.rolling-number-value')).toBeNull()
    } finally {
      delete document.documentElement.dataset.reduce
    }
  })
})
