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
async function fixture(page: Page, ready = false, loseStarterAcknowledgment = false) {
  const data: Record<string, Record<string, unknown>[]> = Object.fromEntries(
    [
      'profiles',
      'goal_history',
      'plans',
      'sessions',
      'recoveries',
      'water',
      'nutrition',
      'meals',
      'remembered_foods',
      'supplements',
      'intakes',
      'weights',
      'treadmill',
    ].map((t) => [t, []]),
  )
  if (ready) {
    data.profiles.push({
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
    })
    data.plans.push({
      id,
      day,
      version: 1,
      name: 'Upper body',
      created_at: day + 'T08:00:00Z',
      weekday: 2,
      items: ['Curl', 'Push-up', 'Bent-over row', 'Overhead press'].map((name) => ({
        name,
        sets: 3,
        reps: 10,
        kg: 0,
        seconds: 0,
      })),
    })
    data.water.push({ id, created_at: new Date().toISOString(), day, ml: 1250 })
    data.nutrition.push({ id, day, kcal: 840, name: 'Lunch', quantity: 1, unit: 'bowl' })
  }
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00'))
  await page.route('https://fixture.invalid/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      key = url.pathname.split('/').pop()!
    const reply = (json: unknown) => route.fulfill({ json })
    if (key === 'token')
      return reply({
        access_token: 'test.access.token',
        refresh_token: 'test',
        expires_in: 3600,
        user,
        token_type: 'bearer',
      })
    if (key === 'user') return reply(user)
    if (key === 'logout') return reply({})
    if (key === 'apply_starter_routine') {
      const body = req.postDataJSON()
      for (const plan of body.template) {
        if (
          body.selected_days.includes(plan.weekday) &&
          !data.plans.some((p) => p.weekday === plan.weekday)
        )
          data.plans.push({ ...plan, id: crypto.randomUUID(), day, created_at: day, version: 1 })
      }
      Object.assign(data.profiles[0], { step: 11, starter_weekdays: body.selected_days })
      if (loseStarterAcknowledgment) {
        loseStarterAcknowledgment = false
        return route.fulfill({ status: 500, json: { message: 'Response lost after commit' } })
      }
      return reply(null)
    }
    if (key === 'snapshot') return reply(data)
    if (key === 'save_profile_with_goal_history') {
      const body = req.postDataJSON()
      const prev = data.profiles.find((x) => x.id === body.profile_id)
      if (!prev || prev.version !== body.expected_version) {
        return route.fulfill({ status: 409, json: { message: 'Conflict' } })
      }
      const next = { ...prev, ...body.fields, version: (prev.version as number) + 1 }
      data.profiles.splice(data.profiles.indexOf(prev), 1, next)
      let goalRow: Record<string, unknown> | null = null
      if (
        next.step === 11 &&
        (next.water as number) > 0 &&
        (next.calories as number) > 0 &&
        (next.water !== prev.water || next.calories !== prev.calories || !data.goal_history.length)
      ) {
        goalRow = {
          id: crypto.randomUUID(),
          user_id: id,
          day: body.goal_day,
          created_at: new Date().toISOString(),
          version: 1,
          water: next.water,
          calories: next.calories,
        }
        data.goal_history.unshift(goalRow)
      }
      return reply({ profile: next, goal_history: goalRow })
    }
    const rows = data[key]
    if (!rows) throw Error(key)
    const prev = rows.find((x) => 'eq.' + x.id === url.searchParams.get('id'))
    const row = {
      id: crypto.randomUUID(),
      version: 1,
      created_at: new Date().toISOString(),
      ...prev,
      ...req.postDataJSON(),
    }
    if (prev) rows.splice(rows.indexOf(prev), 1)
    if (req.method() !== 'DELETE') rows.unshift(row)
    return reply(row)
  })
  await page.goto('/')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill('fixture-only')
  await page.getByRole('button', { name: 'Sign in' }).click()
  return { data, errors }
}
test('account, onboarding, resume, undo and daily logs', async ({ page, context }) => {
  const { data, errors } = await fixture(page)
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  const fill = (name: string, value: string) => page.getByLabel(name, { exact: true }).fill(value)
  await click('Get started')
  for (const [label, value] of [
    ['Display name', 'Maya'],
    ['Height (cm)', '165'],
    ['Starting weight (kg)', '64'],
    ['Personal objective', 'Build strength'],
    ['Target (kg, optional)', ''],
    ['Water (ml)', '2500'],
    ['Energy (kcal)', '2200'],
    ['Monday', ''],
    ['Workout', ''],
  ]) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible()
    if (value) await fill(label, value)
    await click('Continue')
  }
  await click('Open Today')
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  await expect(page.getByText('Chest & Triceps A')).toBeVisible()
  await expect(page.locator('.tally')).toHaveText(/0\s*\/ 5/)
  await page.goto('/workout/plan')
  await fill('Wednesday workout name', 'Upper body')
  await click('Add exercise')
  await click('Add exercise')
  await click('Save plan')
  await expect.poll(() => data.plans.find((plan) => plan.weekday === 2)?.name).toBe('Upper body')
  await page.goto('/workout')
  await click('Start workout')
  await click('← Skip')
  await expect(page.getByText('Exercise 2 of 7')).toBeVisible()
  await page.reload()
  await click('Undo last exercise')
  await click('Edit this exercise')
  await fill('Set 2 weight (kg)', '17.5')
  await click('Save exercise')
  await expect(page.getByText('12 reps · 17.5 kg')).toBeVisible()
  await click('Done →')
  await expect(page.getByText('Exercise 2 of 7')).toBeVisible()
  for (let i = 1; i < 7; i++) await click('← Skip')
  await expect(page.getByText('Workout summary')).toBeVisible()
  await page.goto('/workout')
  await click('Start workout')
  await click('Edit this exercise')
  await expect(page.getByLabel('Set 2 weight (kg)')).toHaveValue('17.5')
  await page.goto('/water')
  await click('+250 ml')
  await expect.poll(() => data.water.length).toBe(1)
  await click('Undo last')
  await expect.poll(() => data.water.length).toBe(0)
  await page.goto('/nutrition')
  await page.getByRole('link', { name: 'Add food', exact: true }).click({ timeout: 5000 })
  await fill('Food name', 'Toast')
  await fill('Total calories', '160')
  await click('Log food')
  await expect(page.getByRole('button', { name: 'Save meal', exact: true })).toBeVisible()
  await click('Save meal')
  await fill('Meal name', 'Breakfast')
  await click('Save selected foods')
  await click('+ Breakfast · 160 kcal')
  await expect.poll(() => data.nutrition.length).toBe(2)
  await page.goto('/supplements')
  await page.getByRole('link', { name: 'Add supplement' }).click({ timeout: 5000 })
  await fill('Supplement name', 'Example')
  // Edit default 09:00 AM dose time to 08:00 AM
  await page.getByRole('button', { name: 'Edit dose time 9:00 AM' }).click()
  await page.getByRole('group', { name: 'Select hour' }).getByRole('button', { name: '8', exact: true }).click()
  await click('Set time')
  // Add 4:00 PM (16:00) dose time
  await click('Add time')
  await page.getByRole('group', { name: 'AM or PM' }).getByRole('button', { name: 'PM', exact: true }).click()
  await page.getByRole('group', { name: 'Select hour' }).getByRole('button', { name: '4', exact: true }).click()
  await click('Set time')
  await click('Save supplement')
  await page.getByRole('button', { name: /Example at 08:00, pending/i }).click({ timeout: 5000 })
  await expect.poll(() => data.intakes.length).toBe(1)
  await page.goto('/weight')
  await click('Log weekly weight')
  await fill('Weight (kg)', '65')
  await click('Save weight')
  await expect.poll(() => data.weights.length).toBe(1)
  await page.goto('/treadmill')
  await fill('Duration (minutes)', '30')
  await fill('Burned (kcal)', '120')
  await click('Confirm and save')
  await expect.poll(() => data.treadmill.length).toBe(1)
  await page.goto('/progress')
  await expect(page.getByText('1 workouts · 1 of 7 exercises done')).toBeVisible()
  await page.goto('/profile/edit')
  await fill('Display name', 'Jules')
  await context.setOffline(true)
  await expect(page.getByText("You're off the grid.")).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByLabel('Display name')).toHaveValue('Jules')
  await click('Save changes')
  await expect.poll(() => data.profiles[0].name).toBe('Jules')
  await page.goto('/settings')
  await click('Volt')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'volt')
  await click('Sign out')
  await click('Confirm')
  await expect(page.getByLabel('Email')).toBeVisible()
  expect(errors).toEqual([])
})
test('responsive screens and accessibility', async ({ page }, info) => {
  const { errors } = await fixture(page, true)
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  const issues: string[] = []
  for (const route of [
    'today',
    'workout',
    'workout/plan',
    'exercises',
    'intake',
    'water',
    'nutrition',
    'nutrition/add',
    'supplements',
    'supplements/add',
    'weight',
    'treadmill',
    'progress',
    'progress/report',
    'profile',
    'settings',
    'notifications',
  ]) {
    await page.goto('/' + route)
    await page.locator('main h1').first().waitFor({ timeout: 5000 })
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        issues.push(route + width)
      if (width === 1440 && (route === 'nutrition/add' || route === 'supplements/add')) {
        const [formWidth, mainContentWidth] = await Promise.all([
          page.locator('.form-page').evaluate((el) => el.getBoundingClientRect().width),
          page.locator('main').evaluate((el) => {
            const s = getComputedStyle(el)
            return el.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
          }),
        ])
        if (Math.abs(formWidth - mainContentWidth) > 2) {
          issues.push(`${route} form-width=${formWidth} main-width=${mainContentWidth}`)
        }
      }
      if ([390, 1440].includes(width) && !route.endsWith('/add'))
        await page.screenshot({
          path: info.outputPath(route.replace('/', '-') + width + '.png'),
          fullPage: true,
          animations: 'disabled',
        })
    }
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    for (const v of result.violations) issues.push(route + ' ' + v.id + ' ' + v.nodes[0].target)
  }
  expect([...errors, ...issues]).toEqual([])
})
test('drag, rapid cancellation, keyboard dialog and local OCR', async ({ page }) => {
  const { data, errors } = await fixture(page, true)
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  await page.goto('/workout')
  await page.getByRole('button', { name: 'Start workout' }).click()
  const card = page.locator('.swipe section').first()
  await card.waitFor()
  const drag = async (delta: number) => {
    const rect = (await card.boundingBox())!
    const x = rect.x + rect.width / 2,
      y = rect.y + 44
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + delta, y, { steps: 10 })
    await page.mouse.up()
  }
  await drag(10)
  await expect(page.getByText('Exercise 1 of 4')).toBeVisible()
  await drag(-135)
  await expect(page.getByText('Exercise 2 of 4')).toBeVisible()
  await drag(135)
  await expect(page.getByText('Exercise 1 of 4')).toBeVisible()
  expect(data.sessions).toHaveLength(1)
  expect((data.sessions[0].items as Array<{ result?: string }>).every((x) => !x.result)).toBe(true)
  await page.goto('/water')
  const button = page.getByRole('button', { name: 'Custom' })
  for (const wait of [84, 196]) {
    await button.click()
    await page.waitForTimeout(wait)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button).toBeFocused()
  }
  await page.goto('/treadmill')
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 300
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 900, 300)
    ctx.font = '60px Arial'
    ctx.fillStyle = 'black'
    ctx.fillText('TIME 20:00', 40, 100)
    ctx.fillText('CALORIES 123', 40, 200)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel('Choose a photo').setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: Buffer.from(photo, 'base64'),
  })
  await expect(page.getByText(/Detected numbers/)).toBeVisible({ timeout: 20000 })
  await expect(page.getByLabel('Burned (kcal)')).toHaveValue('123')
  expect(data.treadmill).toHaveLength(0)
  expect(errors).toEqual([])
})
test('offline reload from static shell only', async ({ page, context }) => {
  await page.goto('/today')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await expect(page.getByLabel('Email')).toBeVisible()
  const urls = await page.evaluate(async () =>
    Promise.all(
      (await caches.keys()).map(async (name) =>
        (await (await caches.open(name)).keys()).map((x) => x.url),
      ),
    ),
  )
  expect(urls.flat().length).toBeGreaterThan(3)
  expect(
    urls
      .flat()
      .every((url) => new URL(url).origin === 'http://127.0.0.1:5191' && !url.includes('/rest/')),
  ).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText("You're off the grid.")).toBeVisible()
})
test('Sunday recovery requires explicit action and deduplicates', async ({ page }) => {
  const { data } = await fixture(page, true)
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  await page.clock.setFixedTime(new Date('2027-01-03T10:00:00'))
  await page.reload()
  const log = page.getByRole('button', { name: 'Log Recovery' })
  await expect(log).toBeVisible()
  expect(data.recoveries).toHaveLength(0)
  await log.evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
  })
  await expect(page.getByText('Recovery logged')).toBeVisible()
  expect(data.recoveries).toHaveLength(1)
  await page.reload()
  await expect(page.getByText('Recovery logged')).toBeVisible()
})
test('retain failed exercise, retry and respect reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await fixture(page, true)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-reduce', 'true')
  await expect(page.locator('animate')).toHaveCount(0)
  await page.route(
    '**/rest/v1/sessions*',
    (r) => r.fulfill({ status: 409, json: { code: '23505' } }),
    { times: 1 },
  )
  await page.getByRole('button', { name: 'Done →' }).click()
  await expect(page.getByText(/Save unconfirmed/)).toBeVisible()
  await expect(page.getByText('Exercise 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Done →' }).click()
  await expect(page.getByText('Exercise 2 of 4')).toBeVisible()
})

