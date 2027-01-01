import { useState } from 'react'

const TABS = [
  { id: 'create', label: 'Create a link' },
  { id: 'analytics', label: 'View analytics' },
  { id: 'rules', label: 'Review rules' },
]

const SAMPLE_RULES = [
  { label: 'Status check', value: 'Active', tone: 'mint' },
  { label: 'Expiry date', value: '30 Jun 2026', tone: 'default' },
  { label: 'Click limit', value: '184 / 500 used', tone: 'default' },
  { label: 'Password protection', value: 'Enabled', tone: 'coral' },
]

export function InteractiveDemo() {
  const [activeTab, setActiveTab] = useState('create')
  const [destinationUrl, setDestinationUrl] = useState('https://example.com/long/page')
  const [customAlias, setCustomAlias] = useState('spring-sale')
  const [createdSlug, setCreatedSlug] = useState(null)

  const handleTabKeyDown = (event, index) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex = (index + direction + TABS.length) % TABS.length
    setActiveTab(TABS[nextIndex].id)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleaned = customAlias
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
    setCreatedSlug(cleaned || 'spring-26')
  }

  return (
    <section
      id="demo"
      className="bg-forest-pine px-6 py-24 sm:py-28 lg:px-10"
      aria-labelledby="demo-heading"
    >
      <div className="mx-auto max-w-[1120px]">
        <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
          Interactive demo
        </p>
        <h2
          id="demo-heading"
          className="mt-4 max-w-[540px] text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-[2.75rem]"
        >
          See the journey behind a click.
        </h2>
        <p className="mt-4 inline-flex items-center rounded-full border border-coral/38 bg-coral/[0.05] px-3.5 py-1 text-[11px] font-medium text-coral">
          Sample preview &mdash; not live workspace data
        </p>

        {/* Mock workspace window */}
        <div className="mt-10 max-w-[780px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0f211b] shadow-[0_24px_60px_rgba(4,12,9,0.28)]">
          {/* Window top chrome */}
          <div className="flex items-center gap-3 px-6 pt-5 pb-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-coral" />
              <span className="h-2.5 w-2.5 rounded-full bg-mist/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-mint" />
            </div>
            <span className="font-mono text-[11px] text-mist-dim">
              linkpulse <span className="text-white/30">/</span> workspace
            </span>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Workspace preview tabs"
            className="flex flex-wrap gap-6 border-b border-white/[0.08] px-6"
          >
            {TABS.map((tab, index) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  id={`demo-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  aria-controls={`demo-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`relative py-3.5 text-[13px] font-medium transition-colors ${
                    isActive ? 'text-white' : 'text-mist-dim hover:text-mist'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-coral"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </div>

          {/* Panel content */}
          <div className="px-6 py-7 sm:px-7 sm:py-8">
            {activeTab === 'create' && (
              <div
                id="demo-panel-create"
                role="tabpanel"
                aria-labelledby="demo-tab-create"
              >
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="demo-destination-url"
                      className="block text-[12px] font-medium text-mist-muted"
                    >
                      Destination URL
                    </label>
                    <input
                      id="demo-destination-url"
                      type="url"
                      value={destinationUrl}
                      onChange={(e) => setDestinationUrl(e.target.value)}
                      placeholder="https://example.com/long/page"
                      className="mt-2 w-full rounded-lg border border-white/[0.11] bg-forest-input px-4 py-3 text-[14px] text-mist placeholder:text-mist-dim/70 transition-colors focus:border-mint/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="demo-custom-alias"
                      className="block text-[12px] font-medium text-mist-muted"
                    >
                      Custom alias (optional)
                    </label>
                    <input
                      id="demo-custom-alias"
                      type="text"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                      placeholder="spring-sale"
                      className="mt-2 w-full rounded-lg border border-white/[0.11] bg-forest-input px-4 py-3 text-[14px] text-mist placeholder:text-mist-dim/70 transition-colors focus:border-mint/60 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center rounded-lg bg-coral px-5 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-coral-hover"
                    >
                      Create short link
                    </button>

                    {createdSlug && (
                      <div className="inline-flex items-center gap-2 rounded-lg border border-coral/35 bg-coral/[0.08] px-3.5 py-2 font-mono text-[12px] text-coral">
                        <span>lpls.example/{createdSlug}</span>
                        <span className="text-[11px] text-mist-dim">
                          (preview)
                        </span>
                      </div>
                    )}
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div
                id="demo-panel-analytics"
                role="tabpanel"
                aria-labelledby="demo-tab-analytics"
                className="space-y-5"
              >
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Total clicks', value: '401', tone: 'text-white' },
                    { label: 'Top referrer', value: 'Newsletter', tone: 'text-mint' },
                    { label: 'Mobile share', value: '58%', tone: 'text-coral' },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-white/[0.08] bg-forest-card px-4 py-3.5"
                    >
                      <p className="font-mono text-[10px] tracking-[0.12em] text-mist-dim uppercase">
                        {stat.label}
                      </p>
                      <p className={`mt-1.5 text-[20px] font-bold ${stat.tone}`}>
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-[13px] text-mist-muted">
                  Sample preview for <span className="font-mono text-mist">lpls.example/{createdSlug || 'spring-sale'}</span>.
                  Explore full charts in the analytics section below.
                </p>
              </div>
            )}

            {activeTab === 'rules' && (
              <div
                id="demo-panel-rules"
                role="tabpanel"
                aria-labelledby="demo-tab-rules"
                className="divide-y divide-white/[0.07]"
              >
                {SAMPLE_RULES.map((rule) => (
                  <div
                    key={rule.label}
                    className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1"
                  >
                    <span className="text-[13px] text-mist-muted">{rule.label}</span>
                    <span
                      className={`font-mono text-[12px] font-medium ${
                        rule.tone === 'mint'
                          ? 'text-mint'
                          : rule.tone === 'coral'
                            ? 'text-coral'
                            : 'text-mist'
                      }`}
                    >
                      {rule.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
