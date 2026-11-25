import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SearchX } from '../components/ikon'
import { BOLUMLER, FAKULTELER, LABORATUVARLAR, type Fakulte } from '../data/labs'
import LabKart from '../components/LabKart'
import { input } from '../components/ui'
import { ArkaPlanSlayt } from '../components/Gorsel'
import { LISTE_FOTOLAR } from '../data/medya'

const normal = (s: string) => s.toLocaleLowerCase('tr-TR')

export default function Laboratuvarlar() {
  const [p, setP] = useSearchParams()
  const q = (p.get('q') ?? '').slice(0, 60)
  const fakulte = (p.get('fakulte') ?? '') as Fakulte | ''
  const bolum = p.get('bolum') ?? ''

  const guncelle = (k: string, v: string) => {
    const y = new URLSearchParams(p)
    if (v) y.set(k, v)
    else y.delete(k)
    if (k === 'fakulte') y.delete('bolum')
    setP(y, { replace: true })
  }

  const sonuc = useMemo(() => {
    const n = normal(q)
    return LABORATUVARLAR.filter(
      (l) =>
        (!fakulte || l.fakulte === fakulte) &&
        (!bolum || l.bolumler.includes(bolum)) &&
        (!n || normal(l.ad).includes(n) || normal(l.aciklama).includes(n) || l.cihazlar.some((c) => normal(c.ad).includes(n))),
    )
  }, [q, fakulte, bolum])

  const bolumSecenek = BOLUMLER.filter((b) => !fakulte || b.fakulte === fakulte)

  return (
    <div>
      {/* Big, sharp background photos with only a light shade at the bottom */}
      <div className="relative isolate flex min-h-[min(68vh,40rem)] items-end overflow-hidden text-white">
        <ArkaPlanSlayt
          fotolar={LISTE_FOTOLAR}
          sure={6000}
          hareket="animate-kenburns-hafif"
          ortu="bg-gradient-to-t from-glacier-950/75 via-glacier-950/15 to-transparent"
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-28 pt-40 sm:px-6">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-white">
            <span className="h-px w-6 bg-racing-500" aria-hidden /> Bartın Üniversitesi · Kutlubey Yerleşkesi
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight drop-shadow-[0_2px_14px_rgb(0_0_0/0.35)] sm:text-5xl">Laboratuvarlar</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/90 sm:text-base">
            Ortak kullanılan laboratuvarlar tek kayıt olarak listelenir ve kullanan tüm bölümlerle ilişkilendirilir.
          </p>
        </div>
      </div>

      <div className="relative mx-auto -mt-12 max-w-7xl px-4 pb-16 sm:px-6">
      <div className="grid gap-3 rounded-3xl bg-white/95 p-4 shadow-xl shadow-glacier-950/10 ring-1 ring-mist-200/70 backdrop-blur md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="relative">
          <label htmlFor="q" className="sr-only">Ara</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist-400" aria-hidden />
          <input id="q" className={`${input} pl-9`} placeholder="Laboratuvar, açıklama veya cihaz…" value={q} maxLength={60} onChange={(e) => guncelle('q', e.target.value)} />
        </div>
        <div>
          <label htmlFor="fakulte" className="sr-only">Fakülte</label>
          <select id="fakulte" className={input} value={fakulte} onChange={(e) => guncelle('fakulte', e.target.value)}>
            <option value="">Tüm fakülteler</option>
            {Object.entries(FAKULTELER).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="bolum" className="sr-only">Bölüm</label>
          <select id="bolum" className={input} value={bolum} onChange={(e) => guncelle('bolum', e.target.value)}>
            <option value="">Tüm bölümler</option>
            {bolumSecenek.map((b) => (
              <option key={b.kod} value={b.kod}>{b.ad}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-6 text-sm text-mist-500" aria-live="polite">
        <span className="font-semibold text-ink">{sonuc.length}</span> laboratuvar listeleniyor
      </p>

      {(['MMTF', 'FEN'] as Fakulte[]).map((f) => {
        const liste = sonuc.filter((l) => l.fakulte === f)
        if (!liste.length) return null
        return (
          <section key={f} className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-mist-500">{FAKULTELER[f]}</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {liste.map((l, i) => <LabKart key={l.id} lab={l} sira={i} />)}
            </div>
          </section>
        )
      })}

      {!sonuc.length && (
        <div className="mt-10 rounded-2xl border border-dashed border-mist-300 bg-white py-16 text-center">
          <SearchX className="mx-auto size-10 text-mist-300" aria-hidden />
          <p className="mt-3 font-semibold">Sonuç bulunamadı</p>
          <p className="text-sm text-mist-500">Farklı bir anahtar kelime veya filtre deneyin.</p>
        </div>
      )}
      </div>
    </div>
  )
}
