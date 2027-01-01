import { useMemo, useState } from 'react'
import { LinkGlyph } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import {
  buildShortUrl,
  isValidAlias,
  isValidHttpUrl,
  sanitizeAlias,
} from '../data/workspaceData'

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Paste your URL',
    description: 'Add the long web address you want people to visit.',
  },
  {
    number: '02',
    title: 'Choose your alias',
    description: 'Create a short, memorable name or leave blank to auto-generate.',
  },
  {
    number: '03',
    title: 'Share your link',
    description: 'Your short URL redirects visitors via the LinkPulse API.',
  },
]

export function CreateLinkPage({
  onNavigate,
  campaigns = [],
  accountName = '',
  onCreateLink,
  onOpenLinkDetails,
  onSignOut,
}) {
  const [destinationUrl, setDestinationUrl] = useState('')
  const [customAlias, setCustomAlias] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [clickLimit, setClickLimit] = useState('')
  const [showPreview, setShowPreview] = useState(true)
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState(null)
  const [createdLink, setCreatedLink] = useState(null)

  const cleanedAlias = useMemo(
    () => sanitizeAlias(customAlias),
    [customAlias]
  )

  const activeCode = createdLink?.shortCode || cleanedAlias || 'auto-generated'
  const previewUrl = buildShortUrl(activeCode)

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(previewUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setStatus({
        tone: 'info',
        message: `Copy this link manually: ${previewUrl}`,
      })
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedUrl = destinationUrl.trim()

    if (!trimmedUrl || !isValidHttpUrl(trimmedUrl)) {
      setStatus({
        tone: 'error',
        message:
          'Please enter a valid destination URL starting with http:// or https://.',
      })
      return
    }

    if (customAlias.trim() && !isValidAlias(cleanedAlias)) {
      setStatus({
        tone: 'error',
        message:
          'Custom alias must be 3 to 20 characters (letters, numbers, _ or -).',
      })
      return
    }

    let parsedMaxClicks = null
    if (clickLimit.trim()) {
      parsedMaxClicks = Number.parseInt(clickLimit, 10)
      if (!Number.isInteger(parsedMaxClicks) || parsedMaxClicks <= 0) {
        setStatus({
          tone: 'error',
          message: 'Click limit must be a positive whole number.',
        })
        return
      }
    }

    const payload = {
      original_url: trimmedUrl,
      custom_alias: customAlias.trim() ? cleanedAlias : undefined,
      campaign_id: campaignId ? Number(campaignId) : undefined,
      expires_at: expiryDate ? `${expiryDate}T23:59:59Z` : undefined,
      max_clicks: parsedMaxClicks ?? undefined,
    }

    setSubmitting(true)
    setStatus(null)
    setCreatedLink(null)

    try {
      const created = await onCreateLink(payload)
      setCreatedLink(created)
      setStatus({
        tone: 'success',
        message: `Short link created: ${buildShortUrl(created.shortCode)}`,
      })
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Could not create short link.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/create"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
        onSignOut={onSignOut}
      />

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
                <span>LinkPulse / URL Tools</span>
              </div>

              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Create your link
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Make every link easier to share.
              </p>
            </div>

            <div className="lp-pill-coral">
              <span
                className="h-1.5 w-1.5 rounded-full bg-coral"
                aria-hidden="true"
              />
              <span>Quick creation</span>
            </div>
          </div>
        </section>

        {/* Cream Workspace Section housing the main Create Link card */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] overflow-hidden rounded-[22px] border border-sage-border bg-[#fbfaf6] shadow-[0_24px_60px_rgba(14,31,26,0.12)]">
            {/* Dark banner header */}
            <div className="relative overflow-hidden bg-forest-dark px-6 py-8 sm:px-10 sm:py-10">
              <div
                className="pointer-events-none absolute -top-20 -right-20 hidden h-[280px] w-[280px] rounded-full border border-white/[0.06] sm:block"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -top-10 -right-10 hidden h-[200px] w-[200px] rounded-full border border-white/[0.05] sm:block"
                aria-hidden="true"
              />

              <div className="relative z-10 max-w-[540px]">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-mint/25 bg-mint/10 text-mint">
                  <LinkGlyph className="h-[18px] w-[18px]" />
                </span>

                <h2 className="mt-5 text-[1.75rem] leading-[1.1] font-bold tracking-[-0.028em] text-white sm:text-[2.15rem]">
                  Long link. <span className="text-mint">Short identity.</span>
                </h2>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-mist-muted sm:text-[14.5px]">
                  Add your destination, choose a custom name (or let LinkPulse
                  generate a Base62 code), and optionally assign a campaign and
                  redirect limits.
                </p>
              </div>
            </div>

            {/* Two-column body */}
            <div className="grid lg:grid-cols-[1.28fr_0.72fr]">
              {/* Left: Link Details Form */}
              <div className="p-6 sm:p-9 lg:p-10">
                <h3 className="text-[1.25rem] font-bold tracking-[-0.02em] text-ink">
                  Link details
                </h3>
                <p className="mt-1.5 text-[13.5px] text-ink-muted">
                  Enter the details for your new short URL.
                </p>

                <form
                  onSubmit={handleSubmit}
                  className="mt-7 space-y-6"
                  noValidate
                >
                  {/* Destination URL */}
                  <div>
                    <label
                      htmlFor="create-destination-url"
                      className="flex items-center gap-2 text-[12.5px] font-semibold text-ink"
                    >
                      Destination URL
                    </label>
                    <input
                      id="create-destination-url"
                      name="destinationUrl"
                      type="url"
                      value={destinationUrl}
                      onChange={(e) => {
                        setDestinationUrl(e.target.value)
                        if (status) setStatus(null)
                      }}
                      placeholder="https://example.com/page"
                      className="lp-input-light mt-2"
                    />
                    <p className="mt-1.5 text-[12px] text-ink-subtle">
                      Must be a public http:// or https:// address.
                    </p>
                  </div>

                  {/* Custom Alias */}
                  <div>
                    <label
                      htmlFor="create-custom-alias"
                      className="flex items-center gap-2 text-[12.5px] font-semibold text-ink"
                    >
                      Custom alias (optional)
                    </label>
                    <div className="mt-2 flex overflow-hidden rounded-lg border border-sage-border bg-white focus-within:border-forest-emerald">
                      <span
                        className="inline-flex select-none items-center border-r border-sage-border bg-sage px-3.5 font-mono text-[13px] font-medium text-ink-muted"
                        aria-hidden="true"
                      >
                        /
                      </span>
                      <input
                        id="create-custom-alias"
                        name="customAlias"
                        type="text"
                        value={customAlias}
                        onChange={(e) => {
                          setCustomAlias(e.target.value)
                          setCreatedLink(null)
                          if (status) setStatus(null)
                        }}
                        placeholder="my-favorite-song"
                        className="w-full min-w-0 bg-transparent px-3.5 py-3 text-[14px] text-ink placeholder:text-ink-subtle/65 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1.5 text-[12px] text-ink-subtle">
                      Case-sensitive, 3&ndash;20 chars (A&ndash;Z, a&ndash;z,
                      0&ndash;9, _ or -). Leave blank for an auto-generated code.
                    </p>
                  </div>

                  {/* Optional Campaign, Expiry, Click Limit */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="create-campaign"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        Campaign
                      </label>
                      <select
                        id="create-campaign"
                        value={campaignId}
                        onChange={(e) => setCampaignId(e.target.value)}
                        className="lp-input-light mt-1.5 py-2.5 text-[13px]"
                      >
                        <option value="">Unassigned</option>
                        {campaigns.map((camp) => (
                          <option key={camp.id} value={camp.id}>
                            {camp.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="create-expiry"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        Expiry date
                      </label>
                      <input
                        id="create-expiry"
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="lp-input-light mt-1.5 py-2.5 text-[13px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="create-limit"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        Click limit
                      </label>
                      <input
                        id="create-limit"
                        type="number"
                        min="1"
                        value={clickLimit}
                        onChange={(e) => setClickLimit(e.target.value)}
                        placeholder="Unlimited"
                        className="lp-input-light mt-1.5 py-2.5 text-[13px]"
                      />
                    </div>
                  </div>

                  {/* Live Short Link Preview Box */}
                  <div className="rounded-xl border border-coral/40 bg-coral/[0.08] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-[10px] font-medium tracking-[0.14em] text-[#8d5232] uppercase">
                        Your short link
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyPreview}
                          className="rounded-md border border-coral/35 bg-white/70 px-2.5 py-1 font-mono text-[10.5px] font-medium text-[#7e4526] transition-colors hover:bg-white"
                        >
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPreview((prev) => !prev)}
                          aria-label={
                            showPreview
                              ? 'Hide short link preview'
                              : 'Show short link preview'
                          }
                          aria-pressed={showPreview}
                          className="rounded-md p-1 text-[#8d5232] transition-colors hover:bg-white/60"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                            aria-hidden="true"
                          >
                            <path d="M1.5 12C2.73 7.97 7 4.86 12 4.86s9.27 3.11 10.5 7.14c-1.23 4.03-5.5 7.14-10.5 7.14S2.73 16.03 1.5 12Z" />
                            <circle cx="12" cy="12" r="2.75" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <p className="mt-2.5 font-mono text-[13px] font-medium break-all text-forest-dark sm:text-[14px]">
                      {showPreview
                        ? previewUrl
                        : '••••••••••••••••••••••••••••••••••••'}
                    </p>
                  </div>

                  <StatusBanner status={status} surface="light" />

                  {createdLink && (
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onNavigate('/links')}
                        className="rounded-lg border border-sage-border bg-white px-4 py-2 text-[12.5px] font-semibold text-ink transition-colors hover:border-forest-emerald/45 hover:bg-sage/60"
                      >
                        View in My Links
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenLinkDetails
                            ? onOpenLinkDetails(createdLink.id)
                            : onNavigate('/link-details')
                        }
                        className="rounded-lg border border-mint-deep/35 bg-mint/15 px-4 py-2 text-[12.5px] font-semibold text-forest-dark transition-colors hover:bg-mint/25"
                      >
                        Configure Rules &amp; QR &rarr;
                      </button>
                    </div>
                  )}

                  <div className="space-y-3 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="lp-btn-coral w-full py-3.5 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Creating short link...' : 'Create short link'}
                      {!submitting && <span aria-hidden="true">&rarr;</span>}
                    </button>

                    <p className="flex items-center justify-center gap-1.5 text-center text-[12px] text-ink-subtle">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 shrink-0 text-mint-deep"
                        aria-hidden="true"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                      </svg>
                      Destination URLs are validated server-side for safety.
                    </p>
                  </div>
                </form>
              </div>

              {/* Right: How it works + Dark Example Card */}
              <aside className="flex flex-col justify-between gap-8 border-t border-sage-border bg-sage p-6 sm:p-9 lg:border-t-0 lg:border-l">
                <div>
                  <h3 className="text-[1.05rem] font-bold tracking-[-0.015em] text-ink">
                    How it works
                  </h3>

                  <ol className="mt-6 divide-y divide-ink/[0.08]">
                    {HOW_IT_WORKS_STEPS.map((step) => (
                      <li
                        key={step.number}
                        className="flex items-start gap-3.5 py-4 first:pt-1 last:pb-1"
                      >
                        <span className="lp-step-badge mt-0.5 border-coral-muted/40 bg-coral/[0.14] px-2 text-[#8d5232]">
                          {step.number}
                        </span>
                        <div>
                          <p className="text-[13.5px] font-bold tracking-[-0.01em] text-ink">
                            {step.title}
                          </p>
                          <p className="mt-1 text-[12.5px] leading-[1.55] text-ink-muted">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-2xl bg-forest-dark p-5 text-mist shadow-[0_18px_40px_rgba(14,31,26,0.16)]">
                  <div className="space-y-3.5">
                    <div>
                      <p className="font-mono text-[9.5px] tracking-[0.14em] text-mist-dim uppercase">
                        Original URL
                      </p>
                      <p className="mt-1 font-mono text-[11.5px] break-all text-mist-muted">
                        https://www.example.com/articles/launch
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[9.5px] tracking-[0.14em] text-mist-dim uppercase">
                        Custom alias
                      </p>
                      <p className="mt-1 font-mono text-[12px] font-medium text-white">
                        my-launch-link
                      </p>
                    </div>

                    <div className="border-t border-white/[0.08] pt-3.5">
                      <p className="font-mono text-[9.5px] tracking-[0.14em] text-mist-dim uppercase">
                        Result
                      </p>
                      <div className="mt-2 rounded-lg border border-coral/40 bg-[#172620] px-3 py-2 font-mono text-[11px] font-medium break-all text-coral">
                        {buildShortUrl('my-launch-link')}
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
