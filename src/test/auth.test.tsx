// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { PasswordField } from '../shared/ui'
import Auth from '../app/Auth'
import { friendlyAuthError } from '../app/authErrors'
import { clearPendingGoal, readPendingGoal, writePendingGoal } from '../app/pendingWrites'
import { Context, type Store } from '../app/context'
import { blank, type Data } from '../shared/model'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

it('toggles password visibility while preserving input value and accessible state', async () => {
  const user = userEvent.setup()
  render(<PasswordField label="Password" name="password" />)
  const input = screen.getByLabelText<HTMLInputElement>('Password')
  const toggle = screen.getByRole('button', { name: 'Show characters' })

  await user.type(input, 'secret123')
  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-pressed')).toBe('false')

  await user.click(toggle)
  expect(input.type).toBe('text')
  expect(input.value).toBe('secret123')
  expect(screen.getByRole('button', { name: 'Hide characters' }).getAttribute('aria-pressed')).toBe(
    'true',
  )
})

it('maps auth errors to clear user-friendly messages', () => {
  expect(friendlyAuthError(new Error('Invalid login credentials'))).toMatch(/incorrect email/i)
  expect(friendlyAuthError(new Error('Email not confirmed'))).toMatch(/confirm your email/i)
  expect(friendlyAuthError(new Error('User already registered'))).toMatch(/already exists/i)
  expect(friendlyAuthError(new Error('Token has expired or is invalid'))).toMatch(/expired/i)
})

it('renders Auth modes for sign in, create account, and password reset', async () => {
  const user = userEvent.setup()
  render(<Auth notice="You have been signed out." />)
  expect(screen.getByText('You have been signed out.')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(screen.getByRole('heading', { name: 'Create account' })).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Reset password' }))
  expect(screen.getByRole('heading', { name: 'Reset password' })).toBeTruthy()
  expect(screen.queryByLabelText('Password')).toBeNull()
})

it('scopes pending goal reconciliation to the authenticated user', () => {
  writePendingGoal('user-a', { day: '2026-12-30', water: 3000, calories: 2400 })
  expect(readPendingGoal('user-b')).toBeNull()
  expect(readPendingGoal('user-a')).toEqual({ day: '2026-12-30', water: 3000, calories: 2400 })
  clearPendingGoal('user-a')
  expect(readPendingGoal('user-a')).toBeNull()
})

it('blocks account deletion without explicit DELETE confirmation', async () => {
  const user = userEvent.setup()
  const { default: Settings } = await import('../features/Settings')
  const p = { ...blank(), name: 'Maya', step: 11 }
  const data = {
    profiles: [{ ...p, id: 'p1', day: '2026-12-30', created_at: '2026-12-30T08:00:00Z', version: 1, user_id: 'u1' }],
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

  // jsdom HTMLDialogElement polyfill for Sheet
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close ??= function () {
    this.removeAttribute('open')
  }

  render(
    <MemoryRouter initialEntries={['/settings']}>
      <Context.Provider
        value={
          {
            data,
            p,
            today: '2026-12-30',
            busy: false,
            applyStarter: vi.fn(),
            save: vi.fn(),
            notice: vi.fn(),
          } satisfies Store
        }
      >
        <Settings />
      </Context.Provider>
    </MemoryRouter>,
  )

  await user.click(screen.getByRole('button', { name: 'Delete account' }))
  await user.type(screen.getByLabelText('Current password'), 'password123')
  await user.type(screen.getByLabelText('Type DELETE to confirm'), 'delete')
  await user.click(screen.getByRole('button', { name: 'Permanently delete account' }))
  expect(screen.getByText('Type DELETE in uppercase to confirm.')).toBeTruthy()
})
