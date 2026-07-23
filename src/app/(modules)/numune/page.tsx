import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate } from "@/lib/format";
import { KpiCard } from "@/components/KpiCard";

const PIPELINE = [
  { key: "hazirlaniyor", label: "Hazırlanıyor", color: "border-line" },
  { key: "gonderildi", label: "Gönderildi", color: "border-brass/50" },
  { key: "testte", label: "Testte", color: "border-brass/50" },
  { key: "onaylandi", label: "Onaylandı", color: "border-pos/50" },
  { key: "reddedildi", label: "Reddedildi", color: "border-neg/50" },
] as const;

export default async function NumunePage() {
  requireRole(["patron", "planlama"]);
  const samples = await prisma.sample.findMany({
    include: { customer: { select: { ad: true, ulke: true } } },
    orderBy: { talepTarihi: "desc" },
  });

  const aktif = samples.filter((s) => !["onaylandi", "reddedildi"].includes(s.durum));
  const onaylanan = samples.filter((s) => s.durum === "onaylandi");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Numune Takibi</h1>
        <p className="text-sm text-muted">Müşteri numunelerinin talepten onaya kadar izlenmesi</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard title="Aktif Numune" value={aktif.length} sub="Hazırlık, gönderim veya testte" />
        <KpiCard title="Onaylanan" value={onaylanan.length} tone="pos" sub="Siparişe dönüşmeye hazır" />
        <KpiCard
          title="Ret / Revize"
          value={samples.filter((s) => s.durum === "reddedildi").length}
          tone="neg"
          sub="Yeniden numune planlanacak"
        />
      </div>

      {/* Pipeline görünümü */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {PIPELINE.map((col) => {
          const items = samples.filter((s) => s.durum === col.key);
          return (
            <div key={col.key} className={`card border-t-2 ${col.color} p-3`}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{col.label}</h2>
                <span className="font-mono text-xs text-muted">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((s) => (
                  <div key={s.id} className="rounded-md border border-line/60 bg-bg p-2.5">
                    <div className="font-mono text-[11px] text-brass">{s.no}</div>
                    <div className="mt-0.5 text-sm leading-snug">{s.urunAd}</div>
                    <div className="mt-1 text-xs text-muted">{s.customer.ad}</div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
                      <span>talep {formatDate(s.talepTarihi)}</span>
                      {s.gonderimTarihi && <span>→ {formatDate(s.gonderimTarihi)}</span>}
                    </div>
                    {s.not && <div className="mt-1.5 border-t border-line/40 pt-1.5 text-[11px] italic text-muted">{s.not}</div>}
                  </div>
                ))}
                {items.length === 0 && <p className="py-3 text-center text-xs text-muted">—</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
