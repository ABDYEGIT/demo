import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate, formatMoney } from "@/lib/format";
import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";

const MO_STATUS: Record<string, { label: string; tone: "pos" | "neg" | "brass" | "muted" }> = {
  acik: { label: "Açık", tone: "neg" },
  devamEdiyor: { label: "Devam Ediyor", tone: "brass" },
  tamamlandi: { label: "Tamamlandı", tone: "pos" },
};

export default async function BakimPage() {
  requireRole(["patron", "planlama"]);
  const now = new Date();
  const last30 = new Date(now.getTime() - 30 * 86400000);
  const in7Days = new Date(now.getTime() + 7 * 86400000);

  const [orders, arizaDuruslari] = await Promise.all([
    prisma.maintenanceOrder.findMany({
      include: { machine: { select: { kod: true, ad: true } }, sorumlu: { select: { ad: true } } },
      orderBy: { planlananTarih: "asc" },
    }),
    prisma.downtimeEvent.findMany({
      where: { baslangic: { gte: last30 }, reason: { kategori: "ariza" } },
      select: { machineId: true },
    }),
  ]);

  const open = orders.filter((o) => o.durum !== "tamamlandi");
  const completed = orders.filter((o) => o.durum === "tamamlandi").reverse();
  const thisWeekPlanned = open.filter((o) => o.tip === "planli" && o.planlananTarih <= in7Days);
  const arizaMaliyet30 = orders
    .filter((o) => o.tip === "ariza" && o.tamamlanmaTarihi && o.tamamlanmaTarihi >= last30)
    .reduce((s, o) => s + (o.maliyet ?? 0), 0);

  // Arıza duruşlarıyla bağ: son 30 günde en çok arıza duruşu yaşayan makineler
  const arizaCounts = new Map<number, number>();
  for (const e of arizaDuruslari) arizaCounts.set(e.machineId, (arizaCounts.get(e.machineId) ?? 0) + 1);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Bakım</h1>
        <p className="text-sm text-muted">İş emirleri, planlı bakım takvimi ve arıza geçmişi</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard title="Açık İş Emri" value={open.length} tone={open.length > 5 ? "neg" : "brass"} sub="Açık + devam eden" />
        <KpiCard title="Bu Hafta Planlı Bakım" value={thisWeekPlanned.length} sub="Önümüzdeki 7 gün" />
        <KpiCard
          title="Arıza Maliyeti (30 gün)"
          value={formatMoney(arizaMaliyet30, "TRY")}
          tone="neg"
          sub="Tamamlanan arıza iş emirleri"
        />
        <KpiCard
          title="Arıza Duruşu (30 gün)"
          value={arizaDuruslari.length}
          sub="Duruş/OEE modülünden otomatik"
        />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">Açık İş Emirleri</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className="table-head">No</th>
                <th className="table-head">Makine</th>
                <th className="table-head">Tip</th>
                <th className="table-head">Açıklama</th>
                <th className="table-head">Planlanan</th>
                <th className="table-head">Sorumlu</th>
                <th className="table-head">Durum</th>
              </tr>
            </thead>
            <tbody>
              {open.map((o) => {
                const gecikti = o.planlananTarih < now;
                return (
                  <tr key={o.id} className="hover:bg-line/20">
                    <td className="table-cell font-mono text-xs text-brass">{o.no}</td>
                    <td className="table-cell">
                      <span className="font-mono text-xs text-brass">{o.machine.kod}</span>{" "}
                      <span className="hidden lg:inline">{o.machine.ad}</span>
                    </td>
                    <td className="table-cell">
                      <Badge tone={o.tip === "ariza" ? "neg" : "muted"}>{o.tip === "ariza" ? "Arıza" : "Planlı"}</Badge>
                    </td>
                    <td className="table-cell max-w-[300px] truncate" title={o.aciklama}>
                      {o.aciklama}
                    </td>
                    <td className={`table-cell font-mono text-xs ${gecikti ? "text-neg" : ""}`}>
                      {formatDate(o.planlananTarih)}
                    </td>
                    <td className="table-cell text-muted">{o.sorumlu.ad}</td>
                    <td className="table-cell">
                      <Badge tone={MO_STATUS[o.durum].tone}>{MO_STATUS[o.durum].label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Son Tamamlanan İşler</h2>
          <ul className="divide-y divide-line/60">
            {completed.slice(0, 6).map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm">
                    <span className="font-mono text-xs text-brass">{o.machine.kod}</span> · {o.aciklama}
                  </div>
                  <div className="text-xs text-muted">
                    {o.tamamlanmaTarihi ? formatDate(o.tamamlanmaTarihi) : ""} · {o.sorumlu.ad}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs text-muted">
                  {o.maliyet ? formatMoney(o.maliyet, "TRY") : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-4">
          <h2 className="mb-1 text-sm font-semibold">Arıza Sıklığı — Son 30 Gün</h2>
          <p className="mb-3 text-xs text-muted">Duruş kayıtlarındaki arıza kategorisinden otomatik hesaplanır.</p>
          <MachineFailList counts={arizaCounts} />
        </section>
      </div>
    </div>
  );
}

async function MachineFailList({ counts }: { counts: Map<number, number> }) {
  const machines = await prisma.machine.findMany({ where: { id: { in: [...counts.keys()] } } });
  const rows = machines
    .map((m) => ({ kod: m.kod, ad: m.ad, n: counts.get(m.id) ?? 0 }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);
  const max = Math.max(...rows.map((r) => r.n), 1);
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.kod} className="flex items-center gap-3">
          <div className="w-40 shrink-0 min-w-0">
            <span className="font-mono text-xs text-brass">{r.kod}</span>{" "}
            <span className="truncate text-sm">{r.ad}</span>
          </div>
          <div className="h-4 flex-1 rounded bg-bg">
            <div className="h-full rounded bg-neg/70" style={{ width: `${(r.n / max) * 100}%` }} />
          </div>
          <span className="w-8 shrink-0 text-right font-mono text-sm">{r.n}</span>
        </div>
      ))}
    </div>
  );
}
