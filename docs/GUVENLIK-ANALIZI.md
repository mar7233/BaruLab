# BaruLab — Güvenlik Analizi

Bu belge, *Siber Güvenliğe Giriş* dersinde işlenen konuların BaruLab'da nasıl
uygulandığını gösterir. Her satırda ilgili kod dosyası belirtilmiştir; iddiaların
çoğu `server/src/scripts/security-test.ts` içindeki otomatik testlerle (72 senaryo)
doğrulanır: `cd server && npm run test:security`.

---

## 1. Bilgi güvenliğinin temel hedefleri (Hafta 1)

| Hedef | Tanım (ders) | BaruLab'daki karşılığı | Kod |
|---|---|---|---|
| **Gizlilik** (Confidentiality) | Bilginin yetkisiz kişilerin eline geçmesinin engellenmesi | Argon2id şifre özeti; öğrenci no ve 2FA anahtarı AES-256-GCM ile şifreli; rol tabanlı erişim; IDOR koruması (herkes yalnızca kendi kaydını görür); HTTPS + HSTS; oturum çerezi HttpOnly/Secure/SameSite=Strict | `lib/crypto.ts`, `lib/password.ts`, `routes/requests.ts`, `middleware/auth.ts` |
| **Bütünlük** (Integrity) | Bilginin yetkisiz değiştirilmesinin engellenmesi | Sürüm kilidi ve durum makinesi (yalnız Bekleyen → Onay/Ret); yüklenen dosyaların SHA-256 özeti; hash zincirli denetim kaydı; yedeklerde AES-GCM etiketi + SHA-256 | `routes/requests.ts`, `lib/audit.ts`, `lib/backup.ts` |
| **Erişilebilirlik** (Availability) | Erişimin yetkisiz alıkonulmasının engellenmesi | Veritabanında tutulan hız sınırları; otomatik IP engeli; günlük şifreli yedek + geri yükleme | `middleware/rateLimit.ts`, `lib/alerts.ts`, `scripts/backup.ts` |
| **İnkâr edememe** (Non-repudiation) | Bilgiyi oluşturan kişinin bunu sonradan reddedememesi | Her işlem kim/ne/ne zaman/IP + önce/sonra değerleriyle yazılır; kayıtlar değiştirilemez (veritabanı tetikleyicisi) ve birbirine zincirlidir | `lib/audit.ts`, `drizzle/0001_audit_protection.sql` |
| **Kimlik doğrulama** (Authentication) | Kullanıcının iddia ettiği kişi olduğunun doğrulanması | Kurumsal e-posta doğrulaması; personel için TOTP 2FA (tekrar kullanım engelli); oturum yenileme | `routes/auth.ts` |
| **Sorumluluk** (Accountability) | Bir eylemden kimin sorumlu olduğunun belirlenmesi | Denetim kaydı + "Güvenlik Denetmeni" rolü kayıtları bağımsız inceler | `routes/security.ts` |
| **Erişim denetimi** (Access control) | Bilgiye yalnızca hakkı olanların ulaşması | Rol (öğrenci / sorumlu / denetmen / yönetici) + nesne düzeyinde kontrol (sorumlu yalnızca kendi laboratuvarı) | `middleware/auth.ts` |

---

## 2. Risk değerlendirmesi (Hafta 1)

Ders formülü: **Tehdit × Zafiyet × Varlık Değeri = Toplam Risk**,
**Toplam Risk − Önlemler = Artık Risk**. Puanlar 1 (düşük) – 5 (yüksek) arasıdır.

> Puanlar örnek bir değerlendirmedir; ekibinizle gözden geçirip gerekçelerinizi rapora ekleyin.

