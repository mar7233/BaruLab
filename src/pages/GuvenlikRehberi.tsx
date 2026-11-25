import { Link } from 'react-router-dom'
import { SayfaBaslik } from '../components/ui'

/**
 * Security awareness page ("Eğitim / farkındalık" — Siber Güvenliğe Giriş, Hafta 2).
 * Technology alone is not enough (Schneier): users must recognise phishing,
 * social engineering and keyloggers themselves.
 */
const KONULAR: { b: string; maddeler: string[] }[] = [
  {
    b: 'Oltalama (phishing) ve sosyal mühendislik',
    maddeler: [
      'BaruLab sizden e-posta, telefon, WhatsApp veya SMS ile asla şifre ya da 6 haneli doğrulama kodu istemez.',
      '"Hesabınız kapatılacak", "hemen onaylayın" gibi acele ettiren mesajlar en yaygın oltalama yöntemidir.',
      'Bağlantıya tıklamadan önce adresin üzerine gelip gerçek adresi kontrol edin; şifrenizi yalnızca adres çubuğunda bu sitenin adresini ve kilit simgesini gördüğünüzde girin.',
      'Laboratuvar sorumlusu veya yönetici olduğunu söyleyen biri şifrenizi isterse vermeyin; gerçek personel buna ihtiyaç duymaz.',
    ],
  },
  {
    b: 'Klavye dinleme (keylogger) ve ortak bilgisayarlar',
    maddeler: [
      'Laboratuvar ve kütüphane gibi ortak bilgisayarlarda tuşlarınızı kaydeden yazılım ya da USB cihaz bulunabilir.',
      'Ortak bilgisayarda giriş yaptıysanız işiniz bitince mutlaka "Çıkış" yapın; tarayıcıya şifre kaydettirmeyin.',
      'Şifreniz çalınsa bile personel hesaplarındaki iki adımlı doğrulama, telefonunuz olmadan girişi engeller.',
      'Yeni bir cihazdan giriş yapıldığında size e-posta gönderilir. Siz değilseniz hemen şifrenizi değiştirin.',
    ],
  },
  {
    b: 'Güçlü şifre',
    maddeler: [
      'En az 12 karakter; büyük-küçük harf, rakam ve özel karakter. Uzun bir cümleden türetilmiş şifreler hem güçlü hem akılda kalıcıdır.',
      'Öğrenci numaranızı, adınızı, "bartin", "123456" gibi tahmin edilebilir kelimeleri kullanmayın (sistem bunları zaten reddeder).',
      'BaruLab şifrenizi başka hiçbir sitede kullanmayın; bir sitedeki sızıntı diğer hesaplarınızı da açar.',
    ],
  },
  {
    b: 'Şüpheli bir durum fark ederseniz',
    maddeler: [
      '"Taleplerim" sayfasının altındaki Hesap güvenliği bölümünden son girişlerinizi ve başarısız denemeleri kontrol edin.',
      'Tanımadığınız bir giriş varsa "Tüm cihazlardaki oturumları kapat" düğmesine basın, ardından şifrenizi sıfırlayın.',
      'Durumu laboratuvar sorumlunuza veya sistem yöneticisine bildirin. Tüm işlemler denetim kaydında tutulduğu için inceleme yapılabilir.',
    ],
  },
]

const ILKELER: [string, string][] = [
  ['Gizlilik', 'Şifreler Argon2id ile özetlenir; öğrenci numarası ve 2FA anahtarları AES-256-GCM ile şifrelenir; herkes yalnızca kendi yetkisindeki veriyi görür.'],
  ['Bütünlük', 'Talepler sürüm kilidiyle değiştirilir; yüklenen dosyaların SHA-256 özeti tutulur; yedekler şifreli ve özetli saklanır.'],
  ['Erişilebilirlik', 'Hız sınırları ve otomatik IP engeli kötüye kullanımı durdurur; düzenli şifreli yedek alınır.'],
  ['İnkâr edememe', 'Her işlem kim, ne zaman, hangi IP ve önce/sonra değerleriyle değiştirilemez, zincirlenmiş bir kayda yazılır.'],
]

export default function GuvenlikRehberi() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <SayfaBaslik ust="Farkındalık" baslik="Güvenlik rehberi" aciklama="Teknoloji tek başına yeterli değildir: en güçlü sistem bile şifresini paylaşan bir kullanıcıyı koruyamaz. Bu sayfa hesabınızı nasıl koruyacağınızı anlatır." />
      <div className="mt-8 space-y-6">
        {KONULAR.map(({ b, maddeler }, i) => (
          <section key={b} className="rounded-2xl border border-mist-200 bg-white p-6">
            <h2 className="font-semibold"><span className="mr-2 text-accent">{i + 1}.</span>{b}</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-mist-700">
              {maddeler.map((m) => <li key={m} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-racing-500" aria-hidden />{m}</li>)}
            </ul>
          </section>
        ))}
        <section className="rounded-2xl bg-polar-50 p-6 ring-1 ring-polar-200">
          <h2 className="font-semibold">BaruLab sizi nasıl korur?</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {ILKELER.map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white p-4 ring-1 ring-mist-200/70">
                <dt className="text-sm font-semibold text-ink">{k}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-mist-700">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-mist-600">Kişisel verilerinizin nasıl işlendiği için: <Link to="/kvkk" className="font-semibold text-accent underline">KVKK Aydınlatma Metni</Link></p>
        </section>
      </div>
    </div>
  )
}
