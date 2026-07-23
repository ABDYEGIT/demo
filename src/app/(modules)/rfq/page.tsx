import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate, formatNumber } from "@/lib/format";
import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";

const RFQ_STATUS: Record<string, { label: string; tone: "pos" | "neg" | "brass" | "muted" }> = {
  teklifToplama: { label: "Teklif Toplanıyor", tone: "brass" },
  degerlendirme: { label: "Değerlendirmede", tone: "muted" },
  siparis: { label: "Sipariş Verildi", tone: "pos" },
};

const CUR_SYMBOL: Record<string, string> = { TRY: "₺", EUR: "€", USD: "$" };

export default async function RfqPage() {
  requireRole(["patron", "planlama"]);
  const rfqs = await prisma.rfq.findMany({
    include: { quotes: { orderBy: { fiyat: "asc" } } },
    orderBy: { terminTarihi: "asc" },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">RFQ Satınalma</h1>
        <p className="text-sm text-muted">Teklif toplama, karşılaştırma ve sipariş takibi</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard title="Açık RFQ" value={rfqs.filter((r) => r.durum !== "siparis").length} sub="Teklif toplama + değerlendirme" />
        <KpiCard
          title="Toplanan Teklif"
          value={rfqs.reduce((s, r) => s + r.quotes.length, 0)}
          sub="Tüm talepler"
        />
        <KpiCard title="Sipariş Verilen" value={rfqs.filter((r) => r.durum === "siparis").length} tone="pos" sub="Termin takibinde" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {rfqs.map((r) => (
          <section key={r.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs text-brass">{r.no}</div>
                <h2 className="text-sm font-semibold">{r.malzeme}</h2>
                <div className="mt-0.5 text-xs text-muted">
                  {formatNumber(r.miktar)} {r.birim} · termin {formatDate(r.terminTarihi)}
                </div>
              </div>
              <Badge tone={RFQ_STATUS[r.durum].tone}>{RFQ_STATUS[r.durum].label}</Badge>
            </div>

            {r.quotes.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Henüz teklif gelmedi.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-head">Tedarikçi</th>
                      <th className="table-head text-right">Birim Fiyat</th>
                      <th className="table-head text-right">Teslim</th>
                      <th className="table-head">&nbsp;</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.quotes.map((q, i) => (
                      <tr key={q.id} className={q.secildi ? "bg-pos/5" : ""}>
                        <td className="table-cell">{q.tedarikci}</td>
                        <td className="table-cell text-right font-mono">
                          {formatNumber(q.fiyat)} {CUR_SYMBOL[q.paraBirimi] ?? q.paraBirimi}
                          <span className="text-xs text-muted">/{r.birim}</span>
                        </td>
                        <td className="table-cell text-right font-mono text-xs">{q.teslimSuresiGun} gün</td>
                        <td className="table-cell">
                          {q.secildi ? (
                            <Badge tone="pos">SEÇİLDİ</Badge>
                          ) : i === 0 && r.quotes.length > 1 ? (
                            <Badge tone="brass">en düşük</Badge>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>
      <p className="text-xs text-muted">
        Not: Farklı para birimindeki teklifler (₺/$) kur çevrimi yapılmadan listelenir; sıralama nominal fiyata
        göredir.
      </p>
    </div>
  );
}
