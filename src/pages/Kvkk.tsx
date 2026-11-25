import { SayfaBaslik } from '../components/ui'

const BOLUMLER: [string, string][] = [
  ['Veri sorumlusu', 'Bu sistem bir ders projesi olarak geliştirilmiştir. Gerçek kullanıma alınması durumunda veri sorumlusu ilgili üniversite birimi olacaktır.'],
  ['İşlenen kişisel veriler', 'Kimlik (ad soyad, öğrenci/sicil numarası), iletişim (kurumsal e-posta), eğitim (bölüm), talep bilgileri (tarih, saat, amaç, açıklama, ek belge) ve işlem güvenliği verileri (giriş kayıtları, IP adresi, işlem zamanı).'],
  ['İşleme amaçları', 'Laboratuvar kullanım taleplerinin alınması, değerlendirilmesi ve sonuçlandırılması; laboratuvar güvenliğinin ve düzeninin sağlanması; bilgi güvenliği süreçlerinin yürütülmesi ve yetkisiz erişimin tespit edilmesi.'],
  ['Hukuki sebep', '6698 sayılı Kişisel Verilerin Korunması Kanunu md. 5/2 kapsamında; bir hakkın tesisi için zorunlu olması, veri sorumlusunun meşru menfaati ve hukuki yükümlülüğün yerine getirilmesi.'],
  ['Aktarım', 'Kişisel veriler yalnızca talebin ilgili olduğu laboratuvar sorumlusu ve sistem yöneticisi ile paylaşılır; üçüncü kişilere ve yurt dışına aktarılmaz.'],
  ['Saklama süresi', 'Talep kayıtları 2 yıl, güvenlik kayıtları 1 yıl saklanır; süre sonunda silinir veya anonim hale getirilir.'],
  ['Güvenlik önlemleri', 'Şifreler geri döndürülemez şekilde özetlenir (Argon2id), iletişim TLS ile şifrelenir, erişim rol tabanlı yetkilendirme ile sınırlandırılır, tüm işlemler denetim kaydına yazılır ve düzenli şifreli yedekleme yapılır.'],
  ['Haklarınız (KVKK md. 11)', 'Kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz.'],
]

export default function Kvkk() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <SayfaBaslik ust="6698 sayılı KVKK" baslik="Kişisel Verilerin Korunması Aydınlatma Metni" />
      <div className="mt-8 space-y-6">
        {BOLUMLER.map(([b, m], i) => (
          <section key={b} className="rounded-2xl border border-mist-200 bg-white p-6">
            <h2 className="font-semibold"><span className="mr-2 text-accent">{i + 1}.</span>{b}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist-700">{m}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
