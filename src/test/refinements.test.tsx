// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data } from '../shared/model'
import Treadmill from '../features/Treadmill'
import EditProfile from '../features/EditProfile'
import Profile from '../features/Profile'
import Settings from '../features/Settings'
import Water from '../features/Water'
import { DatePicker, Select, TimePicker } from '../shared/ui'

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = function () {}
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function makeStore(save = vi.fn().mockResolvedValue(true)): Store {
  const p = { ...blank(), name: 'Maya', step: 11 }
  const data = {
    profiles: [
      {
        ...p,
        id: 'p1',
        day: '2026-12-01',
        created_at: '2026-12-01T08:00:00Z',
        version: 1,
        user_id: 'u1',
      },
    ],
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
  } as unknown as Data
  return {
    data,
    p,
    today: '2026-12-30',
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save,
    notice: vi.fn(),
  }
}

describe('Treadmill corrections and floating camera action button', () => {
  it('omits speed and incline fields and saves without them', async () => {
    const save = vi.fn().mockResolvedValue(true)
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Context.Provider value={makeStore(save)}>
          <Treadmill />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.queryByLabelText(/speed/i)).toBeNull()
    expect(screen.queryByLabelText(/incline/i)).toBeNull()

    await user.type(screen.getByLabelText('Duration (minutes)'), '25')
    await user.type(screen.getByLabelText('Burned (kcal)'), '210')
    await user.click(screen.getByRole('button', { name: 'Confirm and save' }))

    expect(save).toHaveBeenCalledWith('treadmill', {
      day: '2026-12-30',
      minutes: 25,
      kcal: 210,
      distance: null,
    })
  })

  it('reveals Scan Treadmill and Choose a Photo from the floating camera button and dismisses on Escape', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <Context.Provider value={makeStore()}>
          <Treadmill />
        </Context.Provider>
      </MemoryRouter>,
    )

    const fab = screen.getByRole('button', { name: 'Scan or choose treadmill photo' })
    expect(fab.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('menuitem', { name: 'Scan Treadmill' })).toBeNull()

    await user.click(fab)
    expect(fab.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('menuitem', { name: 'Scan Treadmill' })).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: 'Choose a Photo' })).toBeTruthy()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menuitem', { name: 'Scan Treadmill' })).toBeNull()
  })
})

describe('Shared DatePicker, TimePicker, and Select', () => {
  it('selects a date from DatePicker and respects max date', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <DatePicker
        label="Workout date"
        value="2026-12-15"
        max="2026-12-20"
        onChange={onChange}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Workout date/i }))
    const disabledDay = screen.getByRole('button', { name: 'Dec 25, 2026' }) as HTMLButtonElement
    expect(disabledDay.disabled).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Dec 18, 2026' }))
    expect(onChange).toHaveBeenCalledWith('2026-12-18')
  })

  it('selects and clears time in TimePicker with AM/PM support', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TimePicker label="Workout reminder" value="08:00" onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: 'Workout reminder' }))
    await user.click(screen.getByRole('button', { name: 'PM' }))
    await user.click(screen.getByRole('button', { name: /^7$/ }))
    await user.click(screen.getByRole('button', { name: '30' }))
    await user.click(screen.getByRole('button', { name: 'Set time' }))
    expect(onChange).toHaveBeenCalledWith('19:30')

    await user.click(screen.getByRole('button', { name: 'Clear Workout reminder' }))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('supports keyboard navigation and filtering in Select', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <Select
        label="Exercise"
        value="Squat"
        onChange={onChange}
        searchable
        options={[
          { value: 'Squat', label: 'Squat', description: 'Legs' },
          { value: 'Bench Press', label: 'Bench Press', description: 'Chest' },
          { value: 'Deadlift', label: 'Deadlift', description: 'Back' },
        ]}
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Exercise' })
    await user.click(trigger)
    const search = screen.getByLabelText('Filter Exercise')
    await user.type(search, 'Bench')
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('Bench Press')
  })
})

