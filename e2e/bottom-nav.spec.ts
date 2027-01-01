import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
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

async function setupFixture(
  page: Page,
  appearance: 'dark' | 'light' = 'dark',
  theme: 'mint' | 'volt' = 'mint',
) {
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

  await page.addInitScript(
    ({ mode, accent }) => {
      localStorage.setItem('fitreak:appearance', mode)
      localStorage.setItem('theme', accent)
    },
    { mode: appearance, accent: theme },
  )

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
    if (key === 'snapshot') return route.fulfill({ json: data })
    return route.fulfill({ json: {} })
  })
}

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill('demo@example.test')
  await page.getByLabel('Password').fill('TestPass123!')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.locator('.bottom-nav')).toBeVisible()
}

test('Liquid Glass capsule aligns across all five destinations, rapid taps, and back/forward', async ({
  page,
}) => {
  await setupFixture(page, 'light', 'mint')
  await signIn(page)

  const nav = page.locator('.bottom-nav')
  const capsule = nav.locator('.bottom-nav-capsule')
  await expect(capsule).toHaveCount(1)
  await expect(capsule).toHaveAttribute('aria-hidden', 'true')
  await expect(capsule).toHaveAttribute('data-active', 'true')

  const destinations = [
    { label: 'Routine', path: '/workout' },
    { label: 'Intake', path: '/intake' },
    { label: 'Progress', path: '/progress' },
    { label: 'Settings', path: '/settings' },
    { label: 'Today', path: '/today' },
  ]

  for (const dest of destinations) {
    const link = nav.getByRole('link', { name: dest.label })
    await link.click()
    await expect(page).toHaveURL(new RegExp(`${dest.path}$`))
    await expect(link).toHaveAttribute('aria-current', 'page')

    // Wait for capsule transform to settle and verify alignment with active link
    await page.waitForTimeout(400)
    const linkBox = await link.boundingBox()
    const capsuleBox = await capsule.boundingBox()
    expect(linkBox).toBeTruthy()
    expect(capsuleBox).toBeTruthy()
    expect(Math.abs(capsuleBox!.x - linkBox!.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(capsuleBox!.width - linkBox!.width)).toBeLessThanOrEqual(2)
  }

  // Rapid consecutive taps: latest route wins
  await nav.getByRole('link', { name: 'Routine' }).click()
  await nav.getByRole('link', { name: 'Progress' }).click()
  await nav.getByRole('link', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')

  // Browser back & forward
  await page.goBack()
  await expect(page).toHaveURL(/\/progress$/)
  await expect(nav.getByRole('link', { name: 'Progress' })).toHaveAttribute('aria-current', 'page')
  await page.goForward()
  await expect(page).toHaveURL(/\/settings$/)
  await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
})

test('supports all four theme combinations with translucent glass and accessibility', async ({
  page,
}) => {
  const combos: Array<['light' | 'dark', 'mint' | 'volt']> = [
    ['light', 'mint'],
    ['dark', 'mint'],
    ['light', 'volt'],
    ['dark', 'volt'],
  ]

  await setupFixture(page, 'light', 'mint')
  await signIn(page)

  for (const [appearance, theme] of combos) {
    await page.evaluate(
      ({ mode, accent }) => {
        document.documentElement.dataset.appearance = mode
        document.documentElement.dataset.theme = accent
        localStorage.setItem('fitreak:appearance', mode)
        localStorage.setItem('theme', accent)
      },
      { mode: appearance, accent: theme },
    )

    const nav = page.locator('.bottom-nav')
    const styles = await nav.evaluate((el) => {
      const cs = getComputedStyle(el)
      return {
        backgroundColor: cs.backgroundColor,
        backdropFilter: cs.backdropFilter,
        webkitBackdropFilter: cs.getPropertyValue('-webkit-backdrop-filter'),
        borderRadius: cs.borderRadius,
        display: cs.display,
      }
    })
    expect(styles.backdropFilter).toContain('blur(')
    expect(styles.borderRadius).toBe('999px')
    // Must not be fully opaque (alpha < 1)
    expect(styles.backgroundColor).toMatch(/rgba?\([^)]+,\s*0\.[3-7]/)

    const links = nav.locator('.bottom-nav-link')
    const count = await links.count()
    expect(count).toBe(5)
    for (let i = 0; i < count; i++) {
      const box = await links.nth(i).boundingBox()
      expect(box).toBeTruthy()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }

    const axe = await new AxeBuilder({ page }).include('.bottom-nav').analyze()
    expect(axe.violations).toEqual([])
  }
})

test('preserves responsive breakpoints, no horizontal overflow, and reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setupFixture(page, 'dark', 'mint')
  await signIn(page)
  await expect(page.getByRole('heading', { name: 'Hello, Maya' })).toBeVisible()

  // Reduced motion disables capsule transition
  const transition = await page.locator('.bottom-nav-capsule').evaluate((el) => {
    const cs = getComputedStyle(el)
    return { duration: cs.transitionDuration, property: cs.transitionProperty }
  })
  expect(transition.property).toBe('none')
  expect(['0s', '']).toContain(transition.duration)

  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(page.locator('.bottom-nav')).toBeVisible()
    await expect(page.locator('.app-sidebar')).toBeHidden()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow).toBe(false)
  }

  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('.bottom-nav')).toBeHidden()
    await expect(page.locator('.app-sidebar')).toBeVisible()
  }

  // Return to mobile
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.locator('.app-sidebar')).toBeHidden()
})
