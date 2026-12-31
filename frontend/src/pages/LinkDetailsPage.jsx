import { useEffect, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { QrPreview } from '../components/QrPreview'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { buildShortUrl, isValidHttpUrl } from '../data/workspaceData'
import { urlsApi } from '../lib/api'

export function LinkDetailsPage({
  onNavigate,
  link,
  campaigns,
  onUpdateLink,
  accountName,
  onSignOut,
}) {
  const [destinationUrl, setDestinationUrl] = useState(
    link?.destinationUrl || ''
  )
  const [campaignId, setCampaignId] = useState(
    link?.campaignId != null ? String(link.campaignId) : ''
  )
  const [statusValue, setStatusValue] = useState(
    link?.isActive ? 'active' : 'disabled'
  )
  const [expiryDate, setExpiryDate] = useState(link?.expiryDate || '')
  const [clickLimit, setClickLimit] = useState(
    link?.clickLimit != null ? String(link.clickLimit) : ''
  )
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [linkAnalytics, setLinkAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(
    Boolean(link?.shortCode)
  )
  const [analyticsError, setAnalyticsError] = useState(null)

  useEffect(() => {
    const shortCode = link?.shortCode
    if (!shortCode) return undefined

    let active = true

    urlsApi
      .analytics(shortCode)
      .then((data) => {
        if (active) setLinkAnalytics(data)
      })
      .catch((err) => {
        if (active) {
          setLinkAnalytics(null)
          setAnalyticsError(err?.message || 'Unable to load link analytics.')
        }
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })

    return () => {
      active = false
    }
  }, [link?.shortCode])

  if (!link) {
    return (
      <div className="flex min-h-screen flex-col bg-cream text-ink">
        <WorkspaceHeader
          currentRoute="/links"
          onNavigate={onNavigate}
          variant="dashboard"
          accountName={accountName}
          onSignOut={onSignOut}
        />
        <main className="flex flex-1 flex-col items-center justify-center px-5 py-20 text-center">
          <h1 className="text-[1.6rem] font-bold text-ink">No link selected</h1>
          <p className="mt-2 text-[14px] text-ink-muted">
            Choose a short link from My Links to configure rules and QR codes.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/links')}
            className="lp-btn-coral mt-6"
          >
            Go to My Links
          </button>
        </main>
        <CompactFooter onNavigate={onNavigate} />
      </div>
    )
  }

  const shortUrl = buildShortUrl(link.shortCode)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setFeedback({ tone: 'info', message: `Copy manually: ${shortUrl}` })
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!isValidHttpUrl(destinationUrl)) {
      setFeedback({
        tone: 'error',
        message: 'Destination URL must start with http:// or https://.',
      })
      return
    }

    let parsedLimit = null
    if (clickLimit.trim()) {
      parsedLimit = Number.parseInt(clickLimit, 10)
      if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
        setFeedback({
          tone: 'error',
          message: 'Click limit must be a positive whole number.',
        })
        return
      }
    }

    setSaving(true)
    setFeedback(null)
    try {
      await onUpdateLink(link.shortCode, {
        original_url: destinationUrl.trim(),
        campaign_id: campaignId ? Number(campaignId) : null,
        is_active: statusValue === 'active',
        expires_at: expiryDate ? `${expiryDate}T23:59:59Z` : null,
        max_clicks: parsedLimit,
      })

      setFeedback({
        tone: 'success',
        message: 'Link rules and destination saved to the backend.',
      })
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err?.message || 'Could not save link changes.',
      })
    } finally {
      setSaving(false)
    }
  }

  const ruleChecks = [
    { label: 'Status active?', ok: statusValue === 'active' },
    {
      label: 'Not expired?',
      ok: !expiryDate || expiryDate >= new Date().toISOString().slice(0, 10),
    },
    {
      label: 'Under click limit?',
      ok: !clickLimit || link.clicks < Number.parseInt(clickLimit, 10),
    },
  ]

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
              <button
                type="button"
                onClick={() => onNavigate('/links')}
                className="font-mono text-[11px] text-mist-muted transition-colors hover:text-white"
              >
                &larr; Back to My Links
              </button>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h1 className="font-mono text-[1.9rem] leading-tight font-bold text-white sm:text-[2.35rem]">
                  /{link.alias}
                </h1>
                <span
                  className={`rounded-full border px-3 py-1 font-mono text-[10px] capitalize ${
                    statusValue === 'active'
                      ? 'border-mint/40 bg-mint/15 text-mint'
                      : 'border-coral/40 bg-coral/15 text-coral'
                  }`}
                >
                  {link.status}
                </span>
              </div>
              <p className="mt-2 font-mono text-[12px] break-all text-mist-muted">
                {shortUrl}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="lp-btn-outline-dark"
              >
                {copied ? 'Copied!' : 'Copy short URL'}
              </button>
              <a
                href={shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lp-btn-outline-dark"
              >
                Open redirect
              </a>
            </div>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <form
            onSubmit={handleSave}
            className="mx-auto -mt-12 grid max-w-[1120px] gap-6 lg:grid-cols-[1.28fr_0.72fr]"
          >
            {/* Left: Editable details + rules */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_18px_40px_rgba(14,31,26,0.08)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Destination &amp; organization
                </h2>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="detail-destination"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Destination URL
                    </label>
                    <input
                      id="detail-destination"
                      type="url"
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="detail-campaign"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        Campaign
                      </label>
                      <select
                        id="detail-campaign"
                        value={campaignId}
                        onChange={(e) => setCampaignId(e.target.value)}
                        className="lp-input-light mt-1.5 py-2.5"
                      >
                        <option value="">Unassigned</option>
                        {campaigns.map((camp) => (
                          <option key={camp.id} value={String(camp.id)}>
                            {camp.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="detail-tags"
                        className="block text-[12px] font-semibold text-ink-subtle"
                      >
                        Tags (not yet supported by backend)
                      </label>
                      <input
                        id="detail-tags"
                        type="text"
                        disabled
                        value=""
                        placeholder="Requires backend schema support"
                        className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-60"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Redirect rules
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  These checks run server-side before any visitor is redirected.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="rule-status"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Status
                    </label>
                    <select
                      id="rule-status"
                      value={statusValue}
                      onChange={(e) => setStatusValue(e.target.value)}
                      className="lp-input-light mt-1.5 py-2.5"
                    >
                      <option value="active">Active</option>
                      <option value="disabled">Disabled</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rule-expiry"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Expiry date
                    </label>
                    <input
                      id="rule-expiry"
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rule-limit"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Click limit
                    </label>
                    <input
                      id="rule-limit"
                      type="number"
                      min="1"
                      value={clickLimit}
                      onChange={(e) => setClickLimit(e.target.value)}
                      placeholder="Unlimited"
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-sage-border bg-sage/55 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-semibold text-ink">
                        Password protection
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        Not yet supported by the current backend schema and
                        redirect function.
                      </p>
                    </div>
                    <span className="rounded-full border border-sage-border bg-white px-2.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                      Unavailable
                    </span>
                  </div>
                </div>

                <div className="mt-5">
                  <StatusBanner status={feedback} surface="light" />
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="lp-btn-coral py-2.5 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save rules & details'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/analytics')}
                    className="rounded-lg border border-sage-border bg-white px-4 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60"
                  >
                    View Analytics
                  </button>
                </div>
              </div>
            </div>

            {/* Right: QR Code & Live Rule Pipeline */}
            <aside className="space-y-6">
              <div className="rounded-2xl border border-sage-border bg-sage p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)]">
                <h2 className="text-[1.02rem] font-bold text-ink">QR code</h2>
                <p className="mt-1 mb-5 text-[12.5px] text-ink-muted">
                  Share this link on print materials and event badges.
                </p>
                <QrPreview alias={link.shortCode} />
              </div>

              <div className="rounded-2xl bg-forest-emerald p-6 text-white shadow-[0_18px_40px_rgba(14,31,26,0.16)]">
                <p className="font-mono text-[10px] tracking-[0.14em] text-mist/70 uppercase">
                  Redirect check preview
                </p>
                <ul className="mt-4 space-y-2.5">
                  {ruleChecks.map((check) => (
                    <li
                      key={check.label}
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#0e201a] px-3.5 py-2.5 text-[12.5px]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            check.ok ? 'bg-mint' : 'bg-coral'
                          }`}
                          aria-hidden="true"
                        />
                        {check.label}
                      </span>
                      <span
                        className={`font-mono text-[10.5px] ${
                          check.ok ? 'text-mint' : 'text-coral'
                        }`}
                      >
                        {check.note || (check.ok ? 'Pass' : 'Stop')}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.12] pt-4 font-mono text-[11px]">
                  <div>
                    <span className="text-mist/65">Clicks logged</span>
                    <p className="mt-0.5 text-[1.15rem] font-medium text-white tabular-nums">
                      {link.clicks}
                    </p>
                  </div>
                  <div>
                    <span className="text-mist/65">Click cap</span>
                    <p className="mt-0.5 text-[1.15rem] font-medium text-coral tabular-nums">
                      {clickLimit || '∞'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Per-link analytics from GET /urls/{short_code}/analytics */}
              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)]">
                <p className="font-mono text-[10px] tracking-[0.14em] text-ink-subtle uppercase">
                  Link analytics
                </p>

                {analyticsLoading ? (
                  <p className="mt-4 font-mono text-[11.5px] text-ink-subtle">
                    Loading click breakdown...
                  </p>
                ) : analyticsError ? (
                  <p className="mt-4 text-[12px] text-[#8d5232]">
                    {analyticsError}
                  </p>
                ) : (
                  <>
                    <p className="mt-3 font-mono text-[1.5rem] font-medium text-ink tabular-nums">
                      {linkAnalytics?.total_clicks ?? link.clicks}
                      <span className="ml-2 text-[11px] font-normal text-ink-subtle">
                        total clicks
                      </span>
                    </p>

                    {[
                      {
                        label: 'Top browser',
                        value: linkAnalytics?.browsers?.[0]?.name,
                      },
                      {
                        label: 'Top device',
                        value: linkAnalytics?.devices?.[0]?.name,
                      },
                      {
                        label: 'Top country',
                        value: linkAnalytics?.countries?.[0]?.name,
                      },
                      {
                        label: 'Top referrer',
                        value: linkAnalytics?.referrers?.[0]?.name,
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="mt-3 flex items-center justify-between gap-3 border-t border-ink/[0.07] pt-3 text-[12px]"
                      >
                        <span className="text-ink-subtle">{row.label}</span>
                        <span className="truncate font-medium text-ink">
                          {row.value || '—'}
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </aside>
          </form>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
