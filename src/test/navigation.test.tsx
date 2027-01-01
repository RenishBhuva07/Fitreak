// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank, type Data } from '../shared/model'
import {
  NAV_ITEMS,
  isImmersiveRoute,
  isNavItemActive,
  isProfileRoute,
} from '../app/navigation'
import AppShell from '../app/AppShell'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function renderShell(initialPath: string, step = 11, vibrate = true) {
  const p = { ...blank(), name: 'Maya', step, vibrate }
  const data = {
    profiles: [p],
    plans: [],
    sessions: [],
    recoveries: [],
    water: [],
    nutrition: [],
    supplements: [],
    intakes: [],
    treadmill: [],
    weights: [],
  } as unknown as Data

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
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
        <AppShell directionClass="forward">
          <h1>Content</h1>
        </AppShell>
      </Context.Provider>
    </MemoryRouter>,
  )
}

it('defines the five approved navigation destinations in order', () => {
  expect(NAV_ITEMS.map((item) => item.label)).toEqual([
    'Today',
    'Routine',
    'Intake',
    'Progress',
    'Settings',
  ])
  expect(NAV_ITEMS.map((item) => item.route)).toEqual([
    '/today',
    '/workout',
    '/intake',
    '/progress',
    '/settings',
  ])
})

it('matches active states for primary and nested routes', () => {
  const byId = Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item]))
  expect(isNavItemActive(byId.today, '/today')).toBe(true)
  expect(isNavItemActive(byId.routine, '/workout/plan')).toBe(true)
  expect(isNavItemActive(byId.routine, '/exercises')).toBe(true)
  expect(isNavItemActive(byId.intake, '/intake')).toBe(true)
  expect(isNavItemActive(byId.intake, '/nutrition')).toBe(true)
  expect(isNavItemActive(byId.progress, '/progress')).toBe(true)
  expect(isNavItemActive(byId.settings, '/settings')).toBe(true)
  expect(isNavItemActive(byId.settings, '/settings/appearance')).toBe(true)
  expect(isNavItemActive(byId.settings, '/notifications')).toBe(true)
  expect(isNavItemActive(byId.settings, '/profile')).toBe(false)
  expect(isNavItemActive(byId.settings, '/profile/edit')).toBe(false)

  expect(isProfileRoute('/profile')).toBe(true)
  expect(isProfileRoute('/profile/edit')).toBe(true)
  expect(isProfileRoute('/settings')).toBe(false)
  expect(isProfileRoute('/notifications')).toBe(false)
})

it('highlights only Profile on /profile and /profile/edit across sidebar and bottom nav', () => {
  for (const path of ['/profile', '/profile/edit']) {
    const { container } = renderShell(path)
    const profileLink = screen.getByRole('link', { name: 'Profile: Maya' })
    expect(profileLink.classList.contains('active')).toBe(true)
    expect(profileLink.getAttribute('aria-current')).toBe('page')

    const settingsLinks = screen.getAllByRole('link', { name: 'Settings' })
    expect(settingsLinks).toHaveLength(2)
    for (const link of settingsLinks) {
      expect(link.classList.contains('active')).toBe(false)
      expect(link.getAttribute('aria-current')).toBeNull()
    }

    const activeLinks = container.querySelectorAll('a.active')
    expect(activeLinks).toHaveLength(1)
    expect(activeLinks[0]).toBe(profileLink)
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1)
    cleanup()
  }
})

it('highlights only Settings on /settings and /notifications without highlighting Profile', () => {
  for (const path of ['/settings', '/notifications']) {
    const { container } = renderShell(path)
    const profileLink = screen.getByRole('link', { name: 'Profile: Maya' })
    expect(profileLink.classList.contains('active')).toBe(false)
    expect(profileLink.getAttribute('aria-current')).toBeNull()

    const settingsLinks = screen.getAllByRole('link', { name: 'Settings' })
    expect(settingsLinks).toHaveLength(2)
    for (const link of settingsLinks) {
      expect(link.classList.contains('active')).toBe(true)
      expect(link.getAttribute('aria-current')).toBe('page')
    }

    expect(container.querySelectorAll('.sidebar-nav a.active')).toHaveLength(1)
    expect(container.querySelectorAll('.bottom-nav a.active')).toHaveLength(1)
    cleanup()
  }
})

