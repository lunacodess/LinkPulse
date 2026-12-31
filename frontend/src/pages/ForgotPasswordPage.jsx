import { useState } from 'react'
import { SplitRingMark } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { StatusBanner } from '../components/FormFields'
import { WorkspaceHeader } from '../components/WorkspaceHeader'

export function ForgotPasswordPage({ onNavigate }) {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [status, setStatus] = useState(null)

  const handleLinkClick = (event, route) => {
    event.preventDefault()
    onNavigate(route)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setStatus({
        tone: 'error',
        message: 'Please enter a valid email address.',
      })
      return
    }

    setSubmitted(true)
    setStatus({
      tone: 'success',
      message: `If an account matches ${trimmedEmail}, a reset link will be sent once email delivery is connected to FastAPI.`,
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-journey text-mist">
      <WorkspaceHeader
        currentRoute="/signin"
        onNavigate={onNavigate}
        variant="auth"
      />

      <main className="grid flex-1 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Left Brand Context Panel */}
        <section
          aria-label="Account recovery overview"
          className="hero-radial hidden flex-col justify-center border-r border-white/[0.06] px-10 py-14 lg:flex xl:px-16"
        >
          <div className="mx-auto w-full max-w-[460px]">
            <div className="lp-pill-dark">
              <span
                className="h-1.5 w-1.5 rounded-full bg-mint"
                aria-hidden="true"
              />
              <span>LinkPulse &middot; Account recovery</span>
            </div>

            <h1 className="mt-7 text-[3rem] leading-[1.04] font-extrabold tracking-[-0.036em] text-white">
              Regain access
              <br />
              to your <span className="text-mint">workspace.</span>
            </h1>

            <p className="mt-5 max-w-[400px] text-[15px] leading-[1.6] text-mist-muted">
              Enter your account email and we&apos;ll help you set a new
              password without disrupting your active short links.
            </p>

            <div className="relative mt-10 overflow-hidden rounded-[20px] border border-white/[0.08] bg-[radial-gradient(circle_at_50%_50%,rgba(55,112,88,0.24)_0%,rgba(16,38,31,0.7)_58%,rgba(12,28,23,0.9)_100%)] p-6">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
                <span>LinkPulse</span>
                <span className="text-white/25">/</span>
                <span>Recovery</span>
              </div>

              <div className="relative flex h-[156px] items-center justify-center">
                <div
                  className="pointer-events-none absolute h-[142px] w-[142px] rounded-full border border-white/[0.05]"
                  aria-hidden="true"
                />
                <SplitRingMark className="h-[88px] w-[88px]" />
              </div>

              <div className="font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
                Links remain live <span className="mx-1.5 text-white/25">&middot;</span>{' '}
                Analytics preserved
              </div>
            </div>
          </div>
        </section>

        {/* Right Form Card */}
        <section
          aria-labelledby="forgot-heading"
          className="hero-radial flex flex-col items-center justify-center px-5 py-10 sm:px-6 sm:py-14 lg:bg-forest-journey lg:bg-none lg:px-12"
        >
          <div className="w-full max-w-[440px]">
            <div className="mb-7 text-center lg:hidden">
              <div className="lp-pill-dark mx-auto">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span>LinkPulse &middot; Recovery</span>
              </div>
              <h1 className="mt-4 text-[2rem] leading-[1.08] font-extrabold tracking-[-0.032em] text-white sm:text-[2.35rem]">
                Reset your <span className="text-mint">password.</span>
              </h1>
            </div>

            <div className="lp-card-dark p-6 sm:p-9">
              <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
                Forgot password
              </p>
              <h2
                id="forgot-heading"
                className="mt-3 text-[1.6rem] leading-[1.12] font-bold tracking-[-0.025em] text-white sm:text-[1.75rem]"
              >
                {submitted ? 'Check your inbox' : 'Reset your password'}
              </h2>
              <p className="mt-2 text-[13.5px] leading-[1.55] text-mist-muted">
                {submitted
                  ? 'We prepared a recovery preview for your email address.'
                  : 'Enter the email linked to your LinkPulse account.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-[12px] font-medium text-mist-muted"
                  >
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (status) setStatus(null)
                      if (submitted) setSubmitted(false)
                    }}
                    placeholder="you@example.com"
                    className="lp-input-dark mt-2"
                  />
                </div>

                <StatusBanner status={status} surface="dark" />

                <button type="submit" className="lp-btn-coral w-full">
                  {submitted ? 'Resend reset link' : 'Send reset link'}
                  <span aria-hidden="true">&rarr;</span>
                </button>
              </form>

              <p className="mt-6 border-t border-white/[0.07] pt-5 text-center text-[12.5px] text-mist-dim">
                Remembered it?{' '}
                <a
                  href="#/signin"
                  onClick={(e) => handleLinkClick(e, '/signin')}
                  className="font-semibold text-coral transition-colors hover:text-coral-hover"
                >
                  Back to sign in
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
