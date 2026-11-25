# OWASP ZAP ile güvenlik taraması

OWASP ZAP, web uygulamalarını saldırgan gözüyle tarayan ücretsiz bir araçtır.
Sonuç raporunu ders teslimine ekleyebilirsiniz.

> Yalnızca **kendi bilgisayarınızda çalışan** BaruLab'ı tarayın. Başka bir siteyi
> (ör. üniversitenin sitesini) izinsiz taramak yasaktır.

## 0. Hazırlık

1. ZAP'ı kurun: <https://www.zaproxy.org/download/> (Windows Installer). Java gerekmez, kurulumla gelir.
2. Taramadan önce bir yedek alın: `YEDEK-AL.bat`
   (aktif tarama veritabanına çok sayıda deneme kaydı ve uyarı ekler).
3. `BASLAT.bat` ile siteyi açın ve <https://localhost:5173> adresinin çalıştığını görün.

## 1. Otomatik tarama (giriş yapmadan)

1. ZAP'ı açın → **Automated Scan**.
2. *URL to attack*: `https://localhost:5173`
3. *Use traditional spider*: işaretli. *Use ajax spider*: işaretleyin, tarayıcı olarak **Chrome Headless** seçin (site React ile çalıştığı için sayfalar JavaScript ile oluşur).
4. **Attack** → bitmesini bekleyin (birkaç dakika).
5. Sol alttaki **Alerts** sekmesinde bulgular risk seviyesine göre listelenir.

## 2. Giriş yapmış kullanıcı olarak tarama

1. **Manual Explore** → URL: `https://localhost:5173` → **Launch Browser**.
2. Açılan tarayıcıda bir öğrenci hesabıyla giriş yapın, birkaç sayfayı gezin, bir talep oluşturun.
3. ZAP'ta sol taraftaki **Sites** ağacında `https://localhost:5173` → sağ tık → **Attack → Active Scan**.
4. Aynısını yönetici hesabıyla tekrarlayabilirsiniz (2FA kodunu tarayıcıda girin).

## 3. Rapor

**Report → Generate Report** → şablon *Traditional HTML Report* → kaydedin. Bu dosyayı teslime ekleyin.

## 4. Tarama sonrası

- Aktif tarama yüzlerce kritik olay üretir: *Yönetim → Güvenlik uyarıları* sekmesinde görürsünüz.
  Bu, **tespit** mekanizmasının çalıştığını gösterir; ekran görüntüsünü rapora ekleyin.
- Tarama 127.0.0.1'den geldiği için IP engeli devreye girmez (yerel sunumda yöneticinin
  kendini kilitlememesi için bilinçli ayar: `.env` → `IP_BLOCK_LOOPBACK`).
- Temiz bir veritabanına dönmek için: `YEDEKTEN-GERI-YUKLE.bat` (aldığınız yedeği seçin).

## 5. Bulguları yorumlama

Her bulgu için raporda şunları yazın: *ne bulundu → gerçek bir risk mi → ne yaptınız / neden kabul ettiniz*.
Bazı bulgular bilinçli tercihtir ve gerekçesiyle **riskin kabul edilmesi** olarak raporlanabilir. Örnekler:

| Olası bulgu | Açıklama |
|---|---|
| *CSP: style-src unsafe-inline* | Animasyon kütüphanesi (motion) satır içi stil kullanır. Betikler (`script-src 'self'`) satır içi çalıştırılamadığı için XSS riski düşüktür → kabul edilen risk. |
| *Cross-Domain JavaScript Source / harici görseller* | Bazı arka plan fotoğrafları Unsplash/Pexels'ten gelir; `npm run media:download` ile yerel kopyalara geçilebilir. |
| Geliştirme sunucusuna (Vite) ait bulgular | Vite yalnızca geliştirme içindir; yayında `npm run build` çıktısı Express tarafından sunulur ve güvenlik başlıklarını Helmet ekler. |

Yüksek (High) veya Orta (Medium) seviyede beklenmeyen bir bulgu çıkarsa raporun ekran
görüntüsünü paylaşın; birlikte inceleyelim.
