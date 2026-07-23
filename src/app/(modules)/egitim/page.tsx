import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate, formatPercent } from "@/lib/format";
import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";

const TRAINING_TYPE: Record<string, string> = { isg: "İSG", mesleki: "Mesleki", oryantasyon: "Oryantasyon" };

export default async function EgitimPage() {
  requireRole(["patron", "planlama"]);
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const records = await prisma.trainingRecord.findMany({
    include: {
      training: true,
      employee: { select: { ad: true, sicilNo: true, bolum: true } },
    },
    orderBy: { gecerlilikTarihi: "asc" },
  });

  const expired = records.filter((r) => r.gecerlilikTarihi < now);
  const expiring = records.filter((r) => r.gecerlilikTarihi >= now && r.gecerlilikTarihi <= in30Days);
  const validRate = records.length > 0 ? (records.length - expired.length) / records.length : 1;

  // Bölüm bazlı uyum: geçerli kayıt / toplam kayıt
  const byDept = new Map<string, { total: number; valid: number }>();
  for (const r of records) {
    const d = byDept.get(r.employee.bolum) ?? { total: 0, valid: 0 };
    d.total++;
    if (r.gecerlilikTarihi >= now) d.valid++;
    byDept.set(r.employee.bolum, d);
  }
  const deptRows = [...byDept.entries()]
    .map(([bolum, v]) => ({ bolum, oran: v.valid / v.total, total: v.total }))
    .sort((a, b) => a.oran - b.oran);

  const attention = [...expired, ...expiring].slice(0, 14);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Eğitim / İSG</h1>
        <p className="text-sm text-muted">Personel eğitim matrisi ve sertifika geçerlilik takibi</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          title="Genel Uyum Oranı"
          value={formatPercent(validRate)}
          tone={validRate >= 0.9 ? "pos" : validRate >= 0.75 ? "brass" : "neg"}
          sub={`${records.length} eğitim kaydı`}
        />
        <KpiCard title="Süresi Geçmiş" value={expired.length} tone={expired.length > 0 ? "neg" : "pos"} sub="Yenileme gerekli" />
        <KpiCard title="30 Gün İçinde Dolacak" value={expiring.length} tone="brass" sub="Planlamaya alınmalı" />
        <KpiCard
          title="İSG Kayıtları"
          value={records.filter((r) => r.training.tip === "isg").length}
          sub="Yasal zorunlu eğitimler"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Yenileme Gereken / Yaklaşan Sertifikalar</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className="table-head">Personel</th>
                  <th className="table-head">Eğitim</th>
                  <th className="table-head">Geçerlilik</th>
                  <th className="table-head">Durum</th>
                </tr>
              </thead>
              <tbody>
                {attention.map((r) => {
                  const gecti = r.gecerlilikTarihi < now;
                  return (
                    <tr key={r.id} className="hover:bg-line/20">
                      <td className="table-cell">
                        {r.employee.ad}{" "}
                        <span className="font-mono text-xs text-muted">({r.employee.sicilNo})</span>
                      </td>
                      <td className="table-cell">
                        <span className="mr-1.5">{r.training.ad}</span>
                        <Badge tone="muted">{TRAINING_TYPE[r.training.tip]}</Badge>
                      </td>
                      <td className={`table-cell font-mono text-xs ${gecti ? "text-neg" : "text-brass"}`}>
                        {formatDate(r.gecerlilikTarihi)}
                      </td>
                      <td className="table-cell">
                        <Badge tone={gecti ? "neg" : "brass"}>{gecti ? "SÜRESİ GEÇTİ" : "Yaklaşıyor"}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Bölüm Bazlı Uyum Oranı</h2>
          <div className="space-y-2.5">
            {deptRows.map((d) => (
              <div key={d.bolum} className="flex items-center gap-3">
                <div className="w-32 shrink-0 text-sm">{d.bolum}</div>
                <div className="h-4 flex-1 rounded bg-bg">
                  <div
                    className={`h-full rounded ${d.oran >= 0.9 ? "bg-pos/70" : d.oran >= 0.75 ? "bg-brass/70" : "bg-neg/70"}`}
                    style={{ width: `${d.oran * 100}%` }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right font-mono text-sm">{formatPercent(d.oran, 0)}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">
            Uyum = geçerli sertifika sayısı / toplam kayıt. İSG eğitimleri 6331 sayılı kanun gereği tehlikeli
            sınıfta yıllık yenilenir.
          </p>
        </section>
      </div>
    </div>
  );
}
