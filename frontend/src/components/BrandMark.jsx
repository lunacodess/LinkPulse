export function LinkGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.9 5.03" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-2.12 2.12a5 5 0 0 0 7.07 7.07l1.22-1.22" />
    </svg>
  )
}

export function BrandMark({ size = 'md' }) {
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-md' : 'h-8 w-8 rounded-lg'
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const textSize = size === 'sm' ? 'text-[14px]' : 'text-[15px]'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} inline-flex items-center justify-center bg-mint text-forest-dark shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]`}
      >
        <LinkGlyph className={iconSize} />
      </span>
      <span className={`${textSize} font-bold tracking-[-0.02em] text-white`}>
        LinkPulse
      </span>
    </span>
  )
}

export function SplitRingMark({ className = 'w-24 h-24' }) {
  const r = 38
  const c = 2 * Math.PI * r
  // Reference shows ~72% muted mint and ~28% soft coral on the right arc
  const coralLen = c * 0.28
  const mintLen = c * 0.72

  return (
    <svg
      viewBox="0 0 104 104"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Muted mint arc */}
      <circle
        cx="52"
        cy="52"
        r={r}
        stroke="#70a88f"
        strokeWidth="15"
        strokeDasharray={`${mintLen} ${c}`}
        strokeDashoffset={-coralLen}
        transform="rotate(-70 52 52)"
      />
      {/* Soft coral arc on the right */}
      <circle
        cx="52"
        cy="52"
        r={r}
        stroke="#d99b73"
        strokeWidth="15"
        strokeDasharray={`${coralLen} ${c}`}
        strokeDashoffset={0}
        transform="rotate(-70 52 52)"
      />
    </svg>
  )
}
