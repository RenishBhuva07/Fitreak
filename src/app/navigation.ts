import {
  Barbell,
  ChartLineUp,
  ForkKnife,
  GearSix,
  House,
  type Icon,
} from '@phosphor-icons/react'

export type NavId = 'today' | 'routine' | 'intake' | 'progress' | 'settings'

export interface NavItem {
  id: NavId
  label: string
  route: string
  icon: Icon
  matchRoutes: readonly string[]
  description: string
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'today',
    label: 'Today',
    route: '/today',
    icon: House,
    matchRoutes: ['/today', '/treadmill', '/weight'],
    description: 'Daily overview, workout status, and quick logging',
  },
  {
    id: 'routine',
    label: 'Routine',
    route: '/workout',
    icon: Barbell,
    matchRoutes: ['/workout', '/routine', '/exercises'],
    description: 'Training plans, exercise library, and workout history',
  },
  {
    id: 'intake',
    label: 'Intake',
    route: '/intake',
    icon: ForkKnife,
    matchRoutes: ['/intake', '/water', '/nutrition', '/supplements'],
    description: 'Water, nutrition, and supplement tracking',
  },
  {
    id: 'progress',
    label: 'Progress',
    route: '/progress',
    icon: ChartLineUp,
    matchRoutes: ['/progress'],
    description: 'Streaks, consistency, and trend analytics',
  },
  {
    id: 'settings',
    label: 'Settings',
    route: '/settings',
    icon: GearSix,
    matchRoutes: ['/settings', '/notifications'],
    description: 'Appearance, feedback, reminders, and account',
  },
] as const

export const PROFILE_ROUTES = ['/profile'] as const

export const IMMERSIVE_ROUTES = [
  '/onboarding',
  '/workout/session',
  '/workout/summary',
  '/water',
] as const

function matchesRoute(prefix: string, pathname: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + '/')
}

export function isProfileRoute(pathname: string): boolean {
  return PROFILE_ROUTES.some((route) => matchesRoute(route, pathname))
}

export function isImmersiveRoute(pathname: string): boolean {
  return IMMERSIVE_ROUTES.some((route) => matchesRoute(route, pathname))
}

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (isProfileRoute(pathname)) {
    return false
  }
  return item.matchRoutes.some((prefix) => matchesRoute(prefix, pathname))
}
