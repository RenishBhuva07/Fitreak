// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { Field, Metric, Skeleton, State, Tabs } from '../shared/ui'
import { Context, type Store } from '../app/context'
import { blank, type Data } from '../shared/model'
import Settings from '../features/Settings'
import { feedback, stopFeedback, unlock } from '../shared/feedback'
afterEach(cleanup)
it('validates whitespace and uses keyboard controls', async () => {
  const user = userEvent.setup(),
    toggle = vi.fn()
  render(
    <>
      <Field label="Name" />
      <Tabs value={0} options={['Week', 'Month']} change={toggle} />
    </>,
  )
  const input = screen.getByLabelText<HTMLInputElement>('Name')
  await user.type(input, '   ')
  expect(input.checkValidity()).toBe(false)
  await user.type(input, 'Ana')
  expect(input.checkValidity()).toBe(true)
  await user.tab()
  expect(screen.getByRole('tab', { name: 'Week' }).getAttribute('aria-selected')).toBe('true')
  await user.keyboard('{ArrowRight}')
  expect(toggle).toHaveBeenCalledWith(1)
})
it('exposes loading, error recovery and empty states', async () => {
  const retry = vi.fn()
  render(
    <>
      <Skeleton />
      <State title="No records" />
      <State title="Couldn’t load">
        <button onClick={retry}>Retry</button>
      </State>
    </>,
  )
  expect(screen.getByRole('status').textContent).toContain('Loading')
  expect(screen.getByText('No records')).toBeTruthy()
  await userEvent.click(screen.getByText('Retry'))
  expect(retry).toHaveBeenCalledOnce()
})
it('requests independent theme and sound changes', async () => {
  const save = vi.fn(),
    p = blank(),
    data = {
      profiles: [{ day: '2026-12-30' }],
      sessions: [],
      recoveries: [],
      weights: [],
    } as unknown as Data
  render(
    <MemoryRouter>
      <Context.Provider
        value={
          {
            data,
            p,
            today: '2026-12-30',
            busy: false,
            applyStarter: vi.fn(),
            save,
            notice: vi.fn(),
          } satisfies Store
        }
      >
        <Settings />
      </Context.Provider>
    </MemoryRouter>,
  )
  await userEvent.click(screen.getByText('Volt'))
  await userEvent.click(screen.getByLabelText('Sound effects'))
  expect(save).toHaveBeenCalledWith('profiles', { ...p, theme: 'volt' })
  expect(save).toHaveBeenCalledWith('profiles', { ...p, sound: true })
})
it('updates reduced-motion metrics immediately without feedback APIs', () => {
  document.documentElement.dataset.reduce = 'true'
  const view = render(<Metric value={30} />)
  view.rerender(<Metric value={55} />)
  expect(screen.getByText('55')).toBeTruthy()
  unlock()
  feedback('water', { ...blank(), sound: true, vibrate: true })
  stopFeedback()
})
