import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { AlertOctagon, AlertTriangle, Check, ClipboardList, Download, Info, Lock, RefreshCw, ScrollText, ShieldCheck, UserPlus, Users, Wrench, X } from '../components/ikon'
import { BOLUMLER, bolumAdi, LABORATUVARLAR, labBul } from '../data/labs'
import { ApiError, del, get, patch, post, ROL_ADI, type Rol, type Talep, type TalepDurumu } from '../lib/api'
import HesapGuvenligi from '../components/HesapGuvenligi'
import { useApp } from '../lib/store'
import { Alan, BasariKutusu, btn, DurumRozeti, HataKutusu, input, SayfaBaslik, tarihTR, Yukleniyor, zamanTR } from '../components/ui'

type Sekme = 'talepler' | 'cihazlar' | 'kullanicilar' | 'uyarilar' | 'kayitlar'

export default function Yonetim() {
  const { kullanici } = useApp()
  const rol = kullanici!.role
  const yonetici = rol === 'ADMIN'
  const denetmen = rol === 'AUDITOR'
  const [p] = useSearchParams()

  // Each role sees only its own duties (separation of duties)
  const sekmeler: { k: Sekme; a: string; i: typeof Users; roller: Rol[] }[] = [
    { k: 'talepler', a: 'Talepler', i: ClipboardList, roller: ['SUPERVISOR', 'ADMIN'] },
    { k: 'cihazlar', a: 'Cihaz durumu', i: Wrench, roller: ['SUPERVISOR', 'ADMIN'] },
    { k: 'kullanicilar', a: 'Kullanıcılar ve roller', i: Users, roller: ['ADMIN'] },
    { k: 'uyarilar', a: 'Güvenlik uyarıları', i: AlertOctagon, roller: ['ADMIN', 'AUDITOR'] },
    { k: 'kayitlar', a: 'Güvenlik kayıtları', i: ScrollText, roller: ['ADMIN', 'AUDITOR'] },
  ]
  const gorunen = sekmeler.filter((x) => x.roller.includes(rol))
  const istenen = p.get('sekme') as Sekme | null
  const [sekme, setSekme] = useState<Sekme>(gorunen.some((x) => x.k === istenen) ? istenen! : gorunen[0].k)
  const [acikUyari, setAcikUyari] = useState(0)
  useEffect(() => {
    if (yonetici || denetmen) get<{ open: number }>('/security/alerts?open=1').then((r) => setAcikUyari(r.open)).catch(() => {})
  }, [yonetici, denetmen, sekme])

  const aciklama = yonetici
    ? 'Tüm laboratuvarlar, kullanıcılar ve güvenlik kayıtları üzerinde yetkiniz bulunmaktadır.'
    : denetmen
      ? 'Güvenlik denetmeni olarak kayıtları ve uyarıları yalnızca okuyabilir, incelediğiniz uyarıları işaretleyebilirsiniz. Kullanıcı, talep veya cihaz değiştiremezsiniz.'
      : 'Yalnızca sorumlu olduğunuz laboratuvarların taleplerini ve cihazlarını görürsünüz.'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SayfaBaslik ust={ROL_ADI[rol]} baslik={denetmen ? 'Güvenlik denetimi' : 'Yönetim paneli'} aciklama={aciklama} />
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-mist-200" role="tablist">
        {gorunen.map(({ k, a, i: I }) => (
          <button key={k} role="tab" aria-selected={sekme === k} onClick={() => setSekme(k)} className={`relative -mb-px flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-medium ${sekme === k ? 'text-ink' : 'text-mist-500 hover:text-ink'}`}>
            <I className="size-4" aria-hidden /> {a}
            {k === 'uyarilar' && acikUyari > 0 && <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white" aria-label={`${acikUyari} açık uyarı`}>{acikUyari}</span>}
            {sekme === k && <motion.span layoutId="sekme-cizgi" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-racing-500" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={sekme} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-6">
          {sekme === 'talepler' && !denetmen && <Talepler />}
          {sekme === 'cihazlar' && !denetmen && <Cihazlar />}
          {sekme === 'kullanicilar' && yonetici && <Kullanicilar />}
          {sekme === 'uyarilar' && (yonetici || denetmen) && <Uyarilar yonetici={yonetici} degisti={setAcikUyari} />}
          {sekme === 'kayitlar' && (yonetici || denetmen) && <Kayitlar />}
        </motion.div>
      </AnimatePresence>
      <div className="mt-12"><HesapGuvenligi /></div>
    </div>
  )
}

/* ---------------------------- Alerts & IP blocks ---------------------------- */

interface Uyari { id: number; at: string; action: string; severity: string; actorEmail: string | null; ip: string; entity: string | null; entityId: string | null; after: unknown; ackedAt: string | null; ackedBy: string | null }
interface Engel { ip: string; reason: string; blockedUntil: string; createdAt: string }

/** Plain-language names for the most common alert types */
const UYARI_ADI: Record<string, string> = {
  'authz.idor_attempt': 'Başkasına ait kayda erişim denemesi (IDOR)',
  'authz.role_denied': 'Yetkisiz sayfa/işlem denemesi',
  'security.csrf_blocked': 'Siteler arası istek sahteciliği (CSRF) engellendi',
  'auth.account_locked': 'Çok sayıda hatalı şifre — hesap kilitlendi',
  'auth.mfa_throttled': 'Çok sayıda hatalı 2FA kodu',
  'security.ip_blocked': 'IP adresi otomatik engellendi',
  'upload.integrity_failed': 'Yüklenen dosya diskte değiştirilmiş (bütünlük hatası)',
  'authz.device_update_denied': 'Yetkisiz cihaz durumu değiştirme denemesi',
  'security.audit_verify': 'Denetim kaydı zinciri BOZUK',
}

function Uyarilar({ yonetici, degisti }: { yonetici: boolean; degisti: (n: number) => void }) {
  const [sadeceAcik, setSadeceAcik] = useState(true)
  const [veri, setVeri] = useState<{ open: number; rows: Uyari[] } | null>(null)
  const [engeller, setEngeller] = useState<Engel[]>([])
  const [hata, setHata] = useState('')

  const yukle = useCallback(async () => {
    try {
      const r = await get<{ open: number; rows: Uyari[] }>(`/security/alerts?open=${sadeceAcik ? 1 : 0}`)
      setVeri(r)
      degisti(r.open)
      setEngeller(await get<Engel[]>('/security/ip-blocks'))
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }, [sadeceAcik, degisti])
  useEffect(() => void yukle(), [yukle])

  const incele = async (u: Uyari) => {
    try {
      await post(`/security/alerts/${u.id}/ack`)
      await yukle()
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }
  const engelKaldir = async (ip: string) => {
    if (!confirm(`${ip} adresinin engelini kaldırmak istediğinize emin misiniz?`)) return
    try {
      await del(`/security/ip-blocks/${encodeURIComponent(ip)}`)
      await yukle()
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-3">
        {[
          { b: 'Engelleme', a: 'Rol kontrolü, CSRF, dosya denetimi, hız sınırı istekleri durdurur.' },
          { b: 'Tespit', a: 'Kritik olaylar burada listelenir ve yönetici/denetmenlere e-postayla bildirilir.' },
          { b: 'Tepki', a: '10 dakikada 5 kritik olay üreten IP adresi 60 dakika otomatik engellenir.' },
        ].map((x) => (
          <div key={x.b} className="rounded-2xl bg-polar-50 p-4 text-xs text-mist-700 ring-1 ring-polar-200"><p className="text-sm font-semibold text-ink">{x.b}</p><p className="mt-1">{x.a}</p></div>
        ))}
      </div>
      <HataKutusu mesaj={hata} />

      <section>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-mist-500">Uyarılar (son 30 gün)</h2>
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">{veri?.open ?? 0} açık</span>
          <label className="ml-auto flex items-center gap-2 text-xs text-mist-600"><input type="checkbox" className="accent-racing-500" checked={sadeceAcik} onChange={(e) => setSadeceAcik(e.target.checked)} /> Yalnızca incelenmemiş</label>
          <button onClick={() => void yukle()} className={btn.ghost} aria-label="Yenile"><RefreshCw className="size-4" aria-hidden /></button>
        </div>
        {!veri ? (
          <Yukleniyor />
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-mist-200/70">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-mist-50 text-left text-xs uppercase tracking-wider text-mist-500">
                <tr>{['Zaman', 'Olay', 'Kim / IP', 'Durum'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-mist-100">
                {veri.rows.map((u) => (
                  <tr key={u.id} className={u.ackedAt ? '' : 'bg-rose-50/40'}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-mist-500">{zamanTR(u.at)}<p>#{u.id}</p></td>
                    <td className="px-4 py-3"><p className="font-medium">{UYARI_ADI[u.action] ?? u.action}</p><p className="font-mono text-xs text-mist-500">{u.action}</p></td>
                    <td className="px-4 py-3 text-xs text-mist-600">{u.actorEmail ?? 'anonim'}<p className="font-mono text-mist-500">{u.ip}</p></td>
                    <td className="px-4 py-3 text-xs">
                      {u.ackedAt ? (
                        <span className="text-emerald-700"><Check className="mr-1 inline size-3.5" aria-hidden />İncelendi — {u.ackedBy}<span className="block text-mist-500">{zamanTR(u.ackedAt)}</span></span>
                      ) : (
                        <button onClick={() => incele(u)} className="rounded-full bg-glacier-900 px-3 py-1.5 font-semibold text-white hover:bg-glacier-800">İncelendi olarak işaretle</button>
                      )}
                    </td>
                  </tr>
                ))}
                {!veri.rows.length && <tr><td colSpan={4} className="px-4 py-12 text-center text-sm text-mist-500">{sadeceAcik ? 'İncelenmemiş uyarı yok.' : 'Son 30 günde uyarı yok.'}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-mist-500">Engellenen IP adresleri</h2>
        {engeller.length === 0 ? (
          <p className="mt-2 text-sm text-mist-500">Şu anda engellenen adres yok.</p>
        ) : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {engeller.map((e) => (
              <li key={e.ip} className="flex items-start justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-mist-200/70">
                <span><span className="font-mono font-semibold">{e.ip}</span><span className="block text-xs text-mist-500">{e.reason}</span><span className="block text-xs text-mist-500">Bitiş: {zamanTR(e.blockedUntil)}</span></span>
                {yonetici && <button onClick={() => engelKaldir(e.ip)} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">Engeli kaldır</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/* -------------------------------- Requests -------------------------------- */

function Talepler() {
  const [filtre, setFiltre] = useState<TalepDurumu | ''>('PENDING')
  const [liste, setListe] = useState<Talep[] | null>(null)
  const [notlar, setNotlar] = useState<Record<string, string>>({})
  const [hata, setHata] = useState('')
  const [islem, setIslem] = useState<string | null>(null)

  const yukle = useCallback(async () => {
    setListe(null)
    try {
      setListe(await get<Talep[]>(`/manage/requests?status=${filtre}`))
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }, [filtre])
  useEffect(() => void yukle(), [yukle])

  const karar = async (t: Talep, decision: 'APPROVED' | 'REJECTED') => {
    setHata('')
    setIslem(t.id)
    try {
      await post(`/manage/requests/${t.id}/decision`, { decision, note: notlar[t.id] || undefined, version: t.version })
      await yukle()
    } catch (e) {
      const a = e as ApiError
      setHata(a.fields.note ?? a.message)
    } finally {
      setIslem(null)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {([['PENDING', 'Bekleyen'], ['APPROVED', 'Onaylanan'], ['REJECTED', 'Reddedilen'], ['CANCELLED', 'İptal'], ['', 'Tümü']] as const).map(([d, a]) => (
          <button key={a} onClick={() => setFiltre(d)} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${filtre === d ? 'bg-glacier-900 text-white' : 'bg-white text-mist-600 ring-1 ring-mist-200 hover:bg-mist-50'}`}>{a}</button>
        ))}
        <button onClick={() => void yukle()} className={`${btn.ghost} ml-auto`} aria-label="Yenile"><RefreshCw className="size-4" aria-hidden /> Yenile</button>
      </div>
      <div className="mt-3"><HataKutusu mesaj={hata} /></div>
      {!liste ? (
        <Yukleniyor />
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-mist-200/70">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="bg-mist-50 text-left text-xs uppercase tracking-wider text-mist-500">
              <tr>{['No', 'Başvuran', 'Laboratuvar / cihaz', 'Tarih', 'Amaç', 'Durum', 'İşlem'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-mist-100">
              {liste.map((t) => (
                <tr key={t.id} className="align-top">
                  <td className="px-4 py-3 font-mono text-xs text-mist-500">#{t.number}</td>
                  <td className="px-4 py-3 font-medium">{t.ownerName}<p className="text-xs font-normal text-mist-500">{t.ownerEmail}</p><p className="text-xs font-normal text-mist-500">{t.people} kişi</p></td>
                  <td className="px-4 py-3">{t.labName}<p className="text-xs text-mist-500">{t.deviceName ?? 'Genel kullanım'}</p>
                    {t.hasFile && <a href={`/api/requests/${t.id}/file`} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"><Download className="size-3" aria-hidden /> Ek belge</a>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{tarihTR(t.date)}<p className="text-xs text-mist-500">{t.start}–{t.end}</p></td>
                  <td className="max-w-60 px-4 py-3">{t.purpose}<p className="text-xs text-mist-500">{t.advisor}</p><p className="mt-1 line-clamp-3 text-xs text-mist-500" title={t.description}>{t.description}</p></td>
                  <td className="px-4 py-3"><DurumRozeti durum={t.status} />{t.decisionNote && <p className="mt-1 max-w-40 text-xs text-mist-500">{t.decisionNote}</p>}</td>
                  <td className="px-4 py-3">
                    {t.status === 'PENDING' ? (
                      <div className="w-56 space-y-2">
                        <label className="sr-only" htmlFor={`not-${t.id}`}>Not</label>
                        <input id={`not-${t.id}`} className={`${input} py-2 text-xs`} maxLength={300} placeholder="Not (ret için zorunlu)" value={notlar[t.id] ?? ''} onChange={(e) => setNotlar({ ...notlar, [t.id]: e.target.value })} />
                        <div className="flex gap-1.5">
                          <button disabled={islem === t.id} onClick={() => karar(t, 'APPROVED')} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><Check className="size-3.5" aria-hidden /> Onayla</button>
                          <button disabled={islem === t.id} onClick={() => karar(t, 'REJECTED')} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-white px-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-50"><X className="size-3.5" aria-hidden /> Reddet</button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-mist-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {!liste.length && <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-mist-500">Bu filtrede talep yok.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

/* -------------------------------- Devices -------------------------------- */

interface Cihaz { id: number; labId: string; labName: string; name: string; count: number; broken: boolean }

function Cihazlar() {
  const [liste, setListe] = useState<Cihaz[] | null>(null)
  const [hata, setHata] = useState('')
  useEffect(() => {
    get<Cihaz[]>('/manage/devices').then(setListe).catch((e: ApiError) => setHata(e.message))
  }, [])
  const degistir = async (c: Cihaz) => {
    try {
      const yeni = await patch<Cihaz>(`/manage/devices/${c.id}`, { broken: !c.broken })
      setListe((l) => l?.map((x) => (x.id === c.id ? { ...x, broken: yeni.broken } : x)) ?? null)
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }
  if (!liste) return hata ? <HataKutusu mesaj={hata} /> : <Yukleniyor />
  const gruplar = [...new Set(liste.map((c) => c.labName))]
  return (
    <div className="space-y-6">
      <HataKutusu mesaj={hata} />
      {!liste.length && <p className="text-sm text-mist-500">Size atanmış laboratuvar yok. Sistem yöneticisiyle iletişime geçin.</p>}
      {gruplar.map((g) => (
        <section key={g}>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-mist-500">{g}</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {liste.filter((c) => c.labName === g).map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-mist-200/70">
                <span className="min-w-0">{c.name}{c.count > 1 && <span className="text-mist-400"> ×{c.count}</span>}</span>
                <button onClick={() => degistir(c)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition ${c.broken ? 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'}`}>
                  {c.broken ? 'Arızalı' : 'Çalışıyor'}
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/* --------------------------------- Users --------------------------------- */

interface Uye { id: string; email: string; fullName: string; department: string; role: Rol; active: boolean; emailVerified: boolean; mfaEnabled: boolean; locked: boolean; studentNo: string | null; labs: string[] }

function Kullanicilar() {
  const { kullanici } = useApp()
  const [liste, setListe] = useState<Uye[] | null>(null)
  const [ara, setAra] = useState('')
  const [hata, setHata] = useState('')
  const [formAcik, setFormAcik] = useState(false)

  const yukle = useCallback(async () => {
    try {
      setListe(await get<Uye[]>(`/admin/users?q=${encodeURIComponent(ara.slice(0, 60))}`))
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }, [ara])
  useEffect(() => {
    const t = setTimeout(() => void yukle(), 250)
    return () => clearTimeout(t)
  }, [yukle])

  const guncelle = async (u: Uye, body: Partial<Pick<Uye, 'active' | 'labs'>>) => {
    setHata('')
    try {
      await patch(`/admin/users/${u.id}`, body)
      await yukle()
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }
  const kilitAc = async (u: Uye) => {
    await post(`/admin/users/${u.id}/unlock`).catch((e: ApiError) => setHata(e.message))
    await yukle()
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <input className={`${input} max-w-xs`} placeholder="Ad veya e-posta ara…" value={ara} onChange={(e) => setAra(e.target.value)} maxLength={60} aria-label="Kullanıcı ara" />
        <button className={`${btn.accent} ml-auto`} onClick={() => setFormAcik((x) => !x)}><UserPlus className="size-4" aria-hidden /> Personel hesabı aç</button>
      </div>
      <AnimatePresence>{formAcik && <PersonelFormu kapat={() => setFormAcik(false)} eklendi={yukle} />}</AnimatePresence>
      <div className="mt-3"><HataKutusu mesaj={hata} /></div>
      {!liste ? (
        <Yukleniyor />
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-mist-200/70">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-mist-50 text-left text-xs uppercase tracking-wider text-mist-500">
              <tr>{['Ad soyad', 'E-posta', 'Rol', 'Laboratuvarlar', 'Güvenlik', 'Durum'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-mist-100">
              {liste.map((u) => {
                const ben = u.id === kullanici!.id
                return (
                  <tr key={u.id} className="align-top">
                    <td className="px-4 py-3 font-medium">{u.fullName}{ben && <span className="ml-1 text-xs text-mist-400">(siz)</span>}<p className="text-xs font-normal text-mist-500">{bolumAdi(u.department)}{u.studentNo && ` · ${u.studentNo}`}</p></td>
                    <td className="px-4 py-3 text-mist-600">{u.email}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{ROL_ADI[u.role]}</td>
                    <td className="px-4 py-3">
                      {u.role === 'SUPERVISOR' ? (
                        <LabSecici secili={u.labs} degisti={(labs) => guncelle(u, { labs })} />
                      ) : <span className="text-xs text-mist-400">{u.role === 'ADMIN' ? 'Tümü' : u.role === 'AUDITOR' ? 'Yalnızca kayıtlar' : '—'}</span>}
                    </td>
                    <td className="space-y-1 px-4 py-3 text-xs">
                      <p className={u.emailVerified ? 'text-emerald-700' : 'text-amber-700'}>{u.emailVerified ? 'E-posta doğrulandı' : 'E-posta doğrulanmadı'}</p>
                      {u.role !== 'STUDENT' && <p className={u.mfaEnabled ? 'text-emerald-700' : 'text-amber-700'}>{u.mfaEnabled ? '2FA etkin' : '2FA kurulmadı'}</p>}
                      {u.locked && <button onClick={() => kilitAc(u)} className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline"><Lock className="size-3" aria-hidden /> Kilitli — aç</button>}
                    </td>
                    <td className="px-4 py-3">
                      <button disabled={ben} onClick={() => guncelle(u, { active: !u.active })} className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset disabled:opacity-50 ${u.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-mist-100 text-mist-600 ring-mist-200'}`}>
                        {u.active ? 'Aktif' : 'Askıda'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-mist-500">Öğrenci numaraları veritabanında şifreli tutulur ve burada maskelenerek gösterilir. Öğrenci hesapları personel rolüne yükseltilemez.</p>
    </>
  )
}

function LabSecici({ secili, degisti }: { secili: string[]; degisti: (l: string[]) => void }) {
  return (
    <details className="group text-xs">
      <summary className="cursor-pointer list-none rounded-lg px-2 py-1 font-medium text-accent hover:bg-racing-50">{secili.length ? secili.map((l) => labBul(l)?.ad.replace(' Laboratuvarı', '')).join(', ') : 'Atanmamış'} ▾</summary>
      <div className="mt-2 grid max-h-56 w-64 gap-1 overflow-auto rounded-xl bg-white p-2 shadow-lg ring-1 ring-mist-200">
        {LABORATUVARLAR.map((l) => (
          <label key={l.id} className="flex items-center gap-2 rounded px-1.5 py-1 hover:bg-mist-50">
            <input type="checkbox" className="accent-racing-500" checked={secili.includes(l.id)} onChange={(e) => degisti(e.target.checked ? [...secili, l.id] : secili.filter((x) => x !== l.id))} />
            {l.ad}
          </label>
        ))}
      </div>
    </details>
  )
}

function PersonelFormu({ kapat, eklendi }: { kapat: () => void; eklendi: () => Promise<void> }) {
  const [f, setF] = useState({ fullName: '', email: '', department: 'BM', role: 'SUPERVISOR' as 'SUPERVISOR' | 'ADMIN' | 'AUDITOR', labs: [] as string[] })
  const [hata, setHata] = useState<Record<string, string>>({})
  const [genel, setGenel] = useState('')
  const [tamam, setTamam] = useState('')
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setGenel('')
    try {
      await post('/admin/users', f)
      setTamam(`${f.email} için davet e-postası gönderildi. Kişi şifresini belirleyip ilk girişte 2FA kuracak.`)
      setF({ ...f, fullName: '', email: '', labs: [] })
      await eklendi()
    } catch (err) {
      const a = err as ApiError
      setHata(a.fields)
      setGenel(a.message)
    }
  }
  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} onSubmit={gonder} className="mt-4 overflow-hidden">
      <div className="grid gap-4 rounded-2xl bg-polar-50 p-5 ring-1 ring-polar-200 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2"><HataKutusu mesaj={genel} /><BasariKutusu mesaj={tamam} /></div>
        <Alan id="p-ad" etiket="Ad soyad" hata={hata.fullName}><input id="p-ad" className={input} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} maxLength={80} /></Alan>
        <Alan id="p-eposta" etiket="Personel e-postası (@bartin.edu.tr)" hata={hata.email}><input id="p-eposta" type="email" className={input} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={120} placeholder="ad.soyad@bartin.edu.tr" /></Alan>
        <Alan id="p-bolum" etiket="Bölüm"><select id="p-bolum" className={input} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })}>{BOLUMLER.map((b) => <option key={b.kod} value={b.kod}>{b.ad}</option>)}</select></Alan>
        <Alan id="p-rol" etiket="Rol"><select id="p-rol" className={input} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as 'SUPERVISOR' | 'ADMIN' | 'AUDITOR' })}><option value="SUPERVISOR">Laboratuvar Sorumlusu</option><option value="AUDITOR">Güvenlik Denetmeni (yalnızca okuma)</option><option value="ADMIN">Sistem Yöneticisi</option></select></Alan>
        {f.role === 'SUPERVISOR' && (
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-medium text-mist-700">Sorumlu olduğu laboratuvarlar</legend>
            <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {LABORATUVARLAR.map((l) => (
                <label key={l.id} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-mist-200">
                  <input type="checkbox" className="accent-racing-500" checked={f.labs.includes(l.id)} onChange={(e) => setF({ ...f, labs: e.target.checked ? [...f.labs, l.id] : f.labs.filter((x) => x !== l.id) })} />{l.ad}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex gap-2 md:col-span-2">
          <button className={btn.accent}><UserPlus className="size-4" aria-hidden /> Hesabı oluştur ve davet gönder</button>
          <button type="button" className={btn.ghost} onClick={kapat}>Kapat</button>
        </div>
      </div>
    </motion.form>
  )
}

/* ------------------------------- Audit log ------------------------------- */

interface Kayit { id: number; at: string; actorEmail: string | null; actorRole: string | null; action: string; severity: 'info' | 'warning' | 'critical'; entity: string | null; entityId: string | null; ip: string; before: unknown; after: unknown; hash: string }

const SEV = {
  info: { i: Info, c: 'text-sky-700 bg-sky-50', a: 'Bilgi' },
  warning: { i: AlertTriangle, c: 'text-amber-700 bg-amber-50', a: 'Uyarı' },
  critical: { i: AlertOctagon, c: 'text-rose-700 bg-rose-50', a: 'Kritik' },
} as const

function Kayitlar() {
  const [s, setS] = useState<keyof typeof SEV | ''>('')
  const [q, setQ] = useState('')
  const [veri, setVeri] = useState<{ rows: Kayit[]; totals: Record<string, number> } | null>(null)
  const [dogrulama, setDogrulama] = useState<{ ok: boolean; checked: number; brokenAt: number | null } | null>(null)
  const [acik, setAcik] = useState<number | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      get<{ rows: Kayit[]; totals: Record<string, number> }>(`/security/audit?severity=${s}&q=${encodeURIComponent(q.slice(0, 80))}`).then(setVeri).catch(() => setVeri({ rows: [], totals: {} }))
    }, 250)
    return () => clearTimeout(t)
  }, [s, q])

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-4">
        {(Object.keys(SEV) as (keyof typeof SEV)[]).map((k) => {
          const { i: I, c, a } = SEV[k]
          return (
            <button key={k} onClick={() => setS(s === k ? '' : k)} className={`flex items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm ring-1 transition ${s === k ? 'ring-2 ring-glacier-700' : 'ring-mist-200/70'}`}>
              <span className={`grid size-10 place-items-center rounded-xl ${c}`}><I className="size-4" aria-hidden /></span>
              <span><span className="block text-xs text-mist-500">{a}</span><span className="font-display text-2xl font-bold tabular-nums">{veri?.totals[k] ?? 0}</span></span>
            </button>
          )
        })}
        <button onClick={() => get<typeof dogrulama>('/security/audit/verify').then(setDogrulama)} className="flex items-center gap-3 rounded-2xl bg-glacier-900 p-4 text-left text-white shadow-sm transition hover:bg-glacier-800">
          <span className="grid size-10 place-items-center rounded-xl bg-racing-500 text-white"><ShieldCheck className="size-5" aria-hidden /></span>
          <span className="text-sm font-semibold">Kayıt zincirini doğrula<span className="block text-xs font-normal text-polar-300">Değiştirilmiş kayıt var mı?</span></span>
        </button>
      </div>
      {dogrulama && (
        <div className="mt-3">
          {dogrulama.ok ? <BasariKutusu mesaj={`Zincir sağlam: ${dogrulama.checked} kaydın hiçbiri değiştirilmemiş veya silinmemiş.`} /> : <HataKutusu mesaj={`UYARI: #${dogrulama.brokenAt} numaralı kayıttan itibaren zincir bozuk — kayıtlar sonradan değiştirilmiş!`} />}
        </div>
      )}
      <input className={`${input} mt-4 max-w-sm`} placeholder="İşlem, e-posta veya kayıt no ara…" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} aria-label="Kayıtlarda ara" />
      {!veri ? (
        <Yukleniyor />
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-mist-200/70">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-mist-50 text-left text-xs uppercase tracking-wider text-mist-500">
              <tr>{['Zaman', 'Seviye', 'İşlem', 'Kim', 'Kayıt', 'IP'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-mist-100 text-xs">
              {veri.rows.map((l) => {
                const { i: I, c, a } = SEV[l.severity] ?? SEV.info
                return (
                  <Fragment key={l.id}>
                    <tr onClick={() => setAcik(acik === l.id ? null : l.id)} className="cursor-pointer hover:bg-mist-50">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-mist-500">{zamanTR(l.at)}</td>
                      <td className="px-4 py-2.5"><span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${c}`}><I className="size-3" aria-hidden />{a}</span></td>
                      <td className="px-4 py-2.5 font-mono text-mist-800">{l.action}</td>
                      <td className="px-4 py-2.5 text-mist-600">{l.actorEmail ?? 'anonim'}</td>
                      <td className="px-4 py-2.5 font-mono text-mist-500">{l.entity ? `${l.entity}:${(l.entityId ?? '').slice(0, 8)}` : '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-mist-500">{l.ip}</td>
                    </tr>
                    {acik === l.id && (
                      <tr className="bg-mist-50/60">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="grid gap-3 md:grid-cols-2">
                            <pre className="overflow-auto rounded-lg bg-white p-2 text-[11px] ring-1 ring-mist-200"><b>Önce:</b> {JSON.stringify(l.before, null, 2)}</pre>
                            <pre className="overflow-auto rounded-lg bg-white p-2 text-[11px] ring-1 ring-mist-200"><b>Sonra:</b> {JSON.stringify(l.after, null, 2)}</pre>
                          </div>
                          <p className="mt-2 break-all font-mono text-[10px] text-mist-400">hash: {l.hash}</p>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
              {!veri.rows.length && <tr><td colSpan={6} className="px-4 py-12 text-center text-mist-500">Kayıt yok.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-mist-500">Kayıtlar yalnızca eklenebilir; veritabanı değiştirme ve silmeyi engeller. Her kayıt bir öncekinin özetini (hash) içerdiği için sonradan yapılan değişiklikler “zinciri doğrula” ile tespit edilir.</p>
    </>
  )
}
