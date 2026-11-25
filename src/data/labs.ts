/**
 * Laboratuvar verileri — Bartın Üniversitesi Kutlubey Yerleşkesi
 *
 * Kaynaklar: bölüm web sayfaları, bölüm stratejik planları ve
 * laboratuvar.bartin.edu.tr (Üniversite Laboratuvar Altyapısı).
 * Her laboratuvarın `kaynaklar` alanında ilgili bağlantı bulunur.
 *
 * Not: Ortak kullanılan laboratuvarlar (ör. Fizik) tek kayıt olarak
 * tutulur ve birden fazla bölüme bağlanır (çoka-çok ilişki).
 * "durum" bilgisi yalnızca kaynakta belirtildiyse girilmiştir;
 * belirtilmeyenler varsayılan olarak "aktif" kabul edilmiştir.
 */

export type CihazDurumu = 'aktif' | 'arizali'

export interface Cihaz {
  ad: string
  adet?: number
  durum: CihazDurumu
}

export type Fakulte = 'MMTF' | 'FEN'

export interface Bolum {
  kod: string
  ad: string
  fakulte: Fakulte
  eposta?: string
}

export type Kategori =
  | 'Bilişim'
  | 'Elektrik-Elektronik'
  | 'Temel Bilimler'
  | 'İmalat'
  | 'Enerji'
  | 'Malzeme'
  | 'Yapı ve Zemin'
  | 'Biyoloji'

export interface Laboratuvar {
  id: string
  ad: string
  kisaAd?: string
  fakulte: Fakulte
  bolumler: string[] // Bolum.kod listesi
  kategori: Kategori
  aciklama: string
  kapasite?: number // kişi
  alan?: number // m²
  dersler?: string[]
  deneyler?: string[]
  sorumlu?: string
  eposta?: string
  envanterAdi?: string // laboratuvar.bartin.edu.tr'deki adı
  cihazlar: Cihaz[]
  kaynaklar: string[]
}

export const FAKULTELER: Record<Fakulte, string> = {
  MMTF: 'Mühendislik, Mimarlık ve Tasarım Fakültesi',
  FEN: 'Fen Fakültesi',
}

export const BOLUMLER: Bolum[] = [
  { kod: 'BM', ad: 'Bilgisayar Mühendisliği', fakulte: 'MMTF', eposta: 'bilgisayar@bartin.edu.tr' },
  { kod: 'EEM', ad: 'Elektrik-Elektronik Mühendisliği', fakulte: 'MMTF' },
  { kod: 'MAK', ad: 'Makine Mühendisliği', fakulte: 'MMTF' },
  { kod: 'INS', ad: 'İnşaat Mühendisliği', fakulte: 'MMTF', eposta: 'insaat@bartin.edu.tr' },
  { kod: 'MET', ad: 'Metalurji ve Malzeme Mühendisliği', fakulte: 'MMTF', eposta: 'metalurji@bartin.edu.tr' },
  { kod: 'MBG', ad: 'Moleküler Biyoloji ve Genetik', fakulte: 'FEN', eposta: 'molekuler@bartin.edu.tr' },
]

const a = (ad: string, adet?: number): Cihaz => ({ ad, adet, durum: 'aktif' })
const x = (ad: string, adet?: number): Cihaz => ({ ad, adet, durum: 'arizali' })

