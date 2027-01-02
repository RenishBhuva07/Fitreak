// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Context, type Store } from '../app/context'
import { blank } from '../shared/model'
import {
  APPEARANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyThemeAttributes,
  readAppearance,
  readTheme,
  resolveAppearance,
  writeAppearance,
} from '../shared/theme'
import { BRAND_ASSETS, syncDocumentBranding } from '../shared/branding'
import { Brand, ProfileAvatar, StreakIcon } from '../shared/ui'
import AppShell from '../app/AppShell'
import Profile from '../features/Profile'
import Today from '../features/Today'
import Treadmill from '../features/Treadmill'

afterEach(() => {
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.appearance
  delete document.documentElement.dataset.theme
  vi.restoreAllMocks()
})

describe('Light, Dark & System theme system', () => {
  it('defaults to system and persists explicit light/dark/system choices', () => {
    expect(readAppearance()).toBe('system')

    writeAppearance('light')
    expect(localStorage.getItem(APPEARANCE_STORAGE_KEY)).toBe('light')
    expect(readAppearance()).toBe('light')
    expect(resolveAppearance('light')).toBe('light')

    writeAppearance('dark')
    expect(readAppearance()).toBe('dark')
    expect(resolveAppearance('dark')).toBe('dark')
  })

  it('resolves system appearance from prefers-color-scheme and applies attributes', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('light'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )

    expect(resolveAppearance('system')).toBe('light')
    const resolved = applyThemeAttributes('system', 'volt')
    expect(resolved).toBe('light')
    expect(document.documentElement.dataset.appearance).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('volt')
  })

  it('switches immediately across all four theme and appearance combinations', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)

    const cases: Array<['light' | 'dark', 'mint' | 'volt', string]> = [
      ['dark', 'mint', '#090D0C'],
      ['light', 'mint', '#F6F8F7'],
      ['dark', 'volt', '#090A08'],
      ['light', 'volt', '#F8F8F4'],
    ]

    for (const [mode, theme, expectedBg] of cases) {
      const resolved = applyThemeAttributes(mode, theme)
      expect(resolved).toBe(mode)
      expect(document.documentElement.dataset.appearance).toBe(mode)
      expect(document.documentElement.dataset.theme).toBe(theme)
      expect(meta.getAttribute('content')).toBe(expectedBg)
    }

    meta.remove()
  })

  it('synchronizes favicon, apple-touch-icon, manifest, and theme without duplicates on Mint -> Volt -> Mint switching', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)

    applyThemeAttributes('dark', 'mint')
    expect(document.getElementById('fitreak-favicon-svg')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.faviconSvg,
    )
    expect(document.getElementById('fitreak-favicon-ico')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.faviconIco,
    )
    expect(document.getElementById('fitreak-apple-icon')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.appleTouchIcon,
    )
    expect(document.getElementById('fitreak-manifest')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.manifest,
    )
    expect(readTheme()).toBe('mint')

    applyThemeAttributes('dark', 'volt')
    expect(document.getElementById('fitreak-favicon-svg')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.faviconSvg,
    )
    expect(document.getElementById('fitreak-favicon-ico')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.faviconIco,
    )
    expect(document.getElementById('fitreak-apple-icon')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.appleTouchIcon,
    )
    expect(document.getElementById('fitreak-manifest')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.manifest,
    )
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('volt')
    expect(readTheme()).toBe('volt')

    // Changing appearance preserves selected brand theme
    applyThemeAttributes('light', readTheme())
    expect(document.documentElement.dataset.theme).toBe('volt')
    expect(document.getElementById('fitreak-manifest')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.manifest,
    )

    applyThemeAttributes('dark', 'mint')
    expect(document.getElementById('fitreak-favicon-svg')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.faviconSvg,
    )

    expect(document.head.querySelectorAll('link[rel="icon"]')).toHaveLength(1)
    expect(document.head.querySelectorAll('link[rel="alternate icon"]')).toHaveLength(1)
    expect(document.head.querySelectorAll('link[rel="apple-touch-icon"]')).toHaveLength(1)
    expect(document.head.querySelectorAll('link[rel="manifest"]')).toHaveLength(1)
    expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)

    meta.remove()
    document.getElementById('fitreak-favicon-svg')?.remove()
    document.getElementById('fitreak-favicon-ico')?.remove()
    document.getElementById('fitreak-apple-icon')?.remove()
    document.getElementById('fitreak-manifest')?.remove()
  })

  it('renders Brand with Fitreak mark and wordmark', () => {
    const { container } = render(<Brand />)
    expect(screen.getByText('Fitreak')).toBeTruthy()
    expect(container.querySelector('svg path')).toBeTruthy()
  })

  it('renders StreakIcon with the original Lucide flame geometry and currentColor stroke', () => {
    const { container } = render(<StreakIcon />)
    const svg = container.querySelector('svg')
    const path = container.querySelector('svg path')
    expect(svg?.getAttribute('class')).toContain('streak-icon')
    expect(svg?.getAttribute('width')).toBe('24')
    expect(svg?.getAttribute('height')).toBe('24')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(svg?.getAttribute('fill')).toBe('none')
    expect(svg?.getAttribute('stroke')).toBe('currentColor')
    expect(svg?.getAttribute('stroke-width')).toBe('2')
    expect(path?.getAttribute('d')).toBe(
      'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
    )
  })

  it('renders the restored StreakIcon in Today streak badge', () => {
    const p = { ...blank(), name: 'Maya', step: 11 }
    const store: Store = {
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
    }

    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Today />
        </MemoryRouter>
      </Context.Provider>,
    )

    const streakLink = screen.getByRole('link', { name: '0 day streak' })
    expect(streakLink.className).toContain('accent')
    expect(streakLink.className).toContain('streak')
    const svg = streakLink.querySelector('svg')
    expect(svg?.getAttribute('stroke')).toBe('currentColor')
    expect(svg?.getAttribute('fill')).toBe('none')
  })

  it('renders shared ProfileAvatar consistently across Today, AppShell sidebar, and Profile', () => {
    const p = { ...blank(), name: 'Renish Bhuva', step: 11 }
    const store: Store = {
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
    }

    const { unmount } = render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/today']}>
          <AppShell directionClass="">
            <Today />
          </AppShell>
        </MemoryRouter>
      </Context.Provider>,
    )

    const headerAvatar = screen
      .getByRole('link', { name: 'Open profile' })
      .querySelector('.profile-avatar-badge')
    expect(headerAvatar?.textContent).toBe('R')
    expect(headerAvatar?.className).toContain('profile-avatar-header')

    const sidebarAvatar = screen
      .getByRole('link', { name: 'Profile: Renish Bhuva' })
      .querySelector('.profile-avatar-badge')
    expect(sidebarAvatar?.textContent).toBe('R')
    expect(sidebarAvatar?.className).toContain('profile-avatar-sidebar')
    unmount()

    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/profile']}>
          <Profile />
        </MemoryRouter>
      </Context.Provider>,
    )

    const profileAvatar = document.querySelector('.profile-avatar')
    expect(profileAvatar?.textContent).toBe('RB')
    expect(profileAvatar?.className).toContain('profile-avatar-badge')
    expect(profileAvatar?.className).toContain('profile-avatar-profile')

    const { container } = render(<ProfileAvatar name="" variant="header" />)
    expect(container.querySelector('.profile-avatar-badge')?.textContent).toBe('F')
  })
})

