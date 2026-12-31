export { API_BASE_URL, buildShortUrl } from '../lib/api'

export function sanitizeAlias(raw = '') {
  // Preserve Base62 case sensitivity to match backend short_code uniqueness.
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 20)
}

export function isValidAlias(alias = '') {
  return /^[a-zA-Z0-9_-]{3,20}$/.test(alias)
}

export function isValidHttpUrl(value = '') {
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function parseBulkCsv(rawText, existingAliases = []) {
  // Backend short codes are case-sensitive Base62.
  const existingSet = new Set(existingAliases)
  const seenInBatch = new Set()
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (!lines.length) return []

  // Skip header row when present
  const startIndex = /^(url|destination|original_url)/i.test(lines[0]) ? 1 : 0

  return lines.slice(startIndex).map((line, idx) => {
    const parts = line.split(',').map((cell) => cell.trim())
    const destinationUrl = parts[0] || ''
    const rawAlias = parts[1] || ''
    const campaign = parts[2] || ''
    const alias = rawAlias ? rawAlias.trim() : ''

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

    if (alias && !isValidAlias(alias)) {
      return {
        rowNumber: idx + 1 + startIndex,
        destinationUrl,
        alias,
        campaign,
        status: 'invalid',
        reason: 'Alias must be 3-20 chars (letters, digits, _ or -)',
      }
    }

    if (alias && (existingSet.has(alias) || seenInBatch.has(alias))) {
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

    if (alias) seenInBatch.add(alias)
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
