import { z } from 'zod'

/** Kontrol karakterlerini temizler ve boşlukları kırpar (girdi temizleme). */
export const temizle = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()

/** Students register only with @ogrenci.bartin.edu.tr (the server enforces the same rule). */
/** Bartın student e-mail = <student number>@ogrenci.bartin.edu.tr */
export const OGRENCI_EPOSTA = /^\d{8,12}@ogrenci\.bartin\.edu\.tr$/

export const epostaSemasi = z
  .string()
  .transform((s) => temizle(s).toLowerCase())
  .pipe(z.string().max(120, 'E-posta çok uzun').regex(OGRENCI_EPOSTA, 'Öğrenci e-postası öğrencinumarası@ogrenci.bartin.edu.tr biçiminde olmalıdır'))

/** Login accepts student and staff addresses */
export const girisEpostaSemasi = z
  .string()
  .transform((s) => temizle(s).toLowerCase())
  .pipe(z.string().regex(/^[^@\s]+@(ogrenci\.)?bartin\.edu\.tr$/, 'Bartın Üniversitesi e-posta adresinizi giriniz'))

export interface SifreKurali {
  etiket: string
  test: (s: string) => boolean
}

export const SIFRE_KURALLARI: SifreKurali[] = [
  { etiket: 'En az 12 karakter', test: (s) => s.length >= 12 },
  { etiket: 'Büyük harf (A-Z)', test: (s) => /[A-ZÇĞİÖŞÜ]/.test(s) },
  { etiket: 'Küçük harf (a-z)', test: (s) => /[a-zçğıöşü]/.test(s) },
  { etiket: 'Rakam (0-9)', test: (s) => /\d/.test(s) },
  { etiket: 'Özel karakter (!@#…)', test: (s) => /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(s) },
]

export const sifreGucu = (s: string) => SIFRE_KURALLARI.filter((k) => k.test(s)).length

const YAYGIN = ['password', 'parola', 'sifre', 'şifre', '123456', 'qwerty', 'bartin', 'barulab', 'ogrenci']

export const sifreSemasi = z
  .string()
  .max(128, 'Şifre en fazla 128 karakter olabilir')
  .refine((s) => SIFRE_KURALLARI.every((k) => k.test(s)), 'Şifre tüm güvenlik kurallarını sağlamalıdır')
  .refine((s) => !YAYGIN.some((w) => s.toLocaleLowerCase('tr-TR').includes(w)), 'Şifre tahmin edilmesi kolay kelimeler (parola, bartin, 123456…) içeremez')

export const kayitSemasi = z
  .object({
    adSoyad: z.string().transform(temizle).pipe(
      z.string().min(3, 'Ad soyad en az 3 karakter olmalıdır').max(80).regex(/^[A-Za-zÇĞİÖŞÜçğıöşü' .-]+$/, 'Ad soyad yalnızca harf içerebilir'),
    ),
    eposta: epostaSemasi,
    bolum: z.string().min(1, 'Bölüm seçiniz'),
    sifre: sifreSemasi,
    sifreTekrar: z.string(),
    kvkk: z.literal(true, { error: 'KVKK Aydınlatma Metni onaylanmalıdır' }),
  })
  .refine((d) => d.sifre === d.sifreTekrar, { path: ['sifreTekrar'], message: 'Şifreler eşleşmiyor' })
  .refine((d) => !d.sifre.includes(d.eposta.split('@')[0]), {
    path: ['sifre'],
    message: 'Şifre öğrenci numaranızı içermemelidir',
  })

export const girisSemasi = z.object({
  eposta: girisEpostaSemasi,
  sifre: z.string().min(1, 'Şifre giriniz').max(128),
})

export const AMACLAR = ['Ders uygulaması', 'Bitirme projesi', 'TEKNOFEST / TÜBİTAK projesi', 'Araştırma çalışması'] as const

const yarin = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 1)
  return d
}

const dk = (saat: string) => {
  const [h, m] = saat.split(':').map(Number)
  return h * 60 + m
}

export const talepSemasi = (kapasite = 60) =>
  z
    .object({
      labId: z.string().min(1, 'Laboratuvar seçiniz'),
      cihaz: z.string().max(120).optional(),
      tarih: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarih seçiniz')
        .refine((s) => new Date(s + 'T00:00:00') >= yarin(), 'En erken yarın için talep oluşturulabilir')
        .refine((s) => {
          const g = new Date(s + 'T00:00:00').getDay()
          return g !== 0 && g !== 6
        }, 'Hafta sonu için talep oluşturulamaz')
        .refine((s) => (new Date(s + 'T00:00:00').getTime() - Date.now()) / 864e5 <= 60, 'En fazla 60 gün sonrası seçilebilir'),
      baslangic: z.string().regex(/^\d{2}:\d{2}$/, 'Başlangıç saati seçiniz'),
      bitis: z.string().regex(/^\d{2}:\d{2}$/, 'Bitiş saati seçiniz'),
      kisiSayisi: z.coerce.number().int('Tam sayı giriniz').min(1, 'En az 1 kişi').max(kapasite, `En fazla ${kapasite} kişi`),
      amac: z.enum(AMACLAR, { error: 'Kullanım amacı seçiniz' }),
      danisman: z.string().transform(temizle).pipe(z.string().min(3, 'Danışman/sorumlu öğretim elemanını yazınız').max(80)),
      aciklama: z.string().transform(temizle).pipe(z.string().min(20, 'Açıklama en az 20 karakter olmalıdır').max(1000, 'En fazla 1000 karakter')),
      kvkk: z.literal(true, { error: 'Onay gereklidir' }),
    })
    .refine((d) => dk(d.baslangic) >= dk('08:30') && dk(d.bitis) <= dk('17:00'), {
      path: ['bitis'],
      message: 'Kullanım 08:30 – 17:00 arasında olmalıdır',
    })
    .refine((d) => dk(d.bitis) > dk(d.baslangic), { path: ['bitis'], message: 'Bitiş saati başlangıçtan sonra olmalıdır' })
    .refine((d) => dk(d.bitis) - dk(d.baslangic) <= 240, { path: ['bitis'], message: 'Tek talepte en fazla 4 saat seçilebilir' })

export type TalepGirdi = z.infer<ReturnType<typeof talepSemasi>>

/** Dosya doğrulama: uzantı + MIME + boyut + "sihirli bayt" (%PDF) kontrolü. */
export const MAKS_DOSYA = 5 * 1024 * 1024
export async function pdfDogrula(dosya: File): Promise<string | null> {
  if (!/\.pdf$/i.test(dosya.name)) return 'Yalnızca .pdf uzantılı dosya yüklenebilir'
  if (dosya.type && dosya.type !== 'application/pdf') return 'Dosya türü PDF değil'
  if (dosya.size > MAKS_DOSYA) return 'Dosya boyutu en fazla 5 MB olabilir'
  if (dosya.size < 5) return 'Dosya boş görünüyor'
  const bas = new Uint8Array(await dosya.slice(0, 5).arrayBuffer())
  const imza = String.fromCharCode(...bas)
  if (imza !== '%PDF-') return 'Dosya içeriği geçerli bir PDF değil (imza kontrolü başarısız)'
  return null
}

export const hatalariTopla = (e: z.ZodError) => {
  const out: Record<string, string> = {}
  for (const i of e.issues) {
    const k = String(i.path[0] ?? '_')
    if (!out[k]) out[k] = i.message
  }
  return out
}
