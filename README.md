# BaruLab — Güvenli Laboratuvar Tanıtım ve Hizmet Alımı Başvuru Sistemi

Siber Güvenlik dersi projesi. Bartın Üniversitesi Mühendislik, Mimarlık ve Tasarım Fakültesi
ile Fen Fakültesi öğrenci laboratuvarlarının tanıtımı ve kullanım talebi sistemi.

- **Öğrenci**: yalnızca `öğrencinumarası@ogrenci.bartin.edu.tr` ile kayıt olur (numara e-postadan alınır), talep oluşturur, kendi taleplerini görür.
- **Laboratuvar sorumlusu**: yalnızca sorumlu olduğu laboratuvarların taleplerini onaylar/reddeder, cihaz durumunu günceller.
- **Sistem yöneticisi**: personel hesabı açar, rol ve laboratuvar atar, güvenlik kayıtlarını izler, IP engellerini kaldırır.
- **Güvenlik denetmeni**: denetim kaydını ve güvenlik uyarılarını **yalnızca okur** (görevler ayrılığı); kullanıcı, talep veya cihaz değiştiremez.

Ön yüz: React 19 + Vite + TypeScript + Tailwind v4 + Motion · Arka uç: Node.js + Express 5 + Drizzle ORM · Veritabanı: PostgreSQL 16

![Ana sayfa](docs/screenshots/01-ana-sayfa.png)

