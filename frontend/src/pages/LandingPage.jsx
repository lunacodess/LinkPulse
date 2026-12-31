import { AnalyticsSection } from '../components/AnalyticsSection'
import { BrandMark, SplitRingMark } from '../components/BrandMark'
import { FaqSection } from '../components/FaqSection'
import { HeroLinkIllustration } from '../components/HeroLinkIllustration'
import { InteractiveDemo } from '../components/InteractiveDemo'

const NAV_LINKS = [
  { label: 'Product', href: '#problem' },
  { label: 'Solutions', href: '#use-cases' },
  { label: 'How it works', href: '#journey' },
  { label: 'Analytics', href: '#analytics' },
  { label: 'Security', href: '#security' },
]

const FOOTER_LINKS = [
  ...NAV_LINKS,
  { label: 'FAQ', href: '#faq' },
]

const PROBLEM_POINTS = [
  'Links get hard to organise across campaigns.',
  'Teams need to see where traffic comes from.',
  'Shared links may need expiry, access limits or emergency deactivation.',
  "Raw click counts don't explain performance.",
]

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Create',
    description:
      'Create a short link with an automatically generated code or a custom alias.',
    dimmed: false,
  },
  {
    number: '02',
    title: 'Control',
    description:
      'Configure applicable rules: expiry, click limits and password protection.',
    dimmed: false,
  },
  {
    number: '03',
    title: 'Redirect',
    description:
      "Check the link's status and rules before sending visitors to the destination.",
    dimmed: true,
  },
  {
    number: '04',
    title: 'Understand',
    description: 'Record click events and turn them into useful analytics.',
    dimmed: false,
  },
]

const SECURITY_CHECKS = [
  { label: 'Request arrives', isFinal: false },
  { label: 'Link exists?', isFinal: false },
  { label: 'Status active?', isFinal: false },
  { label: 'Not expired?', isFinal: false },
  { label: 'Under click limit?', isFinal: false },
  { label: 'Password OK?', isFinal: false },
  { label: 'Redirect + log click', isFinal: true },
]

const USE_CASES = [
  {
    number: '01',
    title: 'Marketing campaigns',
    description: 'Group links by campaign and compare their results.',
  },
  {
    number: '02',
    title: 'Product & content sharing',
    description: 'Share clean links with expiry or password where needed.',
  },
  {
    number: '03',
    title: 'Teams with many destinations',
    description: 'Keep aliases, tags and statuses organised.',
  },
  {
    number: '04',
    title: 'QR-enabled experiences',
    description: 'Bridge print and events to tracked destinations.',
  },
]