it('keeps Profile and Settings active states consistent when sidebar is collapsed', async () => {
  localStorage.setItem('fitreak:sidebar-collapsed', 'true')
  const { container } = renderShell('/profile')
  expect(container.querySelector('.app-shell')?.getAttribute('data-sidebar-collapsed')).toBe('true')
  expect(screen.getByRole('link', { name: 'Profile: Maya' }).classList.contains('active')).toBe(
    true,
  )
  for (const link of screen.getAllByRole('link', { name: 'Settings' })) {
    expect(link.classList.contains('active')).toBe(false)
  }
})

it('hides navigation on immersive routes and onboarding', () => {
  expect(isImmersiveRoute('/workout/session')).toBe(true)
  expect(isImmersiveRoute('/water')).toBe(true)
  expect(isImmersiveRoute('/today')).toBe(false)

  renderShell('/workout/session')
  expect(screen.queryByRole('navigation')).toBeNull()

  cleanup()
  renderShell('/onboarding', 3)
  expect(screen.queryByRole('navigation')).toBeNull()
})

it('persists desktop sidebar collapse preference', async () => {
  const user = userEvent.setup()
  renderShell('/today')
  const toggle = screen.getByRole('button', { name: 'Collapse sidebar' })
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  await user.click(toggle)
  expect(localStorage.getItem('fitreak:sidebar-collapsed')).toBe('true')
  expect(
    screen.getByRole('button', { name: 'Expand sidebar' }).getAttribute('aria-expanded'),
  ).toBe('false')
})

it('renders a single shared selection capsule initialized to the active route index', () => {
  const routes: Array<[string, string]> = [
    ['/today', '0'],
    ['/workout/plan', '1'],
    ['/intake', '2'],
    ['/progress', '3'],
    ['/settings', '4'],
  ]

  for (const [path, expectedIndex] of routes) {
    const { container } = renderShell(path)
    const capsules = container.querySelectorAll('.bottom-nav-capsule')
    expect(capsules).toHaveLength(1)
    expect(capsules[0].getAttribute('aria-hidden')).toBe('true')
    expect(capsules[0].getAttribute('data-active')).toBe('true')
    expect((capsules[0] as HTMLElement).style.getPropertyValue('--nav-active-index')).toBe(
      expectedIndex,
    )
    cleanup()
  }

  const { container } = renderShell('/profile')
  const profileCapsules = container.querySelectorAll('.bottom-nav-capsule')
  expect(profileCapsules).toHaveLength(1)
  expect(profileCapsules[0].getAttribute('data-active')).toBe('false')
})

it('triggers haptic feedback only when selecting a different destination with vibrate enabled', async () => {
  const user = userEvent.setup()
  const vibrateSpy = vi.fn(() => true)
  Object.defineProperty(navigator, 'vibrate', {
    configurable: true,
    value: vibrateSpy,
  })

  renderShell('/today')
  const bottomNav = document.querySelector('.bottom-nav')!
  const todayLink = bottomNav.querySelector('a[href="/today"]')!
  const intakeLink = bottomNav.querySelector('a[href="/intake"]')!

  await user.click(todayLink)
  expect(vibrateSpy).not.toHaveBeenCalled()

  await user.click(intakeLink)
  expect(vibrateSpy).toHaveBeenCalledTimes(1)

  vibrateSpy.mockClear()
  cleanup()

  renderShell('/today', 11, false)

  await user.click(document.querySelector('.bottom-nav a[href="/intake"]')!)
  expect(vibrateSpy).not.toHaveBeenCalled()
})
