import { useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

export function ProfilePage({
  onNavigate,
  user,
  links,
  onUpdateUser,
  onSignOut,
}) {
  const [name, setName] = useState(user?.name || 'test')
  const [email, setEmail] = useState(user?.email || 'test@linkpulse.app')
  const [aliasPrefix, setAliasPrefix] = useState('user/s/')
  const [profileStatus, setProfileStatus] = useState(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [securityStatus, setSecurityStatus] = useState(null)

  const [weeklyDigest, setWeeklyDigest] = useState(true)
  const [autoQr, setAutoQr] = useState(true)
  const [defaultExpiry, setDefaultExpiry] = useState('never')

  const initials = (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

  const totalClicks = links.reduce((sum, item) => sum + item.clicks, 0)

  const handleSaveProfile = (event) => {
    event.preventDefault()
    if (!name.trim() || !email.trim().includes('@')) {
      setProfileStatus({
        tone: 'error',
        message: 'Please enter a valid display name and email address.',
      })
      return
    }
    onUpdateUser({ name: name.trim(), email: email.trim() })
    setProfileStatus({
      tone: 'success',
      message: 'Profile details updated for this workspace session.',
    })
  }

  const handlePasswordChange = (event) => {
    event.preventDefault()
    if (currentPassword.length < 6) {
      setSecurityStatus({
        tone: 'error',
        message: 'Please enter your current password.',
      })
      return
    }
    if (newPassword.length < 8) {
      setSecurityStatus({
        tone: 'error',
        message: 'New password must be at least 8 characters.',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      setSecurityStatus({
        tone: 'error',
        message: 'New passwords do not match.',
      })
      return
    }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setSecurityStatus({
      tone: 'success',
      message: 'Password updated (preview mode — connect FastAPI auth to persist).',
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <WorkspaceHeader
        currentRoute="/profile"
        onNavigate={onNavigate}
        variant="dashboard"
        accountName={user?.name || 'test'}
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
              Manage your workspace identity, password, and default link rules.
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
                    {name || 'test'}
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
              {/* Profile Details */}
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8"
              >
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Profile details
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  How your name and email appear across the workspace.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="block text-[12px] font-semibold text-ink"
                    >
                      Full name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (profileStatus) setProfileStatus(null)
                      }}
                      className="lp-input-light mt-1.5 py-2.5"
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
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (profileStatus) setProfileStatus(null)
                      }}
                      className="lp-input-light mt-1.5 py-2.5"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="profile-prefix"
                    className="block text-[12px] font-semibold text-ink"
                  >
                    Default short path prefix
                  </label>
                  <input
                    id="profile-prefix"
                    type="text"
                    value={aliasPrefix}
                    onChange={(e) => setAliasPrefix(e.target.value)}
                    className="lp-input-light mt-1.5 py-2.5 font-mono text-[13px]"
                  />
                </div>

                <div className="mt-5">
                  <StatusBanner status={profileStatus} surface="light" />
                </div>

                <div className="mt-5">
                  <button type="submit" className="lp-btn-coral py-2.5">
                    Save changes
                  </button>
                </div>
              </form>

              {/* Change Password */}
              <form
                onSubmit={handlePasswordChange}
                className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8"
              >
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Security &amp; password
                </h2>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Update your password to keep your links protected.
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
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="lp-input-light mt-1.5 py-2.5"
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
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="lp-input-light mt-1.5 py-2.5"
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
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        className="lp-input-light mt-1.5 py-2.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <StatusBanner status={securityStatus} surface="light" />
                </div>

                <div className="mt-5">
                  <button type="submit" className="lp-btn-coral py-2.5">
                    Update password
                  </button>
                </div>
              </form>

              {/* Preferences */}
              <div className="rounded-2xl border border-sage-border bg-[#fbfaf6] p-6 shadow-[0_14px_32px_rgba(14,31,26,0.06)] sm:p-8">
                <h2 className="text-[1.1rem] font-bold text-ink">
                  Workspace preferences
                </h2>

                <div className="mt-5 divide-y divide-ink/[0.08]">
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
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
                      checked={weeklyDigest}
                      onChange={(e) => setWeeklyDigest(e.target.checked)}
                      className="h-4.5 w-4.5 accent-forest-emerald"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-4 py-4">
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
                      checked={autoQr}
                      onChange={(e) => setAutoQr(e.target.checked)}
                      className="h-4.5 w-4.5 accent-forest-emerald"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">
                        Default link expiry
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        Pre-fill expiry rule on newly shortened links.
                      </p>
                    </div>
                    <select
                      value={defaultExpiry}
                      onChange={(e) => setDefaultExpiry(e.target.value)}
                      className="lp-input-light w-auto min-w-[160px] py-2 text-[13px]"
                    >
                      <option value="never">Never expires</option>
                      <option value="30d">30 days</option>
                      <option value="90d">90 days</option>
                      <option value="1y">1 year</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
