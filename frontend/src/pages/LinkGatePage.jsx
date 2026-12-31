import { useState } from 'react'
import { BrandMark } from '../components/BrandMark'
import { CompactFooter } from '../components/CompactFooter'
import { PasswordField, StatusBanner } from '../components/FormFields'

const GATE_MODES = [
  { id: 'password', label: 'Password protected' },
  { id: 'expired', label: 'Expired' },
  { id: 'limit', label: 'Click limit reached' },
  { id: 'disabled', label: 'Disabled' },
]

function GateIcon({ mode }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'h-6 w-6',
    'aria-hidden': true,
  }

  switch (mode) {
    case 'password':
      return (
        <svg {...props}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      )
    case 'expired':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
    case 'limit':
      return (
        <svg {...props}>
          <path d="M12 14l4-4" />
          <path d="M3.34 19a10 10 0 1 1 17.32 0" />
        </svg>
      )
    case 'disabled':
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9.5 9.5 5 5M14.5 9.5l-5 5" />
        </svg>
      )
    default:
      return null
  }
}

export function LinkGatePage({ onNavigate, link }) {
  const initialMode =
    link?.status === 'disabled'
      ? 'disabled'
      : link?.status === 'expired'
        ? 'expired'
        : 'password'

  const [mode, setMode] = useState(initialMode)
  const [passcode, setPasscode] = useState('')
  const [status, setStatus] = useState(null)

  const alias = link?.alias || 'docs-launch'
  const expectedPassword = link?.password || 'pulse'

  const handleUnlock = (event) => {
    event.preventDefault()
    if (!passcode.trim()) {
      setStatus({
        tone: 'error',
        message: 'Please enter the link passphrase to continue.',
      })
      return
    }
    if (passcode.trim() !== expectedPassword) {
      setStatus({
        tone: 'error',
        message: `Incorrect passphrase. (Preview hint: "${expectedPassword}")`,
      })
      return
    }
    setStatus({
      tone: 'success',
      message: `Access granted — visitor would now redirect to ${link?.destinationUrl || 'https://example.com/docs/getting-started'}.`,
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-deep text-mist">
      <header className="border-b border-white/[0.06] bg-[#0d1f19]/95">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault()
              onNavigate('/')
            }}
          >
            <BrandMark />
          </a>

          <button
            type="button"
            onClick={() => onNavigate('/links')}
            className="lp-btn-outline-dark px-4 py-2 text-[12.5px]"
          >
            Back to workspace
          </button>
        </div>
      </header>

      <main className="hero-radial flex flex-1 flex-col items-center justify-center px-5 py-12 sm:px-6">
        {/* Preview State Switcher */}
        <div className="mb-7 flex flex-wrap items-center justify-center gap-2">
          {GATE_MODES.map((item) => {
            const active = mode === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode(item.id)
                  setStatus(null)
                }}
                className={`rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] transition-colors ${
                  active
                    ? 'border-coral/50 bg-coral/15 text-coral'
                    : 'border-white/[0.11] bg-white/[0.03] text-mist-muted hover:border-white/25 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        {/* Centered Gate Card */}
        <div className="lp-card-dark relative w-full max-w-[460px] overflow-hidden p-7 text-center sm:p-10">
          <div
            className="pointer-events-none absolute -top-20 left-1/2 h-[220px] w-[220px] -translate-x-1/2 rounded-full border border-white/[0.05]"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <span
              className={`mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border ${
                mode === 'password'
                  ? 'border-mint/30 bg-mint/12 text-mint'
                  : 'border-coral/35 bg-coral/12 text-coral'
              }`}
            >
              <GateIcon mode={mode} />
            </span>

            <p className="mt-5 font-mono text-[11px] tracking-[0.12em] text-mist-dim">
              lpls.example/{alias}
            </p>

            {mode === 'password' && (
              <>
                <h1 className="mt-3 text-[1.7rem] font-bold tracking-[-0.025em] text-white">
                  Protected link
                </h1>
                <p className="mt-2 text-[13.5px] leading-[1.6] text-mist-muted">
                  Enter the passphrase shared with you to continue to the
                  destination.
                </p>

                <form
                  onSubmit={handleUnlock}
                  className="mt-6 space-y-4 text-left"
                >
                  <PasswordField
                    id="gate-password"
                    name="passcode"
                    label="Passphrase"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value)
                      if (status) setStatus(null)
                    }}
                    placeholder="Enter passphrase"
                  />

                  <StatusBanner status={status} surface="dark" />

                  <button type="submit" className="lp-btn-coral w-full">
                    Continue to destination
                    <span aria-hidden="true">&rarr;</span>
                  </button>
                </form>
              </>
            )}

            {mode === 'expired' && (
              <>
                <span className="lp-pill-coral mt-4">Link expired</span>
                <h1 className="mt-3 text-[1.7rem] font-bold tracking-[-0.025em] text-white">
                  This link is no longer active
                </h1>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-mist-muted">
                  Its expiry rule has passed, so redirects were stopped
                  automatically before sending visitors onward.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="lp-btn-coral mt-7 w-full"
                >
                  Return to LinkPulse
                </button>
              </>
            )}

            {mode === 'limit' && (
              <>
                <span className="lp-pill-coral mt-4">Click limit reached</span>
                <h1 className="mt-3 text-[1.7rem] font-bold tracking-[-0.025em] text-white">
                  Maximum visits reached
                </h1>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-mist-muted">
                  This short link has reached its configured click cap. Ask the
                  link owner to raise the limit to re-enable access.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="lp-btn-coral mt-7 w-full"
                >
                  Return to LinkPulse
                </button>
              </>
            )}

            {mode === 'disabled' && (
              <>
                <span className="lp-pill-coral mt-4">Link disabled</span>
                <h1 className="mt-3 text-[1.7rem] font-bold tracking-[-0.025em] text-white">
                  Redirect stopped by safety rule
                </h1>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-mist-muted">
                  This link has been disabled by an administrator. Redirects are
                  blocked immediately while historical analytics remain
                  preserved.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="lp-btn-coral mt-7 w-full"
                >
                  Return to LinkPulse
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <CompactFooter onNavigate={onNavigate} />
    </div>
  )
}
