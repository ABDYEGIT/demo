import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { computeOee, overlapMinutes, SHIFT_MINUTES } from "@/lib/oee";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default async function OzetPage() {
  requireRole(["patron", "planlama"]);
  const now = new Date();
  const weekStart = dayStart(new Date(now.getTime() - 6 * 86400000));

  const [weekOrders, shipped, overdue, records, events, reasons] = await Promise.all([
    prisma.order.findMany({ where: { tarih: { gte: weekStart } } }),
    prisma.order.count({ where: { durum: "sevkEdildi", tarih: { gte: weekStart } } }),
    prisma.order.findMany({
      where: { durum: { not: "sevkEdildi" }, terminTarihi: { lt: now } },
      include: { customer: { select: { ad: true } } },
      orderBy: { terminTarihi: "asc" },
    }),
    prisma.productionRecord.findMany({ where: { tarih: { gte: weekStart } } }),
    prisma.downtimeEvent.findMany({ where: { baslangic: { gte: weekStart } }, include: { reason: true } }),
    prisma.downtimeReason.findMany(),
  ]);

  const ciroTRY = weekOrders.filter((o) => o.paraBirimi === "TRY").reduce((s, o) => s + o.tutar, 0);
  const ciroEUR = weekOrders.filter((o) => o.paraBirimi === "EUR").reduce((s, o) => s + o.tutar, 0);

  const downtimeMin = events.reduce((s, e) => s + overlapMinutes(e.baslangic, e.bitis, weekStart, now), 0);
  const oee = computeOee({
    plannedMinutes: records.length * SHIFT_MINUTES,
    downtimeMinutes: downtimeMin,
    planlananAdet: records.reduce((s, r) => s + r.planlananAdet, 0),
    uretilenAdet: records.reduce((s, r) => s + r.uretilenAdet, 0),
    hataliAdet: records.reduce((s, r) => s + r.hataliAdet, 0),
  });

  const reasonMinutes = new Map<number, number>();
  for (const e of events) {
    reasonMinutes.set(
      e.reasonId,
      (reasonMinutes.get(e.reasonId) ?? 0) + overlapMinutes(e.baslangic, e.bitis, weekStart, now)
    );
  }
  const topReasons = [...reasonMinutes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, min]) => ({ ad: reasons.find((r) => r.id === id)?.ad ?? "?", min: Math.round(min) }));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/panel" className="text-sm text-muted hover:text-ink">
          ← Patron Paneli
        </Link>
        <span className="rounded bg-brass/15 px-2 py-1 text-xs text-brass">
          Önizleme — bu rapor her Pazartesi 07:00&apos;de WhatsApp&apos;a PDF olarak gönderilir
        </span>
      </div>

      {/* Tek sayfalık rapor görünümü */}
      <div className="card overflow-hidden">
        <div className="border-b border-line bg-bg/50 px-6 py-5">
          <div className="text-xs uppercase tracking-widest text-brass">FabrikaPanel · Haftalık Özet</div>
          <h1 className="mt-1 text-lg font-semibold">Örnek Tekstil A.Ş. — Çerkezköy</h1>
          <p className="font-mono text-xs text-muted">
            {formatDate(weekStart)} – {formatDate(now)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
          {[
            { t: "Ciro (₺)", v: formatMoney(ciroTRY, "TRY") },
            { t: "Ciro (€)", v: formatMoney(ciroEUR, "EUR") },
            { t: "Sevk Edilen", v: `${shipped} sipariş` },
            { t: "Ortalama OEE", v: formatPercent(oee.oee) },
          ].map((k) => (
            <div key={k.t} className="bg-panel px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-muted">{k.t}</div>
              <div className="mt-1 font-mono text-sm">{k.v}</div>
            </div>
          ))}
        </div>

        <div className="space-y-5 px-6 py-5">
          <section>
            <h2 className="mb-2 text-sm font-semibold text-neg">Geciken Siparişler ({overdue.length})</h2>
            {overdue.length === 0 ? (
              <p className="text-sm text-muted">Geciken sipariş yok.</p>
            ) : (
              <ul className="space-y-1.5">
                {overdue.slice(0, 8).map((o) => (
                  <li key={o.id} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="font-mono text-xs text-brass">{o.no}</span> · {o.customer.ad}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-neg">
                      termin {formatDate(o.terminTarihi)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold">Haftanın En Büyük 3 Duruş Nedeni</h2>
            <ul className="space-y-1.5">
              {topReasons.map((r) => (
                <li key={r.ad} className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{r.ad}</span>
                  <span className="font-mono text-xs text-muted">{r.min} dk</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold">OEE Kırılımı</h2>
            <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm">
              <span>Kullanılabilirlik {formatPercent(oee.availability)}</span>
              <span>Performans {formatPercent(oee.performance)}</span>
              <span>Kalite {formatPercent(oee.quality)}</span>
            </div>
          </section>
        </div>

        <div className="border-t border-line bg-bg/50 px-6 py-3 text-center text-[11px] text-muted">
          Bu rapor FabrikaPanel tarafından otomatik oluşturulmuştur · fabrikapanel.example
        </div>
      </div>
    </div>
  );
}
