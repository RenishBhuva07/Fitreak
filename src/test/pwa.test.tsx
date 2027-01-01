// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router'
import { Skeleton } from '../shared/ui'
import { UpdateDialog } from '../app/UpdateDialog'
import Updates from '../app/Updates'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('PWA manifest, icons, and hosting headers', () => {
  it('declares separate any and maskable icons that exist on disk', () => {
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as {
      icons: Array<{ src: string; sizes: string; purpose: string }>
    }
    const anyIcons = manifest.icons.filter((i) => i.purpose === 'any')
    const maskableIcons = manifest.icons.filter((i) => i.purpose === 'maskable')
    expect(anyIcons.length).toBeGreaterThanOrEqual(2)
    expect(maskableIcons.length).toBeGreaterThanOrEqual(2)
    expect(manifest.icons.some((i) => i.purpose === 'any maskable')).toBe(false)

    for (const icon of manifest.icons) {
      expect(existsSync('public' + icon.src)).toBe(true)
    }
  })

  it('maintains identical app identity across Mint Pulse and Volt manifests and valid icon assets', () => {
    const mintManifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as {
      id: string
      scope: string
      start_url: string
      name: string
      short_name: string
      display: string
      icons: Array<{ src: string; sizes: string; purpose: string }>
    }
    const voltManifest = JSON.parse(readFileSync('public/manifest-volt.webmanifest', 'utf8')) as typeof mintManifest

    expect(voltManifest.id).toBe(mintManifest.id)
    expect(voltManifest.scope).toBe(mintManifest.scope)
    expect(voltManifest.start_url).toBe(mintManifest.start_url)
    expect(voltManifest.name).toBe(mintManifest.name)
    expect(voltManifest.short_name).toBe(mintManifest.short_name)
    expect(voltManifest.display).toBe(mintManifest.display)

    const checks: Array<{ file: string; size: number; fg: [number, number, number]; maskable?: boolean }> = [
      { file: 'public/icons/180.png', size: 180, fg: [39, 242, 190] },
      { file: 'public/icons/192.png', size: 192, fg: [39, 242, 190] },
      { file: 'public/icons/512.png', size: 512, fg: [39, 242, 190] },
      { file: 'public/icons/192-maskable.png', size: 192, fg: [39, 242, 190], maskable: true },
      { file: 'public/icons/512-maskable.png', size: 512, fg: [39, 242, 190], maskable: true },
      { file: 'public/icons/180-volt.png', size: 180, fg: [221, 247, 48] },
      { file: 'public/icons/192-volt.png', size: 192, fg: [221, 247, 48] },
      { file: 'public/icons/512-volt.png', size: 512, fg: [221, 247, 48] },
      { file: 'public/icons/192-maskable-volt.png', size: 192, fg: [221, 247, 48], maskable: true },
      { file: 'public/icons/512-maskable-volt.png', size: 512, fg: [221, 247, 48], maskable: true },
    ]

    for (const { file, size, fg, maskable } of checks) {
      const png = PNG.sync.read(readFileSync(file))
      expect(png.width).toBe(size)
      expect(png.height).toBe(size)
      let foundFg = false
      const safeMargin = Math.floor(size * 0.1)
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4
          const isFg = png.data[i] === fg[0] && png.data[i + 1] === fg[1] && png.data[i + 2] === fg[2]
          if (isFg) {
            foundFg = true
            if (maskable) {
              expect(x).toBeGreaterThanOrEqual(safeMargin)
              expect(x).toBeLessThan(size - safeMargin)
              expect(y).toBeGreaterThanOrEqual(safeMargin)
              expect(y).toBeLessThan(size - safeMargin)
            }
          }
        }
      }
      expect(foundFg).toBe(true)
    }

    expect(readFileSync('public/icons/favicon.svg', 'utf8')).toContain('#27f2be')
    expect(readFileSync('public/icons/favicon-volt.svg', 'utf8')).toContain('#ddf730')
    expect(existsSync('public/icons/favicon.ico')).toBe(true)
    expect(existsSync('public/icons/favicon-volt.ico')).toBe(true)
  })

  it('configures security headers, no-cache sw.js, and SPA rewrites in vercel.json', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      rewrites: Array<{ source: string; destination: string }>
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
    }
    expect(vercel.rewrites[0].destination).toBe('/index.html')
    const swHeaders = vercel.headers.find((h) => h.source === '/sw.js')?.headers ?? []
    expect(swHeaders.some((h) => h.key === 'Cache-Control' && h.value.includes('no-store'))).toBe(true)

    const globalHeaders = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []
    expect(globalHeaders.some((h) => h.key === 'Content-Security-Policy')).toBe(true)
    expect(globalHeaders.some((h) => h.key === 'X-Content-Type-Options')).toBe(true)
  })
})

describe('Contextual Skeleton loader', () => {
  it('renders contextual hero and tile placeholders with aria-busy', () => {
    const { container } = render(<Skeleton />)
    expect(screen.getByLabelText('Loading Fitreak').getAttribute('aria-busy')).toBe('true')
    expect(container.querySelector('.skeleton-hero')).toBeTruthy()
    expect(container.querySelectorAll('.skeleton-tile')).toHaveLength(6)
  })
})

