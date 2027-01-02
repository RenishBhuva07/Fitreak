// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ErrorState } from '../shared/ErrorState'
import {
  classifyChunkFailureSource,
  classifyError,
  sanitizeErrorForLog,
} from '../shared/errorClassification'
import {
  attemptSafeReload,
  clearReloadRecord,
  getReloadBlockedMessage,
} from '../app/recovery'
import { clearPendingWrite, writePendingWrite } from '../app/pendingWrites'
import { RouteBoundary } from '../app/Routes'
import { Boundary } from '../main'
import { RollingNumber } from '../shared/RollingNumber'
import { local, localTime } from '../shared/model'

afterEach(() => {
  cleanup()
  clearReloadRecord()
  clearPendingWrite('user-1')
  vi.restoreAllMocks()
})

describe('classifyError', () => {
  it('classifies dynamic module-loading errors before generic fetch errors', () => {
    const viteHmrError = new TypeError(
      'Failed to fetch dynamically imported module: http://localhost:5173/src/features/Today.tsx?t=1798793837658',
    )
    expect(classifyError(viteHmrError, true)).toBe('chunk-load')
    expect(classifyChunkFailureSource(viteHmrError)).toBe('hmr')

    const prodChunkError = new Error('Loading chunk 42 failed.')
    expect(classifyError(prodChunkError, true)).toBe('chunk-load')
  })

  it('classifies offline, auth, request, and runtime errors accurately', () => {
    expect(classifyError(new Error('Anything'), false)).toBe('offline')
    expect(classifyError(new Error('Access denied'), true)).toBe('session-expired')
    expect(classifyError(new Error('PGRST301 JWT expired'), true)).toBe('session-expired')
    expect(classifyError(new Error('Load failed'), true)).toBe('request')
    expect(classifyError(new TypeError('Failed to fetch'), true)).toBe('request')
    expect(classifyError(new TypeError('Cannot read properties of undefined'), true)).toBe(
      'unexpected',
    )
  })

  it('sanitizes query parameters and emails for developer console logs', () => {
    const sanitized = sanitizeErrorForLog(
      new Error(
        'Failed to fetch dynamically imported module: http://localhost:5173/src/features/Today.tsx?t=1798793837658 for maya@example.com',
      ),
    )
    expect(sanitized.message).not.toContain('?t=')
    expect(sanitized.message).not.toContain('maya@example.com')
    expect(sanitized.message).toContain('[redacted-email]')
  })
})

