/**
 * Server-side validation rules. The frontend shows the same rules for
 * convenience, but only these checks are trusted.
 */
import { z } from 'zod'
import { BOLUMLER } from '../../../src/data/labs.js'

/** Remove control characters and trim (input sanitising) */
export const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
const text = (min: number, max: number, msg: string) => z.string().transform(clean).pipe(z.string().min(min, msg).max(max, `En fazla ${max} karakter`))

/** Students may self-register only with @ogrenci.bartin.edu.tr */
/** Bartın student e-mail = <student number>@ogrenci.bartin.edu.tr (e.g. 23010101005@ogrenci.bartin.edu.tr) */
export const STUDENT_EMAIL = /^(\d{8,12})@ogrenci\.bartin\.edu\.tr$/
/** Staff accounts (created by an admin) use @bartin.edu.tr */
export const STAFF_EMAIL = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?@bartin\.edu\.tr$/

const email = z.string().transform((s) => clean(s).toLowerCase()).pipe(z.string().max(120))
export const studentEmail = email.pipe(z.string().regex(STUDENT_EMAIL, 'Öğrenci e-postası öğrencinumarası@ogrenci.bartin.edu.tr biçiminde olmalıdır'))
export const staffEmail = email.pipe(z.string().regex(STAFF_EMAIL, 'Personel e-postası @bartin.edu.tr ile bitmelidir'))
export const anyEmail = email.pipe(z.string().min(3, 'E-posta giriniz'))

export const PASSWORD_RULES: [RegExp | ((s: string) => boolean), string][] = [
  [(s) => s.length >= 12, 'en az 12 karakter'],
  [/[A-ZÇĞİÖŞÜ]/, 'büyük harf'],
  [/[a-zçğıöşü]/, 'küçük harf'],
  [/\d/, 'rakam'],
  [/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/, 'özel karakter'],
]
const COMMON = ['password', 'parola', 'sifre', 'şifre', '123456', 'qwerty', 'bartin', 'barulab', 'ogrenci']

export const password = z
  .string()
  .max(128, 'Şifre en fazla 128 karakter olabilir')
  .superRefine((s, ctx) => {
    const missing = PASSWORD_RULES.filter(([r]) => !(typeof r === 'function' ? r(s) : r.test(s))).map(([, m]) => m)
    if (missing.length) ctx.addIssue({ code: 'custom', message: `Şifre şunları içermeli: ${missing.join(', ')}` })
    else if (COMMON.some((w) => s.toLocaleLowerCase('tr-TR').includes(w))) ctx.addIssue({ code: 'custom', message: 'Şifre tahmin edilmesi kolay kelimeler içeremez' })
  })

const DEPARTMENTS = BOLUMLER.map((b) => b.kod) as [string, ...string[]]

export const registerSchema = z
  .object({
    fullName: text(3, 80, 'Ad soyad en az 3 karakter olmalıdır').pipe(z.string().regex(/^[A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû' .-]+$/, 'Ad soyad yalnızca harf içerebilir')),
    email: studentEmail,
    department: z.enum(DEPARTMENTS, { error: 'Bölüm seçiniz' }),
    password,
    kvkk: z.literal(true, { error: 'KVKK Aydınlatma Metni onaylanmalıdır' }),
  })
  .refine((d) => !d.password.includes(d.email.split('@')[0]), { path: ['password'], message: 'Şifre öğrenci numaranızı içermemelidir' })
  // The student number is taken from the e-mail address, so it can never disagree with it
  .transform((d) => ({ ...d, studentNo: d.email.split('@')[0] }))

export const loginSchema = z.object({ email: anyEmail, password: z.string().min(1, 'Şifre giriniz').max(128) })

export const PURPOSES = ['Ders uygulaması', 'Bitirme projesi', 'TEKNOFEST / TÜBİTAK projesi', 'Araştırma çalışması'] as const

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Saat seçiniz').transform((s) => {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
})

/** Today's date in Türkiye (YYYY-MM-DD), independent of the server's time zone */
export const todayTR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date())
const dayDiff = (a: string, b: string) => (Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5

export const requestSchema = z
  .object({
    labId: z.string().regex(/^[a-z0-9-]{2,40}$/, 'Laboratuvar seçiniz'),
    deviceName: z.string().transform(clean).pipe(z.string().max(120)).optional().transform((s) => s || undefined),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tarih seçiniz')
      .refine((s) => !Number.isNaN(Date.parse(s + 'T00:00:00Z')), 'Geçersiz tarih')
      .refine((s) => dayDiff(s, todayTR()) >= 1, 'En erken yarın için talep oluşturulabilir')
      .refine((s) => dayDiff(s, todayTR()) <= 60, 'En fazla 60 gün sonrası seçilebilir')
      .refine((s) => ![0, 6].includes(new Date(s + 'T12:00:00Z').getUTCDay()), 'Hafta sonu için talep oluşturulamaz'),
    start: hhmm,
    end: hhmm,
    people: z.coerce.number().int('Tam sayı giriniz').min(1, 'En az 1 kişi').max(200),
    purpose: z.enum(PURPOSES, { error: 'Kullanım amacı seçiniz' }),
    advisor: text(3, 80, 'Danışman/sorumlu öğretim elemanını yazınız'),
    description: text(20, 1000, 'Açıklama en az 20 karakter olmalıdır'),
    kvkk: z.union([z.literal('true'), z.literal(true)], { error: 'Onay gereklidir' }),
  })
  .refine((d) => d.start >= 8 * 60 + 30 && d.end <= 17 * 60, { path: ['end'], message: 'Kullanım 08:30 – 17:00 arasında olmalıdır' })
  .refine((d) => d.end > d.start, { path: ['end'], message: 'Bitiş saati başlangıçtan sonra olmalıdır' })
  .refine((d) => d.end - d.start <= 240, { path: ['end'], message: 'Tek talepte en fazla 4 saat seçilebilir' })

export const uuidParam = z.uuid()
