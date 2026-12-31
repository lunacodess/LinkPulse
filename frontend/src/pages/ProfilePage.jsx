import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

const UNAVAILABLE_NOTICE = {
  tone: 'info',
  message:
    'Not available yet: this backend does not expose a profile, password, or preferences endpoint. Details below come from GET /auth/me.',
}

export function ProfilePage({
  onNavigate,
  user,
  links,
  onSignOut,
}) {
  const name = user?.name || user?.email || 'User'
  const email = user?.email || ''

  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

  const totalClicks = links.reduce((sum, item) => sum + item.clicks, 0)

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/profile"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={name}
        onSignOut={onSignOut}
      />

      <main className="flex-1">
        {/* Hero Band */}
        <section className="hero-radial px-5 pt-10 pb-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-10">
          <div className="mx-auto max-w-[1120px]">
            <div className="lp-pill-dark">
              <span
                className="h-1.5 w-1.5 rounded-full bg-mint"
                aria-hidden="true"
              />
              <span>LinkPulse / Account</span>
            </div>
            <h1 className="mt-4 text-[2.1rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[2.65rem]">
              My Profile
            </h1>
            <p className="mt-2.5 text-[14.5px] leading-[1.55] text-mist-muted sm:text-[15.5px]">
              Your workspace identity and account details.
            </p>
          </div>
        </section>

        {/* Cream Workspace */}
        <section className="px-5 pb-16 sm:px-6 sm:pb-24 lg:px-10">
          <div className="mx-auto -mt-12 grid max-w-[1120px] gap-6 lg:grid-cols-[0.72fr_1.28fr]">
            {/* Left Dark Identity Card */}
            <aside className="flex h-fit flex-col gap-5 rounded-2xl bg-forest-dark p-6 text-mist shadow-[0_24px_56px_rgba(14,31,26,0.16)] sm:p-7">
              <div className="flex items-center gap-4">
                <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-mint font-mono text-[18px] font-bold text-forest-dark">
                  {initials || 'LP'}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[1.1rem] font-bold text-white">
                    {name}
                  </p>
                  <p className="truncate font-mono text-[11.5px] text-mist-dim">
                    {email}
                  </p>
                </div>
              </div>

              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-mint/30 bg-mint/10 px-3 py-1 font-mono text-[10px] text-mint">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                Workspace owner
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-b border-white/[0.08] py-5">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-mist-dim uppercase">
                    Links
                  </p>
                  <p className="mt-1 font-mono text-[1.45rem] font-medium text-white tabular-nums">
                    {links.length}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-mist-dim uppercase">
                    Clicks
                  </p>
                  <p className="mt-1 font-mono text-[1.45rem] font-medium text-coral tabular-nums">
                    {totalClicks}
                  </p>
                </div>
              </div>

              {user?.createdAt && (
                <p className="font-mono text-[11px] text-mist-dim">
                  Member since {user.createdAt}
                </p>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="lp-btn-outline-dark w-full justify-between"
                >
                  <span>Safety &amp; Governance</span>
                  <span aria-hidden="true">&rarr;</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex w-full items-center justify-center rounded-lg border border-coral/35 bg-coral/[0.08] px-4 py-2.5 text-[13px] font-semibold text-coral transition-colors hover:bg-coral/15"
                >
                  Sign out
                </button>
              </div>
            </aside>

            {/* Right Stacked Light Settings Cards */}
            <div className="space-y-6">
              {/* Profile Details (read-only) */}
              <section className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Profile details
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Your registered account identity from the backend.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Display name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={name}
                      readOnly
                      disabled
                      className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-75"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-email"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Email address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={email}
                      readOnly
                      disabled
                      className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-75"
                    />
                  </div>
                </div>

                <p className="mt-3 text-[12px] text-ink-subtle">
                  Display names are derived from your registered email address.
                </p>

                <div className="mt-5">
                  <StatusBanner status={UNAVAILABLE_NOTICE} surface="light" />
                </div>
              </section>

              {/* Change Password (unavailable) */}
              <section className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Security &amp; password
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Password changes require a backend endpoint that is not yet
                  implemented.
                </p>

                <div className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="profile-current-pw"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Current password
                    </label>
                    <input
                      id="profile-current-pw"
                      type="password"
                      disabled
                      placeholder="Unavailable"
                      className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-60"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="profile-new-pw"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        New password
                      </label>
                      <input
                        id="profile-new-pw"
                        type="password"
                        disabled
                        placeholder="Unavailable"
                        className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-60"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="profile-confirm-pw"
                        className="block text-[12px] font-semibold text-ink"
                      >
                        Confirm new password
                      </label>
                      <input
                        id="profile-confirm-pw"
                        type="password"
                        disabled
                        placeholder="Unavailable"
                        className="lp-input-light mt-1.5 cursor-not-allowed py-2.5 opacity-60"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    disabled
                    className="lp-btn-coral cursor-not-allowed py-2.5 opacity-55"
                  >
                    Update password
                  </button>
                </div>
              </section>

              {/* Preferences (unavailable) */}
              <section className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Workspace preferences
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Planned settings &mdash; not persisted by the current backend.
                </p>

                <div className="mt-5 divide-y divide-ink/[0.08]">
                  <label className="flex cursor-not-allowed items-center justify-between gap-4 py-4 opacity-65">
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">
                        Weekly click summary
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        Receive a digest of top referrers and campaign totals.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled
                      className="h-4.5 w-4.5 accent-forest-emerald"
                    />
                  </label>

                  <label className="flex cursor-not-allowed items-center justify-between gap-4 py-4 opacity-65">
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">
                        Auto-prepare QR preview
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        Show a QR card automatically after creating a link.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled
                      className="h-4.5 w-4.5 accent-forest-emerald"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 opacity-65">
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">
                        Default link expiry
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        Pre-fill expiry rule on newly shortened links.
                      </p>
                    </div>
                    <select
                      disabled
                      defaultValue="never"
                      className="lp-input-light w-auto min-w-[160px] cursor-not-allowed py-2 text-[13px]"
                    >
                      <option value="never">Never expires</option>
                      <option value="30d">30 days</option>
                      <option value="90d">90 days</option>
                      <option value="1y">1 year</option>
                    </select>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
