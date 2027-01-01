import { useState } from 'react'
import { SplitRingMark } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { PasswordField, StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { authApi } from '../lib/api'

export function SignInPage({ onNavigate, onAuthSuccess, initialStatus = null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState(initialStatus)

  const handleLinkClick = (event, route) => {
    event.preventDefault()
    onNavigate(route)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setStatus({
        tone: 'error',
        message: 'Please enter a valid email address.',
      })
      return
    }

    if (!password) {
      setStatus({
        tone: 'error',
        message: 'Please enter your password.',
      })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      const data = await authApi.login({ email: normalizedEmail, password })
      await onAuthSuccess({
        token: data.access_token,
        rememberMe,
      })
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Invalid email or password.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = () => {
    onNavigate('/forgot-password')
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-journey text-mist">
      <WorkspaceHeader
        currentRoute="/signin"
        onNavigate={onNavigate}
        variant="auth"
      />

      <main className="grid flex-1 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Left Brand Context Panel (desktop) */}
        <section
          aria-label="LinkPulse workspace overview"
          className="hero-radial hidden flex-col justify-center border-r border-white/[0.06] px-10 py-14 lg:flex xl:px-16"
        >
          <div className="mx-auto w-full max-w-[460px]">
            <div className="lp-pill-dark">
              <span
                className="h-1.5 w-1.5 rounded-full bg-mint"
                aria-hidden="true"
              />
              <span>LinkPulse &middot; Workspace access</span>
            </div>

            <h1 className="mt-7 text-[3rem] leading-[1.04] font-extrabold tracking-[-0.036em] text-white">
              Welcome back
              <br />
              to your <span className="text-mint">links.</span>
            </h1>

            <p className="mt-5 max-w-[400px] text-[15px] leading-[1.6] text-mist-muted">
              Manage short URLs, redirect rules, and campaign analytics in one
              connected workspace.
            </p>

            {/* Framed Workspace Card matching Hero right panel */}
            <div className="relative mt-10 overflow-hidden rounded-[20px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_50%,rgba(55,112,88,0.24)_0%,rgba(16,38,31,0.7)_58%,rgba(12,28,23,0.9)_100%)] p-6">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
                <span>LinkPulse</span>
                <span className="text-white/25">/</span>
                <span>Auth</span>
              </div>

              <div className="relative flex h-[156px] items-center justify-center">
                <div
                  className="pointer-events-none absolute h-[142px] w-[142px] rounded-full border border-white/[0.05]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute h-[106px] w-[106px] rounded-full border border-white/[0.04]"
                  aria-hidden="true"
                />
                <SplitRingMark className="h-[88px] w-[88px]" />
              </div>

              <div className="font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
                Create <span className="mx-1.5 text-white/25">&middot;</span>{' '}
                Control <span className="mx-1.5 text-white/25">&middot;</span>{' '}
                Understand
              </div>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mist-dim">
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-coral"
                  aria-hidden="true"
                />
                Redirect rules
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                Live analytics
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                Campaign groups
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Panel (full-width on mobile/tablet) */}
        <section
          aria-labelledby="signin-heading"
          className="hero-radial lg:bg-none flex flex-col items-center justify-center px-5 py-10 sm:px-6 sm:py-14 lg:bg-forest-journey lg:px-12"
        >
          <div className="w-full max-w-[440px]">
            {/* Compact intro for mobile & tablet so identity stays consistent */}
            <div className="mb-7 text-center lg:hidden">
              <div className="lp-pill-dark mx-auto">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse &middot; Workspace</span>
              </div>
              <h1 className="mt-4 text-[2rem] leading-[1.08] font-extrabold tracking-[-0.032em] text-white sm:text-[2.35rem]">
                Welcome back to your <span className="text-mint">links.</span>
              </h1>
            </div>

            <div className="lp-card-dark p-6 sm:p-9">
              <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
                Sign in
              </p>
              <h2
                id="signin-heading"
                className="mt-3 text-[1.6rem] leading-[1.12] font-bold tracking-[-0.025em] text-white sm:text-[1.75rem]"
              >
                Sign in to LinkPulse
              </h2>
              <p className="mt-2 text-[13.5px] leading-[1.55] text-mist-muted">
                Enter your credentials to access your dashboard.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="signin-email"
                    className="block text-[12px] font-medium text-mist-muted"
                  >
                    Email address
                  </label>
                  <input
                    id="signin-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (status) setStatus(null)
                    }}
                    placeholder="you@example.com"
                    className="lp-input-dark mt-2"
                  />
                </div>

                <PasswordField
                  id="signin-password"
                  name="password"
                  label="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (status) setStatus(null)
                  }}
                  placeholder="Enter your password"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-[12.5px] text-mist-muted select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border border-white/20 bg-forest-input accent-mint"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[12.5px] font-medium text-mist-muted transition-colors hover:text-white"
                  >
                    Forgot password?
                  </button>
                </div>

                <StatusBanner status={status} surface="dark" />

                <button
                  type="submit"
                  disabled={submitting}
                  className="lp-btn-coral w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Signing in...' : 'Sign in'}
                  {!submitting && <span aria-hidden="true">&rarr;</span>}
                </button>
              </form>

              <p className="mt-6 border-t border-white/[0.07] pt-5 text-center text-[12.5px] text-mist-dim">
                New to LinkPulse?{' '}
                <a
                  href="#/signup"
                  onClick={(e) => handleLinkClick(e, '/signup')}
                  className="font-semibold text-coral transition-colors hover:text-coral-hover"
                >
                  Create an account
                </a>
              </p>
            </div>
          </div>
        </section>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
