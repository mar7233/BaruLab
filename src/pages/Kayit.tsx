import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, MailCheck, X } from '../components/ikon'
import { BOLUMLER } from '../data/labs'
import { ApiError, post } from '../lib/api'
import { hatalariTopla, kayitSemasi, SIFRE_KURALLARI, sifreGucu } from '../lib/validation'
import { Alan, btn, HataKutusu, input } from '../components/ui'
import AuthCerceve from '../components/AuthCerceve'

const GUC = ['Çok zayıf', 'Zayıf', 'Zayıf', 'Orta', 'İyi', 'Güçlü']
const GUC_RENK = ['bg-rose-500', 'bg-rose-500', 'bg-orange-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500']

export default function Kayit() {
  const [bekliyor, setBekliyor] = useState(false)
  const [genelHata, setGenelHata] = useState('')
  const [tamam, setTamam] = useState('')
  const [f, setF] = useState({ adSoyad: '', eposta: '', bolum: '', sifre: '', sifreTekrar: '', kvkk: false })
  const [hata, setHata] = useState<Record<string, string>>({})
  const guc = sifreGucu(f.sifre)

  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const v = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setF((o) => ({ ...o, [k]: v }))
    setHata((h) => ({ ...h, [k]: '' }))
  }

  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    if (bekliyor) return
    setGenelHata('')
    const s = kayitSemasi.safeParse(f)
    if (!s.success) return setHata(hatalariTopla(s.error))
    setBekliyor(true)
    try {
      const r = await post<{ message: string }>('/auth/register', {
        fullName: s.data.adSoyad,
        email: s.data.eposta,
        department: s.data.bolum,
        password: s.data.sifre,
        kvkk: true,
      })
      setTamam(r.message)
    } catch (err) {
      const a = err as ApiError
      // Map server field names back to the form fields
      const ad: Record<string, string> = { fullName: 'adSoyad', email: 'eposta', department: 'bolum', password: 'sifre' }
      setHata(Object.fromEntries(Object.entries(a.fields).map(([k, v]) => [ad[k] ?? k, v])))
      setGenelHata(a.message)
    } finally {
      setBekliyor(false)
    }
  }

  if (tamam)
    return (
      <AuthCerceve baslik="Neredeyse hazır" alt="Son adım: e-posta adresinizi doğrulayın." maddeler={['Bağlantı 24 saat geçerlidir', 'Gelen kutunuzda yoksa gereksiz klasörüne bakın']}>
        <MailCheck className="size-12 text-accent" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">E-postanızı kontrol edin</h1>
        <p className="mt-2 text-mist-600">{tamam}</p>
        <Link to="/giris" className={`${btn.primary} mt-6 w-full py-3`}>Giriş sayfasına dön</Link>
      </AuthCerceve>
    )

  return (
    <AuthCerceve
      genis
      baslik="BaruLab'a katılın"
      alt="Mühendislik ve Fen fakültelerindeki 14 laboratuvarın cihazlarını inceleyin, kullanım talebi gönderin."
      maddeler={['Öğrenci numaranızla: no@ogrenci.bartin.edu.tr', 'Öğrenci numaranız şifrelenerek saklanır', 'Güçlü şifre politikası (12+ karakter)', 'KVKK kapsamında açık onay']}
    >
      <h1 className="text-3xl font-bold tracking-tight">Öğrenci hesabı oluştur</h1>
      <p className="mt-1 text-sm text-mist-600">Üniversitenin verdiği <strong>öğrencinumarası@ogrenci.bartin.edu.tr</strong> adresinizle kayıt olun. Hesabınız e-posta doğrulamasından sonra etkinleşir.</p>
      <div className="mt-4"><HataKutusu mesaj={genelHata} /></div>

      <form onSubmit={gonder} noValidate className="mt-6 space-y-4">
        <Alan id="adSoyad" etiket="Ad soyad" hata={hata.adSoyad}>
          <input id="adSoyad" autoComplete="name" className={input} maxLength={80} value={f.adSoyad} onChange={set('adSoyad')} aria-invalid={!!hata.adSoyad} />
        </Alan>
        <Alan id="eposta" etiket="Öğrenci e-postası" hata={hata.eposta} ipucu="Öğrenci numaranız e-posta adresinizden otomatik alınır.">
          <input id="eposta" type="email" autoComplete="email" className={input} maxLength={120} value={f.eposta} onChange={set('eposta')} placeholder="ogrencinumarasi@ogrenci.bartin.edu.tr" aria-invalid={!!hata.eposta} />
        </Alan>
        <Alan id="bolum" etiket="Bölüm" hata={hata.bolum}>
          <select id="bolum" className={input} value={f.bolum} onChange={set('bolum')} aria-invalid={!!hata.bolum}>
            <option value="">Seçiniz…</option>
            {BOLUMLER.map((b) => <option key={b.kod} value={b.kod}>{b.ad}</option>)}
          </select>
        </Alan>
        <Alan id="sifre" etiket="Şifre" hata={hata.sifre}>
          <input id="sifre" type="password" autoComplete="new-password" className={input} maxLength={128} value={f.sifre} onChange={set('sifre')} aria-invalid={!!hata.sifre} />
        </Alan>
        {f.sifre && (
          <div className="-mt-2 space-y-2" aria-live="polite">
            <div className="flex items-center gap-2">
              <div className="flex h-1.5 flex-1 gap-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className={`flex-1 rounded-full ${i < guc ? GUC_RENK[guc] : 'bg-mist-200'}`} />
                ))}
              </div>
              <span className="w-16 text-right text-xs font-medium text-mist-600">{GUC[guc]}</span>
            </div>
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
          </div>
        )}
        <Alan id="sifreTekrar" etiket="Şifre (tekrar)" hata={hata.sifreTekrar}>
          <input id="sifreTekrar" type="password" autoComplete="new-password" className={input} maxLength={128} value={f.sifreTekrar} onChange={set('sifreTekrar')} aria-invalid={!!hata.sifreTekrar} />
        </Alan>
        <label className="flex items-start gap-3 text-sm text-mist-700">
          <input type="checkbox" className="mt-0.5 size-4 accent-racing-500" checked={f.kvkk} onChange={set('kvkk')} />
          <span><Link to="/kvkk" target="_blank" className="font-semibold text-accent underline">KVKK Aydınlatma Metni</Link>'ni okudum ve kabul ediyorum.</span>
        </label>
        {hata.kvkk && <p role="alert" className="text-xs font-medium text-rose-600">{hata.kvkk}</p>}
        <button className={`${btn.accent} w-full py-3`} disabled={bekliyor}>{bekliyor ? 'Gönderiliyor…' : 'Kayıt ol'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-mist-600">
        Zaten hesabınız var mı? <Link to="/giris" className="font-semibold text-accent hover:underline">Giriş yapın</Link>
      </p>
    </AuthCerceve>
  )
}
