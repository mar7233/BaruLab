import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarPlus, ChevronDown, Clock, Download, FileText, Inbox } from '../components/ikon'
import { ApiError, get, post, type Talep, type TalepDurumu } from '../lib/api'
import { useApp } from '../lib/store'
import { btn, DurumRozeti, HataKutusu, SayfaBaslik, tarihTR, Yukleniyor, zamanTR } from '../components/ui'
import HesapGuvenligi from '../components/HesapGuvenligi'

export default function Panel() {
  const { kullanici } = useApp()
  const [liste, setListe] = useState<Talep[] | null>(null)
  const [hata, setHata] = useState('')
  const [acik, setAcik] = useState<string | null>(null)

  const yukle = useCallback(async () => {
    try {
      const l = await get<Talep[]>('/requests/mine')
      setListe(l)
      setAcik((a) => a ?? l[0]?.id ?? null)
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }, [])
  useEffect(() => void yukle(), [yukle])

  const iptal = async (t: Talep) => {
    if (!confirm(`#${t.number} numaralı talebi iptal etmek istediğinize emin misiniz?`)) return
    try {
      await post(`/requests/${t.id}/cancel`)
      await yukle()
    } catch (e) {
      setHata((e as ApiError).message)
    }
  }

  const say = (d: TalepDurumu) => liste?.filter((t) => t.status === d).length ?? 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <SayfaBaslik
        ust={`Merhaba, ${kullanici!.fullName}`}
        baslik="Taleplerim"
        aciklama="Oluşturduğunuz laboratuvar kullanım taleplerini ve durumlarını buradan takip edebilirsiniz."
        sag={<Link to="/talep" className={btn.accent}><CalendarPlus className="size-4" aria-hidden /> Yeni talep</Link>}
      />

      <div className="mt-6 grid grid-cols-3 gap-3">
        {([['PENDING', 'Değerlendirmede', 'text-amber-600'], ['APPROVED', 'Onaylanan', 'text-emerald-600'], ['REJECTED', 'Reddedilen', 'text-rose-600']] as const).map(([d, a, r], i) => (
          <motion.div key={d} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-200/70">
            <p className="text-xs text-mist-500">{a}</p>
            <p className={`font-display mt-1 text-3xl font-bold tabular-nums ${r}`}>{say(d)}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-4"><HataKutusu mesaj={hata} /></div>
      {!liste && !hata && <Yukleniyor />}

      <div className="mt-4 space-y-3">
        {liste?.length === 0 && (
          <div className="rounded-3xl border border-dashed border-mist-300 bg-white py-16 text-center">
            <Inbox className="mx-auto size-10 text-mist-300" aria-hidden />
            <p className="mt-3 font-semibold">Henüz talebiniz yok</p>
            <Link to="/talep" className={`${btn.primary} mt-4`}>İlk talebinizi oluşturun</Link>
          </div>
        )}
        {liste?.map((t, i) => {
          const a = acik === t.id
          return (
            <motion.article key={t.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-200/70">
              <button className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-left hover:bg-mist-50" onClick={() => setAcik(a ? null : t.id)} aria-expanded={a}>
                <span className="font-mono text-xs text-mist-500">#{t.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{t.labName}</span>
                  <span className="flex items-center gap-1.5 text-xs text-mist-500"><Clock className="size-3" aria-hidden />{tarihTR(t.date)} · {t.start}–{t.end}</span>
                </span>
                <DurumRozeti durum={t.status} />
                <ChevronDown className={`size-4 text-mist-400 transition ${a ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              <AnimatePresence initial={false}>
                {a && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                    <div className="grid gap-6 border-t border-mist-100 bg-mist-50/50 px-5 py-5 md:grid-cols-[1fr_220px]">
                      <dl className="space-y-2 text-sm">
                        {[['Cihaz', t.deviceName ?? 'Genel kullanım'], ['Kişi sayısı', String(t.people)], ['Amaç', t.purpose], ['Danışman', t.advisor], ['Açıklama', t.description], ['Oluşturulma', zamanTR(t.createdAt)]].map(([k, v]) => (
                          <div key={k} className="grid grid-cols-[110px_1fr] gap-2"><dt className="text-mist-500">{k}</dt><dd className="text-mist-800 [overflow-wrap:anywhere]">{v}</dd></div>
                        ))}
                        {t.hasFile && (
                          <div className="grid grid-cols-[110px_1fr] gap-2">
                            <dt className="text-mist-500">Ek</dt>
                            <dd><a href={`/api/requests/${t.id}/file`} className="inline-flex items-center gap-1 font-medium text-accent hover:underline"><FileText className="size-3.5" aria-hidden />{t.fileName ?? 'belge.pdf'} <Download className="size-3.5" aria-hidden /></a></dd>
                          </div>
                        )}
                        {t.decisionNote && <div className="mt-3 rounded-xl bg-racing-50 p-3 text-racing-900"><strong>Sorumlu notu:</strong> {t.decisionNote}</div>}
                      </dl>
                      <div className="text-sm">
                        {t.decidedAt && <p className="text-xs text-mist-500">Karar tarihi: {zamanTR(t.decidedAt)}</p>}
                        {t.status === 'PENDING' && (
                          <button className="mt-2 rounded-xl px-3 py-2 font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50" onClick={() => iptal(t)}>
                            Talebi iptal et
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.article>
          )
        })}
      </div>
      <div className="mt-10"><HesapGuvenligi /></div>
    </div>
  )
}
