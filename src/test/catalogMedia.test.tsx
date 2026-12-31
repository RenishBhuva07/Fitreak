// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import ExerciseDetail from '../features/ExerciseDetail'
import { Context, type Store } from '../app/context'
import { blank } from '../shared/model'
import { catalog, findCatalogExercise, poses } from '../features/catalog'
import { starterExerciseNames } from '../features/starterRoutine'
import Library from '../features/Library'
import Demo from '../shared/Demo'

let observerCallback: IntersectionObserverCallback | null = null

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
  class MockIntersectionObserver {
    constructor(cb: IntersectionObserverCallback) {
      observerCallback = cb
    }
    observe = vi.fn()
    disconnect = vi.fn()
    unobserve = vi.fn()
  }
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
})

afterEach(() => {
  cleanup()
  observerCallback = null
  document.documentElement.dataset.reduce = 'false'
  vi.restoreAllMocks()
})

describe('Exercise catalog coverage & metadata', () => {
  it('covers all 22 unique starter routine exercises plus 9 legacy exercises with complete metadata', () => {
    expect(starterExerciseNames).toHaveLength(22)
    expect(catalog).toHaveLength(31)

    for (const name of starterExerciseNames) {
      const entry = findCatalogExercise(name)
      expect(entry, `Missing catalog entry for starter exercise: ${name}`).toBeDefined()
      expect(entry!.primaryMuscles.length).toBeGreaterThan(0)
      expect(entry!.equipment.length).toBeGreaterThan(0)
      expect(entry!.guidance.startPosition.length).toBeGreaterThan(0)
      expect(entry!.guidance.execution.length).toBeGreaterThan(0)
      expect(entry!.guidance.breathing.length).toBeGreaterThan(0)
      expect(poses[entry!.index]).toBeDefined()
    }
  })

  it('has unique exercise IDs, names, and valid attribution metadata', () => {
    const ids = new Set(catalog.map((x) => x.id))
    const names = new Set(catalog.map((x) => x.name))
    expect(ids.size).toBe(catalog.length)
    expect(names.size).toBe(catalog.length)
    for (const item of catalog) {
      expect(item.attribution.source).toBe('Fitreak Original')
      expect(item.attribution.license).toBe('Project-controlled')
    }
  })
})

describe('Demo playback lifecycle & fallbacks', () => {
  it('renders static thumbnails in thumbnail mode with zero animate tags', () => {
    const { container } = render(<Demo name="Front Squat" mode="thumbnail" />)
    expect(container.querySelectorAll('animate')).toHaveLength(0)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('renders fallback message when exercise is missing', () => {
    render(<Demo name="Nonexistent Movement" />)
    expect(screen.getByText('Demonstration unavailable')).toBeTruthy()
  })

  it('respects play/pause, visibilitychange, and reduced motion in workout mode', () => {
    const { container } = render(<Demo name="Front Squat" mode="workout" />)
    const trigger = observerCallback
    expect(trigger).not.toBeNull()

    // Intersecting -> plays SVG animate
    act(() => {
      trigger!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    })
    expect(container.querySelectorAll('animate').length).toBeGreaterThan(0)

    // User pauses
    fireEvent.click(screen.getByRole('button', { name: 'Pause diagram' }))
    expect(container.querySelectorAll('animate')).toHaveLength(0)

    // User resumes
    fireEvent.click(screen.getByRole('button', { name: 'Play diagram' }))
    expect(container.querySelectorAll('animate').length).toBeGreaterThan(0)

    // Reduced motion disables motion and button
    act(() => {
      document.documentElement.dataset.reduce = 'true'
      fireEvent(document, new Event('visibilitychange'))
    })
    expect(container.querySelectorAll('animate')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Diagram motion disabled' })).toHaveProperty(
      'disabled',
      true,
    )
  })
})

describe('Exercise Library search, filtering, and details', () => {
  it('filters by name, muscle group, and opens detailed guidance sheet', () => {
    const p = { ...blank(), name: 'Maya', step: 11 }
    const store: Store = {
      data: {
        profiles: [{ ...p, id: 'p1', day: '2026-12-01', created_at: '2026-12-01T08:00:00Z', version: 1, user_id: 'u1' }],
        goal_history: [],
        plans: [],
        sessions: [],
        recoveries: [],
        water: [],
        nutrition: [],
        meals: [],
        supplements: [],
        intakes: [],
        weights: [],
        treadmill: [],
      },
      p,
      today: '2026-12-30',
      busy: false,
      applyStarter: vi.fn().mockResolvedValue(true),
      save: vi.fn().mockResolvedValue(true),
      notice: vi.fn(),
    }
    render(
      <Context.Provider value={store}>
        <MemoryRouter initialEntries={['/exercises']}>
          <Routes>
            <Route path="/exercises" element={<Library />} />
            <Route path="/exercises/:exerciseId" element={<ExerciseDetail />} />
          </Routes>
        </MemoryRouter>
      </Context.Provider>,
    )

    expect(screen.getByText(/31 exercises/)).toBeTruthy()

    // Filter by muscle group chip
    fireEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expect(screen.getByText('Front Squat')).toBeTruthy()
    expect(screen.queryByText('Push-up')).toBeNull()

    // Search by equipment/name
    fireEvent.change(screen.getByLabelText('Search by name, muscle or equipment'), {
      target: { value: 'Band' },
    })
    expect(screen.getByText('Banded Lateral Walk')).toBeTruthy()
    expect(screen.queryByText('Front Squat')).toBeNull()

    // Navigate to dedicated Exercise Details screen
    fireEvent.click(screen.getByRole('link', { name: 'View Banded Lateral Walk details' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Banded Lateral Walk' })).toBeTruthy()
    expect(screen.getByText('01 — Starting position')).toBeTruthy()
    expect(screen.getByText('Gluteus medius')).toBeTruthy()
  })
})
