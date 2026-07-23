import { prisma } from "@/lib/prisma";
import { computeOee, overlapMinutes, SHIFT_MINUTES } from "@/lib/oee";

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function currentShift(d = new Date()): string {
  const h = d.getHours();
  if (h >= 8 && h < 16) return "A";
  if (h >= 16) return "B";
  return "C";
}

export type StationStatus = "calisiyor" | "durdu" | "planli" | "bekliyor";

export interface MonitorData {
  hat: string;
  digerHat: string;
  makineSayisi: number;
  vardiya: string;
  gun: string; // veri günü (en son kayıtlı gün)
  oee: number; // 0-100
  cevrimSn: number | null;
  fireOrani: number; // 0-100
  uretimAdedi: number;
  kalipSicaklik: number;
  istasyonlar: { kod: string; ad: string; yuzde: number | null; durum: StationStatus }[];
  hedef: { uretilen: number; hedef: number } | null;
  alarm: { metin: string; not: string | null; baslangicIso: string; sureDk: number } | null;
}

/**
 * Hat monitörü verisi. "Canlı" gün = o hat için en son üretim kaydı olan gün
 * (seed son 30 günü doldurur; bugünün verisi henüz oluşmadıysa dünü gösterir).
 */
export async function getMonitorData(hatParam?: string): Promise<MonitorData | null> {
  const hatlar = await prisma.machine.groupBy({ by: ["hat"] });
  if (hatlar.length === 0) return null;
  const hatAdlari = hatlar.map((h) => h.hat).sort();
  const hat = hatAdlari.includes(hatParam ?? "") ? hatParam! : hatAdlari[hatAdlari.length - 1]; // varsayılan: Konfeksiyon
  const digerHat = hatAdlari.find((h) => h !== hat) ?? hat;

  const machines = await prisma.machine.findMany({ where: { hat }, orderBy: { kod: "asc" } });
  const ids = machines.map((m) => m.id);

  const lastRecord = await prisma.productionRecord.findFirst({
    where: { machineId: { in: ids } },
    orderBy: { tarih: "desc" },
  });
  if (!lastRecord) return null;

  const gunBasi = dayStart(lastRecord.tarih);
  const gunSonu = new Date(gunBasi.getTime() + 86400000);

  const [records, events, openEvents] = await Promise.all([
    prisma.productionRecord.findMany({ where: { machineId: { in: ids }, tarih: { gte: gunBasi, lt: gunSonu } } }),
    prisma.downtimeEvent.findMany({
      where: { machineId: { in: ids }, baslangic: { lt: gunSonu }, OR: [{ bitis: null }, { bitis: { gt: gunBasi } }] },
    }),
    prisma.downtimeEvent.findMany({
      where: { machineId: { in: ids }, bitis: null },
      include: { machine: true, reason: true },
      orderBy: { baslangic: "desc" },
    }),
  ]);

  const downtimeMin = events.reduce((s, e) => s + overlapMinutes(e.baslangic, e.bitis, gunBasi, gunSonu), 0);
  const toplam = {
    planlanan: records.reduce((s, r) => s + r.planlananAdet, 0),
    uretilen: records.reduce((s, r) => s + r.uretilenAdet, 0),
    hatali: records.reduce((s, r) => s + r.hataliAdet, 0),
  };
  const oeeRes = computeOee({
    plannedMinutes: records.length * SHIFT_MINUTES,
    downtimeMinutes: downtimeMin,
    planlananAdet: toplam.planlanan,
    uretilenAdet: toplam.uretilen,
    hataliAdet: toplam.hatali,
  });

  const runMin = records.length * SHIFT_MINUTES - downtimeMin;
  const cevrimSn = toplam.uretilen > 0 ? (runMin * 60) / toplam.uretilen : null;

  // Kalıp sıcaklığı sensör verisi bu prototipte yok — güne/hatta göre kararlı temsili değer
  const kalipSicaklik =
    196 + ((gunBasi.getDate() * 7 + hat.charCodeAt(0)) % 38) + (gunBasi.getDate() % 9) / 10;

  const istasyonlar = machines.map((m) => {
    const open = openEvents.find((e) => e.machineId === m.id);
    if (open) {
      return {
        kod: m.kod,
        ad: m.ad,
        yuzde: null,
        durum: (open.reason.kategori === "planliBakim" ? "planli" : "durdu") as StationStatus,
      };
    }
    const mRecords = records.filter((r) => r.machineId === m.id);
    if (mRecords.length === 0) return { kod: m.kod, ad: m.ad, yuzde: null, durum: "bekliyor" as StationStatus };
    const mDown = events
      .filter((e) => e.machineId === m.id)
      .reduce((s, e) => s + overlapMinutes(e.baslangic, e.bitis, gunBasi, gunSonu), 0);
    const res = computeOee({
      plannedMinutes: mRecords.length * SHIFT_MINUTES,
      downtimeMinutes: mDown,
      planlananAdet: mRecords.reduce((s, r) => s + r.planlananAdet, 0),
      uretilenAdet: mRecords.reduce((s, r) => s + r.uretilenAdet, 0),
      hataliAdet: mRecords.reduce((s, r) => s + r.hataliAdet, 0),
    });
    return { kod: m.kod, ad: m.ad, yuzde: Math.round(res.oee * 100), durum: "calisiyor" as StationStatus };
  });

  // Vardiya hedefi: veri günündeki aktif vardiya kayıtları
  const vardiya = currentShift();
  const shiftRecords = records.filter((r) => r.vardiya === vardiya);
  const hedef =
    shiftRecords.length > 0
      ? {
          uretilen: shiftRecords.reduce((s, r) => s + r.uretilenAdet, 0),
          hedef: shiftRecords.reduce((s, r) => s + r.planlananAdet, 0),
        }
      : null;

  const alarmEvent = openEvents[0] ?? null;
  const alarm = alarmEvent
    ? {
        metin: `${alarmEvent.machine.kod} ${alarmEvent.machine.ad} — ${alarmEvent.reason.ad}`,
        not: alarmEvent.not,
        baslangicIso: alarmEvent.baslangic.toISOString(),
        sureDk: Math.max(1, Math.round((Date.now() - alarmEvent.baslangic.getTime()) / 60000)),
      }
    : null;

  return {
    hat,
    digerHat,
    makineSayisi: machines.length,
    vardiya,
    gun: new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit" }).format(gunBasi),
    oee: Math.round(oeeRes.oee * 1000) / 10,
    cevrimSn: cevrimSn === null ? null : Math.round(cevrimSn * 100) / 100,
    fireOrani: toplam.uretilen > 0 ? Math.round((toplam.hatali / toplam.uretilen) * 1000) / 10 : 0,
    uretimAdedi: toplam.uretilen,
    kalipSicaklik: Math.round(kalipSicaklik * 10) / 10,
    istasyonlar,
    hedef,
    alarm,
  };
}
