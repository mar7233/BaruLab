/**
 * Account pages reached from e-mail links:
 *  /dogrula#<token>          verify e-mail
 *  /sifremi-unuttum          request a reset link
 *  /sifre-sifirla#<token>    set a new password (also used by staff invitations)
 * Tokens travel in the URL fragment (#), which browsers never send to servers.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, KeyRound, MailCheck, MailQuestion, X } from '../components/ikon'
import AuthCerceve from '../components/AuthCerceve'
import { Alan, BasariKutusu, btn, HataKutusu, input, Yukleniyor } from '../components/ui'
import { ApiError, fragmentToken, post } from '../lib/api'
import { girisEpostaSemasi, SIFRE_KURALLARI, sifreSemasi } from '../lib/validation'

const MADDELER = ['Bağlantılar tek kullanımlıktır', 'Süresi dolan bağlantılar çalışmaz', 'Şifre değişince tüm oturumlar kapanır']

export function EpostaDogrula() {
  const [durum, setDurum] = useState<{ ok: boolean; mesaj: string } | null>(null)
  const calisti = useRef(false)
  useEffect(() => {
    if (calisti.current) return // StrictMode runs effects twice; tokens are single-use
    calisti.current = true
    const token = fragmentToken()
    if (!token) return setDurum({ ok: false, mesaj: 'Doğrulama bağlantısı eksik.' })
    post<{ message: string }>('/auth/verify-email', { token })
      .then((r) => setDurum({ ok: true, mesaj: r.message }))
      .catch((e: ApiError) => setDurum({ ok: false, mesaj: e.message }))
  }, [])
  return (
    <AuthCerceve baslik="E-posta doğrulama" alt="Hesabınızı etkinleştiriyoruz." maddeler={MADDELER}>
      {!durum ? (
        <Yukleniyor metin="Doğrulanıyor…" />
      ) : (
        <>
          {durum.ok ? <MailCheck className="size-12 text-emerald-600" aria-hidden /> : <X className="size-12 text-rose-500" aria-hidden />}
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{durum.ok ? 'Hesabınız etkin' : 'Doğrulama başarısız'}</h1>
          <p className="mt-2 text-mist-600">{durum.mesaj}</p>
          <Link to="/giris" className={`${btn.accent} mt-6 w-full py-3`}>Giriş yap</Link>
        </>
      )}
    </AuthCerceve>
  )
}

export function SifremiUnuttum() {
  const [eposta, setEposta] = useState('')
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setHata('')
    const s = girisEpostaSemasi.safeParse(eposta)
    if (!s.success) return setHata(s.error.issues[0].message)
    setBekliyor(true)
    try {
      setBilgi((await post<{ message: string }>('/auth/forgot-password', { email: s.data })).message)
    } catch (err) {
      setHata((err as ApiError).message)
    } finally {
      setBekliyor(false)
    }
  }
  return (
    <AuthCerceve baslik="Şifrenizi mi unuttunuz?" alt="E-posta adresinize tek kullanımlık bir sıfırlama bağlantısı gönderelim." maddeler={MADDELER}>
      <MailQuestion className="size-10 text-accent" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Şifre sıfırlama</h1>
      <p className="mt-1 text-sm text-mist-600">Bağlantı 30 dakika geçerlidir.</p>
      <form onSubmit={gonder} noValidate className="mt-5 space-y-4">
        <HataKutusu mesaj={hata} />
        <BasariKutusu mesaj={bilgi} />
        <Alan id="eposta" etiket="E-posta">
          <input id="eposta" type="email" autoComplete="email" className={input} value={eposta} onChange={(e) => setEposta(e.target.value)} maxLength={120} placeholder="ogrencinumarasi@ogrenci.bartin.edu.tr" />
        </Alan>
        <button className={`${btn.accent} w-full py-3`} disabled={bekliyor}>{bekliyor ? 'Gönderiliyor…' : 'Bağlantı gönder'}</button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/giris" className="font-semibold text-accent hover:underline">Girişe dön</Link></p>
    </AuthCerceve>
  )
}

export function SifreSifirla() {
  const [token] = useState(() => fragmentToken())
  const [f, setF] = useState({ sifre: '', tekrar: '' })
  const [hata, setHata] = useState('')
  const [bitti, setBitti] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setHata('')
    const s = sifreSemasi.safeParse(f.sifre)
    if (!s.success) return setHata(s.error.issues[0].message)
    if (f.sifre !== f.tekrar) return setHata('Şifreler eşleşmiyor.')
    setBekliyor(true)
    try {
      setBitti((await post<{ message: string }>('/auth/reset-password', { token, password: f.sifre })).message)
    } catch (err) {
      const a = err as ApiError
      setHata(a.fields.password ?? a.message)
    } finally {
      setBekliyor(false)
    }
  }
  return (
    <AuthCerceve baslik="Yeni şifre belirleyin" alt="Güçlü ve başka yerde kullanmadığınız bir şifre seçin." maddeler={MADDELER}>
      {bitti ? (
        <>
          <Check className="size-12 text-emerald-600" aria-hidden />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Şifreniz kaydedildi</h1>
          <p className="mt-2 text-mist-600">{bitti}</p>
          <Link to="/giris" className={`${btn.accent} mt-6 w-full py-3`}>Giriş yap</Link>
        </>
      ) : !token ? (
        <>
          <h1 className="text-2xl font-bold tracking-tight">Bağlantı geçersiz</h1>
          <p className="mt-2 text-mist-600">E-postadaki bağlantıyı tam olarak açtığınızdan emin olun.</p>
          <Link to="/sifremi-unuttum" className={`${btn.primary} mt-6`}>Yeni bağlantı iste</Link>
        </>
      ) : (
        <>
          <KeyRound className="size-10 text-accent" aria-hidden />
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Yeni şifre</h1>
          <form onSubmit={gonder} noValidate className="mt-5 space-y-4">
            <HataKutusu mesaj={hata} />
            <Alan id="sifre" etiket="Yeni şifre">
              <input id="sifre" type="password" autoComplete="new-password" className={input} maxLength={128} value={f.sifre} onChange={(e) => setF({ ...f, sifre: e.target.value })} />
            </Alan>
            <ul className="grid grid-cols-2 gap-1 text-xs">
              {SIFRE_KURALLARI.map((k) => {
                const ok = k.test(f.sifre)
                return (
                  <li key={k.etiket} className={`flex items-center gap-1 ${ok ? 'text-emerald-700' : 'text-mist-500'}`}>
                    {ok ? <Check className="size-3" aria-hidden /> : <X className="size-3" aria-hidden />} {k.etiket}
                  </li>
                )
              })}
            </ul>
            <Alan id="tekrar" etiket="Yeni şifre (tekrar)">
              <input id="tekrar" type="password" autoComplete="new-password" className={input} maxLength={128} value={f.tekrar} onChange={(e) => setF({ ...f, tekrar: e.target.value })} />
            </Alan>
            <button className={`${btn.accent} w-full py-3`} disabled={bekliyor}>{bekliyor ? 'Kaydediliyor…' : 'Şifreyi kaydet'}</button>
          </form>
        </>
      )}
    </AuthCerceve>
  )
}