| # | Tehdit | Varlık | T | Z | V | Risk | Önlemler (kontrol türü) | Artık risk |
|---|---|---|---|---|---|---|---|---|
| R1 | Kaba kuvvet ile şifre deneme | Kullanıcı hesabı | 4 | 4 | 4 | 64 | Hesap başına 5 deneme kilidi, IP sınırı, Argon2id (**önleyici**); kilit kaydı + uyarı (**saptayıcı**) | Düşük |
| R2 | Oltalama / klavye dinleme ile çalınan şifre | Kullanıcı hesabı | 4 | 4 | 4 | 64 | Personel için 2FA (**önleyici**); yeni cihaz girişi e-postası (**saptayıcı**); "tüm oturumları kapat" (**düzeltici**); oltalama uyarısı ve güvenlik rehberi (**caydırıcı**) | Orta (öğrencilerde 2FA yok) |
| R3 | Başka öğrencinin talebini görme (IDOR) | Kişisel veri | 3 | 4 | 4 | 48 | Sahiplik filtresi, UUID, 404 yanıtı (**önleyici**); kritik kayıt + uyarı (**saptayıcı**) | Düşük |
| R4 | Zararlı dosya yükleme | Sunucu, diğer kullanıcılar | 3 | 4 | 4 | 48 | Yalnız PDF, imza/JS/gömülü dosya kontrolü, web kökü dışında rastgele ad (**önleyici**) | Düşük |
| R5 | Siteler arası istek sahteciliği (CSRF) | Talepler, hesap ayarları | 3 | 3 | 4 | 36 | Origin + oturuma bağlı token + SameSite (**önleyici**); kritik kayıt (**saptayıcı**) | Düşük |
| R6 | Yetkisiz personelin talebi değiştirmesi | Talep bütünlüğü | 2 | 3 | 4 | 24 | Nesne düzeyinde yetki, durum makinesi, sürüm kilidi (**önleyici**); önce/sonra kaydı (**saptayıcı**) | Düşük |
| R7 | Kayıtların silinip izlerin örtülmesi | Denetim kaydı | 2 | 3 | 5 | 30 | Tetikleyici + yetki kaldırma (**önleyici**); hash zinciri doğrulama (**saptayıcı**); bağımsız denetmen rolü (**caydırıcı**) | Düşük |
| R8 | Veritabanı kaybı (disk arızası, fidye yazılımı) | Tüm veriler | 2 | 4 | 5 | 40 | Günlük şifreli yedek + geri yükleme testi (**düzeltici**) | Orta (yedek aynı diskte) |
| R9 | Hizmet aksatma (DoS) | Erişilebilirlik | 3 | 3 | 3 | 27 | Hız sınırı, istek boyutu sınırı, otomatik IP engeli (**önleyici / tepki**) | Orta (DDoS'a karşı ağ katmanı gerekir) |
| R10 | Keşif ile bilgi toplama | Sistem bilgisi | 4 | 2 | 2 | 16 | Sürüm bilgisi gizleme, genel hata mesajları, robots.txt'de gizli yol yok (**önleyici**) | Düşük |

**Riske karşı davranış (ders):** R1–R7 ve R10 için *riskin azaltılması* seçilmiştir.
R8'in kalan kısmı (yedeğin aynı bilgisayarda olması) yedeklerin harici diske veya
buluta kopyalanmasıyla azaltılabilir. R9'un ağ katmanındaki kısmı için gerçek
yayında barındırma sağlayıcısının DDoS koruması kullanılır (*riskin aktarılması*).

---

## 3. Güvenlik politikası: Engelleme – Tespit – Tepki (Hafta 2)

| Tür | BaruLab'da |
|---|---|
| **Engelleme** (Prevention) | Rol ve nesne düzeyinde yetki, CSRF koruması, girdi doğrulama (Zod), dosya denetimi, hız sınırları, 2FA, CSP/Helmet başlıkları |
| **Tespit** (Detection) | Değiştirilemez denetim kaydı; kritik olaylar *Yönetim → Güvenlik uyarıları* sekmesinde listelenir ve yönetici/denetmenlere e-postayla bildirilir; kullanıcıya yeni cihaz girişi e-postası; zincir doğrulama |
| **Tepki** (Reaction) | 10 dakikada 5 kritik olay üreten IP adresi 60 dakika otomatik engellenir (veritabanında saklanır); hesap kilidi; kullanıcı "tüm oturumları kapat" ile tepki verebilir; yönetici engeli kaldırabilir |

`server/src/lib/alerts.ts`, `server/src/routes/security.ts`

### Roller ve sorumluluklar

Ders örnek rolleri: *Veri İşletmeni, Kullanıcı, Güvenlik Denetmeni*.

| Rol | Yetki | Yapamayacakları |
|---|---|---|
| Öğrenci (Kullanıcı) | Kendi taleplerini oluşturur/izler | Başkasının talebini görmek, personel rolü almak |
| Laboratuvar Sorumlusu (Veri İşletmeni) | Kendi laboratuvarının taleplerine karar verir, cihaz durumunu günceller | Başka laboratuvar, kullanıcı yönetimi, güvenlik kayıtları |
| **Güvenlik Denetmeni** | Denetim kaydını ve uyarıları **yalnızca okur**, zinciri doğrular, uyarıları "incelendi" olarak işaretler | Kullanıcı/talep/cihaz değiştirmek, IP engeli kaldırmak |
| Sistem Yöneticisi | Personel hesabı açar, rol ve laboratuvar atar, IP engelini kaldırır | Denetim kaydını değiştirmek veya silmek (veritabanı engeller) |

Sistemi yöneten kişi ile sistemi denetleyen kişinin ayrılması (**görevler ayrılığı**)
sayesinde yöneticinin yaptığı her işlem bağımsız biri tarafından görülebilir.
Personel hesapları kendi kendine kayıt olamaz; yalnızca yönetici açar ve hepsi 2FA kullanır.

### Veri sınıflandırma

| Sınıf | Veriler | Koruma |
|---|---|---|
| **Sınıflandırılmamış** (kamuya açık) | Laboratuvar adları, cihaz listeleri, arızalı cihaz bilgisi | Herkese açık sayfalar |
| **Kuruma özel** | Talepler (tarih, amaç, açıklama), ad soyad, bölüm, e-posta | Oturum + rol + sahiplik kontrolü |
| **Gizli** | Öğrenci numarası, yüklenen belgeler, IP adresleri, denetim kaydı | AES-256-GCM şifreleme / web kökü dışında saklama / yalnızca yönetici ve denetmen erişimi; öğrenci no yönetici ekranında bile maskeli |
| **Çok gizli** | Şifre özetleri, 2FA anahtarları, oturum token'ları, `DATA_KEY` / `HMAC_KEY`, veritabanı şifreleri | Hiçbir ekranda gösterilmez; token'ların yalnızca SHA-256 özeti saklanır; anahtarlar yalnızca `server/.env` içinde (Git dışı) |

### Eğitim ve farkındalık
Teknoloji tek başına yeterli değildir (Schneier). Sitede **Güvenlik rehberi**
(`/guvenlik`) sayfası oltalama, sosyal mühendislik, klavye dinleme ve güçlü şifre
konularını anlatır; giriş sayfasında oltalama uyarısı bulunur.

### Denetim
- Hash zinciri herhangi bir anda doğrulanabilir (*Güvenlik kayıtları → Kayıt zincirini doğrula* veya `npm run audit:verify`).
- 72 otomatik saldırı senaryosu (`npm run test:security`).
- Bağımsız tarama: OWASP ZAP (bkz. `ZAP-TESTI.md`).

---

## 4. Saldırı sınıfları ve karşılıkları (Hafta 2)

| Saldırı sınıfı (ders) | Örnek senaryo | Karşı önlem |
|---|---|---|
| **Engelleme** (Interruption) — kaynağın kullanılamaz hale getirilmesi | Binlerce istekle sunucuyu yorma; veritabanının silinmesi | Hız sınırları, otomatik IP engeli, istek boyutu sınırı; şifreli günlük yedek |
| **Dinleme** (Interception) — yetkisiz erişim | Ağ trafiğini izleme; başkasının talebini görme; veritabanı dökümünün çalınması | HTTPS + HSTS; IDOR koruması; kişisel verilerin şifrelenmesi; token'ların özetinin saklanması; yedeklerin şifrelenmesi |
| **Değiştirme** (Modification) — yetkisiz değişiklik | Talebin onay durumunu değiştirme; denetim kaydını düzeltme; yedeği değiştirme | Rol + nesne yetkisi, sürüm kilidi, değiştirilemez hash zinciri, AES-GCM + SHA-256 ile yedek bütünlüğü |
| **Oluşturma** (Fabrication) — sahte kayıt ekleme | Sahte personel hesabı; başkası adına talep (CSRF); sahte PDF | Personel yalnızca yönetici tarafından açılır; CSRF token + Origin; dosya imza kontrolü |

**Korunacak varlıklar (ders):** *Veriler* (talepler, kişisel veriler), *Kaynaklar*
(sunucu, veritabanı) ve *Saygınlık* (üniversitenin güvenilirliği).

---

## 5. Keşif aşamasına karşı önlemler (Hafta 3 — "Saldırganlardan korunmak")

Saldırgan önce bilgi toplar (whois, DNS, robots.txt, archive.org, netcraft, hata mesajları).

| Keşif yöntemi | BaruLab önlemi |
|---|---|
| `robots.txt` ile gizli klasör bulma | `public/robots.txt` yalnızca `/api/` içerir; yönetim adresleri **listelenmez** (gizlilik robots.txt'ye değil kimlik doğrulamaya dayanır) |
| Sunucu/teknoloji sürümü öğrenme (netcraft vb.) | `X-Powered-By` kapalı; hata yanıtlarında yığın izi (stack trace) yok; üretimde kaynak haritası (source map) üretilmez |
| Hata mesajlarından kullanıcı tespiti | "E-posta veya şifre hatalı" — kayıtlı/kayıtsız e-posta aynı yanıtı alır; kayıt ve şifre sıfırlama da aynı yanıtı verir |
| Kayıt numarası tahmini | Talep ve dosya kimlikleri tahmin edilemez UUID |
| E-posta ile bilgi toplama | Sistem e-postaları sunucu iç bilgisi içermez |
| Güvenlik açığını kime bildireceğini bilmeme | `/.well-known/security.txt` (RFC 9116) |
| whois / DNS | Gerçek yayında alan adı kaydında *whois gizliliği* açılmalı, DNS sunucusunda bölge aktarımı (zone transfer) kapatılmalıdır |

---

## 6. Yedekleme (Hafta 1: "yedekleme ünitelerinde tutulan verilerin korunması")

- `YEDEK-AL.bat` / `npm run backup`: `pg_dump` → gzip → **AES-256-GCM** → `server/storage/backups/*.sql.gz.enc` + `.sha256`
- Yedek alındıktan hemen sonra **geri açılıp doğrulanır**; bozuk yedek kabul edilmez.
- Veritabanı şifresi komut satırında değil `PGPASSWORD` ortam değişkeniyle verilir.
- Son 14 yedek saklanır; her yedek denetim kaydına yazılır.
- `YEDEK-ZAMANLA.bat`: Windows Görev Zamanlayıcısı ile her gün 18:00.
- `YEDEKTEN-GERI-YUKLE.bat`: SHA-256 ve GCM ile değiştirilmemiş olduğu doğrulanır, sonra yüklenir; ardından denetim kaydının "yalnızca ekleme" yetkisi yeniden uygulanır.
- Öneri: yedek klasörünü düzenli olarak harici diske kopyalayın (aynı diskte duran yedek, disk arızasına karşı korumaz).
