import { Component, lazy, Suspense, useLayoutEffect, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate, useNavigationType } from 'react-router'
import { useFit } from './context'
import AppShell from './AppShell'
import { RouteSkeleton } from '../shared/ui'
import { ErrorState } from '../shared/ErrorState'
import { classifyError, sanitizeErrorForLog } from '../shared/errorClassification'
import {
  attemptSafeReload,
  clearReloadRecord,
  getReloadBlockedMessage,
  type ReloadBlockReason,
} from './recovery'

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
  '/nutrition/add': 'AddFood',
  '/nutrition/edit/:entryId': 'AddFood',
  '/supplements': 'Supplements',
  '/supplements/add': 'SupplementForm',
  '/supplements/:supplementId': 'SupplementDetail',
  '/supplements/:supplementId/edit': 'SupplementForm',
  '/weight': 'Weight',
  '/progress': 'Progress',
  '/progress/report': 'WeeklyReport',
  '/profile': 'Profile',
  '/profile/edit': 'EditProfile',
  '/settings': 'Settings',
  '/notifications': 'Notifications',
}).map(([path, name]) => ({ path, Page: lazy(modules['../features/' + name + '.tsx']) }))

interface BoundaryProps {
  resetKey: string
  onBackToToday: () => void
  children: ReactNode
}

interface BoundaryState {
  hasError: boolean
  error: unknown
  retryCount: number
  blockedReason: ReloadBlockReason | null
}

export class RouteBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false, error: null, retryCount: 0, blockedReason: null }

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { hasError: true, error, blockedReason: null }
  }

  componentDidCatch(error: unknown) {
    console.error('Route boundary caught error:', sanitizeErrorForLog(error))
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, error: null, retryCount: 0, blockedReason: null })
    }
  }

  handleRetry = () => {
    const kind = classifyError(this.state.error)
    if (kind === 'offline') {
      window.dispatchEvent(new Event('fitreak:check-network'))
      if (typeof navigator === 'undefined' || navigator.onLine) {
        this.setState((prev) => ({
          hasError: false,
          error: null,
          retryCount: prev.retryCount + 1,
          blockedReason: null,
        }))
      }
      return
    }

    const exhaustRetries = kind === 'unexpected' && this.state.retryCount >= 2
    if (kind === 'chunk-load' || exhaustRetries) {
      const result = attemptSafeReload({
        pathname: this.props.resetKey,
        error: this.state.error,
      })
      if (!result.reloaded) {
        this.setState({ blockedReason: result.reason })
      }
      return
    }

    this.setState((prev) => ({
      hasError: false,
      error: null,
      retryCount: prev.retryCount + 1,
      blockedReason: null,
    }))
  }

  render() {
    if (this.state.hasError) {
      const kind = classifyError(this.state.error)
      const isToday = this.props.resetKey === '/today' || this.props.resetKey === '/'
      const exhaustRetries = kind === 'unexpected' && this.state.retryCount >= 2

      return (
        <ErrorState
          kind={kind}
          primaryLabel={exhaustRetries ? 'Reload Fitreak' : undefined}
          onPrimaryAction={this.handleRetry}
          statusMessage={getReloadBlockedMessage(this.state.blockedReason)}
          secondaryLabel={isToday ? undefined : 'Back to Today'}
          onSecondaryAction={isToday ? undefined : this.props.onBackToToday}
        />
      )
    }
    return this.props.children
  }
}

export default function Screens() {
  const { p } = useFit()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const back = useNavigationType() === 'POP'
  const setup = p.step < 11

  useLayoutEffect(() => {
    clearReloadRecord()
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
      <RouteBoundary resetKey={pathname} onBackToToday={() => navigate('/today')}>
        <Suspense fallback={<RouteSkeleton pathname={pathname} />}>
          <Routes>
            <Route path="/" element={<Navigate replace to={setup ? '/onboarding' : '/today'} />} />
            {!setup && <Route path="/onboarding" element={<Navigate replace to="/today" />} />}
            {routes
              .filter((r) => setup === (r.path === '/onboarding'))
              .map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
            <Route
              path="*"
              element={
                setup ? (
                  <Navigate replace to="/onboarding" />
                ) : (
                  <ErrorState kind="not-found" primaryTo="/today" />
                )
              }
            />
          </Routes>
        </Suspense>
      </RouteBoundary>
    </AppShell>
  )
}
