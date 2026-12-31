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

async function setupSummaryApp(page: Page, { emptySnapshot = false } = {}) {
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
    plans: [],
    sessions: [
      {
        id: 'sum-1',
        day,
        created_at: '2026-12-30T08:00:00Z',
        finished: '2026-12-30T09:19:41Z',
        version: 2,
        user_id: id,
        name: 'Lower Body Strength',
        items: [
          {
            name: 'Smith Machine Front Squat',
            sets: 3,
            reps: 12,
            kg: 40,
            seconds: 0,
            kind: 'strength',
            series: [
              { reps: 12, kg: 40 },
              { reps: 12, kg: 40 },
              { reps: 12, kg: 40 },
            ],
            result: 'done',
          },
          {
            name: 'Romanian Deadlift',
            sets: 3,
            reps: 10,
            kg: 60,
            seconds: 0,
            kind: 'strength',
            series: [
              { reps: 10, kg: 60 },
              { reps: 10, kg: 60 },
              { reps: 10, kg: 60 },
            ],
            result: 'done',
          },
          {
            name: 'Pull-up',
            sets: 3,
            reps: 8,
            kg: 0,
            seconds: 0,
            kind: 'bodyweight',
            result: 'done',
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
    if (key === 'snapshot') {
      if (emptySnapshot) {
        await new Promise((r) => setTimeout(r, 1500))
      }
      return route.fulfill({ json: data })
    }
    return route.fulfill({ json: [] })
  })
}

test('workout summary layout is full-width, properly proportioned, and free of wrapping/clipping across 320px-1440px', async ({
  page,
}) => {
  await setupSummaryApp(page)
  await page.goto('/')
  await page.getByLabel('Email').fill('demo@example.test')
  await page.getByLabel('Password').fill('TestPass123!')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('link', { name: /Intake/i }).first()).toBeVisible()

  await page.goto('/workout/summary?id=sum-1')
  await expect(page.getByRole('heading', { name: 'Workout summary' })).toBeVisible()
  await expect(page.getByText('1:19:41')).toBeVisible()

  for (const vp of [
    { width: 320, height: 844 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 800 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp)

    const metrics = await page.evaluate(() => {
      const pageEl = document.querySelector('.summary-page')!
      const header = pageEl.querySelector('header')!
      const hero = document.querySelector('.summary-hero')!
      const statsGrid = document.querySelector('.summary-stats-grid')!
      const statCards = Array.from(document.querySelectorAll('.summary-stat-card'))
      const columns = document.querySelector('.summary-columns')!
      const breakdown = document.querySelector('.summary-breakdown')!
      const sidebar = document.querySelector('.summary-sidebar')!
      const durationEl = statCards[0].querySelector('.summary-figure')!
      const exerciseName = document.querySelector('.summary-exercise-name')!
      const ring = document.querySelector('.summary-ring')!
      const ringCenter = document.querySelector('.summary-ring-center')!

      const pageRect = pageEl.getBoundingClientRect()
      const headerRect = header.getBoundingClientRect()
      const heroRect = hero.getBoundingClientRect()
      const statsRect = statsGrid.getBoundingClientRect()
      const colsRect = columns.getBoundingClientRect()
      const breakdownRect = breakdown.getBoundingClientRect()
      const sidebarRect = sidebar.getBoundingClientRect()
      const durationRect = durationEl.getBoundingClientRect()
      const nameRect = exerciseName.getBoundingClientRect()
      const ringRect = ring.getBoundingClientRect()
      const ringCenterRect = ringCenter.getBoundingClientRect()

      const statRows = new Set(statCards.map((c) => Math.round(c.getBoundingClientRect().top)))

      return {
        hasOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        pageCols: getComputedStyle(pageEl).gridTemplateColumns.split(' ').length,
        headerWidth: headerRect.width,
        heroWidth: heroRect.width,
        statsWidth: statsRect.width,
        colsWidth: colsRect.width,
        pageWidth: pageRect.width,
        statRowCount: statRows.size,
        durationHeight: durationRect.height,
        durationLineHeight: parseFloat(getComputedStyle(durationEl).lineHeight),
        breakdownWidth: breakdownRect.width,
        sidebarWidth: sidebarRect.width,
        breakdownTop: breakdownRect.top,
        sidebarTop: sidebarRect.top,
        nameWidth: nameRect.width,
        nameHeight: nameRect.height,
        ringText: ringCenter.textContent?.trim() ?? '',
        ringCenterInside:
          ringCenterRect.left >= ringRect.left - 1 &&
          ringCenterRect.right <= ringRect.right + 1 &&
          ringCenterRect.top >= ringRect.top - 1 &&
          ringCenterRect.bottom <= ringRect.bottom + 1,
      }
    })

    expect(metrics.hasOverflow, `Horizontal overflow at ${vp.width}px`).toBe(false)
    expect(metrics.pageCols, `summary-page must be 1 column at ${vp.width}px`).toBe(1)
    expect(Math.abs(metrics.heroWidth - metrics.statsWidth)).toBeLessThan(2)
    expect(Math.abs(metrics.statsWidth - metrics.colsWidth)).toBeLessThan(2)
    expect(Math.abs(metrics.headerWidth - metrics.heroWidth)).toBeLessThan(2)

    // Duration "1:19:41" must stay on one line
    expect(metrics.durationHeight).toBeLessThanOrEqual(metrics.durationLineHeight * 1.3)

    // Ring must not have redundant "Complete" text and must be contained inside ring
    expect(metrics.ringText).toBe('100%')
    expect(metrics.ringCenterInside).toBe(true)

    // Exercise name must not wrap character-by-character (allow <= 3 natural word-wrapped lines at 320px, <= 2 lines above)
    expect(metrics.nameHeight).toBeLessThanOrEqual(vp.width < 360 ? 60 : 46)

    if (vp.width >= 900) {
      // Desktop: 4-column stats + ~65%/35% two-column lower section
      expect(metrics.statRowCount).toBe(1)
      expect(Math.abs(metrics.breakdownTop - metrics.sidebarTop)).toBeLessThan(2)
      expect(metrics.breakdownWidth / metrics.colsWidth).toBeGreaterThan(0.58)
      expect(metrics.sidebarWidth / metrics.colsWidth).toBeLessThan(0.4)
      expect(metrics.nameWidth).toBeGreaterThan(250)
    } else if (vp.width >= 768) {
      // Tablet: 4-column stats + single-column lower section
      expect(metrics.statRowCount).toBe(1)
      expect(metrics.sidebarTop).toBeGreaterThan(metrics.breakdownTop)
    } else {
      // Mobile: 2x2 stats grid + single-column lower section
      expect(metrics.statRowCount).toBe(2)
      expect(metrics.sidebarTop).toBeGreaterThan(metrics.breakdownTop)
    }
  }
})

test('workout summary skeleton mirrors loaded layout width and grid structure', async ({
  page,
}) => {
  await setupSummaryApp(page, { emptySnapshot: true })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/workout/summary?id=sum-1')
  await page.getByLabel('Email').fill('demo@example.test')
  await page.getByLabel('Password').fill('TestPass123!')
  await page.getByRole('button', { name: 'Sign in' }).click()

  const skeleton = page.locator('[aria-label="Loading Workout Summary"]')
  await expect(skeleton).toBeVisible()

  const skelLayout = await page.evaluate(() => {
    const hero = document.querySelector('.summary-hero')!
    const stats = document.querySelector('.summary-stats-grid')!
    const cols = document.querySelector('.summary-columns')!
    return {
      heroWidth: hero.getBoundingClientRect().width,
      statsWidth: stats.getBoundingClientRect().width,
      colsWidth: cols.getBoundingClientRect().width,
      statCount: document.querySelectorAll('.summary-stat-card').length,
    }
  })

  expect(skelLayout.statCount).toBe(4)
  expect(Math.abs(skelLayout.heroWidth - skelLayout.statsWidth)).toBeLessThan(2)
  expect(Math.abs(skelLayout.statsWidth - skelLayout.colsWidth)).toBeLessThan(2)
  expect(skelLayout.heroWidth).toBeGreaterThan(900)
})
