import { useEffect, useRef, useState } from 'react'
import { BrandMark } from './BrandMark'

const WORKSPACE_CENTER_LINKS = [
  { label: 'Home', route: '/' },
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'My Links', route: '/links' },
  { label: 'Create Link', route: '/create' },
]

const MOBILE_ALL_LINKS = [
  { label: 'Home', route: '/' },
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'My Links', route: '/links' },
  { label: 'Analytics', route: '/analytics' },
  { label: 'Campaigns', route: '/campaigns' },
  { label: 'Create Link', route: '/create' },
  { label: 'Bulk Import', route: '/import' },
  { label: 'Admin', route: '/admin' },
  { label: 'Sign in', route: '/signin' },
]

const DASHBOARD_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', route: '/dashboard', icon: 'home' },
  { id: 'my-links', label: 'My Links', route: '/links', icon: 'link' },
  { id: 'analytics', label: 'Analytics', route: '/analytics', icon: 'chart' },
  { id: 'campaigns', label: 'Campaigns', route: '/campaigns', icon: 'megaphone' },
]

function NavIcon({ name }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'h-3.5 w-3.5 shrink-0',
    'aria-hidden': true,
  }

  switch (name) {
    case 'home':
      return (
        <svg {...props}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
        </svg>
      )
    case 'link':
      return (
        <svg {...props}>
          <path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.9 5.03" />
          <path d="M14 11a5 5 0 0 0-7.07 0l-2.12 2.12a5 5 0 0 0 7.07 7.07l1.22-1.22" />
        </svg>
      )
    case 'chart':
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="m7 15 4-4 3 3 5-6" />
        </svg>
      )
    case 'megaphone':
      return (
        <svg {...props}>
          <path d="m3 11 18-5v12L3 13v-2Z" />
          <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      )
    default:
      return null
  }
}

