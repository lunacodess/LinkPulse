const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

const TOKEN_STORAGE_KEY = 'linkpulse_access_token'
const CAMPAIGN_TONES = ['mint', 'deep', 'coral']

let onUnauthorizedHandler = null

export function setOnUnauthorized(handler) {
  onUnauthorizedHandler = handler
}

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function getStoredToken() {
  try {
    return (
      window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      null
    )
  } catch {
    return null
  }
}

export function setStoredToken(token, rememberMe = true) {
  try {
    if (rememberMe) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
    } else {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function buildShortUrl(shortCode = '') {
  return `${API_BASE_URL}/urls/${shortCode}`
}

export function deriveDisplayName(email = '') {
  const local = (email || '').split('@')[0] || ''
  return local || 'User'
}

function formatErrorMessage(payload, fallbackStatus) {
  if (!payload) {
    return fallbackStatus
      ? `Request failed (HTTP ${fallbackStatus}).`
      : 'Request failed. Please try again.'
  }
  if (typeof payload === 'string') return payload
  if (typeof payload.detail === 'string') return payload.detail
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    const first = payload.detail[0]
    if (typeof first?.msg === 'string') {
      return first.msg.replace(/^Value error,\s*/i, '')
    }
  }
  return fallbackStatus
    ? `Request failed (HTTP ${fallbackStatus}).`
    : 'Request failed. Please try again.'
}

async function apiRequest(
  path,
  {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    responseType = 'json',
    form = false,
  } = {}
) {
  const requestHeaders = { ...headers }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`
    }
  }

  let finalBody
  if (body !== undefined) {
    if (form) {
      requestHeaders['Content-Type'] = 'application/x-www-form-urlencoded'
      finalBody =
        body instanceof URLSearchParams ? body.toString() : new URLSearchParams(body).toString()
    } else {
      requestHeaders['Content-Type'] = 'application/json'
      finalBody = JSON.stringify(body)
    }
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: finalBody,
    })
  } catch {
    throw new ApiError(
      'Unable to reach the LinkPulse API. Check that the backend server is running and CORS is configured.',
      0
    )
  }

  if (!response.ok) {
    let errorData = null
    const contentType = response.headers.get('content-type') || ''
    try {
      if (contentType.includes('application/json')) {
        errorData = await response.json()
      } else {
        const text = await response.text()
        errorData = text ? { detail: text } : null
      }
    } catch {
      // Ignore response body parse failures and fall back to status code.
    }

    if (response.status === 401 && auth) {
      clearStoredToken()
      if (typeof onUnauthorizedHandler === 'function') {
        onUnauthorizedHandler()
      }
    }

    throw new ApiError(
      formatErrorMessage(errorData, response.status),
      response.status,
      errorData
    )
  }

  if (responseType === 'blob') {
    return response.blob()
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export function mapBackendUrl(raw) {
  const expiresAt = raw.expires_at || ''
  const expiryDate = expiresAt ? String(expiresAt).slice(0, 10) : ''
  const isExpired =
    Boolean(expiresAt) && new Date(expiresAt).getTime() <= Date.now()
  const isLimitReached =
    raw.max_clicks != null && raw.click_count >= raw.max_clicks

  let status = 'active'
  if (isExpired) {
    status = 'expired'
  } else if (!raw.is_active) {
    status = 'disabled'
  } else if (isLimitReached) {
    status = 'expired'
  }

  return {
    id: raw.id,
    shortCode: raw.short_code,
    alias: raw.short_code,
    destinationUrl: raw.original_url,
    campaignId: raw.campaign_id ?? null,
    campaign: raw.campaign_name || 'Unassigned',
    isActive: Boolean(raw.is_active),
    isExpired,
    isLimitReached,
    status,
    clicks: raw.click_count ?? 0,
    clickLimit: raw.max_clicks ?? null,
    expiresAt,
    expiryDate,
    createdAt: raw.created_at ? String(raw.created_at).slice(0, 10) : '',
  }
}

export function mapBackendCampaign(raw) {
  const toneIndex = Math.abs(Number(raw.id) || 0) % CAMPAIGN_TONES.length
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description || '',
    createdAt: raw.created_at ? String(raw.created_at).slice(0, 10) : '',
    updatedAt: raw.updated_at ? String(raw.updated_at).slice(0, 10) : '',
    linkCount: raw.link_count ?? 0,
    clickCount: raw.click_count ?? 0,
    tone: CAMPAIGN_TONES[toneIndex],
  }
}

export const authApi = {
  register({ email, password }) {
    return apiRequest('/auth/register', {
      method: 'POST',
      auth: false,
      body: { email, password },
    })
  },
  login({ email, password }) {
    return apiRequest('/auth/login', {
      method: 'POST',
      auth: false,
      form: true,
      body: { username: email, password },
    })
  },
  me() {
    return apiRequest('/auth/me')
  },
}

export const urlsApi = {
  list(campaignId = null) {
    const query =
      campaignId != null && campaignId !== 'all'
        ? `?campaign_id=${encodeURIComponent(campaignId)}`
        : ''
    return apiRequest(`/urls/${query}`)
  },
  create({ original_url, custom_alias, expires_at, max_clicks, campaign_id }) {
    const body = { original_url }
    if (custom_alias) body.custom_alias = custom_alias
    if (expires_at) body.expires_at = expires_at
    if (max_clicks != null) body.max_clicks = max_clicks
    if (campaign_id != null) body.campaign_id = campaign_id
    return apiRequest('/urls/', { method: 'POST', body })
  },
  update(shortCode, patch) {
    return apiRequest(`/urls/${encodeURIComponent(shortCode)}`, {
      method: 'PATCH',
      body: patch,
    })
  },
  remove(shortCode) {
    return apiRequest(`/urls/${encodeURIComponent(shortCode)}`, {
      method: 'DELETE',
    })
  },
  stats(shortCode) {
    return apiRequest(`/urls/${encodeURIComponent(shortCode)}/stats`)
  },
  analytics(shortCode) {
    return apiRequest(`/urls/${encodeURIComponent(shortCode)}/analytics`)
  },
  analyticsSummary(days = 7) {
    return apiRequest(`/urls/analytics/summary?days=${encodeURIComponent(days)}`)
  },
  bulkImport(items) {
    return apiRequest('/urls/bulk', {
      method: 'POST',
      body: { items },
    })
  },
  fetchQrBlob(shortCode) {
    return apiRequest(`/urls/${encodeURIComponent(shortCode)}/qr`, {
      responseType: 'blob',
    })
  },
}

export const campaignsApi = {
  list() {
    return apiRequest('/campaigns/')
  },
  create({ name, description }) {
    return apiRequest('/campaigns/', {
      method: 'POST',
      body: { name, description: description || null },
    })
  },
  update(id, patch) {
    return apiRequest(`/campaigns/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: patch,
    })
  },
  remove(id) {
    return apiRequest(`/campaigns/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}
