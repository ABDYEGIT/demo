# FabrikaPanel

Orta ölçekli üretici fabrikalar için **modüler SaaS platformu — satış/demo prototipi**.
Kurgu: Çerkezköy'de tekstil/plastik karışık bir fabrika ("Örnek Tekstil A.Ş."). Tüm veriler mock'tur;
kimlik doğrulama ve harici servis entegrasyonu yoktur — her şey lokalde çalışır.

## Kurulum

Gereksinim: Node.js 18+ (test edilen: 22).

```bash
npm install
npx prisma migrate dev   # SQLite veritabanını oluşturur (prisma/dev.db)
npm run seed             # gerçekçi demo verisini kurar
npm run dev              # http://localhost:3000
```

- `npm run seed` her çalıştığında **tüm veriyi sıfırlayıp yeniden kurar** (aynı hikâye, deterministik RNG).
- Aynı sıfırlama, arayüzden **Veri Yönetimi → "Verileri sıfırla (seed)"** butonuyla da yapılabilir.
- Veritabanı dosya tabanlıdır (`prisma/dev.db`); ek kurulum gerektirmez.

## Rol değiştirici (auth yerine)

Sağ üstteki açılır menüden rol seçilir; menü ve erişilebilir ekranlar rolle birlikte değişir:

| Rol | Erişim |
|---|---|
| **Patron** | Patron Paneli, Sipariş Portali (önizleme), Duruş Analizi + kilitli modüller (salt okunur ağırlıklı) |
| **Planlama** | Her şey + Veri Yönetimi |
| **Operatör** | Sadece Duruş Kaydı (tablet modu) |
| **Müşteri (Portal)** | Sadece Sipariş Portali — "Nordwind GmbH" olarak görür, arayüz müşterinin dilinde (Almanca) |

Yetkisiz bir adrese gidilirse kullanıcı kendi ana ekranına yönlendirilir.

## Ekranlar

| Adres | Ekran | İçerik |
|---|---|---|
| `/panel` | **Patron Paneli** | 4 KPI kartı (bu ay ciro ₺+€, açık sipariş adet/tutar, geciken sipariş, dünkü ortalama OEE), son 30 gün ciro grafikleri, sipariş durum dağılımı, en kötü 5 makine, geçerliliği yaklaşan belgeler |
| `/panel/ozet` | **Haftalık Özet (PDF Önizleme)** | WhatsApp'a gidecek tek sayfalık raporun önizlemesi (paneldeki butondan açılır) |
| `/portal` | **Sipariş Portali** | Müşterinin kendi siparişleri: durum çubuğu (beklemede → sevk edildi), termin, gecikme rozeti, sipariş kalemleri. Arayüz dili müşteri kaydındaki dile göre (tr/en/de). İç roller sağ üstten istediği müşterinin gözünden önizler. White-label logo alanı vardır |
| `/durus` | **Duruş Kaydı (Operatör)** | Tablet için: makine kartları (canlı durum + kronometre) → DURDU → kategorili büyük neden kartları → opsiyonel not → kaydet. Açık duruş ÇALIŞIYOR butonuyla kapatılır |
| `/durus/analiz` | **Duruş Analizi** | Tarih aralığı + makine + vardiya filtresi; duruş nedenleri Pareto'su, makine bazlı OEE tablosu (kullanılabilirlik × performans × kalite), vardiya karşılaştırması, günlük OEE trendi |
| `/veri` | **Veri Yönetimi** | Tüm çekirdek tablolar için CRUD: arama, sıralama, satır içi düzenleme (hücreye tıkla), ekleme, silme (onaylı), CSV içe/dışa aktarma, seed sıfırlama |
| `/kilitli/…` | **Kilitli modüller** | Bakım, Kalıp Sicili, Denetim Kokpiti, Eğitim/İSG, RFQ Satınalma, Numune Takibi — "pakete dahil değil" sayfası + modül tanıtımı + temsili ekran görüntüsü (satış stratejisinin parçası) |

## Demo hikâyesi (seed verisi)

