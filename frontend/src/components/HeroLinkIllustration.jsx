import { LinkGlyph } from './BrandMark'

/**
 * Minimal, balanced interlocking link illustration replacing the reference
 * hero's 3D twisted knot. Uses muted mint and soft coral with a geometrically
 * exact over/under interlock in a shared -32deg local frame.
 */
export function HeroLinkIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[490px] pt-2 pb-4 sm:pt-0 sm:pb-0">
      {/* Main workspace frame */}
      <div className="relative aspect-[4/4.15] w-full overflow-hidden rounded-[22px] border border-white/[0.08] bg-[radial-gradient(circle_at_52%_48%,rgba(55,112,88,0.28)_0%,rgba(16,38,31,0.72)_54%,rgba(12,28,23,0.92)_100%)] p-6 sm:p-7">
        {/* Top corner micro label */}
        <div className="relative z-10 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
          <span>LinkPulse</span>
          <span className="text-white/25">/</span>
          <span>Workspace</span>
        </div>

        {/* Subtle concentric rings behind the illustration */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="h-[72%] w-[72%] rounded-full border border-white/[0.045]" />
          <div className="absolute h-[52%] w-[52%] rounded-full border border-white/[0.04]" />
        </div>

        {/* Minimal interlocking capsule links SVG */}
        <div className="relative z-10 flex h-[calc(100%-3rem)] items-center justify-center">
          <svg
            viewBox="0 0 420 340"
            className="h-auto w-[92%] max-w-[360px]"
            role="img"
            aria-label="Minimal interlocking mint and soft coral link illustration"
          >
            <defs>
              <linearGradient id="lp-mint-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#94c8ae" />
                <stop offset="52%" stopColor="#6ea88c" />
                <stop offset="100%" stopColor="#46765f" />
              </linearGradient>

              <linearGradient id="lp-coral-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ecc0a2" />
                <stop offset="55%" stopColor="#df9f76" />
                <stop offset="100%" stopColor="#b97b54" />
              </linearGradient>

              <radialGradient id="lp-aura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#78b596" stopOpacity="0.16" />
                <stop offset="65%" stopColor="#78b596" stopOpacity="0.03" />
                <stop offset="100%" stopColor="#0f241d" stopOpacity="0" />
              </radialGradient>

              {/* Clip strictly to the upper crossing in the rotated local frame */}
              <clipPath id="lp-coral-over-top">
                <rect x="-35" y="-92" width="110" height="92" />
              </clipPath>
            </defs>

            {/* Subtle aura */}
            <circle cx="210" cy="170" r="142" fill="url(#lp-aura)" />

            {/* Subtle accent dots mirroring the reference composition */}
            <circle cx="144" cy="68" r="4.5" fill="#e0a37c" opacity="0.88" />
            <circle cx="300" cy="260" r="4" fill="#78b596" opacity="0.78" />

            {/* Shared local frame centered at (210, 170), rotated -32deg */}
            <g transform="translate(210 170) rotate(-32)">
              {/* 1. Coral link (full loop; bottom crossing will sit under mint) */}
              <rect
                x="-148"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="#0c1d18"
                strokeWidth="42"
                opacity="0.32"
              />
              <rect
                x="-148"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="url(#lp-coral-grad)"
                strokeWidth="30"
              />
              <rect
                x="-148"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="#f8dcc8"
                strokeWidth="1.4"
                opacity="0.28"
              />

              {/* 2. Mint link (clean gap cutout + mint band passing over bottom crossing) */}
              <rect
                x="-36"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="#0f231c"
                strokeWidth="42"
              />
              <rect
                x="-36"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="url(#lp-mint-grad)"
                strokeWidth="30"
              />
              <rect
                x="-36"
                y="-52"
                width="184"
                height="104"
                rx="52"
                fill="none"
                stroke="#c7e6d6"
                strokeWidth="1.4"
                opacity="0.24"
              />

              {/* 3. Coral upper crossing re-drawn OVER the mint band for true interlock */}
              <g clipPath="url(#lp-coral-over-top)">
                <rect
                  x="-148"
                  y="-52"
                  width="184"
                  height="104"
                  rx="52"
                  fill="none"
                  stroke="#0f231c"
                  strokeWidth="42"
                />
                <rect
                  x="-148"
                  y="-52"
                  width="184"
                  height="104"
                  rx="52"
                  fill="none"
                  stroke="url(#lp-coral-grad)"
                  strokeWidth="30"
                />
                <rect
                  x="-148"
                  y="-52"
                  width="184"
                  height="104"
                  rx="52"
                  fill="none"
                  stroke="#f8dcc8"
                  strokeWidth="1.4"
                  opacity="0.28"
                />
              </g>
            </g>
          </svg>
        </div>

        {/* Bottom corner micro label */}
        <div className="relative z-10 font-mono text-[10px] tracking-[0.16em] text-mist-dim uppercase">
          Create <span className="mx-1.5 text-white/25">&middot;</span> Control{' '}
          <span className="mx-1.5 text-white/25">&middot;</span> Understand
        </div>
      </div>

      {/* Floating Card 1: Top-left overlapping edge */}
      <div className="absolute top-[21%] left-0 z-20 flex -translate-x-2 items-center gap-3 rounded-xl border border-white/[0.11] bg-[#122620]/95 px-3.5 py-3 shadow-[0_18px_40px_rgba(4,12,9,0.48)] backdrop-blur-sm sm:-left-6 sm:-translate-x-0 sm:px-4">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-mint/25 bg-mint/10 text-mint">
          <LinkGlyph className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-[116px] sm:min-w-[132px]">
          <p className="font-mono text-[9px] tracking-[0.12em] text-mist-dim uppercase">
            Your short link
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-white">
            linkpulse <span className="text-mint">/</span> launch
          </p>
        </div>
        <span className="pl-1 text-xs text-mist-dim" aria-hidden="true">
          &rarr;
        </span>
      </div>

      {/* Floating Card 2: Bottom-right overlapping edge */}
      <div className="absolute right-0 bottom-[16%] z-20 flex translate-x-2 items-center gap-3 rounded-xl border border-white/[0.11] bg-[#122620]/95 px-4 py-3 shadow-[0_18px_40px_rgba(4,12,9,0.48)] backdrop-blur-sm sm:-right-5 sm:translate-x-0">
        <span
          className="h-7 w-px border-l border-dotted border-mint/55"
          aria-hidden="true"
        />
        <div>
          <p className="font-mono text-[9px] tracking-[0.12em] text-mist-dim uppercase">
            Click activity
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-white">
            Turn clicks into context
          </p>
        </div>
      </div>
    </div>
  )
}
