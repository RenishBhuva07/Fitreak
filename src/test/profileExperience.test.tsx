// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank } from '../shared/model'
import { resetAuthUserCache } from '../shared/authUser'
import { writeStoredAvatar } from '../shared/avatar'
import Profile from '../features/Profile'
import EditProfile from '../features/EditProfile'
import Settings from '../features/Settings'
import AppShell from '../app/AppShell'
import Today from '../features/Today'

const mockGetUser = vi.fn()
const mockUpdateUser = vi.fn()
const mockOnAuthStateChange = vi.fn(() => ({
  data: { subscription: { unsubscribe: vi.fn() } },
}))

vi.mock('../services/db', () => ({
  db: {
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
      onAuthStateChange: () => mockOnAuthStateChange(),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
    },
  },
  write: vi.fn(),
}))

function makeStore(overrides?: Partial<Store>): Store {
  const p = {
    ...blank(),
    name: 'Maya Lin',
    objective: 'Build strength',
    height: 170,
    baseline: 65,
    target: 62,
    water: 2500,
    calories: 2200,
    step: 11,
    theme: 'mint' as const,
  }
  return {
    data: {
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
    },
    p,
    today: '2026-12-30',
    busy: false,
    applyStarter: vi.fn().mockResolvedValue(true),
    save: vi.fn().mockResolvedValue(true),
    notice: vi.fn(),
    ...overrides,
  }
}

describe('Profile hero, personal info, and photo sync', () => {
  beforeEach(() => {
    resetAuthUserCache()
    writeStoredAvatar('u1', null)
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({
      data: { user: { email: 'maya@fitreak.app', new_email: '' } },
      error: null,
    })
  })
  afterEach(() => {
    cleanup()
  })

  it('renders centered hero with decorative watermark, authenticated email, member-since, and no redundant name/objective rows', async () => {
    const store = makeStore()
    const { container } = render(
      <MemoryRouter initialEntries={['/profile']}>
        <Context.Provider value={store}>
          <Profile />
        </Context.Provider>
      </MemoryRouter>,
    )

    const watermark = container.querySelector('.profile-hero-watermark')
    expect(watermark?.textContent).toBe('MAYA LIN')
    expect(watermark?.getAttribute('aria-hidden')).toBe('true')

    expect(await screen.findByText('maya@fitreak.app')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Change email/i })).toBeNull()
    expect(screen.getByLabelText('Email locked')).toBeTruthy()

    expect(screen.getByText('Not added')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Add number/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Change number/i })).toBeNull()

    expect(screen.getByText('Dec 1, 2026')).toBeTruthy()
    expect(screen.getByText('170 cm')).toBeTruthy()

    // Display name and objective appear only in the hero, not duplicated in Personal information
    const personalInfo = screen.getByRole('region', { name: 'Personal information' })
    expect(personalInfo.textContent).not.toContain('Maya Lin')
    expect(personalInfo.textContent).not.toContain('Build strength')
  })

  it('synchronizes saved profile photo across Today, AppShell sidebar, and Profile, and falls back on image error', () => {
    const store = makeStore()
    writeStoredAvatar('u1', 'data:image/jpeg;base64,ZmFrZQ==')

    const { unmount } = render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/today']}>
          <AppShell directionClass="">
            <Today />
          </AppShell>
        </MemoryRouter>
      </Context.Provider>,
    )

    const headerImg = screen
      .getByRole('link', { name: 'Open profile' })
      .querySelector('img.profile-avatar-img') as HTMLImageElement | null
    const sidebarImg = screen
      .getByRole('link', { name: 'Profile: Maya Lin' })
      .querySelector('img.profile-avatar-img') as HTMLImageElement | null

    expect(headerImg?.src).toContain('data:image/jpeg;base64,ZmFrZQ==')
    expect(sidebarImg?.src).toContain('data:image/jpeg;base64,ZmFrZQ==')
    unmount()

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/profile']}>
          <Profile />
        </MemoryRouter>
      </Context.Provider>,
    )

    const profileImg = document.querySelector('.profile-avatar img.profile-avatar-img') as HTMLImageElement
    expect(profileImg).toBeTruthy()
    fireEvent.error(profileImg)
    expect(document.querySelector('.profile-avatar')?.textContent).toBe('ML')
  })

  it('shows inline email skeleton while loading, disables Change email until ready, and recovers on retry after error', async () => {
    let rejectFetch!: (err: Error) => void
    mockGetUser.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectFetch = reject
        }),
    )
    const store = makeStore()
    const { container } = render(
      <MemoryRouter initialEntries={['/profile']}>
        <Context.Provider value={store}>
          <Profile />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.queryByText('Loading…')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Loading account email')
    expect(container.querySelector('.profile-email-skeleton')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Change email/i })).toBeNull()

    rejectFetch(new Error('Network error'))
    expect(await screen.findByText(/Couldn’t load email/i)).toBeTruthy()
    expect(container.querySelector('.profile-email-skeleton')).toBeNull()

    mockGetUser.mockResolvedValueOnce({
      data: { user: { email: 'recovered@fitreak.app' } },
      error: null,
    })
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }))
    expect(await screen.findByText('recovered@fitreak.app')).toBeTruthy()
    expect(screen.getByLabelText('Email locked')).toBeTruthy()
  })

  it('displays formatted read-only mobile number without separate action button when mobile_number is set', async () => {
    const base = makeStore()
    const store: Store = {
      ...base,
      p: { ...base.p, mobile_number: '+919876543210' },
    }
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Context.Provider value={store}>
          <Profile />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('+91 98765 43210')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Change number/i })).toBeNull()
  })
})

