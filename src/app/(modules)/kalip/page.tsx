import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate, formatNumber } from "@/lib/format";
import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";

const MOLD_STATUS: Record<string, { label: string; tone: "pos" | "neg" | "brass" | "muted" }> = {
  aktif: { label: "Aktif", tone: "pos" },
  revizyonda: { label: "Revizyonda", tone: "brass" },
  emekli: { label: "Emekli", tone: "muted" },
};

export default async function KalipPage() {
  requireRole(["patron", "planlama"]);
  const molds = await prisma.mold.findMany({ orderBy: { kod: "asc" } });

  const aktif = molds.filter((m) => m.durum === "aktif");
  const kritik = aktif.filter((m) => m.baskiSayisi / m.omurLimiti >= 0.9);
  const revizyonda = molds.filter((m) => m.durum === "revizyonda");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Kalıp Sicili</h1>
        <p className="text-sm text-muted">Kalıp ömrü, lokasyon ve revizyon geçmişi</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard title="Aktif Kalıp" value={aktif.length} sub={`Toplam ${molds.length} kayıt`} />
        <KpiCard
          title="Ömür Sonuna Yaklaşan"
          value={kritik.length}
          tone={kritik.length > 0 ? "neg" : "pos"}
          sub="Baskı sayısı ömrün %90'ını aştı"
        />
        <KpiCard title="Revizyonda" value={revizyonda.length} tone="brass" sub="Atölyede" />
        <KpiCard
          title="Toplam Baskı (Filo)"
          value={formatNumber(molds.reduce((s, m) => s + m.baskiSayisi, 0))}
          sub="Tüm kalıpların kümülatif baskısı"
        />
      </div>

      <section className="card p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="table-head">Kod</th>
                <th className="table-head">Ad</th>
                <th className="table-head">Hat</th>
                <th className="table-head">Lokasyon</th>
                <th className="table-head text-right">Baskı / Ömür</th>
                <th className="table-head w-1/5">Ömür Kullanımı</th>
                <th className="table-head">Son Revizyon</th>
                <th className="table-head">Durum</th>
              </tr>
            </thead>
            <tbody>
              {molds.map((m) => {
                const oran = m.baskiSayisi / m.omurLimiti;
                const barColor = oran >= 0.9 ? "bg-neg/80" : oran >= 0.7 ? "bg-brass/70" : "bg-pos/70";
                return (
                  <tr key={m.id} className="hover:bg-line/20">
                    <td className="table-cell font-mono text-xs text-brass">{m.kod}</td>
                    <td className="table-cell">{m.ad}</td>
                    <td className="table-cell text-muted">{m.hat}</td>
                    <td className="table-cell text-muted">{m.lokasyon}</td>
                    <td className="table-cell text-right font-mono text-xs">
                      {formatNumber(m.baskiSayisi)} / {formatNumber(m.omurLimiti)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 min-w-[70px] rounded bg-bg">
                          <div
                            className={`h-full rounded ${barColor}`}
                            style={{ width: `${Math.min(100, oran * 100)}%` }}
                          />
                        </div>
                        <span className={`font-mono text-xs ${oran >= 0.9 ? "text-neg" : "text-muted"}`}>
                          %{Math.round(oran * 100)}
                        </span>
                      </div>
                    </td>
                    <td className="table-cell font-mono text-xs">{formatDate(m.sonRevizyonTarihi)}</td>
                    <td className="table-cell">
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone={MOLD_STATUS[m.durum].tone}>{MOLD_STATUS[m.durum].label}</Badge>
                        {m.durum === "aktif" && oran >= 0.9 && <Badge tone="neg">ÖMÜR UYARISI</Badge>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Ömrünün %90&apos;ını aşan kalıplar için revizyon planlaması önerilir; kalıp değişim duruşları
          Duruş/OEE modülünde &quot;Kalıp Değişimi&quot; kategorisinde izlenir.
        </p>
      </section>
    </div>
  );
}
