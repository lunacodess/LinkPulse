import { useState } from 'react'

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M10.58 10.58a2 2 0 0 0 2.83 2.83" />
        <path d="M9.88 5.08A9.85 9.85 0 0 1 12 4.86c5 0 9.27 3.11 10.5 7.14a10.6 10.6 0 0 1-3.17 4.55" />
        <path d="M6.61 6.61A10.6 10.6 0 0 0 1.5 12c1.23 4.03 5.5 7.14 10.5 7.14a9.8 9.8 0 0 0 5.39-1.61" />
        <path d="m2 2 20 20" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M1.5 12C2.73 7.97 7 4.86 12 4.86s9.27 3.11 10.5 7.14c-1.23 4.03-5.5 7.14-10.5 7.14S2.73 16.03 1.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  )
}

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  hint,
  compact = false,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[12px] font-medium text-mist-muted"
      >
        {label}
      </label>
      <div className={compact ? 'relative mt-1.5' : 'relative mt-2'}>
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`lp-input-dark pr-11 ${compact ? 'py-2.5' : ''}`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          aria-pressed={visible}
          className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-mist-dim transition-colors hover:text-mist"
        >
          <EyeIcon open={visible} />
        </button>
      </div>
      {hint && (
        <p className="mt-1.5 font-mono text-[10.5px] text-mist-dim">{hint}</p>
      )}
    </div>
  )
}

export function StatusBanner({ status, surface = 'dark' }) {
  if (!status) return null

  const darkStyles = {
    error: 'border-coral/40 bg-coral/[0.08] text-coral',
    success: 'border-mint/40 bg-mint/[0.08] text-mint-soft',
    info: 'border-white/[0.12] bg-white/[0.04] text-mist-muted',
  }

  const lightStyles = {
    error: 'border-coral-muted/45 bg-coral/[0.12] text-[#7e3f1d]',
    success: 'border-mint-deep/35 bg-mint/[0.16] text-forest-dark',
    info: 'border-sage-border bg-sage text-ink-muted',
  }

  const styles = surface === 'light' ? lightStyles : darkStyles

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-lg border px-4 py-3 text-[12.5px] leading-[1.5] ${styles[status.tone] || styles.info}`}
    >
      {status.message}
    </div>
  )
}
