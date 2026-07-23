import { prisma } from "@/lib/prisma";
import { computeOee, overlapMinutes, SHIFT_MINUTES, type OeeResult } from "@/lib/oee";

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export interface AnalizFilters {
  start: Date;
  end: Date; // dahil (gün sonuna kadar)
  machineId?: number;
  vardiya?: string;
}

export async function getAnalizData(f: AnalizFilters) {
  const rangeStart = dayStart(f.start);
  const rangeEnd = new Date(dayStart(f.end).getTime() + 86400000); // gün sonu (hariç)

  const [machines, reasons, records, events] = await Promise.all([
    prisma.machine.findMany({ orderBy: { kod: "asc" } }),
    prisma.downtimeReason.findMany(),
    prisma.productionRecord.findMany({
      where: {
        tarih: { gte: rangeStart, lt: rangeEnd },
        ...(f.machineId ? { machineId: f.machineId } : {}),
        ...(f.vardiya ? { vardiya: f.vardiya } : {}),
      },
    }),
    prisma.downtimeEvent.findMany({
      where: {
        baslangic: { lt: rangeEnd },
        OR: [{ bitis: null }, { bitis: { gt: rangeStart } }],
        ...(f.machineId ? { machineId: f.machineId } : {}),
        ...(f.vardiya ? { vardiya: f.vardiya } : {}),
      },
    }),
  ]);

  const evMinutes = (e: (typeof events)[number], s = rangeStart, en = rangeEnd) =>
    overlapMinutes(e.baslangic, e.bitis, s, en);

  // ---- Pareto: neden bazlı duruş dakikaları
  const reasonMin = new Map<number, number>();
  for (const e of events) reasonMin.set(e.reasonId, (reasonMin.get(e.reasonId) ?? 0) + evMinutes(e));
  const totalMin = [...reasonMin.values()].reduce((s, v) => s + v, 0) || 1;
  let cum = 0;
  const pareto = [...reasonMin.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, min]) => {
      const yuzde = (min / totalMin) * 100;
      cum += yuzde;
      return {
        ad: reasons.find((r) => r.id === id)?.ad ?? "?",
        dakika: Math.round(min),
        yuzde: Math.round(yuzde * 10) / 10,
        kumulatif: Math.round(cum * 10) / 10,
      };
    });

  // ---- Makine bazlı OEE tablosu (A × P × Q)
  const aggregate = (recs: typeof records, evs: typeof events): OeeResult =>
    computeOee({
      plannedMinutes: recs.length * SHIFT_MINUTES,
      downtimeMinutes: evs.reduce((s, e) => s + evMinutes(e), 0),
      planlananAdet: recs.reduce((s, r) => s + r.planlananAdet, 0),
      uretilenAdet: recs.reduce((s, r) => s + r.uretilenAdet, 0),
      hataliAdet: recs.reduce((s, r) => s + r.hataliAdet, 0),
    });

  const machineTable = machines
    .filter((m) => !f.machineId || m.id === f.machineId)
    .map((m) => ({
      kod: m.kod,
      ad: m.ad,
      hat: m.hat,
      ...aggregate(
        records.filter((r) => r.machineId === m.id),
        events.filter((e) => e.machineId === m.id)
      ),
    }))
    .sort((a, b) => a.oee - b.oee);

  // ---- Vardiya karşılaştırması
  const shifts = f.vardiya ? [f.vardiya] : ["A", "B", "C"];
  const shiftComparison = shifts.map((v) => ({
    vardiya: `${v} Vardiyası`,
    oee:
      Math.round(
        aggregate(
          records.filter((r) => r.vardiya === v),
          events.filter((e) => e.vardiya === v)
        ).oee * 1000
      ) / 10,
  }));

  // ---- Günlük OEE trendi
  const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit" });
  const trend: { gun: string; oee: number }[] = [];
  for (let t = rangeStart.getTime(); t < rangeEnd.getTime(); t += 86400000) {
    const ds = new Date(t);
    const de = new Date(t + 86400000);
    const dayRecs = records.filter((r) => r.tarih >= ds && r.tarih < de);
    if (dayRecs.length === 0) continue;
    const dayEvents = events.filter((e) => evMinutes(e, ds, de) > 0);
    const res = computeOee({
      plannedMinutes: dayRecs.length * SHIFT_MINUTES,
      downtimeMinutes: dayEvents.reduce((s, e) => s + evMinutes(e, ds, de), 0),
      planlananAdet: dayRecs.reduce((s, r) => s + r.planlananAdet, 0),
      uretilenAdet: dayRecs.reduce((s, r) => s + r.uretilenAdet, 0),
      hataliAdet: dayRecs.reduce((s, r) => s + r.hataliAdet, 0),
    });
    trend.push({ gun: dayFmt.format(ds), oee: Math.round(res.oee * 1000) / 10 });
  }

  return {
    machines: machines.map((m) => ({ id: m.id, kod: m.kod, ad: m.ad })),
    pareto,
    machineTable,
    shiftComparison,
    trend,
    totalDowntimeMin: Math.round(totalMin === 1 && reasonMin.size === 0 ? 0 : totalMin),
    eventCount: events.length,
  };
}
