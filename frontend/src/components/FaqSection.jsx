import { useState } from 'react'

const FAQ_ITEMS = [
  {
    id: 'what-is-linkpulse',
    question: 'What is LinkPulse?',
    answer:
      'A URL shortening, link management and analytics platform where rules, campaigns and click data work together.',
  },
  {
    id: 'how-short-links-work',
    question: 'How do short links work?',
    answer:
      'When someone visits your short URL, LinkPulse checks its status, expiry date, click limit and password rules before redirecting to the destination and logging the click.',
  },
  {
    id: 'custom-alias',
    question: 'Can I create a custom alias?',
    answer:
      'Yes. You can either let LinkPulse generate a short code automatically or choose a readable custom alias for your campaign.',
  },
  {
    id: 'expiry-date',
    question: 'Can I set an expiry date?',
    answer:
      'Yes. Links can be configured to expire on a specific date so time-sensitive campaigns stop redirecting automatically.',
  },
  {
    id: 'password-protected',
    question: 'Can a link be password protected?',
    answer:
      'Yes. Password protection lets you gate shared links so only visitors with the passphrase are sent through to the destination.',
  },
  {
    id: 'track-performance',
    question: 'Can I track link performance?',
    answer:
      'Yes. Click events are recorded to show activity over time, top referrers, device distribution, top links and campaign totals.',
  },
  {
    id: 'qr-codes',
    question: 'Can I generate QR codes?',
    answer:
      'Yes. QR code generation is part of the product scope so you can bridge print, packaging and events to tracked destinations.',
  },
  {
    id: 'bulk-import',
    question: 'Can I import links in bulk?',
    answer:
      'Bulk CSV import is part of the product scope, flagging invalid rows and duplicate aliases before links are imported.',
  },
]

export function FaqSection() {
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id)

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="faq"
      className="bg-sage px-6 py-24 sm:py-28 lg:px-10"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto max-w-[740px]">
        <h2
          id="faq-heading"
          className="text-[2.25rem] leading-[1.08] font-bold tracking-[-0.03em] text-ink sm:text-[2.75rem]"
        >
          Frequently asked
          <br />
          questions
        </h2>

        <div className="mt-10 border-t border-ink/[0.11]">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id
            const panelId = `faq-panel-${item.id}`
            const triggerId = `faq-trigger-${item.id}`

            return (
              <div
                key={item.id}
                className="border-b border-ink/[0.11]"
              >
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                    {item.question}
                  </span>
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  >
                    <path
                      d="M5 7.5L10 12.5L15 7.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="pr-8 pb-5 text-[13.5px] leading-[1.65] text-ink-muted"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
