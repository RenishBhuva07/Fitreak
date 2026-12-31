// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Skeleton } from '../shared/ui'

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