describe('Appearance visual theme selector', () => {
  it('renders circular theme swatches with selected state and accessibility labels', () => {
    render(
      <MemoryRouter>
        <Context.Provider value={makeStore()}>
          <Settings />
        </Context.Provider>
      </MemoryRouter>,
    )

    const mintBtn = screen.getByRole('button', { name: 'Mint Pulse' })
    const voltBtn = screen.getByRole('button', { name: 'Volt' })
    expect(mintBtn.getAttribute('aria-pressed')).toBe('true')
    expect(voltBtn.getAttribute('aria-pressed')).toBe('false')
    expect(mintBtn.querySelector('.theme-swatch-circle')?.getAttribute('data-theme')).toBe('mint')
    expect(voltBtn.querySelector('.theme-swatch-circle')?.getAttribute('data-theme')).toBe('volt')
  })

  it('organizes Settings into Appearance, Interaction & Feedback, Notifications, About Fitreak, and Account sections without profile inputs', async () => {
    const save = vi.fn().mockResolvedValue(true)
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Context.Provider value={makeStore(save)}>
          <Settings />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('region', { name: 'Appearance settings' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Interaction and feedback settings' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Notifications settings' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'About Fitreak' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Account settings' })).toBeTruthy()

    const remindersLink = screen.getByRole('link', { name: /Reminders/i })
    expect(remindersLink.getAttribute('href')).toBe('/notifications')

    expect(screen.queryByRole('link', { name: /View profile/i })).toBeNull()
    expect(screen.queryByLabelText(/Display name/i)).toBeNull()
    expect(screen.queryByLabelText(/Daily water goal/i)).toBeNull()
    expect(screen.queryByRole('button', { name: /Save settings/i })).toBeNull()

    expect(screen.queryByRole('switch', { name: /Reduce motion/i })).toBeNull()
    expect(screen.getByRole('switch', { name: /Sound effects/i })).toBeTruthy()
    expect(screen.getByRole('switch', { name: /Vibration/i })).toBeTruthy()

    const licensesBtn = screen.getByRole('button', { name: /Exercise media & licenses/i })
    expect(licensesBtn.getAttribute('aria-expanded')).toBe('false')
    await user.click(licensesBtn)
    expect(licensesBtn.getAttribute('aria-expanded')).toBe('true')
  })
})

describe('Profile and Edit Profile separation', () => {
  it('renders Profile as a read-only personal overview with Edit profile link and no inputs or save buttons', () => {
    const baseStore = makeStore()
    const store: Store = {
      ...baseStore,
      p: {
        ...baseStore.p,
        name: 'Maya Lin',
        objective: 'Build strength',
        height: 170,
        target: 62,
        water: 2500,
        calories: 2200,
      },
    }
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Context.Provider value={store}>
          <Profile />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('region', { name: 'Profile summary' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Personal information' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Fitness goals' })).toBeTruthy()

    const editLink = screen.getByRole('link', { name: /Edit profile/i })
    expect(editLink.getAttribute('href')).toBe('/profile/edit')

    expect(screen.getByText('ML')).toBeTruthy()
    expect(screen.getByText('170 cm')).toBeTruthy()
    expect(screen.getByText('2500')).toBeTruthy()
    expect(screen.getByText('2200')).toBeTruthy()

    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('spinbutton')).toBeNull()
    expect(screen.queryByRole('button', { name: /Save/i })).toBeNull()
  })

  it('renders EditProfile with prepopulated fields, Save changes only when dirty, and unsaved-change protection', async () => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close ??= function () {
      this.removeAttribute('open')
    }

    const save = vi.fn().mockResolvedValue(true)
    const baseStore = makeStore(save)
    const store: Store = {
      ...baseStore,
      p: {
        ...baseStore.p,
        objective: 'Build strength',
        height: 170,
        water: 2500,
        calories: 2200,
      },
    }
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/profile/edit']}>
        <Context.Provider value={store}>
          <EditProfile />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('region', { name: 'Personal information' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Fitness goals' })).toBeTruthy()

    expect((screen.getByLabelText(/Display name/i) as HTMLInputElement).value).toBe('Maya')
    expect((screen.getByLabelText(/Personal objective/i) as HTMLInputElement).value).toBe(
      'Build strength',
    )
    expect((screen.getByLabelText(/Height \(cm\)/i) as HTMLInputElement).value).toBe('170')
    expect(screen.getByLabelText(/Target weight \(kg, optional\)/i)).toBeTruthy()
    expect((screen.getByLabelText(/Daily water goal \(ml\)/i) as HTMLInputElement).value).toBe(
      '2500',
    )
    expect((screen.getByLabelText(/Daily calorie goal \(kcal\)/i) as HTMLInputElement).value).toBe(
      '2200',
    )

    expect(screen.queryByRole('button', { name: /Save changes/i })).toBeNull()

    const nameInput = screen.getByLabelText(/Display name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Maya Lin')

    const saveBtn = screen.getByRole('button', { name: /Save changes/i })
    expect(saveBtn).toBeTruthy()

    await user.click(screen.getByRole('link', { name: 'Back' }))
    expect(screen.getByRole('dialog', { name: 'Discard unsaved changes?' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Continue editing' }))

    await user.click(saveBtn)
    expect(save).toHaveBeenCalledWith(
      'profiles',
      expect.objectContaining({ name: 'Maya Lin' }),
    )
  })
})

describe('Water hydration visualization', () => {
  it('hides liquid at zero intake, animates partial fill, and clamps overflow while preserving percentage', () => {
    const rawStore = makeStore()
    const baseStore: Store = {
      ...rawStore,
      p: { ...rawStore.p, water: 2000 },
    }
    const { rerender } = render(
      <MemoryRouter>
        <Context.Provider value={baseStore}>
          <Water />
        </Context.Provider>
      </MemoryRouter>,
    )

    const tank = document.querySelector('.tank')!
    const liquid = tank.querySelector('.liquid') as HTMLElement
    expect(liquid.hidden).toBe(true)
    expect(liquid.style.transform).toContain('100%')
    expect(liquid.querySelectorAll('svg').length).toBe(1)

    const partialStore: Store = {
      ...baseStore,
      data: {
        ...baseStore.data,
        water: [
          {
            id: 'w1',
            day: '2026-12-30',
            ml: 1000,
            created_at: '2026-12-30T09:00:00Z',
            version: 1,
            user_id: 'u1',
          },
        ],
      },
    }
    rerender(
      <MemoryRouter>
        <Context.Provider value={partialStore}>
          <Water />
        </Context.Provider>
      </MemoryRouter>,
    )
    expect(liquid.hidden).toBe(false)
    expect(liquid.style.transform).toContain('50%')
    expect(screen.getByText(/50% of 2000 ml/)).toBeTruthy()

    const overGoalStore: Store = {
      ...baseStore,
      data: {
        ...baseStore.data,
        water: [
          {
            id: 'w2',
            day: '2026-12-30',
            ml: 2500,
            created_at: '2026-12-30T10:00:00Z',
            version: 1,
            user_id: 'u1',
          },
        ],
      },
    }
    rerender(
      <MemoryRouter>
        <Context.Provider value={overGoalStore}>
          <Water />
        </Context.Provider>
      </MemoryRouter>,
    )
    expect(liquid.style.transform).toContain('0%')
    expect(screen.getByText(/125% of 2000 ml/)).toBeTruthy()
    expect(screen.getByText('Goal reached')).toBeTruthy()
  })
})
