import { useMemo, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

const FILTERS = ['all', 'active', 'disabled', 'expired']

export function AdminPage({
  onNavigate,
  links,
  loading = false,
  error = null,
  onToggleStatus,
  onOpenLinkDetails,
  accountName,
  onSignOut,
}) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState(null)

  const counts = useMemo(
    () => ({
      total: links.length,
      active: links.filter((l) => l.status === 'active').length,
      disabled: links.filter((l) => l.status === 'disabled').length,
      expired: links.filter((l) => l.status === 'expired').length,
    }),
    [links]
  )

  const visibleLinks = useMemo(() => {
    const query = search.trim().toLowerCase()
    return links.filter((link) => {
      if (filter !== 'all' && link.status !== filter) return false
      if (!query) return true
      return (
        link.alias.toLowerCase().includes(query) ||
        link.destinationUrl.toLowerCase().includes(query)
      )
    })
  }, [links, filter, search])

  const handleToggle = async (link) => {
    setBusyId(link.id)
    setNotice(null)
    try {
      await onToggleStatus(link)
      setNotice({
        tone: 'success',
        message: `/${link.alias} ${link.isActive ? 'disabled' : 're-enabled'}.`,
      })
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err?.message || 'Could not update link status.',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/admin"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
        onSignOut={onSignOut}
      />

      <main className="flex-1">
        {/* Hero Band */}
        <section className="hero-radial px-5 pt-10 pb-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-10">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="lp-pill-dark">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-coral"
                  aria-hidden="true"
                />
                <span>LinkPulse / Safety &amp; Governance</span>
              </div>
              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Safety &amp; Governance
              </h1>
              <p className="mt-2.5 max-w-[540px] text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Review your workspace links and disable any you no longer want
                active while keeping historical click analytics intact.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/links')}
              className="lp-btn-outline-dark w-fit"
            >
              Back to My Links
            </button>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] space-y-6">
            {error && <StatusBanner status={{ tone: 'error', message: error }} surface="light" />}
            <StatusBanner status={notice} surface="light" />

            {/* KPI Row */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Total Managed', value: counts.total, bar: 'bg-forest-dark' },
                { label: 'Active', value: counts.active, bar: 'bg-mint' },
                { label: 'Disabled', value: counts.disabled, bar: 'bg-coral' },
                { label: 'Expired', value: counts.expired, bar: 'bg-coral-muted' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="relative overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] p-5 shadow-[0_14px_32px_rgba(14,31,26,0.06)]"
                >
                  <span
                    className={`absolute top-0 bottom-0 left-0 w-[3px] ${item.bar}`}
                    aria-hidden="true"
                  />
                  <p className="font-mono text-[10px] tracking-[0.12em] text-ink-subtle uppercase">
                    {item.label}
                  </p>
                  <p className="mt-2 font-mono text-[1.75rem] font-medium text-ink tabular-nums">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col gap-4 rounded-2xl border border-sage-border bg-[#fbfaf6] p-5 shadow-[0_14px_32px_rgba(14,31,26,0.05)] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((key) => {
                  const active = filter === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={`rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] font-medium capitalize transition-colors ${
                        active
                          ? 'border-forest-dark bg-forest-dark text-white'
                          : 'border-sage-border bg-white text-ink-muted hover:border-forest-emerald/45'
                      }`}
                    >
                      {key}
                    </button>
                  )
                })}
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search alias or destination..."
                aria-label="Search workspace links"
                className="lp-input-light w-full py-2 text-[13px] sm:max-w-[300px]"
              />
            </div>

            {/* Link Status List */}
            <div className="overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] shadow-[0_14px_32px_rgba(14,31,26,0.05)]">
              {loading ? (
                <p className="px-6 py-16 text-center font-mono text-[12px] text-ink-subtle">
                  Loading your links...
                </p>
              ) : visibleLinks.length === 0 ? (
                <p className="px-6 py-16 text-center font-mono text-[12px] text-ink-subtle">
                  No links match this filter.
                </p>
              ) : (
                <ul className="divide-y divide-ink/[0.08]">
                  {visibleLinks.map((link) => (
                    <li
                      key={link.id}
                      className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:grid lg:grid-cols-[1fr_1.35fr_0.75fr_auto] lg:items-center lg:gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-medium text-forest-dark">
                          /{link.alias}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] capitalize ${
                              link.status === 'active'
                                ? 'border-mint-deep/30 bg-mint/18 text-forest-dark'
                                : 'border-coral-muted/40 bg-coral/15 text-[#7e3f1d]'
                            }`}
                          >
                            {link.status}
                          </span>
                        </div>
                      </div>

                      <p className="min-w-0 truncate text-[12.5px] text-ink-muted">
                        {link.destinationUrl}
                      </p>

                      <div className="font-mono text-[12px] text-ink-muted">
                        <span className="font-semibold text-ink tabular-nums">
                          {link.clicks}
                        </span>{' '}
                        clicks kept
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => onOpenLinkDetails(link.id)}
                          className="rounded-md border border-sage-border bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:bg-sage/60"
                        >
                          View Rules
                        </button>
                        <button
                          type="button"
                          disabled={busyId === link.id}
                          onClick={() => handleToggle(link)}
                          className={
                            link.status === 'active'
                              ? 'rounded-md border border-coral-muted/40 bg-coral/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#7e3f1d] transition-colors hover:bg-coral/25 disabled:opacity-50'
                              : 'rounded-md border border-mint-deep/35 bg-mint/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-forest-dark transition-colors hover:bg-mint/35 disabled:opacity-50'
                          }
                        >
                          {link.status === 'active'
                            ? 'Disable Link'
                            : 'Restore Link'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Governance Policy Note */}
            <div className="rounded-2xl bg-forest-emerald px-6 py-6 text-mist shadow-[0_18px_40px_rgba(14,31,26,0.14)] sm:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-mist/70 uppercase">
                    Enforcement rule
                  </p>
                  <p className="mt-1.5 text-[14px] font-medium text-white">
                    Disabled links stop immediately at the{' '}
                    <span className="font-mono text-coral">Status active?</span>{' '}
                    check while preserving all historical click analytics.
                  </p>
                  <p className="mt-1.5 text-[12px] text-mist/70">
                    Scoped to links in your own workspace &mdash; role-based
                    cross-user moderation is not available in this backend.
                  </p>
                </div>
                <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/[0.18] bg-[#0e201a] px-3.5 py-1.5 font-mono text-[10.5px] text-mint">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-mint"
                    aria-hidden="true"
                  />
                  Analytics retained
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
