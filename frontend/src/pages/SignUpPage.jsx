import { useState } from 'react'
import { CompactFooter } from '../components/CompactFooter'
import { PasswordField, StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'
import { authApi } from '../lib/api'

const ONBOARDING_STEPS = [
  {
    number: '01',
    label: 'Create your account',
    detail: 'One workspace for all your links',
  },
  {
    number: '02',
    label: 'Shorten your first link',
    detail: 'Auto code or readable custom alias',
  },
  {
    number: '03',
    label: 'Control & understand',
    detail: 'Expiry, click limits, and live insights',
  },
]

export function SignUpPage({ onNavigate, onAuthSuccess }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState(null)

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

    if (password.length < 8) {
      setStatus({
        tone: 'error',
        message: 'Password must be at least 8 characters long.',
      })
      return
    }

    if (password !== confirmPassword) {
      setStatus({
        tone: 'error',
        message: 'Passwords do not match.',
      })
      return
    }

    if (!acceptedTerms) {
      setStatus({
        tone: 'error',
        message: 'Please confirm that you accept the workspace terms.',
      })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      await authApi.register({ email: normalizedEmail, password })
      const loginData = await authApi.login({
        email: normalizedEmail,
        password,
      })
      await onAuthSuccess({
        token: loginData.access_token,
        rememberMe: true,
      })
    } catch (err) {
      setStatus({
        tone: 'error',
        message: err?.message || 'Could not create your account.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-journey text-mist">
      <WorkspaceHeader
        currentRoute="/signup"
        onNavigate={onNavigate}
        variant="auth"
      />

      <main className="grid flex-1 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Left Brand Context Panel (desktop) */}
        <section
          aria-label="LinkPulse onboarding overview"
          className="hero-radial hidden flex-col justify-center border-r border-white/[0.06] px-10 py-14 lg:flex xl:px-16"
        >
          <div className="mx-auto w-full max-w-[460px]">
            <div className="lp-pill-dark">
              <span
                className="h-1.5 w-1.5 rounded-full bg-mint"
                aria-hidden="true"
              />
              <span>LinkPulse &middot; New workspace</span>
            </div>

            <h1 className="mt-7 text-[3rem] leading-[1.04] font-extrabold tracking-[-0.036em] text-white">
              Start telling
              <br />
              every link&apos;s <span className="text-mint">story.</span>
            </h1>

            <p className="mt-5 max-w-[400px] text-[15px] leading-[1.6] text-mist-muted">
              Create your free account to shorten URLs, set redirect rules, and
              track every click in one place.
            </p>

            {/* Framed Workspace Card echoing Hero + Link Journey rhythm */}
            <div className="relative mt-10 overflow-hidden rounded-[20px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_40%,rgba(55,112,88,0.22)_0%,rgba(16,38,31,0.72)_58%,rgba(12,28,23,0.92)_100%)] p-6">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
                <span>LinkPulse</span>
                <span className="text-white/25">/</span>
                <span>Register</span>
              </div>

              <ol className="mt-6 space-y-4 border-l border-white/[0.11] pl-5">
                {ONBOARDING_STEPS.map((step) => (
                  <li key={step.number} className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="lp-step-badge px-2 text-[9.5px]">
                        {step.number}
                      </span>
                      <span className="text-[13.5px] font-semibold text-white">
                        {step.label}
                      </span>
                    </div>
                    <p className="text-[12px] text-mist-muted">{step.detail}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-6 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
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
                Free to start
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                Custom aliases
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                Click analytics
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section
          aria-labelledby="signup-heading"
          className="hero-radial lg:bg-none flex flex-col items-center justify-center px-5 py-10 sm:px-6 sm:py-14 lg:bg-forest-journey lg:px-12"
        >
          <div className="w-full max-w-[448px]">
            {/* Compact intro for mobile & tablet */}
            <div className="mb-7 text-center lg:hidden">
              <div className="lp-pill-dark mx-auto">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse &middot; New workspace</span>
              </div>
              <h1 className="mt-4 text-[2rem] leading-[1.08] font-extrabold tracking-[-0.032em] text-white sm:text-[2.35rem]">
                Start telling every link&apos;s{' '}
                <span className="text-mint">story.</span>
              </h1>
            </div>

            <div className="lp-card-dark p-6 sm:p-9">
              <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
                Sign up
              </p>
              <h2
                id="signup-heading"
                className="mt-3 text-[1.6rem] leading-[1.12] font-bold tracking-[-0.025em] text-white sm:text-[1.75rem]"
              >
                Create your account
              </h2>
              <p className="mt-2 text-[13.5px] leading-[1.55] text-mist-muted">
                Set up your LinkPulse workspace in under a minute.
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-[12px] font-medium text-mist-muted"
                  >
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value)
                      if (status) setStatus(null)
                    }}
                    placeholder="Alex Rivera (optional — account uses email)"
                    className="lp-input-dark mt-1.5 py-2.5"
                  />
                  <p className="mt-1 font-mono text-[10px] text-mist-dim">
                    Note: accounts are currently stored by email address only.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-[12px] font-medium text-mist-muted"
                  >
                    Email address
                  </label>
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (status) setStatus(null)
                    }}
                    placeholder="you@example.com"
                    className="lp-input-dark mt-1.5 py-2.5"
                  />
                </div>

                <PasswordField
                  id="signup-password"
                  name="password"
                  label="Password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (status) setStatus(null)
                  }}
                  placeholder="Create a password"
                  hint="Minimum 8 characters"
                  compact
                />

                <PasswordField
                  id="signup-confirm-password"
                  name="confirmPassword"
                  label="Confirm password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    if (status) setStatus(null)
                  }}
                  placeholder="Repeat your password"
                  compact
                />

                <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[12px] leading-[1.5] text-mist-muted select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked)
                      if (status) setStatus(null)
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border border-white/20 bg-forest-input accent-mint"
                  />
                  <span>
                    I agree to the LinkPulse workspace terms and acceptable link
                    usage rules.
                  </span>
                </label>

                <StatusBanner status={status} surface="dark" />

                <button
                  type="submit"
                  disabled={submitting}
                  className="lp-btn-coral mt-1 w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Creating account...' : 'Create account'}
                  {!submitting && <span aria-hidden="true">&rarr;</span>}
                </button>
              </form>

              <p className="mt-6 border-t border-white/[0.07] pt-5 text-center text-[12.5px] text-mist-dim">
                Already have an account?{' '}
                <a
                  href="#/signin"
                  onClick={(e) => handleLinkClick(e, '/signin')}
                  className="font-semibold text-coral transition-colors hover:text-coral-hover"
                >
                  Sign in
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