export const LABORATUVARLAR: Laboratuvar[] = [
  {
    id: 'bilgisayar',
    ad: 'Bilgisayar Laboratuvarı',
    kisaAd: 'Bilgisayar Yazılımı Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['BM'],
    kategori: 'Bilişim',
    aciklama:
      'Öğrencilerin temel algoritma ve programlama becerilerini, nesne yönelimli programlamayı ve veritabanı yönetim sistemlerinin tasarım ve kullanımını uygulamalı olarak öğrendiği laboratuvar.',
    kapasite: 50,
    alan: 90,
    dersler: ['Algoritmalar ve Programlama', 'Nesne Yönelimli Programlama', 'Veritabanı Yönetim Sistemleri'],
    eposta: 'bilgisayar@bartin.edu.tr',
    cihazlar: [a('Masaüstü Bilgisayar (gerekli yazılım ve donanımlarla)', 51)],
    kaynaklar: [
      'https://bilgisayar.bartin.edu.tr/arastirmalar/laboratuarlar.html',
      'https://cdn.bartin.edu.tr/bilgisayar/db5b532909c10d819022f93952207678/20242028-bilgisayar-muhendisligi-bolumu-stratejik-hedef-ve-gostergeleri.pdf',
    ],
  },
  {
    id: 'elektronik',
    ad: 'Elektronik (Devre) Laboratuvarı',
    kisaAd: 'Temel Elektronik / Devreler ve Sistemler',
    fakulte: 'MMTF',
    bolumler: ['BM', 'EEM'],
    kategori: 'Elektrik-Elektronik',
    aciklama:
      'Derslerde görülen devre çeşitlerinin kurulduğu, elektriksel ölçü aletleriyle devrelerin giriş-çıkış değerlerinin ölçüldüğü ortak laboratuvar. Bilgisayar Mühendisliğinde "Bilgisayar Donanım Laboratuvarı", EEM\'de "Circuits and Systems Lab." olarak da anılır.',
    kapasite: 60,
    alan: 150,
    dersler: ['Elektrik Devre Temelleri', 'Elektronik Devreler', 'Mikroişlemciler'],
    cihazlar: [
      a('Osiloskop'),
      a('Sinyal / Fonksiyon Jeneratörü'),
      a('Güç Kaynağı'),
      a('Multimetre'),
      a('Arduino Deney Seti'),
      a('Çeşitli Entegreler ve Sarf Malzemeleri'),
    ],
    kaynaklar: [
      'https://cdn.bartin.edu.tr/bilgisayar/db5b532909c10d819022f93952207678/20242028-bilgisayar-muhendisligi-bolumu-stratejik-hedef-ve-gostergeleri.pdf',
      'https://eee.bartin.edu.tr/Studies/circuits-and-systems-lab.html',
    ],
  },
  {
    id: 'fizik',
    ad: 'Fizik Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['BM', 'EEM', 'MAK'],
    kategori: 'Temel Bilimler',
    aciklama:
      'Fizik I ve Fizik II derslerinde görülen teorik bilgilerin deneylerle pekiştirildiği, fakültede birden fazla bölümün ortak kullandığı laboratuvar.',
    kapasite: 40,
    alan: 80,
    dersler: ['Fizik I', 'Fizik II'],
    deneyler: [
      'Sarkaç deneyleri',
      'Serbest düşme',
      'Yay ve salınım',
      'Kuvvet masası',
      'RC kondansatör deneyleri',
      'LC bobin ve indüktans',
      'Manyetik indüksiyon ve Faraday yasası',
      'Biot-Savart yasası',
      'Eş potansiyel ve elektrik alan çizgileri',
    ],
    cihazlar: [
      a('Sarkaç Sistemleri'),
      a('Serbest Düşme Seti'),
      a('Hava Rayı Seti'),
      a('Hava Masası Seti'),
      a('Denge Çubuğu Deney Seti'),
      a('Açısal Hız ve Momentum Korunumu Seti'),
      a('Selenoid Manyetik Alan (Biot-Savart) Seti'),
      a('Kondansatör İnceleme Seti'),
      a('Sinyal Jeneratörü'),
      a('Güç Kaynağı'),
      a('Manyetik Akı Ölçer'),
    ],
    kaynaklar: [
      'https://eee.bartin.edu.tr/Studies/physics-lab.html',
      'https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html',
      'https://bilgisayar.bartin.edu.tr/arastirmalar/laboratuarlar.html',
    ],
  },
  {
    id: 'talasli-imalat',
    ad: 'Talaşlı İmalat Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MAK'],
    kategori: 'İmalat',
    aciklama: 'Tornalama, frezeleme, delme ve kesme gibi talaşlı imalat işlemlerinin uygulamalı olarak yapıldığı laboratuvar.',
    cihazlar: [
      a('Masa Üstü Freze Tezgâhı'),
      a('Masa Üstü Torna Tezgâhı'),
      a('Üniversal Mekanik Tornalar'),
      a('Sütunlu Matkap'),
      a('Şerit Testere'),
      a('Daire Testere'),
      a('Zımpara Taşı'),
      a('Örtülü Elektrod Kaynak Makinesi'),
    ],
    kaynaklar: ['https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html'],
  },
  {
    id: 'enerji',
    ad: 'Enerji Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MAK'],
    kategori: 'Enerji',
    aciklama:
      'BAKKA destekli "Geleceğin Nitelikli Mühendisleri Bartın Üniversitesinde Yetişiyor" projesi kapsamında 2022 yılında kurulan; ısı transferi, akışkanlar mekaniği, soğutma ve yenilenebilir enerji deney setlerini barındıran laboratuvar.',
    cihazlar: [
      a('Çok Amaçlı Soğutma Deney Seti'),
      a('Absorbsiyonlu Soğutma Deney Seti'),
      a('Bina Cephe Deney Seti'),
      a('Rüzgâr Tüneli'),
      a('Buhar Türbini Deney Seti'),
      a('Rüzgâr ve Güneş Enerjisi Deney Seti'),
      a('Doğal ve Zorlanmış Taşınım Isı Transferi Seti'),
      a('Sıvı ve Gazlarda Isıl İletkenlik Seti'),
      a('Metal ve Yapı Malzemelerinde Isı İletimi Setleri'),
      a('Kaynama ve Yoğuşma Isı Değiştiricisi'),
      a('Işınım Deney Seti'),
      a('Jominy Deney Seti'),
      a('Hidroloji Ana Ünitesi'),
      a('Boru Basınç Kaybı Deney Cihazı'),
      a('Isı Transferi Deney Seti'),
      a('Laminer-Türbülanslı Akış Deney Seti'),
      a('Isıl İletkenlik Cihazı'),
    ],
    kaynaklar: ['https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html'],
  },
  {
    id: 'kaynak-cnc',
    ad: 'Kaynak ve CNC Simülatörü Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MAK'],
    kategori: 'İmalat',
    aciklama: 'Kaynak ve CNC tezgâh kullanımının simülatörler üzerinde güvenli bir ortamda öğretildiği eğitim laboratuvarı.',
    envanterAdi: 'Kaynak ve CNC Simülatörü Laboratuvarı',
    cihazlar: [
      a('Kaynak Simülatörü ve Ek Donanımları'),
      a('CNC Eğitim Simülatörü'),
      a('Kaynak Torç Takımı'),
      a('Kaynak Maskesi'),
      a('Kaynak Standı'),
      a('2 Ekranlı Bilgisayar'),
      a('Dizüstü Bilgisayar'),
      a('Lazer Yazıcı'),
      a('Televizyon'),
    ],
    kaynaklar: [
      'https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html',
      'https://laboratuvar.bartin.edu.tr/Arama/CihazListesi',
    ],
  },
  {
    id: 'triboloji',
    ad: 'Triboloji Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MAK'],
    kategori: 'Malzeme',
    aciklama: 'Malzemelerin aşınma, sürtünme ve yorulma davranışlarının incelendiği laboratuvar.',
    cihazlar: [
      a('Isı Modüllü Aşındırma Cihazı'),
      a('Pin on Disk Aşındırma Cihazı'),
      a('Optik Profilometre'),
      a('Dönel Eğmeli Yorulma Test Cihazı'),
      a('Bilyalı Değirmen'),
      a('Yüksek Enerjili Bilyalı Değirmen (Nano Öğütücü)'),
    ],
    kaynaklar: [
      'https://makine.bartin.edu.tr/arastirmalar/laboratuvarlar.html',
      'https://laboratuvar.bartin.edu.tr/Arama/CihazListesi',
    ],
  },
  {
    id: 'yapi',
    ad: 'Yapı Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['INS'],
    kategori: 'Yapı ve Zemin',
    aciklama:
      'Çimento, agrega, taze ve sertleşmiş beton, inşaat çeliği ve doğal taş gibi yapı malzemeleri için ulusal ve uluslararası standartların gerektirdiği deney sistemlerini barındıran laboratuvar.',
    eposta: 'insaat@bartin.edu.tr',
    deneyler: [
      'Agrega elek analizi',
      'Agrega özgül ağırlık ve su emme',
      'Prizmatik harç örneklerde eğilme ve basınç dayanımı',
      'Küp/silindir beton örneklerde eğilme ve basınç dayanımı',
      'Karot numunesi basınç dayanımı',
      'Ultrasonik ses geçiş hızı',
      'Çimento hamurunda priz süreleri',
      'Çökme (slump) ve Ve-Be deneyleri',
      'Çökme-yayılma, T500, L kutusu, V hunisi, U kutusu',
      'Taze betonda reolojik parametreler',
      'Basınçlı su ile permeabilite',
      'Alkali-silika reaksiyonu',
      'Böhme ve Los Angeles aşınma',
      'Taze betonda hava miktarı',
      'Isıl iletkenlik katsayısı',
    ],
    cihazlar: [
      a('Hassas Terazi'),
      x('Elektronik Terazi'),
      a('Elek Sarsma Tablası'),
      x('Böhme Aşındırma Cihazı'),
      x('Halkalı Öğütücü'),
      a('Kompresör'),
      a('Yüksek Sıcaklık Fırını'),
      a('Karot Cihazı'),
      a('U Kutusu'),
      a('L Kutusu'),
      a('V Hunisi'),
      a('J Halkası'),
      a('Çökme-Yayılma ve T500 Düzeneği'),
      a('Çökme (Slump) Hunisi ve Tablası'),
      a('Vicat İğnesi'),
      a('Kür Tankı'),
      a('Hızlandırılmış Kür Tankı'),
      a('Çimento Eğilme-Basma Cihazı'),
      x('Beton Presi ve Eğilme Cihazı'),
      a('Beton Mikseri'),
      x('Vakum Ekstruder'),
      a('Çimento Mikseri'),
      x('Elektronik Baskül'),
      a('Beton Reometresi'),
      a('Donatı Tespit Cihazı'),
      a('Beton Test Çekici'),
      a('Çeneli Kırıcı'),
      a('Hızlı Nem Tayin Terazisi'),
      a('Bims Blok Baskı Cihazı'),
      a('Manuel Pres'),
      a('Sarsma Tablası'),
      a('Ve-Be Cihazı'),
      a('Ultrasonik Ses Geçiş Hızı Cihazı'),
      a('Isıl İletkenlik Ölçüm Cihazı'),
      x('Metilen Mavisi Deney Düzeneği'),
      a('Beton Hava Ölçer'),
      a('Beton Permeabilite Cihazı'),
      a('Arşimet Terazisi'),
      a('Los Angeles Aşınma Cihazı'),
      a('Alkali-Silika Reaksiyon Kabini'),
      a('Özgül Ağırlık Standı'),
    ],
    kaynaklar: [
      'https://cdn.bartin.edu.tr/insaat/f99c375f-f7e7-401c-a60f-74e546d9d8ca/yapi-laboratuvari.pdf',
      'https://cdn.bartin.edu.tr/insaat/b0c966a85a376cfbc64e77db27e61fde/laboratuvar-listesi.pdf',
    ],
  },
  {
    id: 'zemin-ulastirma',
    ad: 'Zemin Mekaniği ve Ulaştırma Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['INS'],
    kategori: 'Yapı ve Zemin',
    aciklama:
      'Zemin mekaniği ve ulaştırma (karayolu üstyapısı) deneylerinin 150 m²\'lik ortak alanda yapıldığı laboratuvar. ASTM ve BS standartlarındaki rutin zemin deneyleri ile agrega, bitüm ve bitümlü karışım deneyleri yapılabilmektedir.',
    alan: 150,
    eposta: 'insaat@bartin.edu.tr',
    envanterAdi: 'Zemin Mekaniği ve Ulaştırma Laboratuvarı',
    deneyler: [
      'Su içeriği, birim hacim ağırlık, özgül ağırlık',
      'Likit, plastik ve büzülme limiti',
      'Elek ve hidrometre analizi',
      'Tek eksenli basınç ve kesme kutusu',
      'Standart ve modifiye Proktor',
      'Kaliforniya Taşıma Oranı (CBR)',
      'Ödometre ile konsolidasyon',
      'Tam otomatik üç eksenli (UU, CU, CD) deneyler',
      'Bitüm penetrasyon ve yumuşama noktası',
      'Parlama ve yanma noktası',
      'Marshall stabilite ve akma',
      'Dolaylı çekme ve nem hasarı',
      'Bitümlü sıcak karışım tasarımı',
    ],
    cihazlar: [
      a('Kesme Kutusu'),
      a('Elektronik Terazi (0,01 g)'),
      a('Tam Otomatik Üç Eksenli Deney Seti'),
      x('Zemin Tek Eksenli ve CBR Deney Cihazı'),
      a('Hidrometre Karıştırıcı'),
      a('Otomatik Hidrolik Numune Çıkarma Krikosu'),
      x('CBR Cihazı (50 kN)'),
      a('Konsolidasyon Cihazı'),
      a('Standart Proktor Tokmağı ve Kalıbı'),
      a('Modifiye Proktor Tokmağı ve Kalıbı'),
      a('Likit Limit Cihazı'),
      a('Büzülme Limiti Deney Seti'),
      a('Etüv (480 L)'),
      a('Elek Seti (300 mm)'),
      a('Yıkamalı Elek Sarsıcı'),
      a('Agrega Yassılık Kalibresi'),
      a('Bitüm Penetrasyon Cihazı'),
      a('Otomatik Yumuşama Noktası Cihazı'),
      a('Parlama ve Yanma Noktası Cihazı'),
      a('Vakum Piknometre Sistemi'),
      a('Isıtmalı Asfalt Mikseri (10 L)'),
      a('Mikser (7,5 L)'),
      a('Manuel Marshall Tokmağı'),
      a('Otomatik Marshall Tokmağı'),
      a('Marshall Stabilite ve Akma Cihazı (50 kN)'),
      a('Su Banyosu (30 L)'),
      a('Permeabilite Düzeneği'),
      a('Aşınma Cihazı'),
      x('Otomatik Zemin Kompaksiyon Cihazı'),
      a('Titreşimli Sıkıştırıcı (Kango)'),
    ],
    kaynaklar: [
      'https://cdn.bartin.edu.tr/insaat/f99c375f-f7e7-401c-a60f-74e546d9d8ca/zemin-mekanigi-laboratuvari.pdf',
      'https://cdn.bartin.edu.tr/insaat/f99c375f-f7e7-401c-a60f-74e546d9d8ca/ulastirma-laboratuvari.pdf',
    ],
  },
  {
    id: 'isil-islem',
    ad: 'Isıl İşlem Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MET'],
    kategori: 'Malzeme',
    aciklama: 'Normalizasyon, su verme, menevişleme gibi ısıl işlemlerin ve toz hazırlama çalışmalarının yapıldığı laboratuvar.',
    eposta: 'metalurji@bartin.edu.tr',
    envanterAdi: 'Isıl İşlem Laboratuvarı',
    cihazlar: [
      a('Yüksek Sıcaklık Kamara Fırını', 2),
      a('Yüksek Sıcaklık Tüp Fırını'),
      a('Etüv Fırını'),
      a('Bilyalı Öğütücü'),
    ],
    kaynaklar: ['https://laboratuvar.bartin.edu.tr/Arama/CihazListesi'],
  },
  {
    id: 'metalografi',
    ad: 'Metalografi Laboratuvarı',
    fakulte: 'MMTF',
    bolumler: ['MET'],
    kategori: 'Malzeme',
    aciklama: 'Metalografik numune hazırlama, mikroyapı inceleme, sertlik ölçümü ve mekanik testlerin yapıldığı laboratuvar.',
    eposta: 'metalurji@bartin.edu.tr',
    envanterAdi: 'Metalografi Laboratuvarı',
    cihazlar: [
      a('Metalografik Numune Kesme Cihazı'),
      a('Metalografik Numune Hassas Kesme Cihazı'),
      a('Otomatik Zımparalama ve Parlatma Cihazı'),
      a('Zımparalama ve Parlatma Cihazı'),
      a('Ters Metal Mikroskobu'),
      a('Mikrosertlik Ölçüm Cihazı'),
      a('Sertlik Ölçme Cihazı'),
      a('Üniversal Çekme-Basma Cihazı'),
      a('Mekanik Karıştırıcı'),
    ],
    kaynaklar: ['https://laboratuvar.bartin.edu.tr/Arama/CihazListesi'],
  },
  {
    id: 'mikroskop',
    ad: 'Mikroskop Laboratuvarı',
    fakulte: 'FEN',
    bolumler: ['MBG'],
    kategori: 'Biyoloji',
    aciklama: 'Mikroskop kullanımı, preparat hazırlama ve hücre incelemesi gibi temel biyoloji uygulamalarının yapıldığı öğrenci laboratuvarı.',
    sorumlu: 'Doç. Dr. Yavuz ERDEN',
    eposta: 'molekuler@bartin.edu.tr',
    envanterAdi: 'Eğitim Laboratuvarı 1',
    cihazlar: [a('Stereo Mikroskop', 2)],
    kaynaklar: ['https://laboratuvar.bartin.edu.tr/Arama/LabaratuvarSonucuArama/65'],
  },
  {
    id: 'mikrobiyoloji',
    ad: 'Mikrobiyoloji Laboratuvarı',
    fakulte: 'FEN',
    bolumler: ['MBG'],
    kategori: 'Biyoloji',
    aciklama: 'Sterilizasyon, besiyeri hazırlama, aseptik teknik, bakteriyel boyama ve büyüme deneylerinin yapıldığı öğrenci laboratuvarı.',
    sorumlu: 'Doç. Dr. Yavuz ERDEN',
    eposta: 'molekuler@bartin.edu.tr',
    envanterAdi: 'Eğitim Laboratuvarı 2',
    dersler: ['Temel Mikrobiyoloji Laboratuvarı'],
    cihazlar: [
      a('Otoklav'),
      a('Buharlı Sterilizatör'),
      a('İnkübatör'),
      a('Soğutmalı İnkübatör'),
      a('Çalkalamalı İnkübatör'),
      a('Santrifüj'),
      a('Isıtıcılı Manyetik Karıştırıcı'),
      a('Hassas Terazi'),
      a('Terazi', 2),
      a('Buzdolabı'),
    ],
    kaynaklar: ['https://laboratuvar.bartin.edu.tr/Arama/LabaratuvarSonucuArama/66'],
  },
  {
    id: 'molekuler-egitim',
    ad: 'Moleküler Biyoloji Eğitim Laboratuvarı',
    fakulte: 'FEN',
    bolumler: ['MBG'],
    kategori: 'Biyoloji',
    aciklama: 'Moleküler biyoloji ve biyokimya derslerinin uygulamalarının yapıldığı öğrenci laboratuvarı. Aynı adlı araştırma laboratuvarından ayrıdır.',
    sorumlu: 'Doç. Dr. Yavuz ERDEN',
    eposta: 'molekuler@bartin.edu.tr',
    envanterAdi: 'Eğitim Laboratuvarı 3',
    cihazlar: [
      a('Otoklav'),
      a('Soğutmalı Santrifüj'),
      a('SpeedVac'),
      a('Çeker Ocak'),
      a('Vorteks'),
      a('pH Metre'),
      a('Hassas Terazi'),
      a('Pastör Fırını'),
      a('Su Banyosu'),
      a('Saf Su Cihazı'),
      a('Dondurucu'),
    ],
    kaynaklar: ['https://laboratuvar.bartin.edu.tr/Arama/LabaratuvarSonucuArama/67'],
  },
]

export const bolumAdi = (kod: string) => BOLUMLER.find((b) => b.kod === kod)?.ad ?? kod
export const labBul = (id: string) => LABORATUVARLAR.find((l) => l.id === id)
export const toplamCihaz = (l: Laboratuvar) => l.cihazlar.reduce((s, c) => s + (c.adet ?? 1), 0)