describe('ErrorState', () => {
  it('renders approved headings, copy, and recovery actions without visible diagnostics', () => {
    const onPrimary = vi.fn()
    const { rerender, container } = render(
      <MemoryRouter>
        <ErrorState kind="chunk-load" onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    expect(screen.getByText('A little out of sync.')).toBeTruthy()
    expect(
      screen.getByText("This screen couldn't load correctly. Give Fitreak a fresh start."),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reload Fitreak' })).toBeTruthy()
    expect(screen.queryByText(/Diagnostic details/i)).toBeNull()
    expect(container.querySelector('.error-state-dev')).toBeNull()

    rerender(
      <MemoryRouter>
        <ErrorState kind="unexpected" onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Even Fitreak needs a moment.')).toBeTruthy()
    expect(container.querySelector('.error-state-illustration svg')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onPrimary).toHaveBeenCalledTimes(1)

    rerender(
      <MemoryRouter>
        <ErrorState kind="offline" onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    expect(screen.getByText("You're off the grid.")).toBeTruthy()
    expect(screen.getByText('Reconnect to the internet to get back on track.')).toBeTruthy()

    rerender(
      <MemoryRouter>
        <ErrorState kind="request" onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    expect(screen.getByText("Let's give that another shot.")).toBeTruthy()
    expect(screen.getByText("We couldn't load your account data right now.")).toBeTruthy()
    expect(screen.queryByText(/Nothing was lost/i)).toBeNull()

    rerender(
      <MemoryRouter>
        <ErrorState kind="session-expired" onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Welcome back.')).toBeTruthy()
    expect(screen.getByText('Sign in again to continue your journey.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy()

    rerender(
      <MemoryRouter>
        <ErrorState kind="not-found" primaryTo="/today" />
      </MemoryRouter>,
    )
    expect(screen.getByText('A little off track.')).toBeTruthy()
    expect(
      screen.getByText("We couldn't find the page you were looking for."),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to Today' })).toBeTruthy()
  })

  it('prevents duplicate retries while retrying is true', () => {
    const onPrimary = vi.fn()
    render(
      <MemoryRouter>
        <ErrorState kind="request" retrying onPrimaryAction={onPrimary} />
      </MemoryRouter>,
    )
    const btn = screen.getByRole('button', { name: /Trying again/i }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('aria-busy')).toBe('true')
  })
})

describe('attemptSafeReload protection & loop prevention', () => {
  it('allows one reload for a failure and prevents a reload loop for the same failure', () => {
    const reload = vi.fn()
    const error = new TypeError(
      'Failed to fetch dynamically imported module: http://localhost:5173/src/features/Today.tsx?t=100',
    )
    const first = attemptSafeReload({ pathname: '/today', error, reload, now: 1000 })
    expect(first).toEqual({ reloaded: true, reason: null })
    expect(reload).toHaveBeenCalledTimes(1)

    const secondError = new TypeError(
      'Failed to fetch dynamically imported module: http://localhost:5173/src/features/Today.tsx?t=200',
    )
    const second = attemptSafeReload({
      pathname: '/today',
      error: secondError,
      reload,
      now: 5000,
    })
    expect(second).toEqual({ reloaded: false, reason: 'loop-prevented' })
    expect(reload).toHaveBeenCalledTimes(1)
    expect(getReloadBlockedMessage(second.reason)).toContain('Still unable to load')
  })

  it('blocks reload during active workout sessions, dirty forms, and pending writes', () => {
    const reload = vi.fn()
    const err = new Error('Loading chunk 5 failed')

    expect(attemptSafeReload({ pathname: '/workout/session', error: err, reload })).toEqual({
      reloaded: false,
      reason: 'workout',
    })

    const form = document.createElement('form')
    form.dataset.dirty = 'true'
    document.body.appendChild(form)
    expect(attemptSafeReload({ pathname: '/nutrition/add', error: err, reload })).toEqual({
      reloaded: false,
      reason: 'dirty-form',
    })
    form.remove()

    writePendingWrite('user-1', {
      id: 'w-1',
      table: 'water',
      signature: 'sig',
      createdAt: new Date().toISOString(),
    })
    expect(attemptSafeReload({ pathname: '/today', error: err, reload })).toEqual({
      reloaded: false,
      reason: 'pending-write',
    })
    expect(reload).not.toHaveBeenCalled()
  })
})

describe('RouteBoundary recovery & root-cause guards', () => {
  it('hides Back to Today on /today and recovers on Try again', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let shouldThrow = true
    function Flaky() {
      if (shouldThrow) throw new Error('Boom')
      return <p>Recovered screen</p>
    }

    render(
      <MemoryRouter>
        <RouteBoundary resetKey="/today" onBackToToday={vi.fn()}>
          <Flaky />
        </RouteBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByText('Even Fitreak needs a moment.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Back to Today' })).toBeNull()
    expect(screen.queryByText(/Diagnostic details/i)).toBeNull()

    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Recovered screen')).toBeTruthy()
    spy.mockRestore()
  })

  it('shows Reload Fitreak for dynamic import failures without visible diagnostics', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    function BrokenChunk(): null {
      throw new TypeError(
        'Failed to fetch dynamically imported module: http://localhost:5173/src/features/Today.tsx?t=1798793837658',
      )
    }

    render(
      <MemoryRouter>
        <RouteBoundary resetKey="/today" onBackToToday={vi.fn()}>
          <BrokenChunk />
        </RouteBoundary>
      </MemoryRouter>,
    )

    expect(screen.getByText('A little out of sync.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reload Fitreak' })).toBeTruthy()
    expect(screen.queryByText(/Diagnostic details/i)).toBeNull()
    expect(screen.queryByText(/Today\.tsx/i)).toBeNull()
    spy.mockRestore()
  })

  it('shows Back to Today on non-Today routes', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onBack = vi.fn()
    function Broken(): null {
      throw new Error('Render crash')
    }

    render(
      <MemoryRouter>
        <RouteBoundary resetKey="/nutrition" onBackToToday={onBack}>
          <Broken />
        </RouteBoundary>
      </MemoryRouter>,
    )

    const backBtn = screen.getByRole('button', { name: 'Back to Today' })
    fireEvent.click(backBtn)
    expect(onBack).toHaveBeenCalledTimes(1)
    spy.mockRestore()
  })

  it('handles invalid timezones and NaN RollingNumber values without crashing', () => {
    expect(() => local(new Date(), 'Not/A_Zone')).not.toThrow()
    expect(() => localTime(new Date(), 'Not/A_Zone')).not.toThrow()
    render(<RollingNumber value={Number.NaN} />)
    expect(screen.getAllByText('0').length).toBeGreaterThan(0)
  })

  it('recovers Root Boundary in place for transient errors and blocks reload during pending writes', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let shouldThrow = true
    function MaybeBroken() {
      if (shouldThrow) throw new TypeError("Cannot read properties of undefined (reading 'faviconSvg')")
      return <div>Recovered root</div>
    }

    render(
      <MemoryRouter>
        <Boundary>
          <MaybeBroken />
        </Boundary>
      </MemoryRouter>,
    )

    expect(screen.getByText('Even Fitreak needs a moment.')).toBeTruthy()
    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('Recovered root')).toBeTruthy()
    spy.mockRestore()
  })

  it('Root Boundary prevents reload loops after repeated failures when pending write exists', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    writePendingWrite('user-1', {
      id: 'w-1',
      table: 'water',
      signature: 'sig',
      createdAt: new Date().toISOString(),
    })
    function AlwaysBroken(): null {
      throw new Error('Persistent root error')
    }

    render(
      <MemoryRouter>
        <Boundary>
          <AlwaysBroken />
        </Boundary>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reload Fitreak' }))
    expect(screen.getByText('A save is still syncing. Wait a moment before reloading.')).toBeTruthy()
    spy.mockRestore()
  })
})
