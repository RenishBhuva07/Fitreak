// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import AppShell from '../app/AppShell'
import { AuthSkeleton, RouteSkeleton } from '../shared/Skeleton'

afterEach(cleanup)

describe('RouteSkeleton architecture', () => {
  it('renders Today skeleton inside AppShell without nested main or visible Loading text', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/today']}>
        <AppShell directionClass="">
          <RouteSkeleton pathname="/today" />
        </AppShell>
      </MemoryRouter>,
    )

    expect(container.querySelectorAll('main')).toHaveLength(1)
    expect(container.querySelector('main .wide')).toBeTruthy()
    expect(container.querySelector('.week')).toBeTruthy()
    expect(container.querySelector('.skeleton-hero')).toBeTruthy()
    expect(container.querySelectorAll('.skeleton-tile')).toHaveLength(6)
    expect(container.querySelector('.app-sidebar')).toBeTruthy()
    expect(container.querySelector('.bottom-nav')).toBeTruthy()

    const status = screen.getByRole('status')
    expect(status.className).toContain('sr-only')
    expect(status.textContent).toContain('Loading Today')
  })

  it.each([
    ['/workout', '.skeleton-hero'],
    ['/routine', '.skeleton-hero'],
    ['/workout/plan', '.grid'],
    ['/workout/session', '.skeleton-media'],
    ['/workout/summary', '.summary-stats-grid'],
    ['/exercises', '.library-grid'],
    ['/exercises/front-squat', '.exercise-detail-media'],
    ['/intake', '.grid'],
    ['/water', '.water'],
    ['/nutrition', '.skeleton-bar'],
    ['/supplements', '.skeleton-list-item'],
    ['/treadmill', '.wide'],
    ['/weight', '.skeleton-chart-area'],
    ['/progress', '.wide'],
    ['/progress/report', '.skeleton-hero'],
    ['/settings', '.skeleton-list-item'],
    ['/profile', '.skeleton-hero'],
    ['/profile/edit', '.edit-profile-sections'],
    ['/notifications', '.skeleton-hero'],
    ['/onboarding', '.center'],
  ])('renders route-specific skeleton for %s', (pathname, expectedSelector) => {
    const { container } = render(<RouteSkeleton pathname={pathname} />)
    expect(container.querySelector(expectedSelector)).toBeTruthy()
    expect(container.querySelector('main')).toBeNull()
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()
    expect(screen.getByRole('status').className).toContain('sr-only')
  })

  it('renders AuthSkeleton as centered main without visible loading label', () => {
    const { container } = render(<AuthSkeleton />)
    expect(container.querySelector('main.center')).toBeTruthy()
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()
    expect(screen.getByRole('status').className).toContain('sr-only')
  })
})
