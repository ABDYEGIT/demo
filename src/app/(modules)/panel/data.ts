import { prisma } from "@/lib/prisma";
import { computeOee, overlapMinutes, SHIFT_MINUTES } from "@/lib/oee";

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export async function getPanelData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const last30Start = dayStart(new Date(now.getTime() - 29 * 86400000));
  const yesterdayStart = dayStart(new Date(now.getTime() - 86400000));
  const todayStart = dayStart(now);
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const [orders, machines, records, events, expiringDocs] = await Promise.all([
    prisma.order.findMany({ include: { customer: { select: { ad: true } } } }),
    prisma.machine.findMany(),
    prisma.productionRecord.findMany({ where: { tarih: { gte: last30Start } } }),
    prisma.downtimeEvent.findMany({ where: { baslangic: { gte: last30Start } } }),
    prisma.document.findMany({
      where: { gecerlilikTarihi: { gte: now, lte: in30Days } },
      include: { sorumlu: { select: { ad: true } } },
      orderBy: { gecerlilikTarihi: "asc" },
    }),
  ]);

  // KPI 1: bu ay ciro (sipariş tarihi bazlı)
  const monthOrders = orders.filter((o) => o.tarih >= monthStart);
  const ciroTRY = monthOrders.filter((o) => o.paraBirimi === "TRY").reduce((s, o) => s + o.tutar, 0);
  const ciroEUR = monthOrders.filter((o) => o.paraBirimi === "EUR").reduce((s, o) => s + o.tutar, 0);

  // KPI 2-3: açık ve geciken siparişler
  const openOrders = orders.filter((o) => o.durum !== "sevkEdildi");
  const openTRY = openOrders.filter((o) => o.paraBirimi === "TRY").reduce((s, o) => s + o.tutar, 0);
  const openEUR = openOrders.filter((o) => o.paraBirimi === "EUR").reduce((s, o) => s + o.tutar, 0);
  const overdue = openOrders.filter((o) => o.terminTarihi < now);

  // KPI 4: dünkü ortalama OEE
  const yRecords = records.filter((r) => r.tarih >= yesterdayStart && r.tarih < todayStart);
  const yDowntime = events.reduce((s, e) => s + overlapMinutes(e.baslangic, e.bitis, yesterdayStart, todayStart), 0);
  const yOee = computeOee({
    plannedMinutes: yRecords.length * SHIFT_MINUTES,
    downtimeMinutes: yDowntime,
    planlananAdet: yRecords.reduce((s, r) => s + r.planlananAdet, 0),
    uretilenAdet: yRecords.reduce((s, r) => s + r.uretilenAdet, 0),
    hataliAdet: yRecords.reduce((s, r) => s + r.hataliAdet, 0),
  });

  // Son 30 gün ciro serileri (para birimi başına ayrı)
  const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit" });
  const revenueTRY: { gun: string; tutar: number }[] = [];
  const revenueEUR: { gun: string; tutar: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const ds = dayStart(new Date(now.getTime() - i * 86400000));
    const de = new Date(ds.getTime() + 86400000);
    const dayOrders = orders.filter((o) => o.tarih >= ds && o.tarih < de);
    const gun = dayFmt.format(ds);
    revenueTRY.push({
      gun,
      tutar: Math.round(dayOrders.filter((o) => o.paraBirimi === "TRY").reduce((s, o) => s + o.tutar, 0)),
    });
    revenueEUR.push({
      gun,
      tutar: Math.round(dayOrders.filter((o) => o.paraBirimi === "EUR").reduce((s, o) => s + o.tutar, 0)),
    });
  }

  // Sipariş durum dağılımı
  const statusCounts: Record<string, number> = {};
  for (const o of orders) statusCounts[o.durum] = (statusCounts[o.durum] ?? 0) + 1;

  // En kötü 5 makine (son 30 gün OEE)
  const machineOee = machines.map((m) => {
    const mRecords = records.filter((r) => r.machineId === m.id);
    const mDowntime = events
      .filter((e) => e.machineId === m.id)
      .reduce((s, e) => s + overlapMinutes(e.baslangic, e.bitis, last30Start, now), 0);
    const oee = computeOee({
      plannedMinutes: mRecords.length * SHIFT_MINUTES,
      downtimeMinutes: mDowntime,
      planlananAdet: mRecords.reduce((s, r) => s + r.planlananAdet, 0),
      uretilenAdet: mRecords.reduce((s, r) => s + r.uretilenAdet, 0),
      hataliAdet: mRecords.reduce((s, r) => s + r.hataliAdet, 0),
    });
    return { kod: m.kod, ad: m.ad, oee: oee.oee };
  });
  const worstMachines = [...machineOee].sort((a, b) => a.oee - b.oee).slice(0, 5);

  return {
    ciroTRY,
    ciroEUR,
    openCount: openOrders.length,
    openTRY,
    openEUR,
    overdueCount: overdue.length,
    yesterdayOee: yOee.oee,
    revenueTRY,
    revenueEUR,
    statusCounts,
    worstMachines,
    expiringDocs: expiringDocs.map((d) => ({
      id: d.id,
      ad: d.ad,
      tip: d.tip,
      gecerlilikTarihi: d.gecerlilikTarihi,
      sorumlu: d.sorumlu.ad,
    })),
  };
}

export type PanelData = Awaited<ReturnType<typeof getPanelData>>;