export function WorkspaceHeader({
  currentRoute,
  onNavigate,
  variant = 'auth',
  accountName = 'test',
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)

  useEffect(() => {
    if (!accountOpen) return

    const handleOutsideClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [accountOpen])

  const handleNav = (event, route) => {
    event.preventDefault()
    setMenuOpen(false)
    setAccountOpen(false)
    onNavigate(route)
  }

  if (variant === 'auth') {
    const isSignIn = currentRoute === '/signin'
    const promptText = isSignIn
      ? "Don't have an account?"
      : 'Already have an account?'
    const ctaLabel = isSignIn ? 'Sign up' : 'Sign in'
    const ctaRoute = isSignIn ? '/signup' : '/signin'

    return (
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0d1f19]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
          <a
            href="#/"
            onClick={(e) => handleNav(e, '/')}
            aria-label="Back to LinkPulse home"
          >
            <BrandMark />
          </a>

          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href="#/create"
              onClick={(e) => handleNav(e, '/create')}
              className="hidden text-[13px] font-medium text-mist-muted transition-colors hover:text-white sm:inline"
            >
              Create link
            </a>
            <p className="text-[13px] text-mist-muted">
              <span className="hidden md:inline">{promptText} </span>
              <a
                href={`#${ctaRoute}`}
                onClick={(e) => handleNav(e, ctaRoute)}
                className="font-semibold text-coral transition-colors hover:text-coral-hover"
              >
                {ctaLabel}
              </a>
            </p>
          </div>
        </div>
      </header>
    )
  }

  if (variant === 'dashboard') {
    return (
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0d1f19]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-7 lg:gap-9">
            <a
              href="#/"
              onClick={(e) => handleNav(e, '/')}
              aria-label="Back to LinkPulse home"
            >
              <BrandMark />
            </a>

            <nav
              aria-label="Dashboard navigation"
              className="hidden items-center gap-6 lg:flex"
            >
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const isActive = item.route === currentRoute
                return (
                  <a
                    key={item.id}
                    href={`#${item.route}`}
                    onClick={(e) => handleNav(e, item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'text-mist-muted hover:text-white'
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                  </a>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#/create"
              onClick={(e) => handleNav(e, '/create')}
              className="lp-btn-coral hidden whitespace-nowrap px-4 py-2 text-[13px] sm:inline-flex"
            >
              <span aria-hidden="true">+</span>
              <span>Create Link</span>
            </a>

            {/* Account dropdown */}
            <div className="relative hidden sm:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-[13px] font-medium text-mist transition-colors hover:border-white/25 hover:text-white"
              >
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-mint/20 text-mint"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3 w-3"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                  </svg>
                </span>
                <span>Account</span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`h-3.5 w-3.5 text-mist-dim transition-transform ${
                    accountOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                >
                  <path
                    d="M5 7.5L10 12.5L15 7.5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-white/[0.1] bg-[#0f211b] py-1.5 shadow-[0_20px_48px_rgba(4,12,9,0.5)]"
                >
                  <div className="border-b border-white/[0.07] px-3.5 py-2.5">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {accountName}
                    </p>
                    <p className="font-mono text-[10px] text-mist-dim">
                      LinkPulse workspace
                    </p>
                  </div>
                  <a
                    href="#/profile"
                    role="menuitem"
                    onClick={(e) => handleNav(e, '/profile')}
                    className="flex w-full items-center px-3.5 py-2 text-[12.5px] text-mist-muted transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    My Profile
                  </a>
                  <a
                    href="#/import"
                    role="menuitem"
                    onClick={(e) => handleNav(e, '/import')}
                    className="flex w-full items-center px-3.5 py-2 text-[12.5px] text-mist-muted transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    Bulk Import (CSV)
                  </a>
                  <a
                    href="#/gate"
                    role="menuitem"
                    onClick={(e) => handleNav(e, '/gate')}
                    className="flex w-full items-center px-3.5 py-2 text-[12.5px] text-mist-muted transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    Link Gate Preview
                  </a>
                  <a
                    href="#/admin"
                    role="menuitem"
                    onClick={(e) => handleNav(e, '/admin')}
                    className="flex w-full items-center px-3.5 py-2 text-[12.5px] text-mist-muted transition-colors hover:bg-white/[0.05] hover:text-white"
                  >
                    Safety &amp; Governance
                  </a>
                  <a
                    href="#/signin"
                    role="menuitem"
                    onClick={(e) => handleNav(e, '/signin')}
                    className="mt-1 flex w-full items-center border-t border-white/[0.07] px-3.5 py-2 text-[12.5px] text-coral transition-colors hover:bg-white/[0.05]"
                  >
                    Sign out
                  </a>
                </div>
              )}
            </div>

            {/* Mobile / Tablet menu toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="dashboard-mobile-nav"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.03] text-mist transition-colors hover:border-white/25 hover:text-white lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="dashboard-mobile-nav"
            aria-label="Mobile dashboard navigation"
            className="border-t border-white/[0.06] bg-[#0d1f19] px-5 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const isActive = item.route === currentRoute
                return (
                  <a
                    key={item.id}
                    href={`#${item.route}`}
                    onClick={(e) => handleNav(e, item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors ${
                      isActive
                        ? 'bg-white/[0.06] text-white'
                        : 'text-mist-muted hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                  </a>
                )
              })}
              <a
                href="#/import"
                onClick={(e) => handleNav(e, '/import')}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-mist-muted hover:bg-white/[0.04] hover:text-white"
              >
                Bulk Import (CSV)
              </a>
              <a
                href="#/profile"
                onClick={(e) => handleNav(e, '/profile')}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-mist-muted hover:bg-white/[0.04] hover:text-white"
              >
                My Profile
              </a>
              <a
                href="#/admin"
                onClick={(e) => handleNav(e, '/admin')}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-mist-muted hover:bg-white/[0.04] hover:text-white"
              >
                Safety &amp; Governance
              </a>
              <a
                href="#/gate"
                onClick={(e) => handleNav(e, '/gate')}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-mist-muted hover:bg-white/[0.04] hover:text-white"
              >
                Link Gate Preview
              </a>
              <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.07] pt-3 sm:hidden">
                <a
                  href="#/create"
                  onClick={(e) => handleNav(e, '/create')}
                  className="lp-btn-coral w-full py-2.5 text-[13px]"
                >
                  + Create Link
                </a>
                <a
                  href="#/signin"
                  onClick={(e) => handleNav(e, '/signin')}
                  className="lp-btn-outline-dark w-full py-2.5 text-[13px]"
                >
                  Sign out
                </a>
              </div>
            </div>
          </nav>
        )}
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0d1f19]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
        <a
          href="#/"
          onClick={(e) => handleNav(e, '/')}
          aria-label="Back to LinkPulse home"
        >
          <BrandMark />
        </a>

        <nav
          aria-label="Workspace navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {WORKSPACE_CENTER_LINKS.map((item) => {
            const isActive = currentRoute === item.route
            return (
              <a
                key={item.route}
                href={`#${item.route}`}
                onClick={(e) => handleNav(e, item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-mist-muted hover:text-white'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          <a
            href="#/signin"
            onClick={(e) => handleNav(e, '/signin')}
            className="hidden text-[13px] font-medium text-mist transition-colors hover:text-white md:inline"
          >
            Sign in
          </a>
          <a
            href="#/signup"
            onClick={(e) => handleNav(e, '/signup')}
            className="lp-btn-coral hidden px-4 py-2 text-[13px] md:inline-flex"
          >
            Create account
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="workspace-mobile-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.03] text-mist transition-colors hover:border-white/25 hover:text-white md:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              className="h-[18px] w-[18px]"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="workspace-mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-white/[0.06] bg-[#0d1f19] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {MOBILE_ALL_LINKS.map((item) => {
              const isActive = currentRoute === item.route
              return (
                <a
                  key={item.route}
                  href={`#${item.route}`}
                  onClick={(e) => handleNav(e, item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors ${
                    isActive
                      ? 'bg-white/[0.06] text-white'
                      : 'text-mist-muted hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              )
            })}
          </div>
        </nav>
      )}
    </header>
  )
}
