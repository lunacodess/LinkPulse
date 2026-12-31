export const BASE_SHORT_DOMAIN = 'https://linkpulse-es6s.onrender.com/user/s/'

export const INITIAL_CAMPAIGNS = [
  {
    id: 'camp-spring',
    name: 'Spring launch',
    tag: 'spring-2026',
    description: 'Newsletter and landing assets for the spring collection.',
    tone: 'mint',
  },
  {
    id: 'camp-docs',
    name: 'Product docs',
    tag: 'docs',
    description: 'Onboarding guides, changelog links, and developer resources.',
    tone: 'deep',
  },
  {
    id: 'camp-events',
    name: 'Events',
    tag: 'qr-print',
    description: 'Print posters, lanyards, and QR-enabled event check-in URLs.',
    tone: 'coral',
  },
]

export const INITIAL_LINKS = [
  {
    id: 'lnk-spring-sale',
    alias: 'spring-sale',
    destinationUrl:
      'https://example.com/products/spring-collection?utm_source=newsletter&utm_medium=email',
    campaign: 'Spring launch',
    tags: ['newsletter', 'promo'],
    status: 'active',
    clicks: 184,
    clickLimit: 500,
    expiryDate: '2027-06-30',
    passwordProtected: false,
    password: '',
    createdAt: '2026-12-18',
    flagged: false,
    flagReason: '',
  },
  {
    id: 'lnk-docs-launch',
    alias: 'docs-launch',
    destinationUrl: 'https://example.com/docs/getting-started',
    campaign: 'Product docs',
    tags: ['docs', 'onboarding'],
    status: 'active',
    clicks: 121,
    clickLimit: null,
    expiryDate: '',
    passwordProtected: true,
    password: 'pulse',
    createdAt: '2026-12-14',
    flagged: false,
    flagReason: '',
  },
  {
    id: 'lnk-event-qr',
    alias: 'event-qr',
    destinationUrl: 'https://example.com/events/campus-summit-2026',
    campaign: 'Events',
    tags: ['qr', 'campus'],
    status: 'active',
    clicks: 96,
    clickLimit: 250,
    expiryDate: '2027-03-15',
    passwordProtected: false,
    password: '',
    createdAt: '2026-12-10',
    flagged: false,
    flagReason: '',
  },
  {
    id: 'lnk-promo-old',
    alias: 'winter-beta',
    destinationUrl: 'https://example.com/beta/early-access',
    campaign: 'Spring launch',
    tags: ['beta'],
    status: 'expired',
    clicks: 42,
    clickLimit: 100,
    expiryDate: '2026-11-30',
    passwordProtected: false,
    password: '',
    createdAt: '2026-11-02',
    flagged: false,
    flagReason: '',
  },
  {
    id: 'lnk-flagged-sample',
    alias: 'free-gift-claim',
    destinationUrl: 'https://suspicious.example/redirect-claim',
    campaign: 'Events',
    tags: ['external'],
    status: 'disabled',
    clicks: 28,
    clickLimit: null,
    expiryDate: '',
    passwordProtected: false,
    password: '',
    createdAt: '2026-12-08',
    flagged: true,
    flagReason: 'Reported as misleading redirect',
  },
]

export function sanitizeAlias(raw = '') {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function isValidHttpUrl(value = '') {
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function buildShortUrl(alias) {
  return `${BASE_SHORT_DOMAIN}${alias}`
}

export function parseBulkCsv(rawText, existingAliases = []) {
  const existingSet = new Set(existingAliases.map((a) => a.toLowerCase()))
  const seenInBatch = new Set()
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (!lines.length) return []

  // Skip header row when present
  const startIndex = /^url|destination/i.test(lines[0]) ? 1 : 0

  return lines.slice(startIndex).map((line, idx) => {
    const parts = line.split(',').map((cell) => cell.trim())
    const destinationUrl = parts[0] || ''
    const rawAlias = parts[1] || ''
    const campaign = parts[2] || 'Spring launch'
    const alias = sanitizeAlias(rawAlias) || `link-${idx + 1}`

    if (!isValidHttpUrl(destinationUrl)) {
      return {
        rowNumber: idx + 1 + startIndex,
        destinationUrl,
        alias,
        campaign,
        status: 'invalid',
        reason: 'URL must start with http:// or https://',
      }
    }

    if (existingSet.has(alias) || seenInBatch.has(alias)) {
      return {
        rowNumber: idx + 1 + startIndex,
        destinationUrl,
        alias,
        campaign,
        status: 'duplicate',
        reason: existingSet.has(alias)
          ? 'Alias already exists in workspace'
          : 'Duplicate alias inside this CSV batch',
      }
    }

    seenInBatch.add(alias)
    return {
      rowNumber: idx + 1 + startIndex,
      destinationUrl,
      alias,
      campaign,
      status: 'valid',
      reason: 'Ready to import',
    }
  })
}
