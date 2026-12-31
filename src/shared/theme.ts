import { syncDocumentBranding } from './branding'

export type Appearance = 'system' | 'dark' | 'light'
export type AccentTheme = 'mint' | 'volt'

export const APPEARANCE_STORAGE_KEY = 'fitreak:appearance'
export const APPEARANCE_EVENT = 'fitreak:appearance-change'
export const THEME_STORAGE_KEY = 'theme'

export function readTheme(): AccentTheme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'volt' ? 'volt' : 'mint'
  } catch {
    return 'mint'
  }
}

export function readAppearance(): Appearance {
  try {
    const val = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    if (val === 'light' || val === 'dark' || val === 'system') return val
  } catch {
    /* storage blocked */
  }
  return 'system'
}

export function writeAppearance(mode: Appearance): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, mode)
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, { detail: mode }))
}

export function resolveAppearance(mode: Appearance): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return 'dark'
}

export function applyThemeAttributes(mode: Appearance, theme: AccentTheme): 'light' | 'dark' {
  const resolved = resolveAppearance(mode)
  const root = document.documentElement
  root.dataset.appearance = resolved
  root.dataset.theme = theme
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  const fallback =
    resolved === 'light'
      ? theme === 'volt'
        ? '#F8F8F4'
        : '#F6F8F7'
      : theme === 'volt'
        ? '#090A08'
        : '#090D0C'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg || fallback)
  syncDocumentBranding(theme)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    /* storage blocked */
  }
  return resolved
}