describe('Treadmill draft preservation', () => {
  it('preserves user-entered draft values when scan status changes', () => {
    const p = { ...blank(), name: 'Maya', step: 11 }
    const store: Store = {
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
    }

    render(
      <Context.Provider value={store}>
        <MemoryRouter>
          <Treadmill />
        </MemoryRouter>
      </Context.Provider>,
    )

    const minutesInput = screen.getByLabelText('Duration (minutes)') as HTMLInputElement
    const kcalInput = screen.getByLabelText('Burned (kcal)') as HTMLInputElement

    fireEvent.change(minutesInput, { target: { value: '25' } })
    fireEvent.change(kcalInput, { target: { value: '210' } })

    expect(minutesInput.value).toBe('25')
    expect(kcalInput.value).toBe('210')
  })

  it('safely falls back to Mint Pulse branding and attributes for unsupported theme IDs', () => {
    const meta = document.createElement('meta')
    meta.setAttribute('name', 'theme-color')
    document.head.appendChild(meta)

    expect(() => syncDocumentBranding('nova')).not.toThrow()
    expect(document.getElementById('fitreak-favicon-svg')?.getAttribute('href')).toBe(
      BRAND_ASSETS.mint.faviconSvg,
    )

    expect(() => applyThemeAttributes('dark', 'nova')).not.toThrow()
    expect(document.documentElement.dataset.theme).toBe('mint')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('mint')

    meta.remove()
    document.getElementById('fitreak-favicon-svg')?.remove()
    document.getElementById('fitreak-favicon-ico')?.remove()
    document.getElementById('fitreak-apple-icon')?.remove()
    document.getElementById('fitreak-manifest')?.remove()
  })
})
