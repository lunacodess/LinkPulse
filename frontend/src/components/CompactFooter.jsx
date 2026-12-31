import { BrandMark } from './BrandMark'

const FOOTER_NAV = [
  { label: 'Home', route: '/' },
  { label: 'Dashboard', route: '/dashboard' },
  { label: 'My Links', route: '/links' },
  { label: 'Analytics', route: '/analytics' },
  { label: 'Campaigns', route: '/campaigns' },
  { label: 'Create Link', route: '/create' },
  { label: 'Admin', route: '/admin' },
]

export function CompactFooter({ onNavigate }) {
  const handleNav = (event, route) => {
    event.preventDefault()
    onNavigate(route)
  }

  return (
    <footer className="border-t border-white/[0.06] bg-forest-footer px-5 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-5 sm:flex-row">
        <a
          href="#/"
          onClick={(e) => handleNav(e, '/')}
          aria-label="Back to LinkPulse home"
        >
          <BrandMark size="sm" />
        </a>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
        >
          {FOOTER_NAV.map((item) => (
            <a
              key={item.route}
              href={`#${item.route}`}
              onClick={(e) => handleNav(e, item.route)}
              className="text-[12px] text-mist-dim transition-colors hover:text-mist"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <p className="text-[12px] text-mist-dim">&copy; 2026 LinkPulse</p>
      </div>
    </footer>
  )
}
