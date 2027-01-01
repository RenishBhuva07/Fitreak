import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import type { Profile } from '../shared/model'
import { hapticFeedback } from '../shared/feedback'
import { isNavItemActive, NAV_ITEMS } from './navigation'

interface MobileBottomNavigationProps {
  pathname: string
  profile: Profile
}

export default function MobileBottomNavigation({
  pathname,
  profile,
}: MobileBottomNavigationProps) {
  const activeIndex = NAV_ITEMS.findIndex((item) => isNavItemActive(item, pathname))
  const hasActive = activeIndex >= 0

  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <span
        className="bottom-nav-capsule"
        aria-hidden="true"
        data-active={hasActive}
        style={{ '--nav-active-index': hasActive ? activeIndex : 0 } as CSSProperties}
      />
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = isNavItemActive(item, pathname)
        return (
          <Link
            key={item.id}
            to={item.route}
            className={`bottom-nav-link${active ? ' active' : ''}`}
            aria-current={active ? 'page' : undefined}
            aria-label={item.label}
            onClick={() => {
              if (!active) {
                hapticFeedback(profile)
              }
            }}
          >
            <span className="bottom-nav-icon" aria-hidden="true">
              <Icon size={22} weight={active ? 'fill' : 'regular'} />
            </span>
            <span className="bottom-nav-label">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
