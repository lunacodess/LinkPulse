import { useMemo, useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

const TIME_RANGES = {
  '7D': [
    { label: 'Mon', height: 28 },
    { label: 'Tue', height: 42 },
    { label: 'Wed', height: 35 },
    { label: 'Thu', height: 59 },
    { label: 'Fri', height: 73 },
    { label: 'Sat', height: 54 },
    { label: 'Sun', height: 88 },
  ],
  '30D': [
    { label: 'W1', height: 46 },
    { label: 'W2', height: 61 },
    { label: 'W3', height: 52 },
    { label: 'W4', height: 84 },
    { label: 'W5', height: 68 },
    { label: 'W6', height: 91 },
    { label: 'Now', height: 77 },
  ],
  '90D': [
    { label: 'Jul', height: 38 },
    { label: 'Aug', height: 49 },
    { label: 'Sep', height: 64 },
    { label: 'Oct', height: 58 },
    { label: 'Nov', height: 79 },
    { label: 'Dec', height: 92 },
    { label: 'MTD', height: 67 },
  ],
}

const REFERRER_DATA = [
  { label: 'Newsletter', value: 42, pct: 86 },
  { label: 'Social', value: 31, pct: 64 },
  { label: 'Direct / QR', value: 19, pct: 39 },
  { label: 'Other', value: 8, pct: 16 },
]

const DEVICE_DATA = [
  { label: 'Mobile', value: 58, pct: 86 },
  { label: 'Desktop', value: 34, pct: 50 },
  { label: 'Tablet', value: 8, pct: 12 },
]

const BROWSER_DATA = [
  { label: 'Chrome', value: 54, pct: 84 },
  { label: 'Safari', value: 27, pct: 46 },
  { label: 'Firefox', value: 12, pct: 22 },
  { label: 'Edge / Other', value: 7, pct: 13 },
]

const GEO_DATA = [
  { label: 'Algeria', value: 38, pct: 82 },
  { label: 'France', value: 24, pct: 54 },
  { label: 'United Kingdom', value: 18, pct: 41 },
  { label: 'Other', value: 20, pct: 44 },
]

function HorizontalBarCard({ title, rows, barClassName }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-forest-card p-6 sm:p-7">
      <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
        {title}
      </h3>
      <div className="mt-5 space-y-3.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[118px_1fr_38px] items-center gap-3 sm:grid-cols-[140px_1fr_42px]"
          >
            <span className="truncate text-[12px] text-mist-muted">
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
    </div>
  )
}

export function AnalyticsPage({ onNavigate, links, campaigns, accountName }) {
  const [range, setRange] = useState('7D')

  const totalClicks = useMemo(
    () => links.reduce((sum, item) => sum + item.clicks, 0),
    [links]
  )

  const activeCount = useMemo(
    () => links.filter((l) => l.status === 'active').length,
    [links]
  )

  const topLinksRows = useMemo(() => {
    const sorted = [...links].sort((a, b) => b.clicks - a.clicks).slice(0, 4)
    const maxClicks = sorted[0]?.clicks || 1
    return sorted.map((link) => ({
      label: `/${link.alias}`,
      value: link.clicks,
      pct: Math.max(8, Math.round((link.clicks / maxClicks) * 86)),
    }))
  }, [links])

  const campaignRows = useMemo(() => {
    const totals = campaigns.map((camp) => ({
      label: camp.name,
      value: links
        .filter((link) => link.campaign === camp.name)
        .reduce((sum, link) => sum + link.clicks, 0),
    }))
    const maxTotal = Math.max(...totals.map((t) => t.value), 1)
    return totals.map((row) => ({
      ...row,
      pct: row.value > 0 ? Math.max(8, Math.round((row.value / maxTotal) * 86)) : 0,
    }))
  }, [links, campaigns])

  const bars = TIME_RANGES[range]

  return (
    <div className="flex min-h-screen flex-col bg-forest-journey text-mist">
      <WorkspaceHeader
        currentRoute="/analytics"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={accountName}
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
                <div className="lp-pill-coral mt-4">
                  Sample data &mdash; not real customer metrics
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {Object.keys(TIME_RANGES).map((key) => {
                  const active = range === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRange(key)}
                      className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-coral/50 bg-coral/15 text-coral'
                          : 'border-white/[0.12] bg-white/[0.03] text-mist-muted hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {key}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* KPI Strip matching Dashboard structure in dark theme */}
            <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: 'Total Clicks',
                  value: totalClicks,
                  accent: 'bg-mint',
                },
                {
                  label: 'Active Links',
                  value: activeCount,
                  accent: 'bg-coral',
                },
                {
                  label: 'Top Referrer',
                  value: 'Newsletter',
                  accent: 'bg-mint',
                },
                {
                  label: 'Mobile Share',
                  value: '58%',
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
                  <p className="mt-3 font-mono text-[1.65rem] font-medium text-white tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Charts Grid mirroring Homepage Analytics Section */}
        <section className="bg-forest-journey px-5 pt-2 pb-20 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-[1120px] space-y-5">
            {/* Click Activity Over Time */}
            <div className="rounded-2xl border border-white/[0.08] bg-forest-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-white">
                  Click activity over time
                </h2>
                <span className="font-mono text-[10.5px] text-mist-dim">
                  Window: {range}
                </span>
              </div>

              <div className="mt-8 grid h-[196px] grid-cols-7 items-end gap-3 px-1 sm:gap-6 sm:px-3">
                {bars.map((bar) => (
                  <div
                    key={bar.label}
                    className="flex h-full flex-col items-center justify-end gap-3"
                  >
                    <div
                      className="w-full max-w-[54px] rounded-t-[4px] bg-mint-bar transition-all duration-300"
                      style={{ height: `${bar.height}%` }}
                    />
                    <span className="font-mono text-[11px] text-mist-dim">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <HorizontalBarCard
                title="Traffic by referrer (%)"
                rows={REFERRER_DATA}
                barClassName="bg-mint"
              />
              <HorizontalBarCard
                title="Device distribution (%)"
                rows={DEVICE_DATA}
                barClassName="bg-coral"
              />
              <HorizontalBarCard
                title="Browsers (%)"
                rows={BROWSER_DATA}
                barClassName="bg-mint"
              />
              <HorizontalBarCard
                title="Geographic breakdown (%)"
                rows={GEO_DATA}
                barClassName="bg-mint-deep"
              />
              <HorizontalBarCard
                title="Top links (clicks)"
                rows={topLinksRows}
                barClassName="bg-mint"
              />
              <HorizontalBarCard
                title="Campaign comparison (clicks)"
                rows={campaignRows}
                barClassName="bg-coral"
              />
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
