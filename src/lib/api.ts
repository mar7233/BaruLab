/**
 * Small API client.
 * - Cookies are HttpOnly, so JavaScript never sees the session token.
 * - Every state-changing call sends the per-session CSRF token header.
 */

export type Rol = 'STUDENT' | 'SUPERVISOR' | 'ADMIN' | 'AUDITOR'
export const ROL_ADI: Record<Rol, string> = { STUDENT: 'Öğrenci', SUPERVISOR: 'Laboratuvar Sorumlusu', ADMIN: 'Sistem Yöneticisi', AUDITOR: 'Güvenlik Denetmeni' }

export interface Kullanici {
  id: string
  email: string
  fullName: string
  role: Rol
  department: string
}

export type TalepDurumu = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
export const DURUM_ADI: Record<TalepDurumu, string> = {
  PENDING: 'Değerlendirmede',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
  CANCELLED: 'İptal Edildi',
}

export interface Talep {
  id: string
  number: number
  labId: string
  labName?: string
  deviceName: string | null
  date: string
  start: string
  end: string
  people: number
  purpose: string
  advisor: string
  description: string
  status: TalepDurumu
  decisionNote: string | null
  decidedAt: string | null
  version: number
  createdAt: string
  hasFile: boolean
  fileName: string | null
  ownerName?: string
  ownerEmail?: string
}

export class ApiError extends Error {
  status: number
  fields: Record<string, string>
  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

let csrfToken = ''
export const setCsrf = (t?: string) => {
  if (t) csrfToken = t
}

/** Called when the server says the session is gone (expired / logged out elsewhere) */
let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (f: () => void) => {
  onUnauthorized = f
}

export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  let payload: BodyInit | undefined
  if (body instanceof FormData) payload = body
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken

  let res: Response
  try {
    res = await fetch(`/api${url}`, { method, headers, body: payload, credentials: 'same-origin' })
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edin.')
  }
  const data = await res.json().catch(() => ({}))
  if (data?.csrfToken) setCsrf(data.csrfToken)
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/auth/')) onUnauthorized()
    throw new ApiError(res.status, data?.error ?? 'Beklenmeyen bir hata oluştu.', data?.fields ?? {})
  }
  return data as T
}

export const get = <T>(url: string) => api<T>('GET', url)
export const post = <T>(url: string, body: unknown = {}) => api<T>('POST', url, body)
export const patch = <T>(url: string, body: unknown) => api<T>('PATCH', url, body)
export const del = <T>(url: string) => api<T>('DELETE', url)

/** Reads a one-time token from the URL fragment (#token) — fragments are never sent to servers or logs */
export function fragmentToken(): string {
  const t = window.location.hash.slice(1)
  if (t) history.replaceState(null, '', window.location.pathname) // remove it from the address bar
  return t
}