describe('EditProfile avatar editor and Settings email relocation', () => {
  beforeEach(() => {
    resetAuthUserCache()
    writeStoredAvatar('u1', null)
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({
      data: { user: { email: 'maya@fitreak.app', new_email: '' } },
      error: null,
    })
  })
  afterEach(() => {
    cleanup()
  })

  it('supports photo validation error, photo removal, and saving in EditProfile', async () => {
    const save = vi.fn().mockResolvedValue(true)
    const notice = vi.fn()
    writeStoredAvatar('u1', 'data:image/jpeg;base64,ZmFrZQ==')
    const store = makeStore({ save, notice })
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/profile/edit']}>
        <Context.Provider value={store}>
          <EditProfile />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: /Replace photo/i })).toBeTruthy()
    const removeBtn = screen.getByRole('button', { name: /Remove photo/i })

    const fileInput = screen.getByLabelText('Select profile photo') as HTMLInputElement
    const invalidFile = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    fireEvent.change(fileInput, { target: { files: [invalidFile] } })
    expect(await screen.findByRole('alert')).toBeTruthy()

    await user.click(removeBtn)
    const saveBtn = screen.getByRole('button', { name: /Save changes/i })
    await user.click(saveBtn)
    expect(notice).toHaveBeenCalledWith('Profile photo removed.')
  })

  it('shows Cancel and Save changes only when dirty, hides when reverted, and protects shell navigation', async () => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close ??= function () {
      this.removeAttribute('open')
    }

    const save = vi.fn().mockResolvedValue(false)
    const store = makeStore({ save })
    const user = userEvent.setup()

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/profile/edit']}>
          <AppShell directionClass="">
            <EditProfile />
          </AppShell>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.queryByRole('button', { name: /^Cancel$/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Save changes/i })).toBeNull()

    const nameInput = screen.getByLabelText(/Display name/i) as HTMLInputElement
    await user.clear(nameInput)
    await user.type(nameInput, 'Maya Updated')

    expect(screen.getByRole('button', { name: /^Cancel$/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Save changes/i })).toBeTruthy()

    // Reverting to original value hides both buttons
    await user.clear(nameInput)
    await user.type(nameInput, 'Maya Lin')
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^Cancel$/i })).toBeNull()
      expect(screen.queryByRole('button', { name: /Save changes/i })).toBeNull()
    })

    // Make dirty again and verify failed save preserves entered value
    await user.clear(nameInput)
    await user.type(nameInput, 'Maya Retry')
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(nameInput.value).toBe('Maya Retry')
    expect(await screen.findByRole('alert')).toBeTruthy()

    // Clicking sidebar navigation opens unsaved-changes confirmation
    await user.click(screen.getAllByRole('link', { name: 'Today' })[0])
    expect(screen.getByRole('dialog', { name: 'Discard unsaved changes?' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Continue editing' }))
    expect(nameInput.value).toBe('Maya Retry')

    // Cancel -> Discard changes restores original value
    await user.click(screen.getByRole('button', { name: /^Cancel$/i }))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
  })

  it('supports India-only (+91) mobile number validation, pasted +91 normalization, rejection of non-Indian numbers, and clearing inside EditProfile', async () => {
    const save = vi.fn().mockResolvedValue(true)
    const store = makeStore({ save })
    const user = userEvent.setup()

    const { unmount } = render(
      <MemoryRouter initialEntries={['/profile/edit']}>
        <Context.Provider value={store}>
          <EditProfile />
        </Context.Provider>
      </MemoryRouter>,
    )

    // Invalid Indian number (doesn't start with 6-9 or wrong length) shows inline alert
    const mobileInput = screen.getByLabelText(/Mobile number/i) as HTMLInputElement
    await user.type(mobileInput, '5123456789')
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(screen.getByRole('alert').textContent).toContain('starting with 6–9')
    expect(save).not.toHaveBeenCalled()

    // Non-Indian international number is rejected
    await user.clear(mobileInput)
    await user.type(mobileInput, '+14155550199')
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(screen.getByRole('alert').textContent).toContain('Indian (+91)')
    expect(save).not.toHaveBeenCalled()

    // Pasted +91 number normalizes to +91XXXXXXXXXX
    await user.clear(mobileInput)
    await user.type(mobileInput, '+91 98765 43210')
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(save).toHaveBeenCalledWith(
      'profiles',
      expect.objectContaining({ mobile_number: '+919876543210' }),
    )
    unmount()

    // Prepopulates existing Indian number without +91 prefix and treats cleared field as null
    save.mockClear()
    const editStore: Store = {
      ...store,
      p: { ...store.p, mobile_number: '+919876543210' },
    }
    render(
      <MemoryRouter initialEntries={['/profile/edit']}>
        <Context.Provider value={editStore}>
          <EditProfile />
        </Context.Provider>
      </MemoryRouter>,
    )

    const editMobile = screen.getByLabelText(/Mobile number/i) as HTMLInputElement
    expect(editMobile.value).toBe('9876543210')

    await user.clear(editMobile)
    await user.click(screen.getByRole('button', { name: /Save changes/i }))
    expect(save).toHaveBeenCalledWith(
      'profiles',
      expect.objectContaining({ mobile_number: null }),
    )
  })

  it('positions cursor at the end on initial focus across text and numeric fields and focuses input when row is clicked', async () => {
    const store = makeStore()
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/profile/edit']}>
        <Context.Provider value={store}>
          <EditProfile />
        </Context.Provider>
      </MemoryRouter>,
    )

    const nameInput = screen.getByLabelText(/Display name/i) as HTMLInputElement
    const heightInput = screen.getByLabelText(/Height \(cm\)/i) as HTMLInputElement
    const waterInput = screen.getByLabelText(/Daily water goal \(ml\)/i) as HTMLInputElement

    // Clicking the row container (outside label/input) focuses the input and places cursor at end
    const heightRow = heightInput.closest('.edit-profile-row') as HTMLElement
    await user.click(heightRow)
    await waitFor(() => {
      expect(document.activeElement).toBe(heightInput)
      expect(heightInput.selectionStart).toBe(heightInput.value.length)
      expect(heightInput.selectionEnd).toBe(heightInput.value.length)
    })

    // Focusing Display name places cursor at end without selecting all text
    await user.click(nameInput)
    await waitFor(() => {
      expect(document.activeElement).toBe(nameInput)
      expect(nameInput.selectionStart).toBe(nameInput.value.length)
      expect(nameInput.selectionEnd).toBe(nameInput.value.length)
    })

    // Numeric goal input also supports end-of-value cursor placement
    await user.click(waterInput)
    await waitFor(() => {
      expect(document.activeElement).toBe(waterInput)
      expect(waterInput.selectionStart).toBe(waterInput.value.length)
      expect(waterInput.selectionEnd).toBe(waterInput.value.length)
    })
  })

  it('removes email identity card and Update email action from Settings while retaining security actions', () => {
    const store = makeStore()
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Context.Provider value={store}>
          <Settings />
        </Context.Provider>
      </MemoryRouter>,
    )

    expect(screen.queryByText(/Update email/i)).toBeNull()
    expect(screen.queryByText(/Signed in as/i)).toBeNull()
    expect(screen.getByRole('button', { name: /Change password/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Sign out$/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Sign out all devices/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Delete account/i })).toBeTruthy()
  })
})