## İçindekiler
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Mimari](#mimari)
- [Hesaplar nasıl açılır?](#hesaplar-nasıl-açılır)
- [Güvenlik önlemleri](#güvenlik-önlemleri)
- [Kurulum (Windows + VS Code)](#kurulum-windows--vs-code)
- [Canlı demo (Render)](#canlı-demo-render)
- [Klasör yapısı](#klasör-yapısı)

## Ekran görüntüleri
Görüntüler demo hesaplarıyla alınmıştır; gerçek kişisel veri içermez.

### Tanıtım
| Laboratuvar vitrini | Laboratuvarlar |
|---|---|
| ![](docs/screenshots/01b-laboratuvar-vitrini.png) | ![](docs/screenshots/02-laboratuvarlar.png) |
| **Laboratuvar detayı** | **Cihaz listesi ve durumları** |
| ![](docs/screenshots/03-laboratuvar-detay.png) | ![](docs/screenshots/03b-cihaz-listesi.png) |

### Kimlik doğrulama
| Giriş + oltalama uyarısı | Kayıt + şifre politikası | Personel için 2FA |
|---|---|---|
| ![](docs/screenshots/04-giris-oltalama-uyarisi.png) | ![](docs/screenshots/04b-kayit-sifre-politikasi.png) | ![](docs/screenshots/06-iki-adimli-dogrulama.png) |

### Öğrenci ve laboratuvar sorumlusu
| Talep formu (yalnız PDF) | Öğrenci paneli + hesap güvenliği | Sorumlunun talep ekranı |
|---|---|---|
| ![](docs/screenshots/05-talep-formu.png) | ![](docs/screenshots/07-ogrenci-panel-hesap-guvenligi.png) | ![](docs/screenshots/08-sorumlu-talepler.png) |

### Güvenlik yönetimi
| Güvenlik uyarıları ve IP engelleri (tespit + tepki) | Hash zincirli denetim kaydı |
|---|---|
| ![](docs/screenshots/09-guvenlik-uyarilari.png) | ![](docs/screenshots/10-denetim-kaydi-zincir.png) |
| **Kullanıcılar ve roller** | **Güvenlik denetmeni (yalnız okuma)** |
| ![](docs/screenshots/11-kullanicilar-roller.png) | ![](docs/screenshots/13-guvenlik-denetmeni.png) |
| **Kullanıcılar için güvenlik rehberi** | **Yetkisiz erişim engeli** |
| ![](docs/screenshots/12-guvenlik-rehberi.png) | ![](docs/screenshots/14-yetkisiz-erisim-403.png) |

## Mimari
```
Tarayıcı (React SPA)
   │  HTTPS · __Host- çerez (HttpOnly, Secure, SameSite=Strict) · X-CSRF-Token
   ▼
Express API ── Helmet (CSP, HSTS, X-Frame-Options: DENY) ── IP engeli ── hız sınırı
   │           oturum + rol (RBAC) + nesne düzeyinde yetki (IDOR) ── zod doğrulama
   │           denetim kaydı ──► uyarı / e-posta / otomatik IP engeli
   ▼
PostgreSQL ── en az yetkili uygulama rolü · AES-256-GCM şifreli alanlar
              audit_logs: hash zinciri + UPDATE/DELETE engelleyen tetikleyici
              rate_limits, ip_blocks (yeniden başlatmada kaybolmaz)
```

| Rol | Yetki |
|---|---|
| Öğrenci | Kendi talepleri |
| Laboratuvar sorumlusu (2FA) | Yalnızca kendi laboratuvarlarının talepleri ve cihazları |
| Sistem yöneticisi (2FA) | Personel, roller, güvenlik uyarıları, IP engeli kaldırma |
| Güvenlik denetmeni (2FA) | Denetim kaydı ve uyarıları **yalnızca okuma** |

## Hesaplar nasıl açılır?

| Hesap | Nasıl? |
|---|---|
| Öğrenci | Sitede **Kayıt Ol** → `öğrencinumarası@ogrenci.bartin.edu.tr` → e-postadaki bağlantıyla doğrulama |
| İlk sistem yöneticisi | Bir kez terminalden: `cd server` → `npm run create-admin -- ad.soyad@bartin.edu.tr "Ad Soyad"` → çıkan bağlantıdan şifre → ilk girişte 2FA |
| Diğer yönetici / laboratuvar sorumlusu / güvenlik denetmeni | Yönetici, **Yönetim → Kullanıcılar ve roller → Personel hesabı aç**; kişiye davet e-postası gider |

Personel kendi kendine kayıt olamaz; bu, sahte "sorumlu" hesaplarını engeller.

## Video ve fotoğrafları bilgisayara indirme (isteğe bağlı)
Ana sayfa videoları (Pexels) ve arka plan fotoğrafları (Unsplash) internetten yüklenir. Sunumda internet yoksa önce
proje kökünde `npm run media:download` çalıştırın; dosyalar `public/media` klasörüne iner ve site önce onları kullanır.

- Ana sayfa videosu üzerinde yazı yoktur: Amasra (Bartın) havadan görüntüleri ve laboratuvar görüntüleri sırayla oynar.
- Her laboratuvarın **kendine ait** bir kapak fotoğrafı vardır (`src/data/medya.ts` → `LAB_FOTO`). Bunlar temsilî stok
  fotoğraflardır; üniversitenin gerçek laboratuvar fotoğrafları laboratuvar sayfasındaki **"Laboratuvar fotoğrafları"
  kapsülünde** durur ve yalnızca açıldığında görünür.

## Güvenlik önlemleri

| Senaryo | Önlem | Kod |
|---|---|---|
| Başkasının hesabına girmeye çalışma | Argon2id şifre özeti, e-posta doğrulama, personel için TOTP 2FA (tekrar kullanım engelli), HttpOnly + Secure + SameSite=Strict `__Host-` çerez, girişte oturum yenileme, 15 dk boşta / 8 sa mutlak oturum süresi, kullanıcı numaralandırmasını önleyen genel hata mesajları | `server/src/routes/auth.ts`, `middleware/auth.ts` |
| Öğrencinin başka öğrencinin talebini görmesi | Her sorgu oturumdaki kullanıcıya göre filtrelenir (URL'deki id'ye güvenilmez), tahmin edilemez UUID'ler, yetkisiz erişimde 404 + kritik kayıt | `routes/requests.ts` (`loadAuthorized`) |
| Çok sayıda şifre denemesi | IP başına (50/15 dk) ve hesap başına (5 deneme → 15 dk kilit) sınır, 2FA, kayıt ve e-posta gönderimi sınırları | `middleware/rateLimit.ts`, `routes/auth.ts` |
| Kullanıcı verilerinin çalınması | HTTPS + HSTS, Helmet (CSP, frame engeli, nosniff), öğrenci no ve 2FA anahtarı AES-256-GCM ile şifreli, oturum ve e-posta token'larının yalnızca SHA-256 özeti saklanır, parametreli sorgular (SQL injection), en az yetkili veritabanı rolü | `index.ts`, `lib/crypto.ts`, `sql/setup-database.sql` |
| Zararlı dosya yükleme | Yalnızca PDF: uzantı, MIME, 5 MB, `%PDF-` imzası, `%%EOF`, çift uzantı ve JavaScript/gömülü dosya kontrolü; rastgele adla web kökü dışında saklama, SHA-256 bütünlük kontrolü, yalnızca indirme olarak sunma | `lib/upload.ts`, `routes/requests.ts` |
| Yetkisiz personelin talep değiştirmesi | Rol tabanlı erişim + nesne düzeyinde kontrol (sorumlu sadece kendi laboratuvarı), durum makinesi (yalnız Bekleyen → Onay/Ret), sürüm kilidi, öğrenci hesabı personele yükseltilemez | `middleware/auth.ts`, `routes/requests.ts`, `routes/admin.ts` |
| Değişikliği inkâr etme | Kim/ne/ne zaman/IP + önce/sonra değerleriyle **değiştirilemez, hash zincirli** denetim kaydı; veritabanı tetikleyicisi UPDATE/DELETE'i engeller; zincir doğrulama | `lib/audit.ts`, `drizzle/0001_audit_protection.sql` |
| Siteler arası istek sahteciliği (CSRF) | Origin kontrolü + oturuma bağlı `X-CSRF-Token` + SameSite=Strict | `middleware/auth.ts` |
| Saldırının fark edilmemesi (**tespit**) | Kritik olaylar *Yönetim → Güvenlik uyarıları* sekmesinde listelenir ve yönetici/denetmenlere e-postayla bildirilir; "incelendi" işareti kim/ne zaman ile tutulur | `lib/alerts.ts`, `routes/security.ts` |
| Saldırının sürmesi (**tepki**) | 10 dakikada 5 kritik olay üreten IP 60 dakika otomatik engellenir (veritabanında); yönetici kaldırabilir | `lib/alerts.ts` |
| Çalınan şifreyle giriş (oltalama, klavye dinleme) | Yeni cihazdan girişte kullanıcıya e-posta; *Hesap güvenliği* kartında son girişler ve başarısız denemeler; "tüm oturumları kapat"; giriş sayfasında oltalama uyarısı ve `/guvenlik` rehberi | `routes/auth.ts`, `components/HesapGuvenligi.tsx` |
| Yöneticinin tek başına denetimsiz kalması | Ayrı **Güvenlik Denetmeni** rolü: kayıtları yalnızca okur, 2FA zorunlu | `routes/security.ts` |
| Sunucu yeniden başlayınca deneme sayaçlarının sıfırlanması | Hız sınırları PostgreSQL'de (`rate_limits`) tutulur | `middleware/rateLimit.ts` |
| Veri kaybı | Günlük **AES-256-GCM şifreli** yedek, SHA-256, otomatik doğrulama, geri yükleme | `scripts/backup.ts`, `scripts/restore.ts` |
| Ziyaretçi verisinin üçüncü taraflara gitmesi (KVKK) | Yazı tipleri siteyle birlikte sunulur; Google Fonts kullanılmaz, CSP buna izin vermez | `src/main.tsx`, `index.ts` |
| Keşif / bilgi toplama | `robots.txt` gizli yol içermez, `security.txt`, sürüm bilgisi ve yığın izi gizli | `public/`, `lib/http.ts` |

Derste işlenen konularla eşleştirme (CIA, risk analizi, veri sınıflandırma, saldırı sınıfları): **`docs/GUVENLIK-ANALIZI.md`**  
OWASP ZAP taraması adımları: **`docs/ZAP-TESTI.md`**

Otomatik saldırı testleri (72 senaryo): `cd server && npm run test:security`

## Kurulum (Windows + VS Code)

Gerekenler: **Node.js 20+**, **PostgreSQL 16** (https://www.postgresql.org/download/windows/ — kurulumda `postgres` şifresini not edin), **mkcert** (yerel HTTPS).

### 1) Veritabanı
`server/sql/setup-database.sql` içindeki iki şifreyi değiştirin, sonra:
```powershell
cd server
psql -U postgres -f sql/setup-database.sql
```
(`psql` bulunamazsa: `"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -f sql/setup-database.sql`)

### 2) Sunucu ayarları
```powershell
cd server
npm install
copy .env.example .env
npm run gen:keys        # çıkan iki satırı .env içine yapıştırın
```
`.env` içinde `DATABASE_URL` ve `DIRECT_DATABASE_URL` şifrelerini 1. adımdakiyle aynı yapın.
```powershell
npm run db:migrate      # tabloları ve denetim kaydı korumasını oluşturur
npm run db:seed         # 14 laboratuvarı ve cihazları yükler
npm run create-admin -- ad.soyad@bartin.edu.tr "Ad Soyad"
```
Son komut bir bağlantı yazar: sunucu çalışırken açıp yönetici şifresini belirleyin. İlk girişte telefonla 2FA kurulur
(Google/Microsoft Authenticator).

### 3) Yerel HTTPS sertifikası
```powershell
winget install FiloSottile.mkcert
mkcert -install
cd ..                   # proje kök klasörü
mkdir certs
mkcert -key-file certs/localhost-key.pem -cert-file certs/localhost.pem localhost 127.0.0.1
```

### 4) Çalıştırma (iki terminal)
```powershell
# Terminal 1
cd server
npm run dev

# Terminal 2 (proje kökü)
npm install
npm run dev
```
Tarayıcı: **https://localhost:5173**

Geliştirme modunda e-postalar (doğrulama, şifre sıfırlama, personel daveti) **Terminal 1'e yazılır**; bağlantıyı oradan açın.
Gerçek e-posta için `.env` içine `SMTP_URL` ekleyin.

### Veritabanını sıfırdan kurma (tüm kullanıcıları silme)
Proje kökünde **`VERITABANI-SIFIRLA.bat`** dosyasına çift tıklayın (onay için `EVET` yazılır):
1. `barulab` veritabanı silinip boş olarak yeniden oluşturulur (`server/sql/reset-database.sql`, `postgres` şifresi sorulur).
2. Yüklenen eski dosyalar (`server/storage/uploads`) silinir.
3. `DATA_KEY` / `HMAC_KEY` yenilenir (eski şifreli veriler artık okunamaz).
4. Tablolar ve 14 laboratuvar yüklenir, ilk yönetici hesabı oluşturulur.

Denetim kaydı (audit log) uygulama tarafından **silinemez**; temiz başlangıç yalnızca veritabanı süper kullanıcısının
veritabanını yeniden oluşturmasıyla mümkündür. Bu bilinçli bir güvenlik tasarımıdır.

Günlük çalıştırma için **`BASLAT.bat`**: API sunucusunu ayrı pencerede, siteyi https://localhost:5173 adresinde açar.

> `npm run test:security` veritabanına test kullanıcıları ekler. Sunumdan önce testleri çalıştırdıysanız
> `VERITABANI-SIFIRLA.bat` ile tekrar temizleyin.

### Yedekleme
| Dosya | İşlev |
|---|---|
| `YEDEK-AL.bat` | Şifreli yedek alır → `server/storage/backups` (son 14 saklanır) |
| `YEDEK-ZAMANLA.bat` | Windows Görev Zamanlayıcısı ile her gün 18:00'de otomatik yedek |
| `YEDEKTEN-GERI-YUKLE.bat` | Seçilen yedeği doğrulayıp geri yükler (sonraki değişiklikler kaybolur) |

Yedekler `DATA_KEY`'den türetilen anahtarla şifrelenir. `VERITABANI-SIFIRLA.bat` anahtarı yenilediği için
**eski yedekler sıfırlamadan sonra açılamaz**. Yedek klasörünü düzenli olarak harici bir diske de kopyalayın.
`pg_dump` bulunamazsa `server/.env` içine `PG_BIN="C:\Program Files\PostgreSQL\16\bin"` ekleyin.

### Faydalı komutlar (server klasöründe)
| Komut | İşlev |
|---|---|
| `npm run test:security` | Saldırı senaryolarını çalıştırır (sunucu çalışırken; test kullanıcıları ekler) |
| `npm run backup` | Şifreli yedek alır (`storage/backups`) |
| `npm run restore -- <dosya>` | Yedeği boş veritabanına yükler (`YEDEKTEN-GERI-YUKLE.bat` kullanın) |
| `npm run audit:verify` | Denetim kaydı zincirinin bozulup bozulmadığını kontrol eder |
| `npm run typecheck` | TypeScript kontrolü |
| `npm run db:generate` | `src/db/schema.ts` değişince yeni migration üretir |

## Canlı demo (Render)
Depodaki `render.yaml` ile site ücretsiz olarak internette yayınlanabilir (Render Blueprint: web servisi + PostgreSQL).
Anahtarlar Render tarafından rastgele üretilir ve Git'e girmez; demo e-postaları Render günlüğüne yazılır, arama motorları
siteyi listelemez (`noindex`). Adım adım kurulum ve ücretsiz planın sınırları: **[`docs/CANLI-YAYIN.md`](docs/CANLI-YAYIN.md)**

## Klasör yapısı
```
src/                       React ön yüzü
  data/labs.ts             14 laboratuvar (sunucu da bu dosyadan beslenir)
  lib/api.ts               API istemcisi (CSRF başlığı, roller)
  components/              Layout, HesapGuvenligi, laboratuvar vitrini…
  pages/                   AnaSayfa, Laboratuvarlar, LabDetay, Talep, Panel, Yonetim, Giris, Kayit,
                           HesapIslemleri, GuvenlikRehberi
server/
  src/routes/              auth, requests (öğrenci + sorumlu), admin, security (denetim, uyarı, IP engeli)
  src/middleware/          oturum/CSRF/rol, kalıcı hız sınırlama
  src/lib/                 crypto, password (Argon2id), audit (hash zinciri), alerts (tespit + tepki),
                           backup (şifreli yedek), upload (PDF doğrulama), mail
  src/scripts/             migrate, seed, create-admin, bootstrap-admin, backup, restore,
                           rotate-keys, verify-audit, security-test (72 senaryo)
  drizzle/                 SQL migration dosyaları
  sql/                     veritabanı, rol kurulumu ve sıfırlama
docs/
  GUVENLIK-ANALIZI.md      ders konularıyla eşleştirme (CIA, risk, veri sınıflandırma…)
  ZAP-TESTI.md             OWASP ZAP taraması
  CANLI-YAYIN.md           Render'da yayınlama
  screenshots/             README görselleri
render.yaml                Render Blueprint tanımı
*.bat                      Windows için başlatma, sıfırlama ve yedekleme
```

Gizli bilgiler (`server/.env`, `certs/`, `server/storage/`) `.gitignore` ile depo dışında tutulur.

## Fotoğraflar
Laboratuvar sayfalarındaki fotoğraflar Bartın Üniversitesi'nin kamuya açık sayfalarından alınmıştır (`public/labs` ve
`cdn.bartin.edu.tr`). Arka planlardaki temsilî fotoğraflar Unsplash Lisansı ile kullanılır ve laboratuvar sayfalarında gösterilmez.

> Bu proje bir öğrenci çalışmasıdır; Bartın Üniversitesi'nin resmî sitesi değildir.