test('existing account confirms missing days, retries setup and edits independent set loads', async ({
  page,
}) => {
  const { data } = await fixture(page, true)
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  await page.goto('/workout')
  const oldPlan = structuredClone(data.plans[0])
  await page.getByRole('button', { name: 'Load starter routine' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('checkbox')).toHaveCount(5)
  await sheet.getByRole('checkbox', { name: /Tuesday/ }).uncheck()
  await expect.poll(() => data.plans.length).toBe(1)
  await page.route(
    '**/rpc/apply_starter_routine',
    (r) => r.fulfill({ status: 503, json: { message: 'Temporarily unavailable' } }),
    { times: 1 },
  )
  await sheet.getByRole('button', { name: 'Confirm selected days' }).click()
  await expect(sheet.getByRole('alert')).toBeVisible()
  await sheet.getByRole('button', { name: 'Confirm selected days' }).click()
  await expect(sheet).toHaveCount(0)
  expect(data.plans).toHaveLength(5)
  expect(data.plans[0]).toEqual(oldPlan)
  await page.goto('/workout/plan')
  await page.getByRole('tab', { name: 'Mon', exact: true }).click()
  await page
    .getByLabel('Set 2 weight (kg)', { exact: true })
    .filter({ visible: true })
    .first()
    .fill('17.5')
  await page.getByLabel('Set 2 reps', { exact: true }).filter({ visible: true }).first().fill('9')
  await page.getByRole('button', { name: 'Save plan' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible()
  await page.reload()
  await page.getByRole('tab', { name: 'Mon', exact: true }).click()
  await expect(
    page.getByLabel('Set 2 weight (kg)', { exact: true }).filter({ visible: true }).first(),
  ).toHaveValue('17.5')
  await expect(
    page.getByLabel('Set 1 weight (kg)', { exact: true }).filter({ visible: true }).first(),
  ).toHaveValue('')
  await expect(
    page.getByLabel('Set 2 reps', { exact: true }).filter({ visible: true }).first(),
  ).toHaveValue('9')
})

test('onboarding recovers the committed week after a lost acknowledgement', async ({ page }) => {
  const { data } = await fixture(page, true, true)
  await expect(page.getByText('Hello, Maya')).toBeVisible()
  data.profiles[0].step = 10
  data.plans = []
  await page.goto('/onboarding')
  await page.getByRole('button', { name: 'Open Today' }).click()
  await expect(page.locator('.tally')).toHaveText(/0\s*\/ 5/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible()
  expect(data.plans.map((plan) => (Array.isArray(plan.items) ? plan.items.length : 0))).toEqual([
    6, 6, 5, 6, 6, 5,
  ])
})
