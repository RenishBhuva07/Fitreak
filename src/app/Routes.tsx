import { lazy, Suspense, useLayoutEffect } from 'react'
import { Routes, Route, Navigate, NavLink, useLocation, useNavigationType } from 'react-router'
import { House, Dumbbell, ChartNoAxesCombined, UserRound } from 'lucide-react'
import { useFit } from './context'
import { Skeleton } from '../shared/ui'
const modules = import.meta.glob<{ default: React.ComponentType }>('../features/*.tsx')
const routes = Object.entries({
  '/onboarding': 'Onboarding',
  '/today': 'Today',
  '/workout': 'Workout',
  '/workout/plan': 'Plan',
  '/workout/session': 'Session',
  '/workout/summary': 'Session',
  '/exercises': 'Library',
  '/treadmill': 'Treadmill',
  '/water': 'Water',
  '/nutrition': 'Nutrition',
  '/supplements': 'Supplements',
  '/weight': 'Weight',
  '/progress': 'Progress',
  '/profile': 'Profile',
  '/settings': 'Profile',
  '/notifications': 'Notifications',
}).map(([path, name]) => ({ path, Page: lazy(modules['../features/' + name + '.tsx']) }))
const nav = [
  ['Today', House],
  ['Workout', Dumbbell],
  ['Progress', ChartNoAxesCombined],
  ['Profile', UserRound],
] as const
export default function Screens() {
  const { p } = useFit(),
    { pathname } = useLocation(),
    back = useNavigationType() === 'POP'
  const setup = p.step < 11
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus()
    document.title = 'Fitreak · ' + pathname.split('/').pop()
  }, [pathname])
  return (
    <>
      <main tabIndex={-1} key={pathname} className={back ? 'back' : 'forward'}>
        <Suspense fallback={<Skeleton />}>
          <Routes>
            {routes
              .filter((r) => setup === (r.path === '/onboarding'))
              .map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
            <Route path="*" element={<Navigate replace to={setup ? '/onboarding' : '/today'} />} />
          </Routes>
        </Suspense>
      </main>
      {!setup && !['/workout/session', '/workout/summary', '/water'].includes(pathname) && (
        <nav>
          {nav.map(([name, Icon]) => (
            <NavLink key={name} to={'/' + name.toLowerCase()}>
              <Icon size={23} />
              {name}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  )
}
