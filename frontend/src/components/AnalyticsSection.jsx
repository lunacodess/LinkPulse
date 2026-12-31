const DAILY_ACTIVITY = [
  { day: 'Mon', height: 28 },
  { day: 'Tue', height: 42 },
  { day: 'Wed', height: 35 },
  { day: 'Thu', height: 59 },
  { day: 'Fri', height: 73 },
  { day: 'Sat', height: 54 },
  { day: 'Sun', height: 88 },
]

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

const TOP_LINKS_DATA = [
  { label: '/spring-sale', value: 184, pct: 86 },
  { label: '/docs-launch', value: 121, pct: 56 },
  { label: '/event-qr', value: 96, pct: 45 },
]

const CAMPAIGN_DATA = [
  { label: 'Spring launch', value: 212, pct: 86 },
  { label: 'Product docs', value: 148, pct: 60 },
  { label: 'Events', value: 96, pct: 39 },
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
            className="grid grid-cols-[118px_1fr_34px] items-center gap-3 sm:grid-cols-[136px_1fr_36px]"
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

export function AnalyticsSection() {
  return (
    <section
      id="analytics"
      className="bg-forest-journey px-6 py-24 sm:py-28 lg:px-10"
      aria-labelledby="analytics-heading"
    >
      <div className="mx-auto max-w-[1120px]">
        <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
          Analytics
        </p>
        <h2
          id="analytics-heading"
          className="mt-4 text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-[2.75rem]"
        >
          Make every click count.
        </h2>

        {/* Sample data badge */}
        <div className="mt-5 inline-flex items-center rounded-full border border-coral/38 bg-coral/[0.05] px-3.5 py-1 text-[11px] font-medium text-coral">
          Sample data &mdash; not real customer metrics
        </div>

        {/* Full-width bar chart card */}
        <div className="mt-8 rounded-2xl border border-white/[0.08] bg-forest-card p-6 sm:p-7">
          <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
            Click activity over time
          </h3>
          <div className="mt-8 grid h-[178px] grid-cols-7 items-end gap-3 sm:gap-6 px-1 sm:px-3">
            {DAILY_ACTIVITY.map((bar) => (
              <div
                key={bar.day}
                className="flex h-full flex-col items-center justify-end gap-3"
              >
                <div
                  className="w-full max-w-[52px] rounded-t-[4px] bg-mint-bar"
                  style={{ height: `${bar.height}%` }}
                  aria-label={`${bar.day}: relative click activity ${bar.height}%`}
                />
                <span className="font-mono text-[11px] text-mist-dim">
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2x2 horizontal bar chart cards */}
        <div className="mt-5 grid gap-5 md:grid-cols-2">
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
            title="Top links (clicks)"
            rows={TOP_LINKS_DATA}
            barClassName="bg-mint"
          />
          <HorizontalBarCard
            title="Campaign comparison (clicks)"
            rows={CAMPAIGN_DATA}
            barClassName="bg-mint-deep"
          />
        </div>
      </div>
    </section>
  )
}