export function LandingPage({ onNavigate }) {
  const handleRouteClick = (event, route) => {
    if (!onNavigate) return
    event.preventDefault()
    onNavigate(route)
  }

  return (
    <div className="min-h-screen bg-forest-footer text-mist">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0d1f19]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-4 px-6 lg:px-10">
          <a href="#top" aria-label="LinkPulse home">
            <BrandMark />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 md:flex lg:gap-8"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-[13px] font-medium text-mist-muted transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4 sm:gap-5">
            <a
              href="#/signin"
              onClick={(e) => handleRouteClick(e, '/signin')}
              className="text-[13px] font-medium text-mist transition-colors hover:text-white"
            >
              Sign in
            </a>
            <a
              href="#/create"
              onClick={(e) => handleRouteClick(e, '/create')}
              className="inline-flex items-center justify-center rounded-lg bg-coral px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-coral-hover"
            >
              Create a free link
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. Hero Section */}
        <section className="hero-radial px-6 pt-16 pb-20 sm:pt-20 sm:pb-24 lg:px-10 lg:pt-20 lg:pb-24">
          <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10">
            {/* Left column */}
            <div className="max-w-[540px]">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.11] bg-white/[0.03] px-3.5 py-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-mint"
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] tracking-[0.14em] text-mist-muted uppercase">
                  Link management &middot; Redirect rules &middot; Analytics
                </span>
              </div>

              <h1 className="mt-7 text-[3.1rem] leading-[1.02] font-extrabold tracking-[-0.038em] text-white sm:text-[3.85rem] lg:text-[4.35rem]">
                Every link has
                <br />
                a <span className="text-mint">bigger story.</span>
              </h1>

              <p className="mt-6 max-w-[440px] text-[15.5px] leading-[1.6] text-mist-muted sm:text-[16.5px]">
                Create shorter links, control where they lead, and see what
                happens after every click.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <a
                  href="#/create"
                  onClick={(e) => handleRouteClick(e, '/create')}
                  className="inline-flex items-center gap-2 rounded-lg bg-coral px-5 py-3 text-[13.5px] font-semibold text-ink transition-colors hover:bg-coral-hover"
                >
                  Create your free link
                  <span aria-hidden="true">&rarr;</span>
                </a>
                <a
                  href="#demo"
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-mist-muted transition-colors hover:text-white"
                >
                  Explore the workspace
                  <span aria-hidden="true">&darr;</span>
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mist-dim">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-coral"
                    aria-hidden="true"
                  />
                  Custom aliases
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-mint"
                    aria-hidden="true"
                  />
                  Campaign insights
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-mint"
                    aria-hidden="true"
                  />
                  Link controls
                </span>
              </div>
            </div>

            {/* Right column — minimal interlocking link illustration inside reference workspace frame */}
            <HeroLinkIllustration />
          </div>
        </section>

        {/* 2. The Problem Section */}
        <section
          id="problem"
          className="bg-cream px-6 py-24 sm:py-28 lg:px-10"
          aria-labelledby="problem-heading"
        >
          <div className="mx-auto grid max-w-[1120px] items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
                The problem
              </p>
              <h2
                id="problem-heading"
                className="mt-4 text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-[2.75rem]"
              >
                A short link is only
                <br />
                the beginning.
              </h2>

              <ul className="mt-9 divide-y divide-ink/[0.09] border-t border-b border-ink/[0.09]">
                {PROBLEM_POINTS.map((point) => (
                  <li
                    key={point}
                    className="py-4 text-[13.5px] leading-[1.55] text-ink-muted"
                  >
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {/* Dark link transformation card */}
            <div className="rounded-[20px] bg-forest-dark px-7 py-10 shadow-[0_24px_60px_rgba(14,31,26,0.14)] sm:px-9 sm:py-11">
              <div className="rounded-lg border border-white/[0.06] bg-[#162722] px-4 py-3.5 font-mono text-[11px] leading-[1.6] break-all text-mist-muted">
                https://example.com/products/spring-collection?utm_source=newsletter&amp;utm_medium=email&amp;utm_campaign=spring
              </div>

              <div
                className="my-5 flex justify-center text-coral"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14" />
                  <path d="m7 14 5 5 5-5" />
                </svg>
              </div>

              <div className="flex justify-center">
                <div className="rounded-xl border border-coral/40 bg-[#172620] px-6 py-3 font-mono text-[14px] font-medium text-coral shadow-[0_0_28px_rgba(224,163,124,0.12)]">
                  lpls.example/spring
                </div>
              </div>

              <p className="mt-4 text-center text-[11px] text-mist-dim">
                Illustrative domain
              </p>
            </div>
          </div>
        </section>

        {/* 3. The Link Journey Section */}
        <section
          id="journey"
          className="bg-forest-journey px-6 py-24 sm:py-28 lg:px-10"
          aria-labelledby="journey-heading"
        >
          <div className="mx-auto max-w-[1120px]">
            <p className="font-mono text-[11px] tracking-[0.16em] text-mist-dim uppercase">
              The link journey
            </p>
            <h2
              id="journey-heading"
              className="mt-4 max-w-[540px] text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-[2.75rem]"
            >
              From one link to a complete picture.
            </h2>

            <ol className="mt-14 border-l border-white/[0.11] pl-8 sm:pl-12">
              {JOURNEY_STEPS.map((step, index) => (
                <li
                  key={step.number}
                  className={`py-9 first:pt-2 last:pb-2 ${
                    index !== JOURNEY_STEPS.length - 1
                      ? 'border-b border-white/[0.06]'
                      : ''
                  } ${step.dimmed ? 'opacity-45 transition-opacity hover:opacity-100' : ''}`}
                >
                  <span
                    className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                      step.dimmed
                        ? 'border-white/[0.14] bg-white/[0.03] text-mist-dim'
                        : 'border-coral/35 bg-coral/[0.07] text-coral'
                    }`}
                  >
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-[1.55rem] font-bold tracking-[-0.02em] text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 max-w-[440px] text-[13.5px] leading-[1.6] text-mist-muted">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. Capabilities Section */}
        <section
          id="capabilities"
          className="bg-sage px-6 py-24 sm:py-28 lg:px-10"
          aria-labelledby="capabilities-heading"
        >
          <div className="mx-auto max-w-[1120px]">
            <p className="font-mono text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
              Capabilities
            </p>
            <h2
              id="capabilities-heading"
              className="mt-4 max-w-[540px] text-[2.25rem] leading-[1.06] font-bold tracking-[-0.03em] text-ink sm:text-[2.75rem]"
            >
              Everything your links need.
              <br />
              One connected
              <br />
              workspace.
            </h2>

            {/* Asymmetrical 3-column bento grid matching reference page 2 */}
            <div className="mt-12 grid overflow-hidden rounded-[20px] border border-sage-border bg-sage-slot md:grid-cols-3 md:gap-px">
              {/* Row 1: Wide dark card (2 cols) + light card (1 col) */}
              <article className="min-h-[158px] rounded-[18px] bg-[#0f221c] p-7 text-white md:col-span-2 md:rounded-r-none">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-white">
                  Smart link management
                </h3>
                <p className="mt-2.5 max-w-[420px] text-[13px] leading-[1.58] text-mist-muted">
                  Generate short codes or custom aliases, edit and organise
                  links, see current status.
                </p>
              </article>

              <article className="min-h-[158px] border-t border-sage-border bg-sage-card p-7 md:border-t-0">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">
                  Rules and access
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.58] text-ink-muted">
                  Expiry dates, click limits and password protection drive the
                  redirect.
                </p>
              </article>

              {/* Row 2: Light (1) + Dark (1) + Light (1) */}
              <article className="min-h-[158px] border-t border-sage-border bg-sage-card p-7 md:border-t-0">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">
                  Campaigns &amp; organisation
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.58] text-ink-muted">
                  Group links by campaign and tag; compare campaign totals.
                </p>
              </article>

              <article className="min-h-[158px] bg-[#0f221c] p-7 text-white">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-white">
                  QR codes
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.58] text-mist-muted">
                  Generate downloadable QR codes for links.
                </p>
              </article>

              <article className="min-h-[158px] border-t border-sage-border bg-sage-card p-7 md:border-t-0">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">
                  Bulk import
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.58] text-ink-muted">
                  Import CSV files; invalid rows and duplicates are flagged
                  before import.
                </p>
              </article>

              {/* Row 3: Wide light card (2 cols) + open recessed slot (1 col) */}
              <article className="min-h-[144px] border-t border-sage-border bg-sage-card p-7 md:col-span-2 md:border-t-0">
                <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">
                  Safety &amp; governance
                </h3>
                <p className="mt-2.5 max-w-[460px] text-[13px] leading-[1.58] text-ink-muted">
                  Admins can disable abusive links; disabled links keep their
                  analytics.
                </p>
              </article>

              <div className="hidden bg-sage-slot md:block" aria-hidden="true" />
            </div>

            <p className="mt-5 text-[11.5px] leading-[1.55] text-ink-subtle">
              LinkPulse is a hackathon project: QR, bulk import and admin tools
              are part of the product scope &mdash; connect them to your backend
              as they are implemented.
            </p>
          </div>
        </section>

        {/* Dark transition band visible at bottom of PDF page 2 */}
        <div className="h-12 bg-forest-dark" aria-hidden="true" />

        {/* 5. Interactive Demo Section */}
        <InteractiveDemo />

        {/* 6. Analytics Section */}
        <AnalyticsSection />

        {/* Subtle dark edge separating Analytics and Control & Security */}
        <div className="h-4 bg-forest-journey" aria-hidden="true" />

        {/* 7. Control & Security Section */}
        <section
          id="security"
          className="bg-forest-emerald px-6 py-24 sm:py-28 lg:px-10"
          aria-labelledby="security-heading"
        >
          <div className="mx-auto grid max-w-[1120px] items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] text-mist/70 uppercase">
                Control &amp; security
              </p>
              <h2
                id="security-heading"
                className="mt-4 text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-white sm:text-[2.75rem]"
              >
                Control the
                <br />
                destination. Protect
                <br />
                the experience.
              </h2>
              <p className="mt-6 max-w-[410px] text-[14px] leading-[1.65] text-mist/85">
                Rules drive the actual redirect: status, expiry, click limits
                and password checks run before a visitor is sent on. Admins can
                disable abusive links, which stops redirects immediately while
                keeping analytics.
              </p>
            </div>

            {/* 7-step redirect validation pipeline */}
            <div className="relative pl-6">
              {/* Vertical dotted guide line */}
              <div
                className="pointer-events-none absolute top-4 bottom-4 left-[5px] border-l border-dotted border-white/30"
                aria-hidden="true"
              />
              <ol className="space-y-3">
                {SECURITY_CHECKS.map((step) => (
                  <li key={step.label} className="relative flex items-center">
                    <span
                      className={`absolute -left-[22px] h-2 w-2 rounded-full ${
                        step.isFinal ? 'bg-coral' : 'bg-mint'
                      }`}
                      aria-hidden="true"
                    />
                    <div
                      className={`w-full rounded-xl border px-5 py-3.5 text-[13px] font-medium ${
                        step.isFinal
                          ? 'security-final-pill border-coral/25 text-white'
                          : 'border-white/[0.06] bg-[#0e201a] text-mist'
                      }`}
                    >
                      {step.label}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 8. Use Cases Section */}
        <section
          id="use-cases"
          className="bg-cream px-6 py-24 sm:py-28 lg:px-10"
          aria-labelledby="use-cases-heading"
        >
          <div className="mx-auto max-w-[1120px]">
            <p className="font-mono text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
              Use cases
            </p>
            <h2
              id="use-cases-heading"
              className="mt-4 text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-[2.75rem]"
            >
              Built for the work behind
              <br />
              every link.
            </h2>

            <div className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2">
              {USE_CASES.map((item) => (
                <article
                  key={item.number}
                  className="border-t border-ink/80 pt-5"
                >
                  <p className="font-mono text-[11px] font-medium text-coral-muted">
                    {item.number}
                  </p>
                  <h3 className="mt-3 text-[16px] font-bold tracking-[-0.015em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-[1.6] text-ink-muted">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 9. FAQ Section */}
        <FaqSection />

        {/* 10. Final CTA Section */}
        <section className="cta-radial px-6 py-24 text-center sm:py-28 lg:px-10">
          <div className="mx-auto max-w-[640px]">
            <h2 className="text-[2.4rem] leading-[1.06] font-bold tracking-[-0.035em] text-white sm:text-[3rem]">
              Make your next link
              <br />
              work harder.
            </h2>
            <p className="mx-auto mt-5 max-w-[400px] text-[14.5px] leading-[1.6] text-mist-muted">
              Create, manage, and understand your links in one connected place.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="#/create"
                onClick={(e) => handleRouteClick(e, '/create')}
                className="inline-flex items-center justify-center rounded-lg bg-coral px-5 py-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-coral-hover"
              >
                Get started
              </a>
              <a
                href="#analytics"
                className="inline-flex items-center justify-center rounded-lg border border-white/[0.16] bg-white/[0.03] px-5 py-2.5 text-[13px] font-semibold text-mist transition-colors hover:border-white/30 hover:text-white"
              >
                Explore analytics
              </a>
            </div>

            <div className="mt-14 flex justify-center">
              <SplitRingMark className="h-[104px] w-[104px]" />
            </div>
          </div>
        </section>
      </main>

      {/* 11. Footer */}
      <footer className="border-t border-white/[0.06] bg-forest-footer px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-6 md:flex-row">
          <a href="#top" aria-label="Back to top">
            <BrandMark size="sm" />
          </a>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
          >
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-[12px] text-mist-dim transition-colors hover:text-mist"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-[12px] text-mist-dim">&copy; 2026 LinkPulse</p>
        </div>
      </footer>
    </div>
  )
}