- 12 müşteri (6 yurt dışı: Almanya, Hollanda, Polonya, Avusturya, Estonya, Fransa), 25 ürün, 15 makine (Ekstrüzyon + Konfeksiyon hatları), 40 personel, 12 belge, 10 duruş nedeni
- 60 sipariş son 90 güne yayılmış; **8'i termini geçmiş** → panelde kırmızı görünür
- 3 belgenin geçerliliği önümüzdeki 30 gün içinde doluyor → panelde uyarı listesi
- Son 30 gün için ~290 duruş kaydı + günlük üretim kayıtları; OEE %55–80 bandında dalgalanır
- **EKS-03 (Ekstrüder 3, Yerli Hat)** bilerek kötü performanslıdır — analiz ekranında hikâye anlatır
- Seed 1 adet **açık duruş** bırakır (KNF-01, kalıp değişimi) — operatör ekranında kronometre canlı görünür

## OEE hesabı

- **Kullanılabilirlik** = (planlı süre − duruş) / planlı süre (vardiya 480 dk)
- **Performans** = üretilen / (çalışılan sürede ideal hızda üretilebilecek adet)
- **Kalite** = (üretilen − hatalı) / üretilen
- **OEE** = üçünün çarpımı

## CSV içe/dışa aktarma

Her tabloda **CSV Dışa Aktar** (noktalı virgül ayraçlı, BOM'lu — Türkçe Excel ile uyumlu) ve
**CSV İçe Aktar** (dosya → kolon eşleme önizlemesi → satır satır doğrulama → onay) bulunur.
Dışa aktarılan dosya, aynı formatta yeniden içe aktarılabilir.

Kurallar:

- Ayraç `;` veya `,` olabilir; ilk satır başlıktır. Başlıklar kolon etiketiyle eşleşirse otomatik eşlenir.
- Tarihler `GG.AA.YYYY` veya `YYYY-AA-GG`; sayılar `1.234,56` veya `1234.56` yazımıyla kabul edilir.
- FK kolonları ilişkili kaydın anahtarını alır: siparişte **müşteri adı**, belgede **personel sicil no**.
- Hatalı satırlar aktarım öncesi listelenir; onaylanırsa yalnızca geçerli satırlar eklenir.

Örnek — `urunler.csv`:

```csv
Kod;Ad;Birim;Kategori
FLM-150;UV Katkılı Sera Filmi 150µ;kg;Film
TSK-5060;Baskılı Alışveriş Poşeti 50x60;adet;Konfeksiyon
```

Örnek — `siparisler.csv`:

```csv
Sipariş No;Müşteri;Tarih;Termin;Durum;Tutar;Para Birimi
SIP-2026-0100;Nordwind GmbH;01.07.2026;15.08.2026;beklemede;12.500,00;EUR
SIP-2026-0101;Aksoy Tekstil San. Tic. A.Ş.;02.07.2026;20.08.2026;uretimde;485.000,00;TRY
```

Örnek — `belgeler.csv`:

```csv
Ad;Tip;Geçerlilik Tarihi;Sorumlu
Yeni Forklift Ehliyeti;sertifika;01.10.2026;P-1004
```

## Teknik notlar

- **Next.js 14 (App Router) + TypeScript**, **SQLite + Prisma**, **Tailwind CSS**, **Recharts**
- Modül klasörleri ayrık: `src/app/(modules)/panel`, `/portal`, `/durus`, `/veri`, `/kilitli`
- Veri erişimi server component + server action + route handler ile; CRUD/CSV uçları `src/app/api/veri/…`
- Rol, `fp_role` çerezinde tutulur; menü ve sayfa korumaları sunucu tarafında uygulanır
- Para/tarih formatları `tr-TR` (₺/€ ayrımı sipariş kaydındaki para biriminden gelir)
- Sipariş kalemleri portalda görüntülenir; Veri Yönetimi'ndeki sipariş CRUD'u başlık alanlarını kapsar (kalem düzenleme bu prototipin kapsamı dışında)
- Grafik seri renkleri koyu zemin üzerinde renk körlüğü/kontrast doğrulamasından geçirilmiştir
