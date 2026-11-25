import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Clock, LogOut, Monitor, ShieldCheck } from './ikon'
import { ApiError, get, post } from '../lib/api'
import { useApp } from '../lib/store'
import { HataKutusu, zamanTR } from './ui'

interface Bilgi {
  logins: { at: string; ip: string; device: string }[]
  failed: { at: string; ip: string; locked: boolean; mfa: boolean }[]
  activeSessions: number
}

/**
 * "Hesap güvenliği" card — detection by the user (Siber Güvenliğe Giriş, Hafta 1:
 * stolen passwords via keyloggers/phishing). The user sees recent logins and failed
 * attempts; if something looks wrong, one click ends every session.
 */
export default function HesapGuvenligi() {
  const { cikis } = useApp()
  const nav = useNavigate()
  const [b, setB] = useState<Bilgi | null>(null)
  const [hata, setHata] = useState('')
  const [onay, setOnay] = useState(false)

  useEffect(() => {
    get<Bilgi>('/auth/security-info').then(setB).catch((e: ApiError) => setHata(e.message))
  }, [])

  const hepsiniKapat = async () => {
    try {
      await post('/auth/logout-all')
      await cikis()
      nav('/giris', { replace: true })
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }

  if (!b) return hata ? <HataKutusu mesaj={hata} /> : null
  const [simdiki, ...onceki] = b.logins

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-mist-200/70" aria-labelledby="hg-baslik">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="hg-baslik" className="flex items-center gap-2 text-base font-semibold"><ShieldCheck className="size-5 text-glacier-700" aria-hidden /> Hesap güvenliği</h2>
          <p className="mt-1 text-xs text-mist-500">Tanımadığınız bir giriş görürseniz tüm oturumları kapatın ve şifrenizi değiştirin.</p>
        </div>
        <p className="rounded-full bg-mist-50 px-3 py-1 text-xs font-medium text-mist-600 ring-1 ring-mist-200">{b.activeSessions} açık oturum</p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">Son girişler</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {simdiki && (
              <li className="flex items-center gap-2"><Monitor className="size-4 text-emerald-600" aria-hidden /><span className="font-medium">{simdiki.device}</span><span className="text-xs text-mist-500">· {simdiki.ip} · en son giriş</span></li>
            )}
            {onceki.map((l, i) => (
              <li key={i} className="flex items-center gap-2 text-mist-700"><Clock className="size-4 text-mist-400" aria-hidden />{zamanTR(l.at)}<span className="text-xs text-mist-500">· {l.device} · {l.ip}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-mist-500">Başarısız denemeler (30 gün)</p>
          {b.failed.length === 0 ? (
            <p className="mt-2 text-sm text-emerald-700">Başarısız giriş denemesi yok.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {b.failed.slice(0, 4).map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-amber-800"><AlertTriangle className="size-4" aria-hidden />{zamanTR(f.at)}<span className="text-xs">· {f.ip}{f.locked ? ' · hesap kilitlendi' : f.mfa ? ' · hatalı 2FA kodu' : ''}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-mist-100 pt-4">
        {!onay ? (
          <button onClick={() => setOnay(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-rose-700 hover:underline"><LogOut className="size-4" aria-hidden /> Tüm cihazlardaki oturumları kapat</button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-mist-700">Bu cihaz dahil her yerden çıkış yapılacak. Emin misiniz?</span>
            <button onClick={hepsiniKapat} className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">Evet, kapat</button>
            <button onClick={() => setOnay(false)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-mist-600 hover:bg-mist-100">Vazgeç</button>
          </div>
        )}
      </div>
    </section>
  )
}
