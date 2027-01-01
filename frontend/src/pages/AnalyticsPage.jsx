import { useEffect, useMemo, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { urlsApi } from '../lib/api'

const WINDOW_OPTIONS = [
  { key: '7D', days: 7 },
  { key: '30D', days: 30 },
  { key: '90D', days: 90 },
]

function toBarRows(items = [], labelKey = 'name', valueKey = 'clicks', prefix = '') {
  const maxVal = Math.max(...items.map((item) => item[valueKey] || 0), 1)
  return items.map((item) => ({
    label: `${prefix}${item[labelKey]}`,
    value: item[valueKey] || 0,
    pct: item[valueKey] > 0 ? Math.max(8, Math.round((item[valueKey] / maxVal) * 86)) : 0,
  }))
}

function HorizontalBarCard({ title, rows, barClassName, emptyMessage }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-forest-card p-6 sm:p-7">
      <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="mt-5 font-mono text-[11.5px] text-mist-dim">
          {emptyMessage || 'No click data recorded yet.'}
        </p>
      ) : (
        <div className="mt-5 space-y-3.5">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[118px_1fr_38px] items-center gap-3 sm:grid-cols-[140px_1fr_42px]"
            >
              <span className="truncate text-[12px] text-mist-muted" title={row.label}>
                {row.label}
              </span>
              <div className="h-[7px] w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className={`h-full rounded-full ${barClassName}`}
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <span className="text-right font-mono text-[12px] tabular-nums text-white">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function AnalyticsPage({ onNavigate, accountName, onSignOut }) {
  const [selectedWindow, setSelectedWindow] = useState(WINDOW_OPTIONS[0])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    urlsApi
      .analyticsSummary(selectedWindow.days)
      .then((data) => {
        if (active) setSummary(data)
      })
      .catch((err) => {
        if (active) {
          setSummary(null)
          setError(err?.message || 'Unable to load analytics from the backend.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [selectedWindow])

  const activityBars = useMemo(() => {
    const raw = summary?.activity_over_time || []
    const display =
      selectedWindow.days > 14 ? raw.slice(-14) : raw
    const maxClicks = Math.max(...display.map((b) => b.clicks), 1)
    return display.map((bucket) => ({
      ...bucket,
      height:
        bucket.clicks > 0 ? Math.max(8, Math.round((bucket.clicks / maxClicks) * 100)) : 0,
    }))
  }, [summary, selectedWindow.days])

  const referrerRows = useMemo(() => toBarRows(summary?.referrers), [summary])
  const deviceRows = useMemo(() => toBarRows(summary?.devices), [summary])
  const browserRows = useMemo(() => toBarRows(summary?.browsers), [summary])
  const osRows = useMemo(() => toBarRows(summary?.operating_systems), [summary])
  const geoRows = useMemo(() => toBarRows(summary?.countries), [summary])
  const topLinksRows = useMemo(
    () => toBarRows(summary?.top_links, 'short_code', 'click_count', '/'),
    [summary]
  )
  const campaignRows = useMemo(
    () => toBarRows(summary?.campaigns, 'name', 'click_count'),
    [summary]
  )

  const topReferrer = summary?.referrers?.[0]?.name || '—'
  const topDevice = summary?.devices?.[0]?.name || '—'

  return (
    <div className="flex min-h-screen flex-col bg-forest-journey text-mist">
      <WorkspaceHeader
        currentRoute="/analytics"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
        onSignOut={onSignOut}
      />

      <main className="flex-1">
        {/* Hero Band */}
        <section className="hero-radial px-5 pt-10 pb-14 sm:px-6 sm:pt-12 lg:px-10">
          <div className="mx-auto max-w-[1120px]">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="lp-pill-dark">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-mint"
                    aria-hidden="true"
                  />
                  <span>LinkPulse / Analytics</span>
                </div>
                <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
                  Make every click count.
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {WINDOW_OPTIONS.map((option) => {
                  const active = selectedWindow.key === option.key
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setLoading(true)
                        setError(null)
                        setSelectedWindow(option)
                      }}
                      className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-coral/50 bg-coral/15 text-coral'
                          : 'border-white/[0.12] bg-white/[0.03] text-mist-muted hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {option.key}
                    </button>
                  )
                })}
              </div>
            </div>

            {error && (
              <div className="mt-6">
                <StatusBanner status={{ tone: 'error', message: error }} surface="dark" />
              </div>
            )}

            {/* KPI Strip */}
            <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Total Clicks',
                  value: loading ? '…' : (summary?.total_clicks ?? 0),
                  accent: 'bg-mint',
                },
                {
                  label: 'Active Links',
                  value: loading ? '…' : (summary?.active_links ?? 0),
                  accent: 'bg-coral',
                },
                {
                  label: 'Top Referrer',
                  value: loading ? '…' : topReferrer,
                  accent: 'bg-mint',
                },
                {
                  label: 'Top Device',
                  value: loading ? '…' : topDevice,
                  accent: 'bg-mint-deep',
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-forest-card p-5"
                >
                  <span
                    className={`absolute top-0 bottom-0 left-0 w-[3px] ${kpi.accent}`}
                    aria-hidden="true"
                  />
                  <p className="font-mono text-[10px] tracking-[0.14em] text-mist-dim uppercase">
                    {kpi.label}
                  </p>
                  <p className="mt-3 truncate font-mono text-[1.45rem] font-medium text-white tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Charts Grid */}
        <section className="bg-forest-journey px-5 pt-2 pb-20 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-[1120px] space-y-5">
            {/* Click Activity Over Time */}
            <div className="rounded-2xl border border-white/[0.08] bg-forest-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-white">
                  Click activity over time
                </h2>
                <span className="font-mono text-[10.5px] text-mist-dim">
                  Window: {selectedWindow.key}
                  {!loading && summary ? ` (${summary.window_clicks} clicks)` : ''}
                </span>
              </div>

              {loading ? (
                <p className="py-16 text-center font-mono text-[12px] text-mist-dim">
                  Loading click activity...
                </p>
              ) : activityBars.length === 0 ? (
                <p className="py-16 text-center font-mono text-[12px] text-mist-dim">
                  No clicks recorded in this window.
                </p>
              ) : (
                <div
                  className="mt-8 grid h-[196px] items-end gap-2 px-1 sm:gap-4 sm:px-3"
                  style={{
                    gridTemplateColumns: `repeat(${activityBars.length}, minmax(0, 1fr))`,
                  }}
                >
                  {activityBars.map((bar) => (
                    <div
                      key={bar.date}
                      title={`${bar.date}: ${bar.clicks} click${bar.clicks === 1 ? '' : 's'}`}
                      className="flex h-full flex-col items-center justify-end gap-2.5"
                    >
                      <span className="font-mono text-[10px] text-mist-dim tabular-nums">
                        {bar.clicks > 0 ? bar.clicks : ''}
                      </span>
                      <div
                        className="w-full max-w-[46px] rounded-t-[4px] bg-mint-bar transition-all duration-300"
                        style={{ height: `${bar.height}%` }}
                      />
                      <span className="font-mono text-[10px] text-mist-dim">
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <HorizontalBarCard
                title="Traffic by referrer (clicks)"
                rows={referrerRows}
                barClassName="bg-mint"
              />
              <HorizontalBarCard
                title="Device distribution (clicks)"
                rows={deviceRows}
                barClassName="bg-coral"
              />
              <HorizontalBarCard
                title="Browsers (clicks)"
                rows={browserRows}
                barClassName="bg-mint"
              />
              <HorizontalBarCard
                title="Operating systems (clicks)"
                rows={osRows}
                barClassName="bg-coral"
              />
              <HorizontalBarCard
                title="Geographic breakdown (clicks)"
                rows={geoRows}
                barClassName="bg-mint-deep"
              />
              <HorizontalBarCard
                title="Top links (clicks)"
                rows={topLinksRows}
                barClassName="bg-mint"
                emptyMessage="Create a short link to see click rankings."
              />
              <HorizontalBarCard
                title="Campaign comparison (clicks)"
                rows={campaignRows}
                barClassName="bg-coral"
                emptyMessage="Create a campaign and assign links to compare totals."
              />
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
