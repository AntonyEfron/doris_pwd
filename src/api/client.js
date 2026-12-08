const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '')
const TOKEN_KEY = 'doris-token'

export class ApiError extends Error {
  constructor(message, status = 500, errors = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = Array.isArray(errors) ? errors : []
  }
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable */
  }
}

export async function apiFetch(path, { method = 'GET', body, token, signal } = {}) {
  const authToken = token !== undefined ? token : getStoredToken()
  const headers = {}
  if (authToken) headers.Authorization = `Bearer ${authToken}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  if (res.status === 204) return null

  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }

  if (!res.ok) {
    const message = json?.message || `Request failed (${res.status})`
    throw new ApiError(message, res.status, json?.errors || [])
  }

  return json
}

export async function apiUpload(path, formData, { token } = {}) {
  const authToken = token !== undefined ? token : getStoredToken()
  const headers = {}
  if (authToken) headers.Authorization = `Bearer ${authToken}`

  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: formData,
  })

  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }

  if (!res.ok) {
    const message = json?.message || `Upload failed (${res.status})`
    throw new ApiError(message, res.status, json?.errors || [])
  }

  return json
}
