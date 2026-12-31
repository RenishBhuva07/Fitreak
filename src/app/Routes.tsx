import { Component, lazy, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router'
import { useFit } from './context'
import AppShell from './AppShell'
import { RouteSkeleton, State } from '../shared/ui'

const modules = import.meta.glob<{ default: React.ComponentType }>('../features/*.tsx')

const routes = Object.entries({
  '/onboarding': 'Onboarding',
  '/today': 'Today',
  '/workout': 'Workout',
  '/routine': 'Workout',
  '/workout/plan': 'Plan',
  '/workout/session': 'Session',
  '/workout/summary': 'Session',
  '/exercises': 'Library',
  '/exercises/:exerciseId': 'ExerciseDetail',
  '/intake': 'Intake',
  '/treadmill': 'Treadmill',
  '/water': 'Water',
  '/nutrition': 'Nutrition',
  '/supplements': 'Supplements',
  '/weight': 'Weight',
  '/progress': 'Progress',
  '/progress/report': 'WeeklyReport',
  '/profile': 'Profile',
  '/profile/edit': 'EditProfile',
  '/settings': 'Settings',
  '/notifications': 'Notifications',
}).map(([path, name]) => ({ path, Page: lazy(modules['../features/' + name + '.tsx']) }))

class RouteBoundary extends Component<
  { resetKey: string; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false })
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <State title="Couldn’t load this screen">
          <p>Check your connection and retry.</p>
          <button type="button" className="primary" onClick={() => location.reload()}>
            Reload
          </button>
        </State>
      )
    }
    return this.props.children
  }
}

export default function Screens() {
  const { p } = useFit()
  const { pathname } = useLocation()
  const back = useNavigationType() === 'POP'
  const setup = p.step < 11

  useLayoutEffect(() => {
    const hasSavedLibraryScroll =
      pathname === '/exercises' &&
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem('fitreak:library-scroll') !== null
    if (!hasSavedLibraryScroll) {
      window.scrollTo(0, 0)
    }
    document.querySelector('main')?.focus()
    const slug = pathname.split('/').filter(Boolean).pop() || 'today'
    document.title = 'Fitreak · ' + slug
  }, [pathname])

  return (
    <AppShell directionClass={back ? 'back' : 'forward'}>
      <RouteBoundary resetKey={pathname}>
        <Suspense fallback={<RouteSkeleton pathname={pathname} />}>
          <Routes>
            {routes
              .filter((r) => setup === (r.path === '/onboarding'))
              .map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
            <Route path="*" element={<Navigate replace to={setup ? '/onboarding' : '/today'} />} />
          </Routes>
        </Suspense>
      </RouteBoundary>
    </AppShell>
  )
}
