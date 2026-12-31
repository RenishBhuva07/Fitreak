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
const now = new Date()
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

async function setupWaterApp(
  page: Page,
  {
    initialMl = 500,
    reduce = false,
    theme = 'mint' as 'mint' | 'volt',
  } = {},
) {
  const data: Record<string, Record<string, unknown>[]> = {
    profiles: [
      {
        ...blank(),
        step: 11,
        day: today,
        version: 1,
        id,
        name: 'Maya',
        objective: 'Build strength',
        water: 2000,
        calories: 2200,
        height: 165,
        baseline: 64,
        theme,
        reduce,
      },
    ],
    goal_history: [],
    plans: [],
    sessions: [],
    recoveries: [],
    water:
      initialMl > 0
        ? [{ id: 'w-init', created_at: new Date().toISOString(), day: today, ml: initialMl, version: 1, user_id: id }]
        : [],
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
    const method = route.request().method()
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
    if (method === 'POST' || method === 'PATCH') {
      const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>
      const row = {
        id: `w-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        created_at: new Date().toISOString(),
        version: 1,
        user_id: id,
        ...body,
      }
      if (key === 'water') data.water = [row, ...data.water]
      return route.fulfill({ json: [row] })
    }
    return route.fulfill({ json: [] })
  })
}

async function signInAndOpenWater(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill('demo@example.test')
  await page.getByLabel('Password').fill('TestPass123!')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('link', { name: /Intake/i }).first()).toBeVisible()
  await page.goto('/water')
  await expect(page.getByRole('heading', { name: 'Water' })).toBeVisible()
}

test('water flow waves animate continuously, survive rapid intake additions, and adapt to themes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // Even with legacy app-level reduce: true, water wave animation must run
  await setupWaterApp(page, { initialMl: 500, reduce: true, theme: 'mint' })
  await signInAndOpenWater(page)

  const wave = page.locator('.liquid svg')
  const liquid = page.locator('.liquid')

  await expect(wave).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-reduce', 'false')

  // Sample computed transform, seamless 8s wave loop, vertical transition, and Web Animations state
  const sample1 = await page.evaluate(() => {
    const liquidEl = document.querySelector('.liquid')!
    const el = document.querySelector('.liquid svg')!
    const liquidStyle = getComputedStyle(liquidEl)
    const waveStyle = getComputedStyle(el)
    const anim = el.getAnimations()[0]
    return {
      transform: waveStyle.transform,
      animationName: waveStyle.animationName,
      animationDuration: waveStyle.animationDuration,
      animationIterationCount: waveStyle.animationIterationCount,
      liquidTransitionProperty: liquidStyle.transitionProperty,
      liquidTransitionDuration: liquidStyle.transitionDuration,
      playState: anim?.playState,
      currentTime: Number(anim?.currentTime ?? 0),
      startTime: Number(anim?.startTime ?? 0),
    }
  })

  expect(sample1.playState).toBe('running')
  expect(sample1.animationName).toBe('wave')
  expect(sample1.animationDuration).toBe('8s')
  expect(sample1.animationIterationCount).toBe('infinite')
  expect(sample1.liquidTransitionProperty).toContain('transform')
  expect(parseFloat(sample1.liquidTransitionDuration)).toBeGreaterThan(0)

  await page.waitForTimeout(350)

  const sample2 = await page.evaluate(() => {
    const el = document.querySelector('.liquid svg')!
    const anim = el.getAnimations()[0]
    return {
      transform: getComputedStyle(el).transform,
      currentTime: Number(anim?.currentTime ?? 0),
      startTime: Number(anim?.startTime ?? 0),
    }
  })

  expect(sample2.transform).not.toBe(sample1.transform)
  expect(sample2.currentTime).toBeGreaterThan(sample1.currentTime)
  expect(sample2.startTime).toBe(sample1.startTime)

  // Rapid consecutive additions update level without resetting horizontal wave animation
  const initialLiquidTransform = await liquid.evaluate((el) => el.style.transform)
  await page.getByRole('button', { name: '+250 ml' }).click()
  await page.getByRole('button', { name: '+500 ml' }).click()
  await expect(page.getByText(/62% of 2000 ml/)).toBeVisible()

  const afterRapid = await page.evaluate(() => {
    const el = document.querySelector('.liquid') as HTMLElement
    const svg = document.querySelector('.liquid svg')!
    const anim = svg.getAnimations()[0]
    return {
      liquidInlineTransform: el.style.transform,
      playState: anim?.playState,
      startTime: Number(anim?.startTime ?? 0),
    }
  })

  expect(afterRapid.liquidInlineTransform).not.toBe(initialLiquidTransform)
  expect(afterRapid.playState).toBe('running')
  expect(afterRapid.startTime).toBe(sample1.startTime)

  // Theme-aware liquid color verification (Mint -> Volt)
  const mintFill = await wave.evaluate((el) => getComputedStyle(el).fill)
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'volt'
  })
  const voltFill = await wave.evaluate((el) => getComputedStyle(el).fill)
  expect(voltFill).not.toBe(mintFill)
})

test('water visualization respects reduced motion and renders cleanly across mobile, tablet, and desktop', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await setupWaterApp(page, { initialMl: 1000, reduce: false, theme: 'mint' })
  await signInAndOpenWater(page)

  for (const vp of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(vp)
    await expect(page.getByText(/50% of 2000 ml/)).toBeVisible()
    const state = await page.evaluate(() => {
      const svg = document.querySelector('.liquid svg')!
      return {
        animationName: getComputedStyle(svg).animationName,
        hasHorizontalOverflow:
          document.documentElement.scrollWidth > document.documentElement.clientWidth,
      }
    })
    expect(state.animationName).toBe('none')
    expect(state.hasHorizontalOverflow).toBe(false)
  }
})
