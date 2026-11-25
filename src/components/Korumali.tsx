import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from '../components/ikon'
import type { Rol } from '../lib/api'
import { useApp } from '../lib/store'
import { btn, Yukleniyor } from './ui'

/**
 * Hides pages the current role should not see (user experience only).
 * The real enforcement is on the server: every API call checks the role
 * and object ownership, and logs denied attempts.
 */
export default function Korumali({ roller, children }: { roller?: Rol[]; children: ReactNode }) {
  const { kullanici, yukleniyor } = useApp()
  const yer = useLocation()
  if (yukleniyor) return <Yukleniyor />
  if (!kullanici) return <Navigate to="/giris" replace state={{ geri: yer.pathname + yer.search }} />
  if (roller && !roller.includes(kullanici.role))
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <ShieldAlert className="mx-auto size-12 text-rose-500" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">403 · Erişim engellendi</h1>
        <p className="mt-2 text-sm text-mist-600">Bu sayfayı görüntüleme yetkiniz yok.</p>
        <Link to="/" className={`${btn.primary} mt-6`}>Ana sayfaya dön</Link>
      </div>
    )
  return <>{children}</>
}
