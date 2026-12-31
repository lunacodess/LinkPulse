import { useMemo, useState } from 'react'
import { LinkGlyph } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

function StatIcon({ name }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'h-4 w-4',
    'aria-hidden': true,
  }

  switch (name) {
    case 'link':
      return <LinkGlyph className="h-4 w-4" />
    case 'cursor':
      return (
        <svg {...props}>
          <path d="m4 4 7.07 17 2.51-7.39L21 11.07Z" />
        </svg>
      )
    case 'check':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.2 2.3 2.3 4.7-4.8" />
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

function QuickActionIcon({ name }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'h-4 w-4 text-forest-emerald',
    'aria-hidden': true,
  }

  switch (name) {
    case 'link':
      return <LinkGlyph className="h-4 w-4 text-forest-emerald" />
    case 'list':
      return (
        <svg {...props}>
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'user':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      )
    case 'upload':
      return (
        <svg {...props}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      )
    default:
      return null
  }
}

export function Dashboard({
  onNavigate,
  user,
  links = [],
  campaigns = [],
  summary = null,
  loading = false,
  error = null,
  onRetry,
  onOpenLinkDetails,
  onSignOut,
}) {
  const [showWelcome, setShowWelcome] = useState(true)
  const displayName = user?.name || user?.email || 'User'

  const totalClicks = useMemo(
    () => links.reduce((sum, item) => sum + item.clicks, 0),
    [links]
  )
  const activeCount = useMemo(
    () => links.filter((item) => item.status === 'active').length,
    [links]
  )
  const recentLinks = useMemo(() => links.slice(0, 5), [links])

  const statCards = [
    {
      id: 'total-links',
      label: 'Total Links',
      value: String(summary?.total_links ?? links.length),
      description: "Links you've created",
      accentBar: 'bg-mint',
      badgeClass: 'bg-mint/15 text-forest-emerald',
      icon: 'link',
      route: '/links',
    },
    {
      id: 'total-clicks',
      label: 'Total Clicks',
      value: String(summary?.total_clicks ?? totalClicks),
      description: 'Total visits across your short links',
      accentBar: 'bg-coral',
      badgeClass: 'bg-coral/18 text-[#8d5232]',
      icon: 'cursor',
      route: '/analytics',
    },
    {
      id: 'active-links',
      label: 'Active Links',
      value: String(summary?.active_links ?? activeCount),
      description: 'Saved links available',
      accentBar: 'bg-mint',
      badgeClass: 'bg-mint/15 text-forest-emerald',
      icon: 'check',
      route: '/links',
    },
    {
      id: 'campaigns-card',
      label: 'Campaigns',
      value: String(summary?.campaigns?.length ?? campaigns.length),
      description: 'Grouped campaign collections',
      accentBar: 'bg-mint-deep',
      badgeClass: 'bg-forest-emerald/10 text-forest-emerald',
      icon: 'megaphone',
      route: '/campaigns',
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/dashboard"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={displayName}
        onSignOut={onSignOut}
      />

      {showWelcome && (
        <div className="border-b border-sage-border bg-sage px-5 py-3 sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5 text-center">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-forest-emerald"
                aria-hidden="true"
              />
              <p className="text-[13px] font-semibold tracking-[-0.01em] text-ink">
                Welcome to LinkPulse!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWelcome(false)}
              aria-label="Dismiss welcome banner"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* Top Hero Band */}
        <section className="hero-radial px-5 pt-10 pb-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-10">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="lp-pill-dark">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse / Dashboard</span>
              </div>

              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Dashboard
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Welcome back, {displayName}. Here&apos;s an overview of your
                links.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/create')}
              className="lp-btn-coral w-fit"
            >
              <span aria-hidden="true">+</span>
              <span>Create Short Link</span>
            </button>
          </div>
        </section>

        {/* Cream Workspace Section */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] space-y-6">
            {error && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-coral-muted/45 bg-coral/[0.12] px-4 py-3 text-[12.5px] text-[#7e3f1d]">
                <span>{error}</span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="rounded-md border border-coral-muted/45 bg-white px-3 py-1 font-mono text-[11px] font-semibold"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* 4 Stat Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {statCards.map((card) => (
                <button
                  key={card.id}
                  id={card.id}
                  type="button"
                  onClick={() => onNavigate(card.route)}
                  className="relative overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 text-left shadow-[0_18px_40px_rgba(14,31,26,0.08)] transition-colors hover:border-forest-emerald/40"
                >
                  <span
                    className={`absolute top-0 bottom-0 left-0 w-[3px] ${card.accentBar}`}
                    aria-hidden="true"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[12.5px] font-medium text-ink-muted">
                      {card.label}
                    </p>
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.badgeClass}`}
                    >
                      <StatIcon name={card.icon} />
                    </span>
                  </div>

                  <p className="mt-4 font-mono text-[2rem] leading-none font-medium tracking-[-0.03em] text-ink tabular-nums">
                    {card.value}
                  </p>
                  <p className="mt-3 text-[12px] leading-[1.45] text-ink-subtle">
                    {card.description}
                  </p>
                </button>
              ))}
            </div>

            {/* Quick Actions Card */}
            <section
              aria-labelledby="quick-actions-heading"
              className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.05)] sm:p-7"
            >
              <h2
                id="quick-actions-heading"
                className="text-[1rem] font-bold tracking-[-0.015em] text-ink"
              >
                Quick Actions
              </h2>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/create')}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-sage-border bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60 sm:w-auto sm:justify-start"
                >
                  <QuickActionIcon name="link" />
                  <span>Shorten URL</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/links')}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-sage-border bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60 sm:w-auto sm:justify-start"
                >
                  <QuickActionIcon name="list" />
                  <span>My Links</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/import')}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-sage-border bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60 sm:w-auto sm:justify-start"
                >
                  <QuickActionIcon name="upload" />
                  <span>Bulk Import</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/profile')}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-sage-border bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60 sm:w-auto sm:justify-start"
                >
                  <QuickActionIcon name="user" />
                  <span>My Profile</span>
                </button>
              </div>
            </section>

            {/* Recent Links Card */}
            <section
              id="recent-links"
              aria-labelledby="recent-links-heading"
              className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.05)] sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/[0.08] pb-5">
                <div>
                  <h2
                    id="recent-links-heading"
                    className="text-[1rem] font-bold tracking-[-0.015em] text-ink"
                  >
                    Recent Links
                  </h2>
                  <p className="mt-1 text-[12.5px] text-ink-subtle">
                    Your five most recently created links
                    {summary ? ` · ${summary.window_clicks} clicks in the last 7 days` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('/links')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-emerald transition-colors hover:text-forest-dark"
                >
                  <span>View All</span>
                  <span aria-hidden="true">&rarr;</span>
                </button>
              </div>

              {loading ? (
                <div className="px-4 py-14 text-center font-mono text-[12px] text-ink-subtle">
                  Loading your links...
                </div>
              ) : recentLinks.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-14 text-center sm:py-16">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-dark text-mint shadow-[0_12px_28px_rgba(14,31,26,0.18)]">
                    <LinkGlyph className="h-6 w-6" />
                  </span>

                  <h3 className="mt-5 text-[1.1rem] font-bold tracking-[-0.015em] text-ink">
                    No links created yet
                  </h3>
                  <p className="mt-1.5 max-w-[320px] text-[13px] leading-[1.55] text-ink-muted">
                    Create your first short link to see it here.
                  </p>

                  <button
                    type="button"
                    onClick={() => onNavigate('/create')}
                    className="lp-btn-coral mt-6"
                  >
                    Create Your First Link
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-ink/[0.08]">
                  {recentLinks.map((link) => (
                    <li
                      key={link.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenLinkDetails
                              ? onOpenLinkDetails(link.id)
                              : onNavigate('/link-details')
                          }
                          className="font-mono text-[13px] font-medium text-forest-dark hover:underline"
                        >
                          /{link.alias}
                        </button>
                        <p className="mt-0.5 truncate text-[12.5px] text-ink-muted">
                          {link.destinationUrl}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded-md border border-sage-border bg-white px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                          {link.campaign}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] capitalize ${
                            link.status === 'active'
                              ? 'border-mint-deep/30 bg-mint/18 text-forest-dark'
                              : 'border-coral-muted/40 bg-coral/15 text-[#7e3f1d]'
                          }`}
                        >
                          {link.status}
                        </span>
                        <span className="min-w-[56px] text-right font-mono text-[12px] text-ink tabular-nums">
                          {link.clicks} clk
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}

export default Dashboard
