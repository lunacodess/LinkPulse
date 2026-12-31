import { useMemo, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

const TONE_STYLES = {
  mint: { bar: 'bg-mint', dot: 'bg-mint', badge: 'bg-mint/18 text-forest-dark' },
  coral: { bar: 'bg-coral', dot: 'bg-coral', badge: 'bg-coral/18 text-[#8d5232]' },
  deep: { bar: 'bg-mint-deep', dot: 'bg-mint-deep', badge: 'bg-forest-emerald/12 text-forest-emerald' },
}

export function CampaignsPage({
  onNavigate,
  links,
  campaigns,
  onAddCampaign,
  onDeleteCampaign,
  onOpenCampaignLinks,
  accountName,
}) {
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [tag, setTag] = useState('')
  const [description, setDescription] = useState('')
  const [tone, setTone] = useState('mint')
  const [status, setStatus] = useState(null)

  const stats = useMemo(() => {
    const map = {}
    campaigns.forEach((camp) => {
      const campLinks = links.filter((l) => l.campaign === camp.name)
      map[camp.id] = {
        linkCount: campLinks.length,
        clickTotal: campLinks.reduce((sum, l) => sum + l.clicks, 0),
      }
    })
    return map
  }, [campaigns, links])

  const maxClicks = useMemo(
    () =>
      Math.max(
        ...Object.values(stats).map((entry) => entry.clickTotal),
        1
      ),
    [stats]
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setStatus({
        tone: 'error',
        message: 'Please enter a campaign name (at least 2 characters).',
      })
      return
    }
    if (
      campaigns.some(
        (camp) => camp.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setStatus({
        tone: 'error',
        message: 'A campaign with that name already exists.',
      })
      return
    }

    onAddCampaign({
      id: `camp-${Date.now()}`,
      name: trimmedName,
      tag: tag.trim().toLowerCase().replace(/\s+/g, '-') || 'general',
      description:
        description.trim() || 'Grouped short links for tracking campaign totals.',
      tone,
    })

    setName('')
    setTag('')
    setDescription('')
    setShowForm(false)
    setStatus({
      tone: 'success',
      message: `Campaign "${trimmedName}" created.`,
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/campaigns"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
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
                <span>LinkPulse / Campaigns</span>
              </div>
              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Campaigns
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Group links by campaign and tag, then compare totals side by side.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowForm((prev) => !prev)
                setStatus(null)
              }}
              className="lp-btn-coral w-fit py-2.5 text-[13px]"
            >
              {showForm ? 'Cancel' : '+ New Campaign'}
            </button>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 max-w-[1120px] space-y-6">
            <StatusBanner status={status} surface="light" />

            {/* Inline Create Campaign Form */}
            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_18px_40px_rgba(14,31,26,0.08)] sm:p-7"
              >
                <h2 className="text-[1.05rem] font-bold text-ink">
                  Create new campaign
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="camp-name"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Campaign name
                    </label>
                    <input
                      id="camp-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Autumn Newsletter"
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="camp-tag"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Tag
                    </label>
                    <input
                      id="camp-tag"
                      type="text"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      placeholder="email-q4"
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="camp-desc"
                    className="block text-[12px] font-semibold text-ink"
                  >
                    Description
                  </label>
                  <input
                    id="camp-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short summary of this campaign group"
                    className="lp-input-light mt-1.5 py-2.5"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium text-ink-muted">
                      Accent:
                    </span>
                    {['mint', 'coral', 'deep'].map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setTone(option)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10.5px] capitalize ${
                          tone === option
                            ? 'border-forest-dark bg-forest-dark text-white'
                            : 'border-sage-border bg-white text-ink-muted'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${TONE_STYLES[option].dot}`}
                          aria-hidden="true"
                        />
                        {option}
                      </button>
                    ))}
                  </div>

                  <button type="submit" className="lp-btn-coral py-2.5">
                    Save campaign
                  </button>
                </div>
              </form>
            )}

            {/* Campaign Cards Grid */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {campaigns.map((camp) => {
                const entry = stats[camp.id] || { linkCount: 0, clickTotal: 0 }
                const style = TONE_STYLES[camp.tone] || TONE_STYLES.mint
                const pct = Math.round((entry.clickTotal / maxClicks) * 100)

                return (
                  <article
                    key={camp.id}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)]"
                  >
                    <span
                      className={`absolute top-0 right-0 left-0 h-[3px] ${style.bar}`}
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-[1.08rem] font-bold tracking-[-0.015em] text-ink">
                          {camp.name}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${style.badge}`}
                        >
                          #{camp.tag}
                        </span>
                      </div>

                      <p className="mt-2.5 text-[13px] leading-[1.55] text-ink-muted">
                        {camp.description}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-ink/[0.07] pt-4">
                        <div>
                          <p className="font-mono text-[10px] text-ink-subtle uppercase">
                            Links
                          </p>
                          <p className="mt-1 font-mono text-[1.25rem] font-medium text-ink tabular-nums">
                            {entry.linkCount}
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] text-ink-subtle uppercase">
                            Clicks
                          </p>
                          <p className="mt-1 font-mono text-[1.25rem] font-medium text-ink tabular-nums">
                            {entry.clickTotal}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 h-[6px] w-full overflow-hidden rounded-full bg-sage">
                        <div
                          className={`h-full rounded-full ${style.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenCampaignLinks(camp.name)}
                        className="text-[12.5px] font-semibold text-forest-emerald transition-colors hover:text-forest-dark"
                      >
                        View links &rarr;
                      </button>

                      {campaigns.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteCampaign(camp.id)}
                          className="font-mono text-[11px] text-ink-subtle transition-colors hover:text-[#8d5232]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Dark Campaign Comparison Card matching Homepage Analytics */}
            <div className="rounded-2xl border border-white/[0.08] bg-forest-dark p-6 text-mist shadow-[0_20px_48px_rgba(14,31,26,0.16)] sm:p-7">
              <h3 className="text-[13.5px] font-semibold text-white">
                Campaign comparison (clicks)
              </h3>
              <div className="mt-5 space-y-3.5">
                {campaigns.map((camp) => {
                  const entry = stats[camp.id] || { clickTotal: 0 }
                  const barPct =
                    entry.clickTotal > 0
                      ? Math.max(8, Math.round((entry.clickTotal / maxClicks) * 86))
                      : 0
                  const barColor =
                    camp.tone === 'coral'
                      ? 'bg-coral'
                      : camp.tone === 'deep'
                        ? 'bg-mint-deep'
                        : 'bg-mint'

                  return (
                    <div
                      key={camp.id}
                      className="grid grid-cols-[128px_1fr_42px] items-center gap-3 sm:grid-cols-[160px_1fr_48px]"
                    >
                      <span className="truncate text-[12.5px] text-mist-muted">
                        {camp.name}
                      </span>
                      <div className="h-[7px] w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <span className="text-right font-mono text-[12px] text-white tabular-nums">
                        {entry.clickTotal}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
