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
  campaigns = [],
  loading = false,
  error = null,
  onAddCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  onOpenCampaignLinks,
  accountName,
  onSignOut,
}) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [status, setStatus] = useState(null)

  const maxClicks = useMemo(
    () => Math.max(...campaigns.map((camp) => camp.clickCount || 0), 1),
    [campaigns]
  )

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setDescription('')
    setShowForm(false)
  }

  const startEdit = (camp) => {
    setEditingId(camp.id)
    setName(camp.name)
    setDescription(camp.description || '')
    setShowForm(true)
    setStatus(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setStatus({
        tone: 'error',
        message: 'Please enter a campaign name.',
      })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      if (editingId != null) {
        await onUpdateCampaign(editingId, {
          name: trimmedName,
          description: description.trim() || null,
        })
        setStatus({
          tone: 'success',
          message: `Campaign "${trimmedName}" updated.`,
        })
      } else {
        await onAddCampaign({
          name: trimmedName,
          description: description.trim() || null,
        })
        setStatus({
          tone: 'success',
          message: `Campaign "${trimmedName}" created.`,
        })
      }
      resetForm()
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Could not save campaign.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemove = async (camp) => {
    setBusyId(camp.id)
    setStatus(null)
    try {
      await onDeleteCampaign(camp.id)
      setStatus({
        tone: 'info',
        message: `Campaign "${camp.name}" removed. Its URLs were kept as Unassigned.`,
      })
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Could not delete campaign.',
      })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/campaigns"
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
                <span>LinkPulse / Campaigns</span>
              </div>
              <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                Campaigns
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
                Group links by campaign, then compare totals side by side.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  resetForm()
                } else {
                  setEditingId(null)
                  setName('')
                  setDescription('')
                  setShowForm(true)
                }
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
            {error && <StatusBanner status={{ tone: 'error', message: error }} surface="light" />}
            <StatusBanner status={status} surface="light" />

            {/* Inline Create / Edit Campaign Form */}
            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_18px_40px_rgba(14,31,26,0.08)] sm:p-7"
              >
                <h2 className="text-[1.05rem] font-bold text-ink">
                  {editingId != null ? 'Edit campaign' : 'Create new campaign'}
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
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Autumn Newsletter"
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="camp-desc"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Description (optional)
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
                </div>

                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-sage-border bg-white px-4 py-2 text-[13px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="lp-btn-coral py-2.5 disabled:opacity-60"
                  >
                    {submitting
                      ? 'Saving...'
                      : editingId != null
                        ? 'Save changes'
                        : 'Save campaign'}
                  </button>
                </div>
              </form>
            )}

            {/* Campaign Cards Grid */}
            {loading ? (
              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-12 text-center font-mono text-[12px] text-ink-subtle">
                Loading campaigns...
              </div>
            ) : campaigns.length === 0 ? (
              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-14 text-center shadow-[0_14px_32px_rgba(14,31,26,0.06)]">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  No campaigns yet
                </h2>
                <p className="mt-1.5 text-[13px] text-ink-muted">
                  Create a campaign to group your short links and track combined
                  clicks.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="lp-btn-coral mt-6"
                >
                  + Create Your First Campaign
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {campaigns.map((camp) => {
                  const style = TONE_STYLES[camp.tone] || TONE_STYLES.mint
                  const pct = Math.round(((camp.clickCount || 0) / maxClicks) * 100)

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
                            #{camp.id}
                          </span>
                        </div>

                        <p className="mt-2.5 text-[13px] leading-[1.55] text-ink-muted">
                          {camp.description || 'No description provided.'}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-ink/[0.07] pt-4">
                          <div>
                            <p className="font-mono text-[10px] text-ink-subtle uppercase">
                              Links
                            </p>
                            <p className="mt-1 font-mono text-[1.25rem] font-medium text-ink tabular-nums">
                              {camp.linkCount || 0}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] text-ink-subtle uppercase">
                              Clicks
                            </p>
                            <p className="mt-1 font-mono text-[1.25rem] font-medium text-ink tabular-nums">
                              {camp.clickCount || 0}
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
                          onClick={() => onOpenCampaignLinks(camp.id)}
                          className="text-[12.5px] font-semibold text-forest-emerald transition-colors hover:text-forest-dark"
                        >
                          View links &rarr;
                        </button>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(camp)}
                            className="font-mono text-[11px] text-ink-muted transition-colors hover:text-ink"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === camp.id}
                            onClick={() => handleRemove(camp)}
                            className="font-mono text-[11px] text-ink-subtle transition-colors hover:text-[#8d5232] disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {/* Dark Campaign Comparison Card */}
            {campaigns.length > 0 && (
              <div className="rounded-2xl border border-white/[0.08] bg-forest-dark p-6 text-mist shadow-[0_20px_48px_rgba(14,31,26,0.16)] sm:p-7">
                <h3 className="text-[13.5px] font-semibold text-white">
                  Campaign comparison (clicks)
                </h3>
                <div className="mt-5 space-y-3.5">
                  {campaigns.map((camp) => {
                    const total = camp.clickCount || 0
                    const barPct =
                      total > 0 ? Math.max(8, Math.round((total / maxClicks) * 86)) : 0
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
                          {total}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
