/**
 * Session state on the client.
 * The browser only learns WHO is logged in; the real checks (identity,
 * roles, ownership) always happen on the server.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { get, post, setCsrf, setUnauthorizedHandler, type Kullanici } from './api'

interface Oturum {
  kullanici: Kullanici | null
  /** Password accepted, waiting for 2FA */
  mfaBekliyor: boolean
  yukleniyor: boolean
  yenile: () => Promise<void>
  girisTamam: (k: Kullanici) => void
  cikis: () => Promise<void>
}

const Ctx = createContext<Oturum | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [kullanici, setKullanici] = useState<Kullanici | null>(null)
  const [mfaBekliyor, setMfa] = useState(false)
  const [yukleniyor, setYukleniyor] = useState(true)

  const yenile = useCallback(async () => {
    try {
      const r = await get<{ user: Kullanici | null; mfaPending?: boolean; csrfToken?: string }>('/auth/me')
      setCsrf(r.csrfToken)
      setKullanici(r.user)
      setMfa(!!r.mfaPending)
    } catch {
      setKullanici(null)
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setKullanici(null))
    void yenile()
  }, [yenile])

  // The server ends idle sessions after 15 min; check when the tab becomes visible again
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && void yenile()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [yenile])

  const cikis = useCallback(async () => {
    await post('/auth/logout').catch(() => {})
    setKullanici(null)
    setMfa(false)
  }, [])

  const deger = useMemo<Oturum>(
    () => ({ kullanici, mfaBekliyor, yukleniyor, yenile, cikis, girisTamam: (k) => (setKullanici(k), setMfa(false)) }),
    [kullanici, mfaBekliyor, yukleniyor, yenile, cikis],
  )
  return <Ctx.Provider value={deger}>{children}</Ctx.Provider>
}

export const useApp = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp must be used inside AppProvider')
  return c
}
