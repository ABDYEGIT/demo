/**
 * FabrikaPanel demo seed çekirdeği — hem `npm run seed` hem /api/seed bunu kullanır.
 * Çalıştığında tüm veriyi sıfırlayıp yeniden kurar. RNG seed'li olduğu için
 * hikâye her seferinde aynıdır; tarihler "bugüne" göre üretilir.
 */
import type { PrismaClient } from "@prisma/client";
// Deterministik RNG (mulberry32)
function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = mulberry32(20260723);
const ri = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

let now = new Date();
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysAgo = (n: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d;
};
const daysAhead = (n: number) => daysAgo(-n);

export async function runSeed(prisma: PrismaClient) {
  // Her çağrıda aynı hikâyeyi üretmek için RNG'yi ve referans zamanı sıfırla
  rnd = mulberry32(20260723);
  now = new Date();

  // Sıfırla (FK sırasına dikkat)
  await prisma.downtimeEvent.deleteMany();
  await prisma.productionRecord.deleteMany();
  await prisma.downtimeReason.deleteMany();
  await prisma.document.deleteMany();
  await prisma.orderLine.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.employee.deleteMany();
  // SQLite autoincrement sayaçlarını sıfırla — ID'ler her seed'de 1'den başlasın
  await prisma.$executeRawUnsafe("DELETE FROM sqlite_sequence").catch(() => {});

  // ---------------- Müşteriler ----------------
  const customerData = [
    { ad: "Nordwind GmbH", ulke: "Almanya", iletisimKisi: "Stefan Krüger", eposta: "s.krueger@nordwind.de", dil: "de" },
    { ad: "Van der Berg Textiel B.V.", ulke: "Hollanda", iletisimKisi: "Pieter van der Berg", eposta: "pieter@vdbtextiel.nl", dil: "en" },
    { ad: "Wisła Opakowania Sp. z o.o.", ulke: "Polonya", iletisimKisi: "Agnieszka Nowak", eposta: "a.nowak@wisla-opak.pl", dil: "en" },
    { ad: "Alpenfolie AG", ulke: "Avusturya", iletisimKisi: "Markus Leitner", eposta: "m.leitner@alpenfolie.at", dil: "de" },
    { ad: "Baltic Pack OÜ", ulke: "Estonya", iletisimKisi: "Kristjan Tamm", eposta: "kristjan@balticpack.ee", dil: "en" },
    { ad: "Lyon Emballage SARL", ulke: "Fransa", iletisimKisi: "Claire Dubois", eposta: "c.dubois@lyonemball.fr", dil: "en" },
    { ad: "Aksoy Tekstil San. Tic. A.Ş.", ulke: "Türkiye", iletisimKisi: "Murat Aksoy", eposta: "murat.aksoy@aksoytekstil.com.tr", dil: "tr" },
    { ad: "Meriç Ambalaj Ltd. Şti.", ulke: "Türkiye", iletisimKisi: "Elif Meriç", eposta: "elif@mericambalaj.com", dil: "tr" },
    { ad: "Çorlu Plastik Sanayi A.Ş.", ulke: "Türkiye", iletisimKisi: "Hakan Yıldırım", eposta: "h.yildirim@corluplastik.com.tr", dil: "tr" },
    { ad: "Ege Konfeksiyon Dış Tic. Ltd.", ulke: "Türkiye", iletisimKisi: "Zeynep Demirtaş", eposta: "zeynep@egekonfeksiyon.com", dil: "tr" },
    { ad: "Karadeniz Tarım Ürünleri Koop.", ulke: "Türkiye", iletisimKisi: "İsmail Karahan", eposta: "ismail@kartarim.org.tr", dil: "tr" },
    { ad: "Anadolu Sera Sistemleri A.Ş.", ulke: "Türkiye", iletisimKisi: "Fatma Özkan", eposta: "f.ozkan@anadolusera.com.tr", dil: "tr" },
  ];
  const customers = [];
  for (const c of customerData) customers.push(await prisma.customer.create({ data: c }));

  // ---------------- Ürünler ----------------
  const productData = [
    { kod: "FLM-050", ad: "Şeffaf LDPE Film 50µ", birim: "kg", kategori: "Film" },
    { kod: "FLM-080", ad: "Şeffaf LDPE Film 80µ", birim: "kg", kategori: "Film" },
    { kod: "FLM-100", ad: "UV Katkılı Sera Filmi 100µ", birim: "kg", kategori: "Film" },
    { kod: "FLM-120", ad: "UV Katkılı Sera Filmi 120µ", birim: "kg", kategori: "Film" },
    { kod: "SHR-023", ad: "Shrink Film 23µ", birim: "kg", kategori: "Film" },
    { kod: "STR-017", ad: "Streç Film 17µ (El Tipi)", birim: "rulo", kategori: "Film" },
    { kod: "STR-023", ad: "Streç Film 23µ (Makine Tipi)", birim: "rulo", kategori: "Film" },
    { kod: "TRB-040", ad: "PE Boru Koruma Kılıfı 40cm", birim: "m", kategori: "Ekstrüzyon" },
    { kod: "TRB-060", ad: "PE Boru Koruma Kılıfı 60cm", birim: "m", kategori: "Ekstrüzyon" },
    { kod: "BGF-100", ad: "Big Bag İç Astarı 100x100", birim: "adet", kategori: "Konfeksiyon" },
    { kod: "BGF-120", ad: "Big Bag İç Astarı 120x120", birim: "adet", kategori: "Konfeksiyon" },
    { kod: "TSK-3040", ad: "Baskılı Alışveriş Poşeti 30x40", birim: "adet", kategori: "Konfeksiyon" },
    { kod: "TSK-4050", ad: "Baskılı Alışveriş Poşeti 40x50", birim: "adet", kategori: "Konfeksiyon" },
    { kod: "CNT-6080", ad: "Çöp Torbası Jumbo 60x80", birim: "koli", kategori: "Konfeksiyon" },
    { kod: "CNT-7290", ad: "Çöp Torbası Endüstriyel 72x90", birim: "koli", kategori: "Konfeksiyon" },
    { kod: "KMS-STD", ad: "Kumaş Koruma Kılıfı Standart", birim: "adet", kategori: "Tekstil" },
    { kod: "KMS-XL", ad: "Kumaş Koruma Kılıfı XL", birim: "adet", kategori: "Tekstil" },
    { kod: "DKM-200", ad: "Dokuma PP Çuval 50kg", birim: "adet", kategori: "Tekstil" },
    { kod: "DKM-201", ad: "Dokuma PP Çuval 25kg Lamineli", birim: "adet", kategori: "Tekstil" },
    { kod: "JEO-150", ad: "Jeomembran 1.5mm", birim: "m2", kategori: "Ekstrüzyon" },
    { kod: "JEO-200", ad: "Jeomembran 2.0mm", birim: "m2", kategori: "Ekstrüzyon" },
    { kod: "MSF-ANT", ad: "Antistatik Masura Filmi", birim: "kg", kategori: "Film" },
    { kod: "PLT-ORT", ad: "Palet Örtüsü 120x100x150", birim: "adet", kategori: "Konfeksiyon" },
    { kod: "ZBL-DAR", ad: "Zirai Balya Naylonu Dar", birim: "rulo", kategori: "Film" },
    { kod: "ZBL-GEN", ad: "Zirai Balya Naylonu Geniş", birim: "rulo", kategori: "Film" },
  ];
  const products = [];
  for (const p of productData) products.push(await prisma.product.create({ data: p }));

  // ---------------- Makineler ----------------
  const machineData = [
    { kod: "EKS-01", ad: "Ekstrüder 1 (Reifenhäuser)", hat: "Ekstrüzyon", tip: "Blown Film", devreyeAlmaYili: 2014 },
    { kod: "EKS-02", ad: "Ekstrüder 2 (Windmöller)", hat: "Ekstrüzyon", tip: "Blown Film", devreyeAlmaYili: 2018 },
    { kod: "EKS-03", ad: "Ekstrüder 3 (Yerli Hat)", hat: "Ekstrüzyon", tip: "Blown Film", devreyeAlmaYili: 2009 },
    { kod: "EKS-04", ad: "Ekstrüder 4 (Cast Hat)", hat: "Ekstrüzyon", tip: "Cast Film", devreyeAlmaYili: 2021 },
    { kod: "EKS-05", ad: "Geri Dönüşüm Granül Hattı", hat: "Ekstrüzyon", tip: "Granül", devreyeAlmaYili: 2016 },
    { kod: "BSK-01", ad: "Flekso Baskı 6 Renk", hat: "Ekstrüzyon", tip: "Baskı", devreyeAlmaYili: 2019 },
    { kod: "BSK-02", ad: "Flekso Baskı 4 Renk", hat: "Ekstrüzyon", tip: "Baskı", devreyeAlmaYili: 2012 },
    { kod: "KES-01", ad: "Kesim-Sarım 1", hat: "Konfeksiyon", tip: "Kesim", devreyeAlmaYili: 2015 },
    { kod: "KES-02", ad: "Kesim-Sarım 2", hat: "Konfeksiyon", tip: "Kesim", devreyeAlmaYili: 2017 },
    { kod: "KNF-01", ad: "Poşet Kesim-Yapıştırma 1", hat: "Konfeksiyon", tip: "Konfeksiyon", devreyeAlmaYili: 2016 },
    { kod: "KNF-02", ad: "Poşet Kesim-Yapıştırma 2", hat: "Konfeksiyon", tip: "Konfeksiyon", devreyeAlmaYili: 2020 },
    { kod: "KNF-03", ad: "Çuval Dikim Hattı", hat: "Konfeksiyon", tip: "Dikim", devreyeAlmaYili: 2013 },
    { kod: "DKM-01", ad: "Dokuma Tezgâhı Grubu A", hat: "Konfeksiyon", tip: "Dokuma", devreyeAlmaYili: 2011 },
    { kod: "DKM-02", ad: "Dokuma Tezgâhı Grubu B", hat: "Konfeksiyon", tip: "Dokuma", devreyeAlmaYili: 2011 },
    { kod: "LAM-01", ad: "Laminasyon Hattı", hat: "Konfeksiyon", tip: "Laminasyon", devreyeAlmaYili: 2022 },
  ];
  const machines = [];
  for (const m of machineData) machines.push(await prisma.machine.create({ data: m }));
  const badMachine = machines.find((m) => m.kod === "EKS-03")!; // bilerek kötü performanslı

  // ---------------- Personel ----------------
  const firstNames = ["Ahmet","Mehmet","Mustafa","Ali","Hüseyin","Hasan","İbrahim","Osman","Yusuf","Murat","Emre","Burak","Serkan","Volkan","Tolga","Kemal","Ayşe","Fatma","Emine","Hatice","Zeynep","Elif","Meryem","Özlem","Sevgi","Derya","Gül","Esra","Selin","Büşra","Ramazan","Şükrü","Erdal","Cengiz","Levent","Ferhat","Gökhan","Uğur","Sinan","Bülent"];
  const lastNames = ["Yılmaz","Kaya","Demir","Çelik","Şahin","Yıldız","Yıldırım","Öztürk","Aydın","Özdemir","Arslan","Doğan","Kılıç","Aslan","Çetin","Kara","Koç","Kurt","Özkan","Şimşek","Polat","Erdoğan","Güneş","Akın","Bulut","Tekin","Korkmaz","Acar","Ünal","Bozkurt","Keskin","Turan","Yavuz","Sarı","Ateş","Uçar","Güler","Taş","Avcı","Aktaş"];
  const bolumler = [
    { bolum: "Ekstrüzyon", pozisyonlar: ["Operatör", "Vardiya Ustası", "Hat Sorumlusu"] },
    { bolum: "Konfeksiyon", pozisyonlar: ["Operatör", "Vardiya Ustası", "Hat Sorumlusu"] },
    { bolum: "Kalite", pozisyonlar: ["Kalite Kontrol Elemanı", "Kalite Şefi"] },
    { bolum: "Bakım", pozisyonlar: ["Bakım Teknisyeni", "Bakım Şefi"] },
    { bolum: "Planlama", pozisyonlar: ["Planlama Uzmanı", "Planlama Şefi"] },
    { bolum: "Depo/Sevkiyat", pozisyonlar: ["Depo Elemanı", "Forklift Operatörü"] },
    { bolum: "İdari", pozisyonlar: ["Muhasebe Uzmanı", "İK Uzmanı", "Genel Müdür"] },
  ];
  const employees = [];
  for (let i = 0; i < 40; i++) {
    const b = bolumler[i % bolumler.length];
    employees.push(
      await prisma.employee.create({
        data: {
          ad: `${firstNames[i]} ${lastNames[(i * 7 + 3) % lastNames.length]}`,
          sicilNo: `P-${String(1001 + i)}`,
          bolum: b.bolum,
          vardiya: ["A", "B", "C"][i % 3],
          pozisyon: pick(b.pozisyonlar),
        },
      })
    );
  }
  const operators = employees.filter((e) => e.bolum === "Ekstrüzyon" || e.bolum === "Konfeksiyon");

  // ---------------- Belgeler ----------------
  const docData: { ad: string; tip: string; gecerlilikTarihi: Date }[] = [
    { ad: "ISO 9001:2015 Kalite Belgesi", tip: "sertifika", gecerlilikTarihi: daysAhead(12) }, // yaklaşan
    { ad: "ISO 14001 Çevre Yönetim Belgesi", tip: "sertifika", gecerlilikTarihi: daysAhead(25) }, // yaklaşan
    { ad: "Forklift Operatör Ehliyeti — S. Polat", tip: "sertifika", gecerlilikTarihi: daysAhead(6) }, // yaklaşan
    { ad: "Gıda Teması Uygunluk Sertifikası", tip: "sertifika", gecerlilikTarihi: daysAhead(140) },
    { ad: "CE Uygunluk Beyanı — Jeomembran", tip: "sertifika", gecerlilikTarihi: daysAhead(300) },
    { ad: "Yangın Söndürme Sistemleri Periyodik Kontrol", tip: "sertifika", gecerlilikTarihi: daysAhead(85) },
    { ad: "Ekstrüder Devreye Alma Prosedürü", tip: "prosedur", gecerlilikTarihi: daysAhead(400) },
    { ad: "Kalıp Değişim Prosedürü", tip: "prosedur", gecerlilikTarihi: daysAhead(365) },
    { ad: "İş Kazası Acil Durum Prosedürü", tip: "prosedur", gecerlilikTarihi: daysAhead(200) },
    { ad: "Flekso Baskı Renk Ayar Talimatı", tip: "talimat", gecerlilikTarihi: daysAhead(180) },
    { ad: "Hammadde Kabul Kontrol Talimatı", tip: "talimat", gecerlilikTarihi: daysAhead(120) },
    { ad: "Vardiya Teslim Talimatı", tip: "talimat", gecerlilikTarihi: daysAhead(250) },
  ];
  for (const d of docData) {
    await prisma.document.create({
      data: { ...d, sorumluId: pick(employees.filter((e) => ["Kalite", "İdari", "Bakım"].includes(e.bolum))).id },
    });
  }

  // ---------------- Siparişler ----------------
  const statuses = ["beklemede", "uretimde", "kalitede", "sevkeHazir", "sevkEdildi"];
  let orderSeq = 1;
  const orders = [];
  for (let i = 0; i < 60; i++) {
    const customer = customers[i % customers.length]; // herkese ~5 sipariş
    const tarih = daysAgo(ri(0, 90));
    const isOverdue = i < 8; // ilk 8 sipariş termini geçmiş olacak
    const terminTarihi = isOverdue ? daysAgo(ri(2, 20)) : daysAhead(ri(3, 45));
    let durum: string;
    if (isOverdue) durum = pick(["beklemede", "uretimde", "uretimde", "kalitede"]);
    else durum = statuses[i % statuses.length];
    const paraBirimi = customer.ulke === "Türkiye" ? "TRY" : "EUR";

    const lineCount = ri(1, 4);
    const lineData: { productId: number; miktar: number; birimFiyat: number }[] = [];
    for (let l = 0; l < lineCount; l++) {
      const product = pick(products);
      const miktar = ri(2, 40) * 25; // 50 - 1000 arası
      // EUR fiyatları TL'ye göre ~1/48 bandında
      const birimFiyat =
        paraBirimi === "TRY" ? ri(40, 900) + [0, 0.25, 0.5, 0.75][ri(0, 3)] : Math.round((ri(40, 900) / 48) * 100) / 100;
      lineData.push({ productId: product.id, miktar, birimFiyat });
    }
    const tutar = Math.round(lineData.reduce((s, l) => s + l.miktar * l.birimFiyat, 0) * 100) / 100;
    const order = await prisma.order.create({
      data: {
        no: `SIP-2026-${String(orderSeq++).padStart(4, "0")}`,
        customerId: customer.id,
        tarih,
        terminTarihi,
        durum,
        tutar,
        paraBirimi,
        lines: { create: lineData },
      },
    });
    orders.push(order);
  }

  // ---------------- Duruş nedenleri ----------------
  const reasonData = [
    { kod: "ARZ-MEK", ad: "Mekanik Arıza", kategori: "ariza" },
    { kod: "ARZ-ELK", ad: "Elektrik/Elektronik Arıza", kategori: "ariza" },
    { kod: "ARZ-ISI", ad: "Isıtıcı/Rezistans Arızası", kategori: "ariza" },
    { kod: "KLP-DGS", ad: "Kalıp Değişimi", kategori: "kalipDegisimi" },
    { kod: "KLP-AYR", ad: "Kalıp Ayarı / Deneme", kategori: "kalipDegisimi" },
    { kod: "MLZ-HAM", ad: "Hammadde Bekleme", kategori: "malzemeBekleme" },
    { kod: "MLZ-BOB", ad: "Bobin/Masura Bekleme", kategori: "malzemeBekleme" },
    { kod: "OPR-YOK", ad: "Operatör Yok / Mola", kategori: "operatorYok" },
    { kod: "BKM-PLN", ad: "Planlı Bakım", kategori: "planliBakim" },
    { kod: "DGR-TMZ", ad: "Temizlik / Diğer", kategori: "diger" },
  ];
  const reasons = [];
  for (const r of reasonData) reasons.push(await prisma.downtimeReason.create({ data: r }));
  const breakdownReasons = reasons.filter((r) => r.kategori === "ariza");

  // ---------------- Son 30 gün: duruşlar + üretim kayıtları ----------------
  // Vardiyalar: A 08-16, B 16-24, C 00-08
  const shiftStartHour: Record<string, number> = { A: 8, B: 16, C: 0 };
  const SHIFT_MIN = 480;

  let eventCount = 0;
  for (let d = 30; d >= 1; d--) {
    const day = dayStart(daysAgo(d));
    for (const shift of ["A", "B", "C"]) {
      for (const machine of machines) {
        const isBad = machine.id === badMachine.id;
        // Duruş üretimi: kötü makinede neredeyse her vardiya, diğerlerinde ~%17 olasılık
        let downtimeMin = 0;
        const eventsThisShift = isBad ? (rnd() < 0.85 ? ri(1, 2) : 0) : rnd() < 0.12 ? 1 : 0;
        let cursorMin = ri(10, 60); // vardiya başından itibaren dakika
        for (let e = 0; e < eventsThisShift; e++) {
          const dur = isBad ? ri(35, 95) : ri(10, 60);
          const reason = isBad && rnd() < 0.7 ? pick(breakdownReasons) : pick(reasons);
          const start = new Date(day);
          start.setHours(shiftStartHour[shift], 0, 0, 0);
          start.setMinutes(start.getMinutes() + cursorMin);
          const end = new Date(start);
          end.setMinutes(end.getMinutes() + dur);
          const notlar = [
            null, null, null,
            "Bakım çağrıldı.",
            "Ustabaşı bilgilendirildi.",
            "Hammadde deposundan malzeme beklendi.",
            "Sıcaklık ayarı yeniden yapıldı.",
          ];
          await prisma.downtimeEvent.create({
            data: {
              machineId: machine.id,
              reasonId: reason.id,
              baslangic: start,
              bitis: end,
              vardiya: shift,
              kaydedenId: pick(operators).id,
              not: pick(notlar),
            },
          });
          eventCount++;
          downtimeMin += dur;
          cursorMin += dur + ri(20, 120);
        }
        downtimeMin = Math.min(downtimeMin, 300);

        // OEE bileşenleri: kullanılabilirlik duruştan, performans/kalite üretim kaydından
        const runMin = SHIFT_MIN - downtimeMin;
        const cyclePerMin = machine.hat === "Ekstrüzyon" ? ri(9, 12) : ri(25, 35); // ideal adet/dk
        const planlanan = SHIFT_MIN * cyclePerMin;
        // Filo OEE'si %55-80 bandında dalgalansın: performans ana kaldıraç
        const perf = isBad ? 0.55 + rnd() * 0.1 : 0.68 + rnd() * 0.14; // normal 0.68-0.82
        const uretilen = Math.round(runMin * cyclePerMin * perf);
        const scrapRate = isBad ? 0.04 + rnd() * 0.05 : 0.01 + rnd() * 0.03;
        const hatali = Math.round(uretilen * scrapRate);
        await prisma.productionRecord.create({
          data: {
            machineId: machine.id,
            tarih: day,
            vardiya: shift,
            planlananAdet: planlanan,
            uretilenAdet: uretilen,
            hataliAdet: hatali,
          },
        });
      }
    }
  }

  // Demo için şu an açık bir duruş bırak (operatör ekranında kronometre görünsün)
  const activeStart = new Date(now);
  activeStart.setMinutes(activeStart.getMinutes() - 42);
  const hour = now.getHours();
  const activeShift = hour >= 8 && hour < 16 ? "A" : hour >= 16 ? "B" : "C";
  await prisma.downtimeEvent.create({
    data: {
      machineId: machines.find((m) => m.kod === "KNF-01")!.id,
      reasonId: reasons.find((r) => r.kod === "KLP-DGS")!.id,
      baslangic: activeStart,
      bitis: null,
      vardiya: activeShift,
      kaydedenId: operators[0].id,
      not: "Poşet ölçüsü değişimi — 30x40'tan 40x50'ye geçiş.",
    },
  });

  console.log(`Seed tamamlandı:
  ${customers.length} müşteri, ${products.length} ürün, ${orders.length} sipariş
  ${machines.length} makine, ${employees.length} personel, ${docData.length} belge
  ${reasons.length} duruş nedeni, ${eventCount + 1} duruş kaydı (1 açık), ${30 * 3 * machines.length} üretim kaydı`);
}
