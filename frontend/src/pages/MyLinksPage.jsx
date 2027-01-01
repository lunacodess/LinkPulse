import { useMemo, useState } from 'react'
import { LinkGlyph } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { buildShortUrl } from '../data/workspaceData'

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'disabled', label: 'Disabled' },
  { id: 'expired', label: 'Expired' },
]

function StatusPill({ status }) {
  const styles = {
    active: 'border-mint-deep/25 bg-mint/18 text-forest-dark',
    disabled: 'border-coral-muted/40 bg-coral/15 text-[#7e3f1d]',
    expired: 'border-sage-border bg-sage text-ink-muted',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium capitalize ${
        styles[status] || styles.expired
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'active'
            ? 'bg-forest-emerald'
            : status === 'disabled'
              ? 'bg-coral-muted'
              : 'bg-ink-subtle'
        }`}
        aria-hidden="true"
      />
      {status}
    </span>
  )
}

export function MyLinksPage({
  onNavigate,
  links,
  campaigns,
  loading = false,
  error = null,
  onSelectLink,
  onToggleStatus,
  onDeleteLink,
  initialCampaign = 'all',
  accountName,
  onSignOut,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [campaignFilter, setCampaignFilter] = useState(initialCampaign)
  const [copiedId, setCopiedId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState(null)

  const filteredLinks = useMemo(() => {
    const query = search.trim().toLowerCase()
    return links.filter((link) => {
      if (statusFilter !== 'all' && link.status !== statusFilter) return false
      if (campaignFilter === 'none' && link.campaignId != null) return false
      if (
        campaignFilter !== 'all' &&
        campaignFilter !== 'none' &&
        String(link.campaignId) !== String(campaignFilter)
      ) {
        return false
      }
      if (!query) return true
      return (
        link.alias.toLowerCase().includes(query) ||
        link.destinationUrl.toLowerCase().includes(query) ||
        link.campaign.toLowerCase().includes(query)
      )
    })
  }, [links, search, statusFilter, campaignFilter])

  const counts = useMemo(
    () => ({
      total: links.length,
      active: links.filter((l) => l.status === 'active').length,
      disabled: links.filter((l) => l.status === 'disabled').length,
    }),
    [links]
  )

  const handleCopy = async (link) => {
    const url = buildShortUrl(link.shortCode)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(link.id)
      window.setTimeout(() => setCopiedId(null), 1600)
    } catch {
      setNotice({ tone: 'info', message: `Copy manually: ${url}` })
    }
  }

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

  const handleDeactivateDelete = async (link) => {
    setBusyId(link.id)
    setNotice(null)
    try {
      await onDeleteLink(link)
      setNotice({
        tone: 'info',
        message: `/${link.alias} was deactivated (soft-deleted) so click analytics remain preserved.`,
      })
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err?.message || 'Could not deactivate link.',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/links"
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
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse / My Links</span>
              </div>
              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                My Links
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Search, filter, update rules, and manage every shortened URL.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/import')}
                className="lp-btn-outline-dark"
              >
                Bulk Import
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="lp-btn-coral py-2.5 text-[13px]"
              >
                <span aria-hidden="true">+</span>
                <span>Create Link</span>
              </button>
            </div>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] space-y-5">
            {/* Toolbar Card */}
            <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-5 shadow-[0_18px_40px_rgba(14,31,26,0.08)] sm:p-6">
              <div className="grid gap-4 lg:grid-cols-[1.2fr_auto_auto] lg:items-center">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by alias, destination URL, or campaign..."
                  aria-label="Search links"
                  className="lp-input-light py-2.5 text-[13.5px]"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_FILTERS.map((filter) => {
                    const active = statusFilter === filter.id
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        onClick={() => setStatusFilter(filter.id)}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] font-medium transition-colors ${
                          active
                            ? 'border-forest-dark bg-forest-dark text-white'
                            : 'border-sage-border bg-white text-ink-muted hover:border-forest-emerald/45 hover:text-ink'
                        }`}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>

                <select
                  value={campaignFilter}
                  onChange={(e) => setCampaignFilter(e.target.value)}
                  aria-label="Filter by campaign"
                  className="lp-input-light w-full py-2.5 text-[13px] lg:w-[190px]"
                >
                  <option value="all">All campaigns</option>
                  <option value="none">Unassigned</option>
                  {campaigns.map((camp) => (
                    <option key={camp.id} value={String(camp.id)}>
                      {camp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-ink/[0.07] pt-3.5 font-mono text-[11px] text-ink-subtle">
                <span>Total: {counts.total}</span>
                <span className="text-forest-emerald">
                  Active: {counts.active}
                </span>
                <span className="text-[#8d5232]">
                  Disabled: {counts.disabled}
                </span>
                <span className="ml-auto">
                  Showing {filteredLinks.length} of {links.length}
                </span>
              </div>
            </div>

            {error && <StatusBanner status={{ tone: 'error', message: error }} surface="light" />}
            <StatusBanner status={notice} surface="light" />

            {/* Links List Card */}
            <div className="overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] shadow-[0_14px_32px_rgba(14,31,26,0.05)]">
              {loading ? (
                <p className="px-6 py-16 text-center font-mono text-[12px] text-ink-subtle">
                  Loading your links...
                </p>
              ) : filteredLinks.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-dark text-mint">
                    <LinkGlyph className="h-6 w-6" />
                  </span>
                  <h2 className="mt-5 text-[1.1rem] font-bold text-ink">
                    No matching links
                  </h2>
                  <p className="mt-1.5 max-w-[340px] text-[13px] text-ink-muted">
                    Adjust your filters or create a new short link to see it
                    listed here.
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
                <>
                  {/* Desktop table header */}
                  <div className="hidden grid-cols-[1.25fr_1.4fr_0.9fr_0.75fr_0.65fr_auto] gap-4 border-b border-ink/[0.08] bg-sage/65 px-6 py-3.5 font-mono text-[10px] tracking-[0.12em] text-ink-subtle uppercase lg:grid">
                    <span>Short link</span>
                    <span>Destination</span>
                    <span>Campaign</span>
                    <span>Status</span>
                    <span className="text-right">Clicks</span>
                    <span className="text-right">Actions</span>
                  </div>

                  <ul className="divide-y divide-ink/[0.08]">
                    {filteredLinks.map((link) => {
                      const isBusy = busyId === link.id
                      return (
                        <li
                          key={link.id}
                          className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-sage/30 sm:px-6 lg:grid lg:grid-cols-[1.25fr_1.4fr_0.9fr_0.75fr_0.65fr_auto] lg:items-center lg:gap-4"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLink(link.id)
                                onNavigate('/link-details')
                              }}
                              className="font-mono text-[13px] font-medium text-forest-dark underline-offset-4 hover:underline"
                            >
                              /{link.alias}
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10.5px] text-ink-subtle">
                                Created {link.createdAt}
                              </span>
                            </div>
                          </div>

                          <p className="min-w-0 truncate text-[12.5px] text-ink-muted">
                            {link.destinationUrl}
                          </p>

                          <div>
                            <span className="inline-flex rounded-md border border-sage-border bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink-muted">
                              {link.campaign}
                            </span>
                          </div>

                          <div>
                            <StatusPill status={link.status} />
                          </div>

                          <p className="font-mono text-[13px] font-medium text-ink tabular-nums lg:text-right">
                            {link.clicks}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                            <button
                              type="button"
                              onClick={() => handleCopy(link)}
                              className="rounded-md border border-sage-border bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60"
                            >
                              {copiedId === link.id ? 'Copied' : 'Copy'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onSelectLink(link.id)
                                onNavigate('/link-details')
                              }}
                              className="rounded-md border border-sage-border bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-forest-emerald transition-colors hover:border-forest-emerald/45 hover:bg-sage/60"
                            >
                              Rules &amp; QR
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggle(link)}
                              className="rounded-md border border-sage-border bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-ink-muted transition-colors hover:border-coral-muted/60 hover:text-ink disabled:opacity-50"
                            >
                              {link.isActive ? 'Disable' : 'Enable'}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy || !link.isActive}
                              onClick={() => handleDeactivateDelete(link)}
                              aria-label={`Deactivate /${link.alias}`}
                              title="Soft-deletes (deactivates) link while keeping click analytics"
                              className="rounded-md border border-coral-muted/35 bg-coral/[0.08] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#8d5232] transition-colors hover:bg-coral/20 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              Deactivate
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
