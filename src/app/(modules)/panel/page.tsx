import Link from "next/link";
import { requireRole } from "@/lib/roles.server";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/status";
import { DOC_TYPE_LABELS } from "@/lib/status";
import { KpiCard } from "@/components/KpiCard";
import { RevenueLine } from "@/components/charts";
import { getPanelData } from "./data";

export default async function PanelPage() {
  requireRole(["patron", "planlama"]);
  const d = await getPanelData();
  const totalOrders = Object.values(d.statusCounts).reduce((s, n) => s + n, 0) || 1;
  const maxStatus = Math.max(...Object.values(d.statusCounts), 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Patron Paneli</h1>
          <p className="text-sm text-muted">Fabrikanın bugünkü fotoğrafı — salt okunur özet</p>
        </div>
        <Link href="/panel/ozet" className="btn-brass">
          Haftalık Özet (PDF Önizleme)
        </Link>
      </div>

      {/* KPI kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          title="Bu Ay Ciro"
          value={
            <div className="space-y-0.5">
              <div>{formatMoney(d.ciroTRY, "TRY")}</div>
              <div className="text-base text-pos">{formatMoney(d.ciroEUR, "EUR")}</div>
            </div>
          }
          sub="Sipariş tarihi bazlı"
        />
        <KpiCard
          title="Açık Siparişler"
          value={`${d.openCount} adet`}
          sub={`${formatMoney(d.openTRY, "TRY")} + ${formatMoney(d.openEUR, "EUR")}`}
        />
        <KpiCard
          title="Geciken Sipariş"
          value={d.overdueCount}
          tone={d.overdueCount > 0 ? "neg" : "pos"}
          sub="Termini geçmiş, sevk edilmemiş"
        />
        <KpiCard
          title="Dünkü Ortalama OEE"
          value={formatPercent(d.yesterdayOee)}
          tone={d.yesterdayOee >= 0.7 ? "pos" : d.yesterdayOee >= 0.6 ? "brass" : "neg"}
          sub="Tüm makineler, 3 vardiya"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Son 30 gün ciro — para birimleri ayrı eksende (küçük katlar) */}
        <section className="card p-4">
          <h2 className="text-sm font-semibold mb-1">Son 30 Gün Ciro</h2>
          <div className="text-xs text-muted mb-2">₺ — Yurt içi siparişler</div>
          <RevenueLine data={d.revenueTRY} color="#B5861C" suffix="₺" />
          <div className="text-xs text-muted mb-2 mt-3">€ — İhracat siparişleri</div>
          <RevenueLine data={d.revenueEUR} color="#279C90" suffix="€" />
        </section>

        {/* Sipariş durum dağılımı */}
        <section className="card p-4">
          <h2 className="text-sm font-semibold mb-3">Sipariş Durum Dağılımı</h2>
          <div className="space-y-2.5">
            {ORDER_STATUSES.map((s) => {
              const n = d.statusCounts[s] ?? 0;
              return (
                <div key={s} className="flex items-center gap-3">
                  <div className="w-28 shrink-0 text-sm">{ORDER_STATUS_LABELS[s]}</div>
                  <div className="h-5 flex-1 rounded bg-bg overflow-hidden">
                    <div
                      className="h-full rounded bg-brass/70"
                      style={{ width: `${(n / maxStatus) * 100}%` }}
                    />
                  </div>
                  <div className="w-16 shrink-0 text-right font-mono text-sm">
                    {n} <span className="text-muted text-xs">({Math.round((n / totalOrders) * 100)}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted">Toplam {totalOrders} sipariş — tüm zamanlar</p>
        </section>

        {/* En kötü 5 makine */}
        <section className="card p-4">
          <h2 className="text-sm font-semibold mb-3">En Kötü 5 Makine (30 Günlük OEE)</h2>
          <div className="space-y-2.5">
            {d.worstMachines.map((m) => (
              <div key={m.kod} className="flex items-center gap-3">
                <div className="w-40 shrink-0 min-w-0">
                  <div className="font-mono text-xs text-brass">{m.kod}</div>
                  <div className="truncate text-sm">{m.ad}</div>
                </div>
                <div className="h-5 flex-1 rounded bg-bg overflow-hidden">
                  <div
                    className={`h-full rounded ${m.oee < 0.55 ? "bg-neg/80" : m.oee < 0.68 ? "bg-brass/70" : "bg-pos/70"}`}
                    style={{ width: `${m.oee * 100}%` }}
                  />
                </div>
                <div className={`w-14 shrink-0 text-right font-mono text-sm ${m.oee < 0.55 ? "text-neg" : ""}`}>
                  {formatPercent(m.oee, 0)}
                </div>
              </div>
            ))}
          </div>
          <Link href="/durus/analiz" className="mt-4 inline-block text-xs text-brass hover:underline">
            Duruş Analizi ekranına git →
          </Link>
        </section>

        {/* Geçerliliği yaklaşan belgeler */}
        <section className="card p-4">
          <h2 className="text-sm font-semibold mb-3">Geçerliliği Yaklaşan Belgeler (30 gün)</h2>
          {d.expiringDocs.length === 0 ? (
            <p className="text-sm text-muted">Önümüzdeki 30 gün içinde süresi dolan belge yok.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {d.expiringDocs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm">{doc.ad}</div>
                    <div className="text-xs text-muted">
                      {DOC_TYPE_LABELS[doc.tip] ?? doc.tip} · Sorumlu: {doc.sorumlu}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-neg/15 px-2 py-1 font-mono text-xs text-neg">
                    {formatDate(doc.gecerlilikTarihi)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
