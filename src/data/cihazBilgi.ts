/**
 * Line icon + one-line "what is it for" text for each device, matched by
 * keywords in the device name. The descriptions are general information
 * (the university's inventory lists names only). Unknown devices get a
 * neutral icon and no description.
 */

/** 24×24 stroke paths */
export const IKON = {
  kap: 'M7 8h10v12H7zM9 8V5h6v3M12 11a3 3 0 100 6 3 3 0 000-6M12 13v1.5',
  buhar: 'M4 11h16v9H4zM8 8c0-1.2 1-1.2 1-2.4M12 8c0-1.2 1-1.2 1-2.4M16 8c0-1.2 1-1.2 1-2.4M8 15h8',
  dolap: 'M5 3h14v18H5zM5 9h14M5 15h14M16 6h.01',
  soguk: 'M5 3h14v18H5zM12 7v10M8 9.5l8 5M16 9.5l-8 5',
  calkala: 'M4 16h16v4H4zM7 16v-5h10v5M3 11l2-2M21 11l-2-2M9 8l1-2M15 8l-1-2',
  donme: 'M12 4a8 8 0 100 16 8 8 0 000-16M12 12V6M12 12l5 3M12 12l-5 3',
  karistir: 'M3 19h18v2H3zM8 4h8M10 4v5l-4 8h12l-4-8V4M9 14h6',
  terazi: 'M4 20h16M6 20v-3h12v3M8 17V8h8v9M10 12h4',
  kefe: 'M12 4v15M6 20h12M4 8h16M4 8l-2 6h4zM20 8l-2 6h4z',
  buzdolabi: 'M6 2h12v20H6zM6 10h12M9 5v2M9 13v3',
  mikroskop: 'M6 21h12M9 21v-3a6 6 0 0010-4.5M11 3l3 1.5-3 6-3-1.5zM10 10l2 4M14 14a3 3 0 11-3-3',
  ekran: 'M3 4h18v12H3zM8 20h8M12 16v4',
  dalga: 'M3 5h18v14H3zM5 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0',
  devre: 'M7 7h10v10H7zM4 9h3M4 15h3M17 9h3M17 15h3M9 4v3M15 4v3M9 17v3M15 17v3',
  simsek: 'M13 2L4 14h7l-1 8 9-12h-7z',
  firin: 'M4 6h16v14H4zM4 10h16M8 14h8M8 17h5M9 3c0 1-1 1-1 2M15 3c0 1-1 1-1 2',
  pres: 'M5 3h14M7 3v4h10V3M12 7v5M8 12h8v3H8zM5 21h14M7 15v6M17 15v6',
  disli: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  kaynak: 'M3 21l7-7M10 14l3-3 4 4-3 3zM14 4l2 2M18 3v3M21 7h-3M15 9l2-2',
  elek: 'M4 5h16l-2 5H6zM6 10l2 5h8l2-5M8 15l1 5h6l1-5M8 7h1M12 7h1M16 7h1',
  tup: 'M9 3h6M10 3v7L5 19a1 1 0 001 2h12a1 1 0 001-2l-5-9V3M7.5 15h9',
  ruzgar: 'M3 8h11a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7',
  gunes: 'M12 7a5 5 0 100 10 5 5 0 000-10M12 1v2M12 21v2M3 12H1M23 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  sarkac: 'M4 3h16M12 3v12M12 15a3 3 0 100 6 3 3 0 000-6M8 3l4 12',
  isi: 'M10 4a2 2 0 014 0v10a4 4 0 11-4 0zM12 9v8',
  kalip: 'M5 6h14v12H5zM5 10h14M9 6v12M15 6v12',
  testere: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 8a4 4 0 100 8 4 4 0 000-8M12 3v2M21 12h-2M12 21v-2M3 12h2',
  genel: 'M9 3h6M10 3v6L4 19a1 1 0 001 2h14a1 1 0 001-2L14 9V3',
} as const

type Kural = [RegExp, keyof typeof IKON, string?]

