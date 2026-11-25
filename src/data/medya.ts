/**
 * Stock media used ONLY for decoration (hero video and page backgrounds).
 * These are NOT Bartın University labs — real university photos are shown
 * only inside each lab's page (see gorseller.ts).
 *
 *  - Videos: Pexels License (free to use, no attribution required).
 *  - Photos: Unsplash License (free to use, no attribution required).
 *
 * Each item lists a local file first (/media/...) and the online file second.
 * Run `npm run media:download` once to save them into public/media, so the
 * demo also works offline. If a local file is missing, the online one is used.
 */

import { YEREL_MEDYA } from './yerelMedya'

export interface Video {
  baslik: string
  alt: string
  yerel: string
  uzak: string
  poster: string
  kaynak: string
}

const PV = (id: string, file: string) => `https://videos.pexels.com/video-files/${id}/${file}`
const PP = (id: string, slug: string) => `https://images.pexels.com/videos/${id}/${slug}.jpeg?auto=compress&cs=tinysrgb&w=1920`

/**
 * Hero video playlist (full screen, NO text on top): bright, tidy chemistry
 * labs alternating with modern computer labs. 1280×720 files are used so the
 * page starts quickly. All clips: Pexels License.
 */
export const VIDEOLAR: Video[] = [
  {
    baslik: 'Kimya laboratuvarı',
    alt: 'Raflarda düzenli kimyasal şişeleri',
    yerel: '/media/video-kimya-raf.mp4',
    uzak: PV('10598760', '10598760-hd_1280_720_30fps.mp4'),
    poster: PP('10598760', 'pexels-photo-10598760'),
    kaynak: 'https://www.pexels.com/video/10598760/',
  },
  {
    baslik: 'Bilgisayar laboratuvarı',
    alt: 'Modern üniversite bilgisayar laboratuvarı',
    yerel: '/media/video-bilgisayar.mp4',
    uzak: PV('39080385', '16629787_1280_720_25fps.mp4'),
    poster: PP('39080385', 'auckland-collaboration-computer-computer-room-39080385'),
    kaynak: 'https://www.pexels.com/video/39080385/',
  },
  {
    baslik: 'Deney tüpleri',
    alt: 'Renkli çözeltilerle deney tüpleri',
    yerel: '/media/video-kimya-tup.mp4',
    uzak: PV('5428308', '5428308-hd_1280_720_25fps.mp4'),
    poster: PP('5428308', 'pexels-photo-5428308'),
    kaynak: 'https://www.pexels.com/video/5428308/',
  },
  {
    baslik: 'Mühendislik bilgisayar laboratuvarı',
    alt: 'Kodlama ve tasarım çalışması',
    yerel: '/media/video-bilgisayar-2.mp4',
    uzak: PV('31575757', '13456539_1280_720_30fps.mp4'),
    poster: PP('31575757', 'estudiantes-ingenieria-licenciatura-universidad-31575757'),
    kaynak: 'https://www.pexels.com/video/31575757/',
  },
  {
    baslik: 'Laboratuvar tezgâhı',
    alt: 'Düzenli deney düzeneği ve notlar',
    yerel: '/media/video-kimya-tezgah.mp4',
    uzak: PV('8533985', '8533985-hd_1280_720_30fps.mp4'),
    poster: PP('8533985', 'pexels-photo-8533985'),
    kaynak: 'https://www.pexels.com/video/8533985/',
  },
  {
    baslik: 'Bilgisayar laboratuvarında ekip çalışması',
    alt: 'Ekranlar başında öğrenciler',
    yerel: '/media/video-bilgisayar-3.mp4',
    uzak: PV('39080391', '16629774_1280_720_25fps.mp4'),
    poster: PP('39080391', 'auckland-collaboration-computer-computer-room-39080391'),
    kaynak: 'https://www.pexels.com/video/39080391/',
  },
  {
    baslik: 'Kimya deneyi',
    alt: 'Cam balonlarda renkli sıvılar',
    yerel: '/media/video-kimya-balon.mp4',
    uzak: PV('10415566', '10415566-hd_1280_720_60fps.mp4'),
    poster: PP('10415566', 'pexels-photo-10415566'),
    kaynak: 'https://www.pexels.com/video/10415566/',
  },
]

