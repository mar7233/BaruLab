import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, Camera, Users, Wrench } from '../components/ikon'
import { bolumAdi, toplamCihaz, type Laboratuvar } from '../data/labs'
import { labGorselleri } from '../data/gorseller'
import { LabFoto } from './Gorsel'
import { labKapak } from '../data/medya'
import { KATEGORI_IKON, Rozet } from './ui'

export default function LabKart({ lab, sira = 0 }: { lab: Laboratuvar; sira?: number }) {
  const Ikon = KATEGORI_IKON[lab.kategori]
  const arizali = lab.cihazlar.filter((c) => c.durum === 'arizali').length
  const fotoSayisi = labGorselleri(lab.id).length

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: Math.min(sira, 6) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <Link
        to={`/laboratuvarlar/${lab.id}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgb(20_33_26/0.06),0_8px_24px_-12px_rgb(20_33_26/0.18)] ring-1 ring-mist-200 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-16px_rgb(20_33_26/0.35)] hover:ring-racing-200"
      >
        {/* Görsel + gölgeli örtü */}
        <div className="relative h-44 overflow-hidden">
          <LabFoto src={labKapak(lab.id, lab.kategori)} alt="" kategori={lab.kategori} className="absolute inset-0" imgClassName="transition-transform duration-700 ease-out group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-glacier-950/70 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
              <Ikon className="size-3.5" aria-hidden /> {lab.kategori}
            </span>
          </div>
          {fotoSayisi > 0 && (
            <span className="glass absolute right-4 top-4 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium text-white" title="Laboratuvar sayfasında gerçek fotoğraflar">
              <Camera className="size-3" aria-hidden /> {fotoSayisi} fotoğraf
            </span>
          )}
          <h3 className="absolute inset-x-4 bottom-3 text-lg font-bold leading-tight tracking-tight text-white drop-shadow">{lab.ad}</h3>
        </div>

        <div className="flex flex-1 flex-col p-5 pt-4">
          <p className="line-clamp-2 text-sm text-mist-600">{lab.aciklama}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {lab.bolumler.map((b) => (
              <Rozet key={b} className="bg-glacier-50 text-glacier-800 ring-glacier-100">
                {bolumAdi(b).replace(' Mühendisliği', ' Müh.')}
              </Rozet>
            ))}
          </div>
          <div className="mt-auto flex items-center gap-4 border-t border-mist-100 pt-4 text-xs text-mist-500">
            <span className="flex items-center gap-1.5">
              <Wrench className="size-3.5" aria-hidden /> {toplamCihaz(lab)} cihaz
            </span>
            {lab.kapasite && (
              <span className="flex items-center gap-1.5">
                <Users className="size-3.5" aria-hidden /> {lab.kapasite} kişi
              </span>
            )}
            {arizali > 0 && <span className="font-medium text-rose-600">{arizali} arızalı</span>}
            <span className="ml-auto grid size-8 place-items-center rounded-full bg-polar-100 text-glacier-800 transition duration-300 group-hover:rotate-45 group-hover:bg-racing-500 group-hover:text-white">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
