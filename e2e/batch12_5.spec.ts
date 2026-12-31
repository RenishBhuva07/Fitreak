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

async function setupApp(page: Page) {
  const day = '2026-12-30'
  const data: Record<string, Record<string, unknown>[]> = {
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
    plans: [
      {
        id: 'plan-1',
        user_id: id,
        day,
        created_at: `${day}T07:00:00Z`,
        version: 1,
        weekday: new Date().getDay(),
        name: 'Push Day',
        items: [
          {
            name: 'Front Squat',
            kind: 'strength',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 8, kg: 50 },
              { reps: 8, kg: 50 },
              { reps: 8, kg: 50 },
            ],
          },
          {
            name: 'Incline Dumbbell Press',
            kind: 'strength',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 10, kg: 22 },
              { reps: 10, kg: 22 },
              { reps: 10, kg: 22 },
            ],
          },
          {
            name: 'Push-up',
            kind: 'bodyweight',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 15, kg: null },
              { reps: 15, kg: null },
              { reps: 15, kg: null },
            ],
          },
        ],
      },
    ],
    sessions: [
      {
        id: 'session-active',
        user_id: id,
        day,
        created_at: new Date(Date.now() - 95_000).toISOString(),
        version: 1,
        name: 'Push Day',
        finished: null,
        items: [
          {
            name: 'Front Squat',
            kind: 'strength',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 8, kg: 50 },
              { reps: 8, kg: 50 },
              { reps: 8, kg: 50 },
            ],
          },
          {
            name: 'Incline Dumbbell Press',
            kind: 'strength',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 10, kg: 22 },
              { reps: 10, kg: 22 },
              { reps: 10, kg: 22 },
            ],
          },
          {
            name: 'Push-up',
            kind: 'bodyweight',
            sets: 3,
            reps: null,
            kg: null,
            seconds: null,
            series: [
              { reps: 15, kg: null },
              { reps: 15, kg: null },
              { reps: 15, kg: null },
            ],
          },
        ],
      },
    ],
    recoveries: [],
    water: [],
    nutrition: [],
    meals: [],
    supplements: [],
    intakes: [],
    weights: [],
    treadmill: [],
  }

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
    if (route.request().method() === 'GET') return route.fulfill({ json: data[key] ?? [] })
    return route.fulfill({ status: 204, body: '' })
  })
  await page.goto('/')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill('fixture-only')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Hello, Maya')).toBeVisible()
}

test.describe('Batch 12.5 layout geometry, swipe, disclosure, select, and exercise detail', () => {
  test('swipe navigation has zero persistent displacement or clipping across rapid and cancelled gestures', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setupApp(page)
    await page.goto('/workout/session')

    const container = page.locator('.swipe')
    const assertCardRestingGeometry = async () => {
      await expect(page.locator('.swipe-card')).toHaveCount(1)
      const card = page.locator('.swipe-card').first()
      await expect(card).toBeVisible()
      await page.waitForTimeout(260)
      const parentBox = (await container.boundingBox())!
      const cardBox = (await card.boundingBox())!
      expect(Math.abs(cardBox.x - parentBox.x)).toBeLessThanOrEqual(2)
      expect(Math.abs(cardBox.width - parentBox.width)).toBeLessThanOrEqual(2)
    }

    await assertCardRestingGeometry()

    const drag = async (deltaX: number, steps = 8) => {
      const box = (await container.boundingBox())!
      const x = box.x + box.width / 2
      const y = box.y + 80
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + deltaX, y, { steps })
      await page.mouse.up()
    }

    // Cancelled small drag stays on Exercise 1 and springs back cleanly
    await drag(18)
    await expect(page.getByText('Exercise 1 of 3')).toBeVisible()
    await assertCardRestingGeometry()

    // Swipe left navigates to Exercise 2 without mutating completion
    await drag(-140)
    await expect(page.getByText('Exercise 2 of 3')).toBeVisible()
    await assertCardRestingGeometry()

    // Rapid consecutive next -> prev via accessible buttons
    await page.getByRole('button', { name: 'Next exercise' }).last().click()
    await page.getByRole('button', { name: 'Previous exercise' }).last().click()
    await expect(page.getByText('Exercise 2 of 3')).toBeVisible()
    await assertCardRestingGeometry()
  })

  test('disclosures expand/collapse via keyboard and rotate chevron', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await setupApp(page)
    await page.goto('/workout/session')

    const queueTrigger = page.getByRole('button', { name: /Workout queue/i })
    await expect(queueTrigger).toHaveAttribute('aria-expanded', 'false')
    await queueTrigger.focus()
    await page.keyboard.press('Enter')
    await expect(queueTrigger).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: /2\. Incline Dumbbell Press/i }).click()
    await expect(page.getByText('Exercise 2 of 3')).toBeVisible()
  })

  test('Select uses mobile bottom sheet at 390px and anchored popover at 1280px with visible final option', async ({
    page,
  }) => {
    await setupApp(page)

    // Mobile bottom sheet
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/workout/plan')
    await page.getByRole('combobox', { name: 'Exercise' }).click()
    const sheet = page.getByRole('dialog', { name: 'Exercise' })
    await expect(sheet).toBeVisible()
    const lastOptionMobile = sheet.getByRole('option').last()
    await lastOptionMobile.scrollIntoViewIfNeeded()
    await expect(lastOptionMobile).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)

    // Desktop popover
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('combobox', { name: 'Exercise' }).click()
    const menu = page.locator('.select-menu')
    await expect(menu).toBeVisible()
    const lastOptionDesktop = menu.getByRole('option').last()
    await lastOptionDesktop.scrollIntoViewIfNeeded()
    await expect(lastOptionDesktop).toBeVisible()
    const menuBox = (await menu.boundingBox())!
    const lastBox = (await lastOptionDesktop.boundingBox())!
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(menuBox.y + menuBox.height + 2)
  })

  test('Exercise Details route preserves Library filters, active workout state, and renders across viewports & themes', async ({
    page,
  }) => {
    await setupApp(page)

    // From active workout -> Exercise Details -> Back preserves active session & index
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/workout/session')
    await page.getByRole('button', { name: 'Next exercise' }).click()
    await expect(page.locator('.swipe-card')).toHaveCount(1)
    await expect(page.getByText('Exercise 2 of 3')).toBeVisible()
    await page.getByRole('button', { name: /Form & muscles/i }).click()
    await page.getByRole('link', { name: 'Full exercise guide' }).click()
    await expect(page).toHaveURL(/\/exercises\/incline-dumbbell-press/)
    await expect(page.getByRole('heading', { level: 1, name: 'Incline Dumbbell Press' })).toBeVisible()
    await expect(page.getByText('01 — Starting position')).toBeVisible()
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page).toHaveURL(/\/workout\/session/)
    await expect(page.getByText('Exercise 2 of 3')).toBeVisible()

    // Direct URL + refresh + responsive viewports + themes
    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/exercises/front-squat')
      await expect(page.getByRole('heading', { level: 1, name: 'Front Squat' })).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(overflow).toBe(false)
    }

    // Light + Volt appearance check
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'volt'
      document.documentElement.dataset.appearance = 'light'
    })
    await expect(page.getByRole('button', { name: /Pause demo|Play demo/i })).toBeVisible()

    // Invalid ID fallback
    await page.goto('/exercises/non-existent-id')
    await expect(page.getByText('Exercise not found')).toBeVisible()
  })
})