const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1920&q=75`

export interface Foto {
  yerel: string
  uzak: string
  kredi: string
}

/** Clean, bright lab photos for page backgrounds (light overlay, clearly visible) */
export const ARKA_FOTOLAR: Foto[] = [
  { yerel: '/media/bg-lab-workbench.jpg', uzak: U('1602052577122-f73b9710adba'), kredi: 'Trnava University / Unsplash' },
  { yerel: '/media/bg-computer-lab.jpg', uzak: PP('31575751', 'estudiantes-ingenieria-licenciatura-universidad-31575751'), kredi: 'Pexels' },
  { yerel: '/media/bg-microscope.jpg', uzak: U('1614308459036-779d0dfe51ff'), kredi: 'Logan Gutierrez / Unsplash' },
  { yerel: '/media/bg-lab-robot.jpg', uzak: U('1606206873764-fd15e242df52'), kredi: 'Testalize.me / Unsplash' },
  { yerel: '/media/bg-oscilloscope.jpg', uzak: PP('4684800', 'pexels-photo-4684800'), kredi: 'Pexels' },
  { yerel: '/media/bg-engineer.jpg', uzak: U('1581093586267-784d0a92223d'), kredi: 'ThisisEngineering / Unsplash' },
]

/** Is this file already downloaded into public/media? (list written by `npm run media:download`) */
export const yerelVar = (yol: string) => YEREL_MEDYA.includes(yol)

/** Local copy if it was downloaded, otherwise the online file — never a failing request first */
export const kaynaklar = (f: Foto, w = 1920) => (yerelVar(f.yerel) ? [f.yerel, f.uzak] : [boyutla(f.uzak, w)])

/**
 * One representative stock photo per lab category (Unsplash License, verified free).
 * Used on lab CARDS and as a clearly labelled "temsilî görsel" for labs that
 * have no published university photo. Real Bartın photos stay on the lab pages.
 */
export const KATEGORI_FOTO: Record<string, { src: string; kredi: string }> = {
  'Bilişim': { src: U('1569653402334-2e98fbaa80ee'), kredi: 'sunrise University' },
  'Elektrik-Elektronik': { src: U('1640955785023-1854685dae05'), kredi: 'Vishnu Mohanan' },
  'Temel Bilimler': { src: U('1602052577122-f73b9710adba'), kredi: 'Trnava University' },
  'İmalat': { src: U('1579107821380-a2f5df32d67f'), kredi: 'Artem Beliaikin' },
  'Enerji': { src: U('1762381157166-f51ac99ab412'), kredi: 'Bernd Dittrich' },
  'Malzeme': { src: U('1764835711461-117d67799a7d'), kredi: 'xing bowen' },
  'Yapı ve Zemin': { src: U('1685464196332-ed9c9da28d9a'), kredi: 'Mélyna Côté' },
  'Biyoloji': { src: U('1614308459036-779d0dfe51ff'), kredi: 'Logan Gutierrez' },
}

/**
 * A DIFFERENT outside (cover) photo for every lab — used on lab cards, in the
 * homepage showcase and as the lab page hero. Unsplash License, each photo
 * page checked as "Free". These are representative stock photos, NOT the
 * university's own labs; the real Bartın photos are kept inside the
 * "Laboratuvar fotoğrafları" capsule on each lab page.
 */
export const LAB_FOTO: Record<string, Foto> = {
  'bilgisayar': { yerel: '/media/lab-bilgisayar.jpg', uzak: U('1719159381981-1327b22aff9b'), kredi: 'Unsplash' },
  'elektronik': { yerel: '/media/lab-elektronik.jpg', uzak: U('1775457480933-a9ca6953ef69'), kredi: 'Unsplash' },
  'fizik': { yerel: '/media/lab-fizik.jpg', uzak: U('1602052577122-f73b9710adba'), kredi: 'Trnava University / Unsplash' },
  'talasli-imalat': { yerel: '/media/lab-talasli-imalat.jpg', uzak: U('1579107821380-a2f5df32d67f'), kredi: 'Artem Beliaikin / Unsplash' },
  'enerji': { yerel: '/media/lab-enerji.jpg', uzak: U('1762381157166-f51ac99ab412'), kredi: 'Bernd Dittrich / Unsplash' },
  'kaynak-cnc': { yerel: '/media/lab-kaynak-cnc.jpg', uzak: U('1504328345606-18bbc8c9d7d1'), kredi: 'Christopher Burns / Unsplash' },
  'triboloji': { yerel: '/media/lab-triboloji.jpg', uzak: U('1764835711461-117d67799a7d'), kredi: 'xing bowen / Unsplash' },
  'yapi': { yerel: '/media/lab-yapi.jpg', uzak: U('1685464196332-ed9c9da28d9a'), kredi: 'Mélyna Côté / Unsplash' },
  'zemin-ulastirma': { yerel: '/media/lab-zemin-ulastirma.jpg', uzak: U('1503708928676-1cb796a0891e'), kredi: 'Jamar Penny / Unsplash' },
  'isil-islem': { yerel: '/media/lab-isil-islem.jpg', uzak: U('1613970351372-9804e380bd09'), kredi: 'yasin hemmati / Unsplash' },
  'metalografi': { yerel: '/media/lab-metalografi.jpg', uzak: U('1656055448548-e26753307fc7'), kredi: 'Katie Harp / Unsplash' },
  'mikroskop': { yerel: '/media/lab-mikroskop.jpg', uzak: U('1518152006812-edab29b069ac'), kredi: 'Unsplash' },
  'mikrobiyoloji': { yerel: '/media/lab-mikrobiyoloji.jpg', uzak: U('1760861715390-d85bd4eb617e'), kredi: 'Guy Grandjean / Unsplash' },
  'molekuler-egitim': { yerel: '/media/lab-molekuler-egitim.jpg', uzak: U('1614308459036-779d0dfe51ff'), kredi: 'Logan Gutierrez / Unsplash' },
}

/** Same Unsplash photo at a smaller width (much faster for cards and tiles) */
export const boyutla = (url: string, w: number) => url.replace('w=1920', `w=${w}`).replace('q=75', w <= 800 ? 'q=70' : 'q=75')

/**
 * Cover photo candidates for a lab, sized for where it is shown.
 * The downloaded copy (public/media) is used when it exists; otherwise only the
 * right-sized online file is requested.
 */
export const labKapak = (id: string, kategori?: string, w = 800): string[] => {
  const f = LAB_FOTO[id]
  if (f) return yerelVar(f.yerel) ? [f.yerel, boyutla(f.uzak, w)] : [boyutla(f.uzak, w)]
  const k = kategori ? KATEGORI_FOTO[kategori] : undefined
  return k ? [boyutla(k.src, w)] : []
}

/** Large, sharp, bright photos for the labs list header */
export const LISTE_FOTOLAR: string[][] = ['bilgisayar', 'mikroskop', 'elektronik', 'fizik', 'kaynak-cnc', 'mikrobiyoloji'].map((id) => labKapak(id, undefined, 1920))
