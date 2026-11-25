/**
 * Laboratuvar fotoğrafları — Bartın Üniversitesi'nin kamuya açık sayfalarından.
 *
 * - "/labs/..." ile başlayanlar projeye indirilmiş yerel dosyalardır (public/labs).
 *   Kaynak: laboratuvar.bartin.edu.tr envanter sayfaları.
 * - "https://cdn.bartin.edu.tr/..." ile başlayanlar bölüm sayfalarındaki
 *   fotoğraflardır ve doğrudan üniversitenin CDN'inden yüklenir.
 *   İsterseniz bunları da indirip public/labs içine koyabilirsiniz.
 *
 * Fotoğrafı olmayan laboratuvarlar için kategori çizimi (LabSekil) gösterilir.
 */

export interface Gorsel {
  src: string
  alt: string
  kaynak: string
}

const ENVANTER = 'https://laboratuvar.bartin.edu.tr/Arama/LabaratuvarSonucuArama/'
const BM = 'https://cdn.bartin.edu.tr/bilgisayar/bf089be4-6025-4119-b7a2-8ced27ce73cd/'
const BM_SAYFA = 'https://bilgisayar.bartin.edu.tr/arastirmalar/laboratuarlar.html'
const EEM_FIZIK = 'https://cdn.bartin.edu.tr/eee/d5a21414ea8f5799cff25822733169fb/'
const EEM_DEVRE = 'https://cdn.bartin.edu.tr/eee/ff93417d0789873d61db31ffcbef9c8a/'
const MAK = 'https://cdn.bartin.edu.tr/makine/8e86e8a9794d692473220590fef0ae6a/'

export const GORSELLER: Record<string, Gorsel[]> = {
  bilgisayar: [
    { src: BM + 'bilg.lab-2.jpeg', alt: 'Bilgisayar laboratuvarında öğrenci masaları', kaynak: BM_SAYFA },
    { src: BM + 'bilg.lab-1.jpeg', alt: 'Bilgisayar laboratuvarı genel görünüm', kaynak: BM_SAYFA },
    { src: BM + 'lab.jpeg', alt: 'Bilgisayar laboratuvarı', kaynak: BM_SAYFA },
  ],
  fizik: [
    { src: EEM_FIZIK + 'sarkacdeneyseti2adet.jpg', alt: 'Sarkaç deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: EEM_FIZIK + 'biotsavartyasasideneyseti2adet.jpg', alt: 'Biot-Savart yasası deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: EEM_FIZIK + 'kuvvetmasasideneyseti2adet_Nma4Saz.jpg', alt: 'Kuvvet masası deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: EEM_FIZIK + 'manyetikinduksiyonvefaradayyasasideneyseti2adet.jpg', alt: 'Manyetik indüksiyon ve Faraday yasası deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: EEM_FIZIK + 'serbestdusmedeneyseti2adet.jpg', alt: 'Serbest düşme deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: EEM_FIZIK + 'rckapasitorlerdedolmabosalmadeneyseti2adet.jpg', alt: 'RC kondansatör dolma-boşalma deney seti', kaynak: 'https://eee.bartin.edu.tr/Studies/physics-lab.html' },
    { src: BM + 'ca12dc337cd74041ba70fcc28dd24c76.jpg', alt: 'Fizik laboratuvarı', kaynak: BM_SAYFA },
  ],
  elektronik: [
    { src: EEM_DEVRE + 'img20190102wa0071_nt0HY9Q.jpg', alt: 'Devreler ve sistemler laboratuvarı', kaynak: 'https://eee.bartin.edu.tr/Studies/circuits-and-systems-lab.html' },
    { src: EEM_DEVRE + 'img20190102wa0074_7bVJrSm.jpg', alt: 'Deney masaları ve ölçü aletleri', kaynak: 'https://eee.bartin.edu.tr/Studies/circuits-and-systems-lab.html' },
    { src: EEM_DEVRE + 'img20190102wa0077_AQCBsB8.jpg', alt: 'Osiloskop ve güç kaynakları', kaynak: 'https://eee.bartin.edu.tr/Studies/circuits-and-systems-lab.html' },
    { src: BM + '4b99cd8c0f864eb1b6bc8592b268b997.jpg', alt: 'Bilgisayar donanım laboratuvarı', kaynak: BM_SAYFA },
    { src: BM + '5cc09710f99f4d2698ac0c55a45556ee.jpg', alt: 'Bilgisayar donanım laboratuvarı deney setleri', kaynak: BM_SAYFA },
  ],
  'talasli-imalat': [
    { src: '/labs/talasli-imalat-1.webp', alt: 'Torna ve freze tezgâhları', kaynak: ENVANTER + '26' },
    { src: '/labs/talasli-imalat-2.webp', alt: 'Mengeneli çalışma tezgâhları', kaynak: ENVANTER + '26' },
  ],
  'kaynak-cnc': [{ src: '/labs/kaynak-cnc-1.webp', alt: 'Kaynak simülatörü (Weldtrainer)', kaynak: ENVANTER + '70' }],
  'zemin-ulastirma': [{ src: '/labs/zemin-ulastirma-1.webp', alt: 'Zemin mekaniği ve ulaştırma laboratuvarı', kaynak: ENVANTER + '24' }],
  metalografi: [{ src: '/labs/metalografi-1.webp', alt: 'Metalografi cihazları: kesme, parlatma, mikroskop', kaynak: ENVANTER + '28' }],
  'isil-islem': [{ src: '/labs/isil-islem-1.webp', alt: 'Kamara ve tüp fırınları', kaynak: ENVANTER + '29' }],
  mikroskop: [
    { src: '/labs/mikroskop-1.webp', alt: 'Eğitim Laboratuvarı 1 genel görünüm', kaynak: ENVANTER + '65' },
    { src: '/labs/mikroskop-2.webp', alt: 'Eğitim Laboratuvarı 1 çalışma masaları', kaynak: ENVANTER + '65' },
  ],
  mikrobiyoloji: [
    { src: '/labs/mikrobiyoloji-1.webp', alt: 'Mikrobiyoloji laboratuvarı, inkübatör ve çalışma masaları', kaynak: ENVANTER + '66' },
    { src: '/labs/mikrobiyoloji-2.webp', alt: 'Mikrobiyoloji laboratuvarı lavabo ve dolaplar', kaynak: ENVANTER + '66' },
  ],
  'molekuler-egitim': [
    { src: '/labs/molekuler-egitim-1.webp', alt: 'Eğitim Laboratuvarı 3, çeker ocak ve masalar', kaynak: ENVANTER + '67' },
    { src: '/labs/molekuler-egitim-2.webp', alt: 'Eğitim Laboratuvarı 3 genel görünüm', kaynak: ENVANTER + '67' },
  ],
}

/** Makine Mühendisliği bölüm sayfasındaki laboratuvar fotoğrafları (hangi laboratuvara ait olduğu belirtilmemiş). */
export const MAKINE_GALERI: Gorsel[] = [
  'whatsappimage20230711at20.06.062.jpeg',
  'whatsappimage20230711at20.06.063.jpeg',
  'whatsappimage20230711at20.06.072.jpeg',
  'whatsappimage20230711at20.06.08.jpeg',
  '11.png',
  '12.png',
].map((f) => ({ src: MAK + f, alt: 'Makine Mühendisliği laboratuvarlarından', kaynak: 'https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html' }))

export const labGorselleri = (id: string): Gorsel[] => GORSELLER[id] ?? []
