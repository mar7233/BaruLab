import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeOff, KeyRound, Lock, MailCheck, ShieldCheck, Smartphone } from '../components/ikon'
import AuthCerceve from '../components/AuthCerceve'
import { Alan, BasariKutusu, btn, HataKutusu, input } from '../components/ui'
import { ApiError, post, type Kullanici } from '../lib/api'
import { useApp } from '../lib/store'
import { girisSemasi, hatalariTopla } from '../lib/validation'

type Adim = 'sifre' | 'mfa-kurulum' | 'mfa-dogrula'

export default function Giris() {
  const { girisTamam } = useApp()
  const nav = useNavigate()
  const yer = useLocation()
  const geri = (yer.state as { geri?: string } | null)?.geri
  const [adim, setAdim] = useState<Adim>('sifre')
  const [f, setF] = useState({ eposta: '', sifre: '' })
  const [goster, setGoster] = useState(false)
  const [hata, setHata] = useState<Record<string, string>>({})
  const [genelHata, setGenelHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const [kod, setKod] = useState('')
  const [qr, setQr] = useState<{ qr: string; secret: string } | null>(null)
  const [dogrulanmamis, setDogrulanmamis] = useState(false)
  // Fields start read-only so the browser does not silently pre-fill a saved
  // e-mail/password (labs often use shared computers). They unlock on focus;
  // the browser can still offer its suggestions if the user wants them.
  const [kilitli, setKilitli] = useState(true)
  const ac = () => setKilitli(false)

  const bitir = (k: Kullanici) => {
    girisTamam(k)
    nav(geri ?? (k.role === 'STUDENT' ? '/panel' : '/yonetim'), { replace: true })
  }

  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    if (bekliyor) return
    setGenelHata('')
    setBilgi('')
    setDogrulanmamis(false)
    const s = girisSemasi.safeParse(f)
    if (!s.success) return setHata(hatalariTopla(s.error))
    setHata({})
    setBekliyor(true)
    try {
      const r = await post<{ user: Kullanici | null; mfa: 'setup' | 'verify' | null }>('/auth/login', { email: s.data.eposta, password: s.data.sifre })
      setF((x) => ({ ...x, sifre: '' })) // do not keep the password in memory
      if (r.mfa === 'setup') {
        setQr(await post<{ qr: string; secret: string }>('/auth/mfa/setup'))
        setAdim('mfa-kurulum')
      } else if (r.mfa === 'verify') setAdim('mfa-dogrula')
      else if (r.user) bitir(r.user)
    } catch (err) {
      const a = err as ApiError
      if (a.status === 403) setDogrulanmamis(true)
      setGenelHata(a.message)
    } finally {
      setBekliyor(false)
    }
  }

  const kodGonder = async (e: FormEvent) => {
    e.preventDefault()
    if (bekliyor) return
    if (!/^\d{6}$/.test(kod)) return setGenelHata('6 haneli kodu giriniz.')
    setGenelHata('')
    setBekliyor(true)
    try {
      const r = await post<{ user: Kullanici }>('/auth/mfa/verify', { code: kod })
      bitir(r.user)
    } catch (err) {
      const a = err as ApiError
      setKod('')
      setGenelHata(a.message)
      if (a.status === 401 && /Önce/.test(a.message)) setAdim('sifre')
      if (a.status === 429) setAdim('sifre')
    } finally {
      setBekliyor(false)
    }
  }

  const yenidenGonder = async () => {
    try {
      const r = await post<{ message: string }>('/auth/resend-verification', { email: f.eposta })
      setGenelHata('')
      setBilgi(r.message)
    } catch (err) {
      setGenelHata((err as ApiError).message)
    }
  }

  const gecis = { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16 } }

  return (
    <AuthCerceve
      baslik="Laboratuvarlara güvenli erişim"
      alt="Öğrenci e-postanızla giriş yapın; talep oluşturun, onay sürecini takip edin."
      maddeler={['Şifreler Argon2id ile özetlenerek saklanır', '5 hatalı denemede hesap 15 dakika kilitlenir', 'Sorumlu ve yöneticiler için iki adımlı doğrulama', '15 dakika hareketsizlikte oturum kapanır']}
    >
      <AnimatePresence mode="wait" initial={false}>
        {adim === 'sifre' && (
          <motion.div key="sifre" {...gecis}>
            <h1 className="text-3xl font-bold tracking-tight">Tekrar hoş geldiniz</h1>
            <p className="mt-1 text-sm text-mist-600">Bartın Üniversitesi e-posta adresinizle giriş yapın.</p>
            <div className="mt-4 space-y-2">
              <HataKutusu mesaj={genelHata} />
              <BasariKutusu mesaj={bilgi} />
              {dogrulanmamis && (
                <button type="button" onClick={yenidenGonder} className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                  <MailCheck className="size-4" aria-hidden /> Doğrulama bağlantısını yeniden gönder
                </button>
              )}
            </div>
            <form onSubmit={gonder} noValidate autoComplete="off" className="mt-5 space-y-4">
              <Alan id="eposta" etiket="E-posta" hata={hata.eposta}>
                <input id="eposta" type="email" autoComplete="off" readOnly={kilitli} onFocus={ac} onPointerDown={ac} className={input} value={f.eposta} onChange={(e) => setF({ ...f, eposta: e.target.value })} placeholder="ogrencinumarasi@ogrenci.bartin.edu.tr" aria-invalid={!!hata.eposta} maxLength={120} />
              </Alan>
              <Alan id="sifre" etiket="Şifre" hata={hata.sifre}>
                <div className="relative">
                  <input id="sifre" type={goster ? 'text' : 'password'} autoComplete="new-password" readOnly={kilitli} onFocus={ac} onPointerDown={ac} className={`${input} pr-11`} value={f.sifre} onChange={(e) => setF({ ...f, sifre: e.target.value })} aria-invalid={!!hata.sifre} maxLength={128} />
                  <button type="button" onClick={() => setGoster((g) => !g)} className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-mist-400 hover:text-mist-700" aria-label={goster ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                    {goster ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Alan>
              <div className="flex justify-end">
                <Link to="/sifremi-unuttum" className="text-sm font-medium text-accent hover:underline">Şifremi unuttum</Link>
              </div>
              <button className={`${btn.accent} w-full py-3`} disabled={bekliyor}>
                <Lock className="size-4" aria-hidden /> {bekliyor ? 'Kontrol ediliyor…' : 'Giriş yap'}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-mist-600">
              Hesabınız yok mu? <Link to="/kayit" className="font-semibold text-accent hover:underline">Öğrenci olarak kayıt olun</Link>
            </p>
            <p className="mt-6 rounded-2xl bg-polar-50 px-4 py-3 text-xs text-mist-600 ring-1 ring-polar-200">
              <ShieldCheck className="mr-1 inline size-3.5 text-glacier-700" aria-hidden />
              Laboratuvar sorumlusu ve yönetici hesapları sistem yöneticisi tarafından açılır.
            </p>
            <div className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900 ring-1 ring-amber-200" role="note">
              <p className="font-semibold">Oltalama (phishing) uyarısı</p>
              <p className="mt-1">BaruLab sizden e-posta, telefon veya mesajla <b>asla</b> şifre ya da doğrulama kodu istemez. Şifrenizi yalnızca adres çubuğunda bu sitenin adresini ve kilit simgesini gördüğünüzde girin. <Link to="/guvenlik" className="font-semibold underline">Güvenlik rehberi</Link></p>
            </div>
          </motion.div>
        )}

        {adim === 'mfa-kurulum' && qr && (
          <motion.div key="kurulum" {...gecis}>
            <KeyRound className="size-10 text-accent" aria-hidden />
            <h1 className="mt-4 text-2xl font-bold tracking-tight">İki adımlı doğrulamayı kurun</h1>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-mist-600">
              <li>Telefonunuza Google Authenticator veya Microsoft Authenticator kurun.</li>
              <li>Uygulamada “QR kod tara” ile aşağıdaki kodu okutun.</li>
              <li>Uygulamada görünen 6 haneli kodu girin.</li>
            </ol>
            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-polar-50 p-3 ring-1 ring-polar-200">
              <img src={qr.qr} alt="İki adımlı doğrulama QR kodu" className="size-36 rounded-xl bg-white p-1" />
              <div className="min-w-0 text-xs text-mist-600">
                <p className="font-semibold text-ink">QR okutamıyor musunuz?</p>
                <p className="mt-1">Bu anahtarı elle girin:</p>
                <code className="mt-1 block break-all rounded-lg bg-white px-2 py-1 font-mono text-[11px] text-ink">{qr.secret}</code>
              </div>
            </div>
            <KodFormu kod={kod} setKod={setKod} gonder={kodGonder} hata={genelHata} bekliyor={bekliyor} etiket="Kurulumu tamamla" />
          </motion.div>
        )}

        {adim === 'mfa-dogrula' && (
          <motion.div key="dogrula" {...gecis}>
            <Smartphone className="size-10 text-accent" aria-hidden />
            <h1 className="mt-4 text-2xl font-bold tracking-tight">İki adımlı doğrulama</h1>
            <p className="mt-1 text-sm text-mist-600">Doğrulayıcı uygulamanızdaki 6 haneli kodu giriniz.</p>
            <KodFormu kod={kod} setKod={setKod} gonder={kodGonder} hata={genelHata} bekliyor={bekliyor} etiket="Doğrula" />
          </motion.div>
        )}
      </AnimatePresence>
    </AuthCerceve>
  )
}

function KodFormu({ kod, setKod, gonder, hata, bekliyor, etiket }: { kod: string; setKod: (s: string) => void; gonder: (e: FormEvent) => void; hata: string; bekliyor: boolean; etiket: string }) {
  return (
    <form onSubmit={gonder} className="mt-5 space-y-4">
      <HataKutusu mesaj={hata} />
      <label htmlFor="kod" className="sr-only">Doğrulama kodu</label>
      <input id="kod" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={`${input} text-center font-mono text-2xl tracking-[0.5em]`} value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, ''))} autoFocus />
      <button className={`${btn.accent} w-full py-3`} disabled={bekliyor || kod.length !== 6}>{bekliyor ? 'Doğrulanıyor…' : etiket}</button>
    </form>
  )
}
