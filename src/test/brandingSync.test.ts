// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BRAND_ASSETS,
  resetBrandingSyncForTests,
  syncDocumentBranding,
} from '../shared/branding'

afterEach(() => {
  resetBrandingSyncForTests()
  document.head.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('DOM branding link replacement & deduplication', () => {
  it('replaces favicon link elements on theme change and skips DOM mutation when unchanged', () => {
    syncDocumentBranding('mint')
    const mintSvg = document.getElementById('fitreak-favicon-svg')
    const mintIco = document.getElementById('fitreak-favicon-ico')
    const mintApple = document.getElementById('fitreak-apple-icon')
    const mintManifest = document.getElementById('fitreak-manifest')

    expect(mintSvg?.getAttribute('href')).toBe(BRAND_ASSETS.mint.faviconSvg)
    expect(mintIco?.getAttribute('href')).toBe(BRAND_ASSETS.mint.faviconIco)

    // Re-applying same theme must NOT replace DOM nodes
    syncDocumentBranding('mint')
    expect(document.getElementById('fitreak-favicon-svg')).toBe(mintSvg)
    expect(document.getElementById('fitreak-favicon-ico')).toBe(mintIco)
    expect(document.getElementById('fitreak-apple-icon')).toBe(mintApple)
    expect(document.getElementById('fitreak-manifest')).toBe(mintManifest)

    // Switching to Volt MUST replace DOM nodes so browsers re-evaluate favicons
    syncDocumentBranding('volt')
    const voltSvg = document.getElementById('fitreak-favicon-svg')
    const voltIco = document.getElementById('fitreak-favicon-ico')
    expect(voltSvg).not.toBe(mintSvg)
    expect(voltIco).not.toBe(mintIco)
    expect(voltSvg?.getAttribute('href')).toBe(BRAND_ASSETS.volt.faviconSvg)
    expect(voltIco?.getAttribute('href')).toBe(BRAND_ASSETS.volt.faviconIco)
    expect(document.getElementById('fitreak-apple-icon')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.appleTouchIcon,
    )
    expect(document.getElementById('fitreak-manifest')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.manifest,
    )
  })

  it('removes duplicate branding link elements in head', () => {
    const dup1 = document.createElement('link')
    dup1.rel = 'icon'
    dup1.href = '/icons/old-1.svg'
    const dup2 = document.createElement('link')
    dup2.rel = 'icon'
    dup2.href = '/icons/old-2.svg'
    document.head.append(dup1, dup2)

    syncDocumentBranding('volt')
    expect(document.head.querySelectorAll('link[rel="icon"]')).toHaveLength(1)
    expect(document.head.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
      BRAND_ASSETS.volt.faviconSvg,
    )
  })
})

describe('Service worker lifecycle branding synchronization', () => {
  it('syncs on ready, controllerchange, and rapid consecutive theme changes without stale overrides', async () => {
    const listeners = new Map<string, Set<EventListener>>()
    const controllerPostMessage = vi.fn()
    const activePostMessage = vi.fn()
    let resolveReady!: (reg: { active: { postMessage: typeof activePostMessage } }) => void
    const readyPromise = new Promise<{ active: { postMessage: typeof activePostMessage } }>(
      (resolve) => {
        resolveReady = resolve
      },
    )

    const swMock = {
      controller: { postMessage: controllerPostMessage } as unknown as ServiceWorker,
      ready: readyPromise as unknown as Promise<ServiceWorkerRegistration>,
      addEventListener: vi.fn((type: string, fn: EventListener) => {
        if (!listeners.has(type)) listeners.set(type, new Set())
        listeners.get(type)!.add(fn)
      }),
      removeEventListener: vi.fn((type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn)
      }),
    }

    vi.stubGlobal('navigator', { ...navigator, serviceWorker: swMock })

    // Rapid consecutive changes before ready resolves
    syncDocumentBranding('mint')
    syncDocumentBranding('volt')
    syncDocumentBranding('mint')
    syncDocumentBranding('volt')

    expect(listeners.get('controllerchange')?.size).toBe(1)

    resolveReady({ active: { postMessage: activePostMessage } })
    await Promise.resolve()
    await Promise.resolve()

    // Ready callback must send the LATEST theme ('volt'), not a stale 'mint'
    expect(activePostMessage).toHaveBeenCalledTimes(1)
    expect(activePostMessage).toHaveBeenLastCalledWith({ type: 'SET_THEME', theme: 'volt' })

    // Simulate controllerchange
    for (const fn of listeners.get('controllerchange') ?? []) {
      fn(new Event('controllerchange'))
    }
    expect(controllerPostMessage).toHaveBeenLastCalledWith({ type: 'SET_THEME', theme: 'volt' })
  })
})

describe('Service worker theme persistence across termination & cache cleanup', () => {
  function createCacheStorageMock(initial = new Map<string, Map<string, string>>()) {
    return {
      async open(name: string) {
        if (!initial.has(name)) initial.set(name, new Map())
        const store = initial.get(name)!
        return {
          async put(key: string, res: Response) {
            store.set(key, await res.text())
          },
          async match(key: string) {
            const val = store.get(key)
            return val !== undefined ? new Response(val) : undefined
          },
          async addAll() {
            return undefined
          },
        }
      },
      async keys() {
        return [...initial.keys()]
      },
      async delete(name: string) {
        return initial.delete(name)
      },
    }
  }

  function loadWorker(cacheStorage: ReturnType<typeof createCacheStorageMock>) {
    const handlers = new Map<string, (event: unknown) => void>()
    const showNotification = vi.fn().mockResolvedValue(undefined)
    const workerSrc = readFileSync('scripts/worker.js', 'utf8')
    const sandbox = {
      shell: ['/index.html'],
      version: 'fitreak-v2',
      caches: cacheStorage,
      Response,
      URL,
      location: { origin: 'https://fitreak.app' },
      self: {
        addEventListener(type: string, fn: (event: unknown) => void) {
          handlers.set(type, fn)
        },
        skipWaiting: vi.fn().mockResolvedValue(undefined),
        clients: { claim: vi.fn().mockResolvedValue(undefined) },
        registration: { showNotification },
      },
    }
    vm.runInNewContext(workerSrc, sandbox)
    return { handlers, showNotification }
  }

  it('persists theme across simulated SW restart, ignores invalid themes, and survives activate cleanup', async () => {
    const backingStore = new Map<string, Map<string, string>>()
    backingStore.set('fitreak-old-shell', new Map([['/index.html', 'old']]))
    const cachesMock = createCacheStorageMock(backingStore)

    // Instance 1: receives SET_THEME 'volt' and an invalid message
    const w1 = loadWorker(cachesMock)
    const waitPromises: Promise<unknown>[] = []
    w1.handlers.get('message')?.({
      data: { type: 'SET_THEME', theme: 'volt' },
      waitUntil: (p: Promise<unknown>) => waitPromises.push(p),
    })
    w1.handlers.get('message')?.({
      data: { type: 'SET_THEME', theme: 'neon-invalid' },
      waitUntil: (p: Promise<unknown>) => waitPromises.push(p),
    })
    await Promise.all(waitPromises)

    // Activate runs cache cleanup -> old shell deleted, fitreak-branding-v1 preserved
    const activatePromises: Promise<unknown>[] = []
    w1.handlers.get('activate')?.({
      waitUntil: (p: Promise<unknown>) => activatePromises.push(p),
    })
    await Promise.all(activatePromises)

    expect(backingStore.has('fitreak-old-shell')).toBe(false)
    expect(backingStore.has('fitreak-branding-v1')).toBe(true)

    // Instance 2: simulated SW termination & restart (fresh JS memory, same CacheStorage)
    const w2 = loadWorker(cachesMock)
    const pushPromises: Promise<unknown>[] = []
    w2.handlers.get('push')?.({
      data: { json: () => ({ body: 'Time to train', tag: 'workout' }) },
      waitUntil: (p: Promise<unknown>) => pushPromises.push(p),
    })
    await Promise.all(pushPromises)

    expect(w2.showNotification).toHaveBeenCalledWith('Fitreak', {
      body: 'Time to train',
      tag: 'workout',
      icon: '/icons/192-volt.png',
    })
  })

  it('falls back safely to Mint Pulse notification icon when CacheStorage throws', async () => {
    const brokenCaches = {
      open: vi.fn().mockRejectedValue(new Error('Storage unavailable')),
      keys: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockResolvedValue(true),
    }
    const w = loadWorker(brokenCaches as unknown as ReturnType<typeof createCacheStorageMock>)
    const pushPromises: Promise<unknown>[] = []
    w.handlers.get('push')?.({
      data: { json: () => ({ body: 'Hydrate', tag: 'water' }) },
      waitUntil: (p: Promise<unknown>) => pushPromises.push(p),
    })
    await Promise.all(pushPromises)

    expect(w.showNotification).toHaveBeenCalledWith('Fitreak', {
      body: 'Hydrate',
      tag: 'water',
      icon: '/icons/192.png',
    })
  })
})