const KURALLAR: Kural[] = [
  [/kompresör/, 'ruzgar', 'Deney düzeneklerine basınçlı hava sağlar.'],
  [/jominy/, 'firin', 'Çeliğin su vermede sertleşebilirliğini ölçer.'],
  [/karot/, 'testere', 'Betondan silindirik numune (karot) alır.'],
  [/donatı tespit/, 'devre', 'Beton içindeki donatının yerini ve örtü kalınlığını bulur.'],
  [/test çekici/, 'disli', 'Betonun yüzey sertliğinden basınç dayanımını tahmin eder.'],
  [/ultrasonik/, 'dalga', 'Ses geçiş hızıyla malzeme içindeki boşluk ve çatlakları değerlendirir.'],
  [/boru|akış/, 'ruzgar', 'Akışkanlar mekaniği deneyleri için kullanılır.'],
  [/özgül ağırlık/, 'kefe', 'Malzemelerin özgül ağırlığının belirlenmesinde kullanılır.'],
  [/yassılık/, 'elek', 'Agrega tanelerinin yassılık indeksini belirler.'],
  [/cephe|iletkenlik|iletimi|ışınım/, 'isi', 'Isı transferi ve yalıtım konularında deney yapılmasını sağlar.'],
  [/otoklav/, 'kap', 'Basınçlı buharla besiyerlerini ve malzemeleri steril eder.'],
  [/sterilizat/, 'buhar', 'Cam malzeme ve aletleri buharla sterilize eder.'],
  [/soğutmalı inkübatör/, 'soguk', 'Oda sıcaklığının altındaki inkübasyonlar için soğutmalı kabin.'],
  [/çalkalamalı/, 'calkala', 'Sıvı kültürleri ısıtırken sürekli çalkalar.'],
  [/inkübatör/, 'dolap', 'Kültürleri sabit sıcaklıkta büyütmek için kullanılır.'],
  [/santrifüj|speedvac/, 'donme', 'Örnekleri yüksek devirde döndürerek bileşenlerine ayırır.'],
  [/vorteks/, 'donme', 'Tüplerdeki küçük hacimli sıvıları hızla karıştırır.'],
  [/manyetik karıştırıcı/, 'karistir', 'Çözeltileri ısıtırken manyetik çubukla karıştırır.'],
  [/mikser|karıştırıcı/, 'karistir', 'Malzemeleri standart hız ve sürede homojen biçimde karıştırır.'],
  [/hassas terazi|0,01 g|nem tayin/, 'terazi', 'Hassas tartım yapar; küçük kütleleri yüksek doğrulukla ölçer.'],
  [/terazi|baskül/, 'kefe', 'Genel amaçlı tartım için kullanılır.'],
  [/buzdolabı|dondurucu/, 'buzdolabi', 'Örnek ve sarf malzemelerinin soğukta saklanması için.'],
  [/mikrosko/, 'mikroskop', 'Numunelerin büyütülerek incelenmesini sağlar.'],
  [/profilometre/, 'mikroskop', 'Yüzey pürüzlülüğünü temassız, optik olarak ölçer.'],
  [/bilgisayar|televizyon|yazıcı/, 'ekran', 'Yazılım uygulamaları, sunum ve çıktı için kullanılır.'],
  [/simülatör/, 'ekran', 'Gerçek tezgâh ve ekipmanı güvenli bir sanal ortamda kullanmayı öğretir.'],
  [/osiloskop/, 'dalga', 'Elektrik sinyallerinin zamana göre değişimini ekranda gösterir.'],
  [/jeneratör/, 'dalga', 'Devre deneyleri için farklı dalga biçimlerinde sinyal üretir.'],
  [/multimetre|akı ölçer/, 'devre', 'Gerilim, akım ve direnç gibi büyüklükleri ölçer.'],
  [/arduino|entegre|kondansatör/, 'devre', 'Devre kurma ve mikrodenetleyici uygulamaları için kullanılır.'],
  [/güç kaynağı/, 'simsek', 'Devrelere ayarlanabilir, kararlı gerilim ve akım sağlar.'],
  [/rüzgâr ve güneş/, 'gunes', 'Yenilenebilir enerji dönüşümünü uygulamalı olarak gösterir.'],
  [/rüzgâr tüneli/, 'ruzgar', 'Cisimler etrafındaki hava akışını ve kuvvetleri incelemeye yarar.'],
  [/sertlik|aşın|aşınma|yorulma|pin on disk|böhme|los angeles/, 'disli', 'Malzemelerin sertlik, aşınma ya da yorulma davranışını ölçer.'],
  [/fırın|etüv|kamara/, 'firin', 'Numuneleri kontrollü sıcaklıkta ısıtır, kurutur veya ısıl işler.'],
  [/ısı|ısıl|soğutma|buhar türbini|taşınım|ışınım|yoğuşma|kaynama/, 'isi', 'Isı transferi ve termodinamik konularında deney yapılmasını sağlar.'],
  [/\bpres|çekme|basma|ekstruder|eğilme|cbr|marshall|kriko/, 'pres', 'Numunelere kontrollü kuvvet uygulayarak dayanımını ölçer.'],
  [/kaynak|torç|elektrod/, 'kaynak', 'Kaynak uygulamaları ve güvenli çalışma için kullanılır.'],
  [/torna|freze|matkap|zımpara|parlatma|kesme|testere|taşı/, 'testere', 'Numune ve parçaların işlenmesi, kesilmesi ya da yüzeyinin hazırlanması için.'],
  [/elek|sarsma|sarsıcı/, 'elek', 'Taneli malzemeleri boyutlarına göre ayırır.'],
  [/değirmen|öğütücü|kırıcı/, 'donme', 'Malzemeleri öğüterek toz ya da ince taneli hâle getirir.'],
  [/proktor|kompaksiyon|tokmağı|kango|sıkıştırıcı|kalıb|blok/, 'kalip', 'Zemin ve karışımları standart enerjiyle sıkıştırarak numune hazırlar.'],
  [/sarkaç|serbest düşme|hava rayı|hava masası|denge|momentum|arşimet|biot|selenoid/, 'sarkac', 'Temel fizik yasalarını deneyle gözlemlemeyi sağlar.'],
  [/ph metre/, 'tup', 'Çözeltilerin asitlik/bazlık derecesini ölçer.'],
  [/su banyosu|saf su|çeker ocak|kür tankı|hidroloji|piknometre|hidrometre|permeabilite|reometre|hava ölçer|penetrasyon|yumuşama|parlama|vicat|likit limit|büzülme|konsolidasyon|kesme kutusu|üç eksenli|metilen|reaksiyon|slump|çökme|ve-be|huni|kutusu|halkası/, 'tup', 'Standartlara uygun malzeme deneylerinde kullanılır.'],
]

export function cihazBilgi(ad: string): { ikon: string; not?: string } {
  const a = ad.toLocaleLowerCase('tr-TR')
  const k = KURALLAR.find(([re]) => re.test(a))
  return k ? { ikon: IKON[k[1]], not: k[2] } : { ikon: IKON.genel }
}