function mockDialogMethods() {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  })
}

describe('UpdateDialog', () => {
  beforeEach(() => {
    mockDialogMethods()
  })

  it('renders premium copy, illustration, and accessible actions when open', () => {
    const onApply = vi.fn()
    const onDismiss = vi.fn()
    const { container } = render(
      <UpdateDialog open applying={false} onApply={onApply} onDismiss={onDismiss} />,
    )

    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText('THE NEXT EVOLUTION')).toBeTruthy()
    expect(screen.getByText('New Fitreak is waiting for you.')).toBeTruthy()
    expect(screen.getByText('A little better. A little stronger. Ready when you are.')).toBeTruthy()
    expect(container.querySelector('.update-illustration svg')).toBeTruthy()

    const cta = screen.getByRole('button', { name: /Say Hello!/i })
    expect(cta.getAttribute('aria-describedby')).toBeTruthy()
    fireEvent.click(cta)
    expect(onApply).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('disables actions and prevents cancel dismissal while applying', () => {
    const onApply = vi.fn()
    const onDismiss = vi.fn()
    render(<UpdateDialog open applying error="" onApply={onApply} onDismiss={onDismiss} />)

    const dialog = screen.getByRole('dialog')
    const cta = screen.getByRole('button', { name: /Updating/i }) as HTMLButtonElement
    expect(cta.disabled).toBe(true)
    expect(cta.getAttribute('aria-busy')).toBe('true')
    expect((screen.getByRole('button', { name: 'Maybe later' }) as HTMLButtonElement).disabled).toBe(
      true,
    )

    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(onDismiss).not.toHaveBeenCalled()
  })
})

describe('Updates safe lifecycle', () => {
  beforeEach(() => {
    mockDialogMethods()
    localStorage.clear()
    vi.stubEnv('PROD', true)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    localStorage.clear()
  })

  function setupServiceWorker(waitingWorker: Partial<ServiceWorker> | null) {
    const listeners = new Map<string, Set<EventListener>>()
    const swContainer = {
      controller: {} as ServiceWorker,
      register: vi.fn().mockResolvedValue({
        waiting: waitingWorker,
        addEventListener: vi.fn(),
      }),
      addEventListener: vi.fn((type: string, cb: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set())
        listeners.get(type)!.add(cb)
      }),
      removeEventListener: vi.fn((type: string, cb: EventListener) => {
        listeners.get(type)?.delete(cb)
      }),
    }
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: swContainer,
    })
    return {
      swContainer,
      emitControllerChange: () => {
        for (const cb of listeners.get('controllerchange') ?? []) {
          cb(new Event('controllerchange'))
        }
      },
    }
  }

  it('defers during active workout execution and pending persistence, then activates safely once', async () => {
    const postMessage = vi.fn()
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    const { emitControllerChange } = setupServiceWorker({ postMessage })

    localStorage.setItem('fitreak:pending:user-1', JSON.stringify({ id: '1', table: 'water' }))

    function NavHelper() {
      const navigate = useNavigate()
      return (
        <div>
          <button type="button" onClick={() => navigate('/today')}>
            Go Today
          </button>
          <button type="button" onClick={() => navigate('/intake')}>
            Go Intake
          </button>
        </div>
      )
    }

    render(
      <MemoryRouter initialEntries={['/workout/session/123']}>
        <Updates />
        <Routes>
          <Route path="*" element={<NavHelper />} />
        </Routes>
      </MemoryRouter>,
    )

    await act(async () => {
      await Promise.resolve()
    })
    // Blocked on workout session route
    expect(screen.queryByRole('dialog')).toBeNull()

    // Navigate to /today — still blocked by pending persistence
    fireEvent.click(screen.getByText('Go Today'))
    expect(screen.queryByRole('dialog')).toBeNull()

    // Clear pending persistence and navigate to /intake — now dialog appears
    localStorage.removeItem('fitreak:pending:user-1')
    fireEvent.click(screen.getByText('Go Intake'))
    expect(screen.getByRole('dialog')).toBeTruthy()

    // Click Say Hello! -> sends activate once and reloads once on controllerchange
    fireEvent.click(screen.getByRole('button', { name: /Say Hello!/i }))
    expect(postMessage).toHaveBeenCalledTimes(1)
    expect(postMessage).toHaveBeenCalledWith('activate')

    act(() => {
      emitControllerChange()
      emitControllerChange()
    })
    expect(reload).toHaveBeenCalledTimes(1)

    vi.unstubAllGlobals()
  })

  it('defers when a form is dirty and dismisses on Maybe later', async () => {
    const postMessage = vi.fn()
    setupServiceWorker({ postMessage })

    render(
      <MemoryRouter initialEntries={['/today']}>
        <Updates />
        <form>
          <input aria-label="Food" />
        </form>
      </MemoryRouter>,
    )

    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByRole('dialog')).toBeTruthy()

    // Dismissing hides the dialog
    fireEvent.click(screen.getByRole('button', { name: 'Maybe later' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
