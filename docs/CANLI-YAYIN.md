# Canlı demo: Render üzerinde yayınlama

Bu adımlar BaruLab'ı internette çalışan bir demo olarak yayınlar (ücretsiz plan).
Depodaki `render.yaml` dosyası her şeyi tanımlar; sizin yapacağınız yalnızca hesabı bağlamak.

## Ücretsiz planın sınırları (bilerek seçin)

| Sınır | Etkisi |
|---|---|
| 15 dakika istek gelmezse servis uyur | İlk açılış ~1 dakika sürer. Sunumdan birkaç dakika önce siteyi açın. |
| Dosya sistemi kalıcı değil | Yüklenen PDF'ler yeniden başlatmada silinir (veritabanı kayıtları kalır). |
| Ücretsiz PostgreSQL **30 gün** sonra sona erer | Sunum tarihinize göre oluşturun; süre dolunca yeni veritabanı açılır. |
| SMTP portları (465/587) kapalı | Demo e-postalar gönderilmez, **Render günlüğüne (Logs) yazılır** (`MAIL_MODE=log`). |
| Tek veritabanı kullanıcısı | Yerel kurulumdaki "en az yetkili ikinci rol" burada yoktur; denetim kaydını yine de veritabanı tetikleyicisi korur. |

## 1. Render hesabı

1. <https://render.com> → **Get Started** → **GitHub ile giriş**.
2. GitHub izin ekranında yalnızca **BaruLab** deposuna erişim verin ("Only select repositories").

## 2. Blueprint ile kurulum

1. Render panelinde **New → Blueprint**.
2. `BaruLab` deposunu seçin → Render `render.yaml` dosyasını okur.
3. İki değer sorulur:
   - **BOOTSTRAP_ADMIN_EMAIL**: ilk yöneticinin e-postası, `@bartin.edu.tr` ile bitmeli (ör. `demo.yonetici@bartin.edu.tr`). Demo modunda bu adrese e-posta **gitmez**; bağlantı günlüğe yazılır.
   - **BOOTSTRAP_ADMIN_NAME**: ör. `Demo Yönetici`
4. **Apply** → ilk derleme 3–6 dakika sürer.

`DATA_KEY` ve `HMAC_KEY` Render tarafından rastgele üretilir; hiçbir zaman Git'e girmez.

## 3. İlk yönetici

1. Render → **barulab** servisi → **Logs**.
2. `BaruLab — yönetici hesabınız` başlıklı satırdaki `https://barulab-….onrender.com/sifre-sifirla#…` bağlantısını açın (48 saat geçerli, tek kullanımlık).
3. Şifre belirleyin → giriş yapın → telefonla 2FA kurun.
4. *Yönetim → Kullanıcılar ve roller* ile sorumlu ve denetmen hesapları açın; davet bağlantıları yine **Logs** içinde görünür.

Öğrenci kaydının doğrulama bağlantısı da Logs'a yazılır. Hocanıza demo yaparken bağlantıyı oradan açabilirsiniz.

## 4. Kontrol listesi

- [ ] Site `https://` ile açılıyor, tarayıcıda kilit simgesi var
- [ ] *Taleplerim → Hesap güvenliği* kartında görünen IP, kendi IP adresinizle aynı (<https://api.ipify.org>). Farklıysa Render → Environment → `TRUST_PROXY` değerini `2` veya `4` yapıp yeniden deneyin. Doğru IP, hız sınırı ve IP engeli için gereklidir.
- [ ] <https://securityheaders.com> ile site adresini tarayın; CSP, HSTS, X-Frame-Options görünmeli
- [ ] `https://…onrender.com/.well-known/security.txt` açılıyor
- [ ] Arama motorları siteyi listelemez (`X-Robots-Tag: noindex`)

## Gerçek e-posta göndermek isterseniz (isteğe bağlı)

Brevo'nun ücretsiz planı 2525 portunu destekler (Render'ın engellemediği port):
1. <https://www.brevo.com> → hesap → **SMTP & API → SMTP** → SMTP anahtarı oluşturun; gönderen adresinizi doğrulayın.
2. Render → Environment:
   - `MAIL_MODE` = `smtp`
   - `SMTP_URL` = `smtp://GIRIS%40smtp-brevo.com:SMTP_ANAHTARI@smtp-relay.brevo.com:2525` (girişteki `@` işaretini `%40` yazın)
   - `MAIL_FROM` = `BaruLab <dogrulanmis-adresiniz@…>`

> Personel adresleri (`@bartin.edu.tr`) gerçek üniversite adresleri olabilir. Gerçek e-posta modunda yalnızca size ait
> adreslerle personel hesabı açın; aksi halde başkalarına e-posta gider.

## Not
Bu yayın bir **ders projesi demosudur**; sitenin altında Bartın Üniversitesi'nin resmî sitesi olmadığı yazar.
Render'ın kendi belgeleri de ücretsiz örneklerin üretim için olmadığını belirtir.
