const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000')
  .replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function buildQuery(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })
  return query.toString()
}

function formatDetail(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item
        const message = item?.msg || item?.message
        const location = Array.isArray(item?.loc) ? item.loc.join(' → ') : ''
        return [location, message].filter(Boolean).join(': ')
      })
      .filter(Boolean)
      .join('; ')
  }
  return ''
}

export async function apiRequest(path, { method = 'GET', params, body, signal } = {}) {
  const query = buildQuery(params)
  const url = `${API_BASE_URL}${path}${query ? `?${query}` : ''}`
  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const detail = formatDetail(payload?.detail)
    throw new ApiError(detail || `Request failed (${response.status}). Please try again.`, response.status)
  }
  return payload
}
