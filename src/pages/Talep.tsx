import { useEffect, useMemo, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, FileText, Info, Upload, X } from '../components/ikon'
import { LABORATUVARLAR, labBul } from '../data/labs'
import { ApiError, api, get, type Talep as TalepTipi } from '../lib/api'
import { AMACLAR, hatalariTopla, pdfDogrula, talepSemasi } from '../lib/validation'
import { Alan, HataKutusu, input } from '../components/ui'
import { LabFoto } from '../components/Gorsel'
import { labKapak } from '../data/medya'
import { Imza, Kaligrafi, Kum, Muhur, Rezerv, Sis } from '../components/sinema'

const SAATLER = Array.from({ length: 18 }, (_, i) => {
  const t = 8 * 60 + 30 + i * 30
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
})

export default function Talep() {
  const [p] = useSearchParams()
  // Live device status from the server (a supervisor may have marked a device broken)
  const [arizaliCanli, setArizaliCanli] = useState<{ labId: string; name: string }[] | null>(null)
  useEffect(() => {
    get<{ labId: string; name: string }[]>('/labs/status').then(setArizaliCanli).catch(() => setArizaliCanli(null))
  }, [])
  const [genelHata, setGenelHata] = useState('')
  const nav = useNavigate()
  const [f, setF] = useState({
    labId: labBul(p.get('lab') ?? '') ? p.get('lab')! : '',
    cihaz: (labBul(p.get('lab') ?? '')?.cihazlar.some((c) => c.ad === p.get('cihaz') && c.durum === 'aktif') ? p.get('cihaz')! : ''),
    tarih: '',
    baslangic: '',
    bitis: '',
    kisiSayisi: '1',
    amac: '',
    danisman: '',
    aciklama: '',
    kvkk: false,
  })
  const [dosya, setDosya] = useState<File | null>(null)
  const [hata, setHata] = useState<Record<string, string>>({})
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [basarili, setBasarili] = useState<number | null>(null)

  const lab = labBul(f.labId)
  const arizaliMi = useMemo(
    () => (ad: string, durum: string) => (arizaliCanli ? arizaliCanli.some((x) => x.labId === lab?.id && x.name === ad) : durum === 'arizali'),
    [arizaliCanli, lab],
  )
  const aktifCihazlar = useMemo(() => lab?.cihazlar.filter((c) => !arizaliMi(c.ad, c.durum)) ?? [], [lab, arizaliMi])
  const arizaliCihazlar = useMemo(() => lab?.cihazlar.filter((c) => arizaliMi(c.ad, c.durum)) ?? [], [lab, arizaliMi])

  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setF((o) => ({ ...o, [k]: v, ...(k === 'labId' ? { cihaz: '' } : {}) }))
    setHata((h) => ({ ...h, [k]: '' }))
  }

  const dosyaSec = async (e: ChangeEvent<HTMLInputElement>) => {
    const d = e.target.files?.[0]
    e.target.value = ''
    if (!d) return
    const h = await pdfDogrula(d)
    if (h) {
      setHata((x) => ({ ...x, dosya: h }))
      setDosya(null)
      return
    }
    setHata((x) => ({ ...x, dosya: '' }))
    setDosya(d)
  }

  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    if (gonderiliyor) return // prevent double submit
    setGenelHata('')
    const s = talepSemasi(lab?.kapasite ?? 60).safeParse(f)
    if (!s.success) {
      setHata(hatalariTopla(s.error))
      return
    }
    if (s.data.cihaz && !aktifCihazlar.some((c) => c.ad === s.data.cihaz)) {
      setHata({ cihaz: 'Seçilen cihaz şu anda kullanılamaz' })
      return
    }
    const fd = new FormData()
    fd.append('labId', s.data.labId)
    if (s.data.cihaz) fd.append('deviceName', s.data.cihaz)
    fd.append('date', s.data.tarih)
    fd.append('start', s.data.baslangic)
    fd.append('end', s.data.bitis)
    fd.append('people', String(s.data.kisiSayisi))
    fd.append('purpose', s.data.amac)
    fd.append('advisor', s.data.danisman)
    fd.append('description', s.data.aciklama)
    fd.append('kvkk', 'true')
    if (dosya) fd.append('file', dosya, dosya.name)
    setGonderiliyor(true)
    try {
      const t = await api<TalepTipi>('POST', '/requests', fd)
      setBasarili(t.number)
    } catch (err) {
      const a = err as ApiError
      const ad: Record<string, string> = { deviceName: 'cihaz', date: 'tarih', start: 'baslangic', end: 'bitis', people: 'kisiSayisi', purpose: 'amac', advisor: 'danisman', description: 'aciklama', file: 'dosya' }
      setHata(Object.fromEntries(Object.entries(a.fields).map(([k, v]) => [ad[k] ?? k, v])))
      setGenelHata(a.message)
    } finally {
      setGonderiliyor(false)
    }
  }

  if (basarili)
    return (
      <div className="relative isolate overflow-hidden">
        <Sahne />
        <div className="mx-auto flex min-h-[80dvh] max-w-xl flex-col items-center justify-center gap-5 px-4 py-24 text-center">
          <Muhur acik />
          <h1 className="text-[clamp(40px,6vw,72px)] leading-none">
            Talebiniz <Kaligrafi metin="alındı" className="font-display italic text-accent" />
          </h1>
          <p className="text-mist-700">
            Talep numaranız <span className="font-display text-2xl italic text-ink">#{basarili}</span>. Laboratuvar sorumlusu değerlendirdikten sonra e-posta ile bilgilendirileceksiniz.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Rezerv onClick={() => nav('/panel')}>Taleplerime git</Rezerv>
            <Link to="/laboratuvarlar" className="hayalet">Laboratuvarlar</Link>
          </div>
        </div>
      </div>
    )

  const hataProps = (k: string) => ({ 'aria-invalid': !!hata[k], 'aria-describedby': hata[k] ? `${k}-hata` : undefined })

  // Progress through the form (for the step pills)
  const adimlar = [
    { ad: 'Laboratuvar', tamam: !!f.labId },
    { ad: 'Tarih ve saat', tamam: !!(f.tarih && f.baslangic && f.bitis) },
    { ad: 'Amaç', tamam: !!(f.amac && f.danisman && f.aciklama) },
    { ad: 'Onay', tamam: f.kvkk },
  ]

  return (
    <div className="relative isolate overflow-x-clip">
      <Sahne />

      {/* Header band: the selected lab's photo behind mist */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          {lab ? (
            <LabFoto key={lab.id} src={labKapak(lab.id, lab.kategori, 1600)} alt="" kategori={lab.kategori} className="absolute inset-0" imgClassName="animate-kenburns-hafif" />
          ) : (
            <img src="/video/kampus-poster.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          )}
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(251_253_254/0.96)_0%,rgb(251_253_254/0.82)_40%,rgb(238_246_251/0.3)_75%,rgb(238_246_251/0.15)_100%)]" />
        {/* Stronger wash on narrow screens where text sits over the photo */}
        <div className="absolute inset-0 -z-10 bg-polar-50/75 sm:hidden" />
        <Sis className="-z-10" />
        <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-[clamp(20px,5vw,64px)] pb-14 pt-16">
          <p className="ust-baslik yukselen">Hizmet alımı başvurusu</p>
          <h1 className="text-[clamp(40px,5.6vw,80px)] leading-[1.02] text-ink">
            Laboratuvar kullanım{' '}
            <span className="relative inline-block whitespace-nowrap">
              <Kaligrafi metin="talebi" className="font-display italic text-accent" />
              <Imza className="absolute -bottom-[0.3em] left-[-6%] h-[0.6em] w-[112%]" />
            </span>
          </h1>
          <p className="yukselen d2 max-w-[560px] text-lg leading-relaxed text-mist-700">
            Talebiniz ilgili laboratuvar sorumlusunun onayına sunulur. Zorunlu alanlar doldurulmadan gönderim yapılamaz.
          </p>
          <ol className="yukselen d3 flex flex-wrap gap-2" aria-label="Form adımları">
            {adimlar.map((a, i) => (
              <li key={a.ad} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${a.tamam ? 'bg-ink text-polar-50' : 'cam text-mist-700'}`}>
                <span className={`grid size-5 place-items-center rounded-full text-[11px] ${a.tamam ? 'bg-racing-400 text-ink' : 'bg-glacier-900/10'}`}>{a.tamam ? '✓' : i + 1}</span>
                {a.ad}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <form onSubmit={gonder} noValidate className="mx-auto grid max-w-[1240px] gap-8 px-[clamp(20px,5vw,64px)] pb-28 pt-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Kutu no="01" baslik="Laboratuvar ve cihaz">
            <Alan id="labId" etiket="Laboratuvar *" hata={hata.labId}>
              <select id="labId" className={input} value={f.labId} onChange={set('labId')} {...hataProps('labId')}>
                <option value="">Seçiniz…</option>
                {LABORATUVARLAR.map((l) => <option key={l.id} value={l.id}>{l.ad}</option>)}
              </select>
            </Alan>
            <Alan id="cihaz" etiket="Cihaz (isteğe bağlı)" hata={hata.cihaz} ipucu="Yalnızca kullanılabilir durumdaki cihazlar listelenir.">
              <select id="cihaz" className={input} value={f.cihaz} onChange={set('cihaz')} disabled={!lab} {...hataProps('cihaz')}>
                <option value="">Genel laboratuvar kullanımı</option>
                {aktifCihazlar.map((c) => <option key={c.ad} value={c.ad}>{c.ad}</option>)}
              </select>
            </Alan>
            {arizaliCihazlar.length > 0 && (
              <div className="flex gap-2 rounded-2xl bg-racing-50 p-3 text-xs text-racing-800 ring-1 ring-racing-200">
                <AlertTriangle className="size-4 shrink-0" aria-hidden />
                <p><strong>Arızalı olduğu için seçilemeyen cihazlar:</strong> {arizaliCihazlar.map((c) => c.ad).join(', ')}</p>
              </div>
            )}
          </Kutu>

          <Kutu no="02" baslik="Tarih ve saat">
            <div className="grid gap-5 sm:grid-cols-3">
              <Alan id="tarih" etiket="Tarih *" hata={hata.tarih}>
                <input id="tarih" type="date" className={input} value={f.tarih} onChange={set('tarih')} {...hataProps('tarih')} />
              </Alan>
              <Alan id="baslangic" etiket="Başlangıç *" hata={hata.baslangic}>
                <select id="baslangic" className={input} value={f.baslangic} onChange={set('baslangic')} {...hataProps('baslangic')}>
                  <option value="">--:--</option>
                  {SAATLER.slice(0, -1).map((s) => <option key={s}>{s}</option>)}
                </select>
              </Alan>
              <Alan id="bitis" etiket="Bitiş *" hata={hata.bitis}>
                <select id="bitis" className={input} value={f.bitis} onChange={set('bitis')} {...hataProps('bitis')}>
                  <option value="">--:--</option>
                  {SAATLER.slice(1).map((s) => <option key={s}>{s}</option>)}
                </select>
              </Alan>
            </div>
            <Alan id="kisiSayisi" etiket="Kişi sayısı *" hata={hata.kisiSayisi} ipucu={lab?.kapasite ? `Bu laboratuvarın kapasitesi ${lab.kapasite} kişidir.` : undefined}>
              <input id="kisiSayisi" type="number" min={1} max={lab?.kapasite ?? 60} className={`${input} sm:w-40`} value={f.kisiSayisi} onChange={set('kisiSayisi')} {...hataProps('kisiSayisi')} />
            </Alan>
          </Kutu>

          <Kutu no="03" baslik="Kullanım amacı">
            <div className="grid gap-5 sm:grid-cols-2">
              <Alan id="amac" etiket="Amaç *" hata={hata.amac}>
                <select id="amac" className={input} value={f.amac} onChange={set('amac')} {...hataProps('amac')}>
                  <option value="">Seçiniz…</option>
                  {AMACLAR.map((a) => <option key={a}>{a}</option>)}
                </select>
              </Alan>
              <Alan id="danisman" etiket="Danışman / ders sorumlusu *" hata={hata.danisman}>
                <input id="danisman" className={input} maxLength={80} value={f.danisman} onChange={set('danisman')} placeholder="Unvan Ad Soyad" {...hataProps('danisman')} />
              </Alan>
            </div>
            <Alan id="aciklama" etiket="Açıklama *" hata={hata.aciklama} ipucu={`${f.aciklama.length}/1000`}>
              <textarea id="aciklama" rows={4} maxLength={1000} className={input} value={f.aciklama} onChange={set('aciklama')} placeholder="Yapılacak çalışmayı kısaca açıklayınız…" {...hataProps('aciklama')} />
            </Alan>
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-mist-700">Ek belge (isteğe bağlı)</p>
              {dosya ? (
                <div className="flex items-center justify-between rounded-2xl bg-polar-50/80 px-4 py-3 text-sm ring-1 ring-glacier-900/10">
                  <span className="flex items-center gap-2 truncate"><FileText className="size-4 text-accent" aria-hidden />{dosya.name}</span>
                  <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-mist-100" onClick={() => setDosya(null)} aria-label="Dosyayı kaldır"><X className="size-4" /></button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-racing-300 bg-polar-50/50 px-4 py-7 text-center text-sm text-mist-700 transition hover:border-accent hover:bg-racing-50/60">
                  <Upload className="size-5 text-accent" aria-hidden />
                  <span><span className="font-semibold text-accent">Dosya seçin</span> — proje özeti, danışman onayı vb.</span>
                  <span className="text-xs text-mist-500">Yalnızca PDF · en fazla 5 MB</span>
                  <input type="file" accept="application/pdf,.pdf" className="sr-only" onChange={dosyaSec} />
                </label>
              )}
              {hata.dosya && <p role="alert" className="text-xs font-medium text-rose-600">{hata.dosya}</p>}
            </div>
          </Kutu>

          <Kutu no="04" baslik="Onay ve gönderim">
            <HataKutusu mesaj={genelHata} />
            <label className="flex items-start gap-3 text-sm text-mist-700">
              <input type="checkbox" className="mt-0.5 size-4 accent-racing-500" checked={f.kvkk} onChange={set('kvkk')} aria-invalid={!!hata.kvkk} />
              <span>
                Laboratuvar kullanım kurallarına uyacağımı ve kişisel verilerimin <Link to="/kvkk" className="font-semibold text-accent underline" target="_blank">KVKK Aydınlatma Metni</Link> kapsamında işlenmesini kabul ediyorum. *
              </span>
            </label>
            {hata.kvkk && <p role="alert" className="text-xs font-medium text-rose-600">{hata.kvkk}</p>}
            <Rezerv type="submit" disabled={gonderiliyor} buyuk>{gonderiliyor ? 'Gönderiliyor…' : 'Talebi gönder'}</Rezerv>
          </Kutu>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {lab ? (
            <div className="cam overflow-hidden rounded-[28px]">
              <div className="relative h-36">
                <LabFoto key={lab.id} src={labKapak(lab.id, lab.kategori, 640)} alt="" kategori={lab.kategori} className="absolute inset-0" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                <span className="absolute bottom-3 left-4 right-4 font-display text-xl leading-tight text-polar-50">{lab.ad}</span>
              </div>
              <div className="space-y-2 p-5 text-sm">
                <p className="text-mist-700">{aktifCihazlar.length} kullanılabilir cihaz{lab.kapasite ? ` · ${lab.kapasite} kişilik` : ''}</p>
                {f.cihaz && <p className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-polar-50">Seçilen cihaz: {f.cihaz}</p>}
                <Link to={`/laboratuvarlar/${lab.id}`} className="inline-block text-xs font-semibold text-accent hover:underline">Laboratuvar sayfası →</Link>
              </div>
            </div>
          ) : (
            <div className="cam rounded-[28px] p-5 text-sm text-mist-700">Bir laboratuvar seçtiğinizde fotoğrafı ve cihaz bilgisi burada görünür.</div>
          )}
          <div className="cam rounded-[28px] p-5 text-sm">
            <h2 className="flex items-center gap-2 font-display text-xl"><Info className="size-4 text-accent" aria-hidden /> Kurallar</h2>
            <ul className="mt-3 space-y-2 text-mist-700">
              <li>· Talepler en erken ertesi gün için yapılabilir.</li>
              <li>· Hafta içi 08:30 – 17:00 arası.</li>
              <li>· Tek talepte en fazla 4 saat.</li>
              <li>· Kişi sayısı laboratuvar kapasitesini aşamaz.</li>
              <li>· Arızalı cihazlar için talep oluşturulamaz.</li>
            </ul>
          </div>
        </aside>
      </form>
    </div>
  )
}

/** Soft fixed background shared with the lab pages */
function Sahne() {
  return (
    <>
      <div className="fixed inset-0 -z-20 overflow-hidden bg-[linear-gradient(160deg,#FBFDFE_0%,#EEF6FB_45%,#F3EADF_100%)]" aria-hidden>
        <Sis opacity={0.85} />
      </div>
      <Kum />
    </>
  )
}

/** One glass step of the form, numbered in italic */
function Kutu({ no, baslik, children }: { no: string; baslik: string; children: ReactNode }) {
  return (
    <fieldset className="cam space-y-5 rounded-[28px] p-6 sm:p-8" style={{ '--x': 0 } as CSSProperties}>
      <legend className="sr-only">{baslik}</legend>
      <div className="flex items-baseline gap-3" aria-hidden>
        <span className="font-display text-2xl italic text-accent">{no}</span>
        <span className="font-display text-2xl text-ink">{baslik}</span>
      </div>
      {children}
    </fieldset>
  )
}
