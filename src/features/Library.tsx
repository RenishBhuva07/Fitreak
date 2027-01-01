import { useLayoutEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { catalog } from './catalog'
import Demo from '../shared/Demo'
import { EmptyState, Field, Header } from '../shared/ui'

const GROUPS = ['All', ...new Set(catalog.map((x) => x.group))]
const SCROLL_KEY = 'fitreak:library-scroll'

export default function Library() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const rawGroup = searchParams.get('group') ?? 'All'
  const group = GROUPS.includes(rawGroup) ? rawGroup : 'All'

  useLayoutEffect(() => {
    try {
      const saved = sessionStorage.getItem(SCROLL_KEY)
      if (saved !== null) {
        sessionStorage.removeItem(SCROLL_KEY)
        const y = Number(saved)
        if (Number.isFinite(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y))
        }
      }
    } catch {
      /* ignore storage errors */
    }
  }, [])

  function updateFilters(nextQ: string, nextGroup: string) {
    const params = new URLSearchParams()
    if (nextQ) params.set('q', nextQ)
    if (nextGroup && nextGroup !== 'All') params.set('group', nextGroup)
    setSearchParams(params, { replace: true })
  }

  function saveScroll() {
    try {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
    } catch {
      /* ignore storage errors */
    }
  }

  const query = q.trim().toLowerCase()
  const matches = catalog.filter((x) => {
    const groupMatch = group === 'All' || x.group === group
    if (!groupMatch) return false
    if (!query) return true
    return [x.name, x.group, x.equipment, ...x.primaryMuscles, ...x.secondaryMuscles]
      .join(' ')
      .toLowerCase()
      .includes(query)
  })

  return (
    <>
      <Header title="Exercises" to="/workout" />
      <Field
        label="Search by name, muscle or equipment"
        type="search"
        required={false}
        value={q}
        onChange={(e) => updateFilters(e.target.value, group)}
      />
      <div className="filter-chips" role="group" aria-label="Filter by muscle group">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            className="chip"
            aria-pressed={group === g}
            onClick={() => updateFilters(q, g)}
          >
            {g}
          </button>
        ))}
      </div>
      <p>
        {matches.length} {matches.length === 1 ? 'exercise' : 'exercises'} · Illustrative diagrams
        for movement reference.
      </p>
      <div className="wide library-grid tab-fade" key={group}>
        {matches.map((x) => (
          <section className="panel library-card stack" key={x.id}>
            <div className="row">
              <div>
                <h2>{x.name}</h2>
                <small>
                  {x.group} · {x.equipment}
                </small>
              </div>
            </div>
            <Demo name={x.name} mode="thumbnail" />
            <small>{x.primaryMuscles.join(', ')}</small>
            <Link
              className="button"
              to={`/exercises/${x.id}`}
              state={{ from: '/exercises' }}
              onClick={saveScroll}
              aria-label={`View ${x.name} details`}
            >
              View details
            </Link>
          </section>
        ))}
      </div>
      {!matches.length && (
        <EmptyState
          icon={<MagnifyingGlass size={32} weight="duotone" />}
          title="No matching exercises"
          description="Try a different search term or clear the muscle group filter."
          action={
            <button type="button" className="primary" onClick={() => updateFilters('', 'All')}>
              Clear filters
            </button>
          }
        />
      )}
    </>
  )
}
