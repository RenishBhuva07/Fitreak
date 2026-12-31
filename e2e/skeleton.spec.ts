import { test, expect, type Page } from '@playwright/test'
import { blank } from '../src/shared/model'

const id = '00000000-0000-4000-8000-000000000001'
const user = {
  id,
  email: 'demo@example.test',
  role: 'authenticated',
  aud: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-12-01T10:00:00Z',
}
const day = '2026-12-30'

async function setupDelayedSnapshot(page: Page, delayMs: number, appearance: 'dark' | 'light' = 'dark') {
  const data = {
    profiles: [
      {
        ...blank(),
        step: 11,
        day,
        version: 1,
        id,
        name: 'Maya',
        objective: 'Build strength',
        water: 2500,
        calories: 2200,
        height: 165,
        baseline: 64,
      },
    ],
    goal_history: [],
    plans: [],
    sessions: [],
    recoveries: [],
    water: [{ id, created_at: new Date().toISOString(), day, ml: 1250 }],
    nutrition: [],
    meals: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
  }

  await page.addInitScript((mode) => {
    localStorage.setItem('fitreak:appearance', mode)
  }, appearance)

  await page.route('https://fixture.invalid/**', async (route) => {
    const url = new URL(route.request().url())
    const key = url.pathname.split('/').pop()!
    if (key === 'token') {
      return route.fulfill({
        json: {
          access_token: 'test.access.token',
          refresh_token: 'test',
          expires_in: 3600,
          user,
          token_type: 'bearer',
        },
      })
    }
    if (key === 'user') return route.fulfill({ json: user })
    if (key === 'snapshot') {
      await new Promise((r) => setTimeout(r, delayMs))
      return route.fulfill({ json: data })
    }
    return route.fulfill({ json: {} })
  })
}

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill('demo@example.test')
  await page.getByLabel('Password').fill('TestPass123!')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('desktop Today skeleton matches AppShell and wide layout width', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await setupDelayedSnapshot(page, 900, 'dark')
  await signIn(page)

  // Skeleton should render inside AppShell with sidebar visible and wide main container
  await expect(page.locator('.app-sidebar')).toBeVisible()
  const skeletonScreen = page.locator('[aria-busy="true"]')
  await expect(skeletonScreen).toBeVisible()
  await expect(page.locator('main .wide')).toBeVisible()
  await expect(page.locator('main .skeleton-tile')).toHaveCount(6)

  // No visible "Loading…" text or redundant brand inside main
  await expect(page.locator('main')).not.toContainText('Loading…')

  const skeletonBox = await page.locator('main#main-content').boundingBox()
  expect(skeletonBox).toBeTruthy()
  expect(skeletonBox!.width).toBeGreaterThan(900)

  // Transition to loaded content with matching width
  await expect(page.getByRole('heading', { name: 'Hello, Maya' })).toBeVisible({ timeout: 5000 })
  const loadedBox = await page.locator('main#main-content').boundingBox()
  expect(loadedBox).toBeTruthy()
  expect(Math.abs(loadedBox!.width - skeletonBox!.width)).toBeLessThanOrEqual(2)
})

test('tablet and mobile Today skeleton in light theme preserve responsive nav', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await setupDelayedSnapshot(page, 800, 'light')
  await signIn(page)

  await expect(page.locator('.app-sidebar')).toBeVisible()
  await expect(page.locator('main .wide')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hello, Maya' })).toBeVisible({ timeout: 5000 })

  // Mobile viewport
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.locator('main .skeleton-tile')).toHaveCount(6)
  await expect(page.getByRole('heading', { name: 'Hello, Maya' })).toBeVisible({ timeout: 5000 })
})
