import { useContext, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { SidebarSimple } from '@phosphor-icons/react'
import { Context } from './context'
import { blank } from '../shared/model'
import { BrandMark, ProfileAvatar } from '../shared/ui'
import { isImmersiveRoute, isNavItemActive, isProfileRoute, NAV_ITEMS } from './navigation'

const SIDEBAR_STORAGE_KEY = 'fitreak:sidebar-collapsed'

function readSidebarPreference(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function writeSidebarPreference(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
  } catch {
    /* storage blocked */
  }
}

export default function AppShell({
  children,
  directionClass,
}: {
  children: ReactNode
  directionClass: string
}) {
  const ctx = useContext(Context)
  const p = ctx?.p ?? blank()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(readSidebarPreference)

  const setup = ctx ? p.step < 11 : pathname === '/onboarding'
  const immersive = setup || isImmersiveRoute(pathname)

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev
      writeSidebarPreference(next)
      return next
    })
  }

  if (immersive) {
    return (
      <>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <main id="main-content" tabIndex={-1} key={pathname} className={directionClass}>
          {children}
        </main>
      </>
    )
  }

  const profileActive = isProfileRoute(pathname)

  return (
    <div className="app-shell" data-sidebar-collapsed={collapsed}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="app-sidebar" aria-label="Sidebar">
        <div className="sidebar-top">
          <Link to="/today" className="sidebar-brand" aria-label="Fitreak Home">
            <BrandMark width={28} height={25} />
            <span className="sidebar-brand-text">Fitreak</span>
          </Link>
          <button
            type="button"
            className="sidebar-toggle"
            aria-expanded={!collapsed}
            aria-controls="sidebar-nav"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleSidebar}
          >
            <SidebarSimple size={20} weight={collapsed ? 'regular' : 'duotone'} />
          </button>
        </div>

        <nav id="sidebar-nav" className="sidebar-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isNavItemActive(item, pathname)
            return (
              <Link
                key={item.id}
                to={item.route}
                className={`sidebar-link${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
              >
                <span className="sidebar-icon" aria-hidden>
                  <Icon size={22} weight={active ? 'fill' : 'regular'} />
                </span>
                <span className="sidebar-label">{item.label}</span>
                <span className="nav-tooltip" role="tooltip">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/profile"
            className={`sidebar-link sidebar-profile${profileActive ? ' active' : ''}`}
            aria-current={profileActive ? 'page' : undefined}
            aria-label={`Profile: ${p.name}`}
          >
            <ProfileAvatar name={p.name} variant="sidebar" />
            <span className="sidebar-label sidebar-profile-meta">
              <strong>{p.name}</strong>
              <small>View profile</small>
            </span>
            <span className="nav-tooltip" role="tooltip">
              {p.name}
            </span>
          </Link>
        </div>
      </aside>

      <div className="app-content">
        <main id="main-content" tabIndex={-1} key={pathname} className={directionClass}>
          {children}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Primary navigation">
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
            >
              <span className="bottom-nav-indicator" aria-hidden />
              <span className="bottom-nav-icon" aria-hidden>
                <Icon size={24} weight={active ? 'fill' : 'regular'} />
              </span>
              <span className="bottom-nav-label">{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
