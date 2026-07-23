import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/Badge";
import { KpiCard } from "@/components/KpiCard";

const AUDIT_TYPE: Record<string, string> = { iso: "ISO", musteri: "Müşteri", ic: "İç Denetim" };
const AUDIT_STATUS: Record<string, string> = {
  planlandi: "Planlandı",
  hazirlik: "Hazırlık Sürüyor",
  tamamlandi: "Tamamlandı",
};

export default async function DenetimPage() {
  requireRole(["patron", "planlama"]);
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 86400000);

  const [audits, openFindings, expiringDocs] = await Promise.all([
    prisma.audit.findMany({ include: { findings: true }, orderBy: { tarih: "asc" } }),
    prisma.auditFinding.findMany({
      where: { durum: "acik" },
      include: { sorumlu: { select: { ad: true } }, audit: { select: { ad: true } } },
      orderBy: { terminTarihi: "asc" },
    }),
    prisma.document.findMany({
      where: { gecerlilikTarihi: { lte: in30Days } },
      include: { sorumlu: { select: { ad: true } } },
      orderBy: { gecerlilikTarihi: "asc" },
    }),
  ]);

  const upcoming = audits.filter((a) => a.durum !== "tamamlandi");
  const completed = audits.filter((a) => a.durum === "tamamlandi");
  const majorOpen = openFindings.filter((f) => f.onem === "major").length;
  const minorOpen = openFindings.length - majorOpen;

  // Hazırlık skoru: 100'den açık bulgular ve belge riskleri düşülür
  const readiness = Math.max(0, 100 - majorOpen * 15 - minorOpen * 5 - expiringDocs.length * 4);
  const readinessTone = readiness >= 80 ? "pos" : readiness >= 60 ? "brass" : "neg";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Denetim Kokpiti</h1>
        <p className="text-sm text-muted">Denetim takvimi, bulgu takibi ve hazırlık durumu tek ekranda</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <KpiCard
          title="Denetim Hazırlık Skoru"
          value={`${readiness}/100`}
          tone={readinessTone}
          sub={`${majorOpen} majör + ${minorOpen} minör açık bulgu, ${expiringDocs.length} riskli belge`}
        />
        <KpiCard title="Yaklaşan Denetim" value={upcoming.length} sub="Planlanan + hazırlık aşamasında" />
        <KpiCard
          title="Açık Bulgu"
          value={openFindings.length}
          tone={majorOpen > 0 ? "neg" : "brass"}
          sub={`${majorOpen} majör — öncelikli`}
        />
        <KpiCard
          title="Son Denetim Skoru"
          value={completed[completed.length - 1]?.skor ?? "—"}
          tone="brass"
          sub={completed[completed.length - 1]?.ad ?? ""}
        />
      </div>

      {/* Yaklaşan denetimler — geri sayım kartları */}
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">Denetim Takvimi</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {upcoming.map((a) => {
            const kalanGun = Math.ceil((a.tarih.getTime() - now.getTime()) / 86400000);
            const acik = a.findings.filter((f) => f.durum === "acik").length;
            return (
              <div key={a.id} className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium">{a.ad}</div>
                    <div className="mt-1 flex gap-2">
                      <Badge tone="brass">{AUDIT_TYPE[a.tip]}</Badge>
                      <Badge tone={a.durum === "hazirlik" ? "pos" : "muted"}>{AUDIT_STATUS[a.durum]}</Badge>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-mono text-3xl font-medium ${kalanGun <= 21 ? "text-neg" : "text-brass"}`}>
                      {kalanGun}
                    </div>
                    <div className="text-[11px] uppercase tracking-wider text-muted">gün kaldı</div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted">
                  <span>{formatDate(a.tarih)}</span>
                  {acik > 0 && <span className="text-neg">{acik} açık bulgu bu denetimi bekliyor</span>}
                </div>
              </div>
            );
          })}
          {completed.map((a) => (
            <div key={a.id} className="rounded-lg border border-line/60 bg-bg/50 p-4 opacity-80">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium">{a.ad}</div>
                  <div className="mt-1 flex gap-2">
                    <Badge tone="muted">{AUDIT_TYPE[a.tip]}</Badge>
                    <Badge tone="pos">Tamamlandı</Badge>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-3xl font-medium text-pos">{a.skor}</div>
                  <div className="text-[11px] uppercase tracking-wider text-muted">skor</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted">{formatDate(a.tarih)}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Açık bulgular */}
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-semibold">Açık Bulgular ve Aksiyonlar</h2>
          {openFindings.length === 0 ? (
            <p className="text-sm text-muted">Açık bulgu yok. 👏</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {openFindings.map((f) => {
                const gecikti = f.terminTarihi < now;
                return (
                  <li key={f.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm">
                          <span className="font-mono text-xs text-brass">{f.madde}</span> · {f.aciklama}
                        </div>
                        <div className="mt-1 text-xs text-muted">
                          {f.audit.ad} · Sorumlu: {f.sorumlu.ad}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Badge tone={f.onem === "major" ? "neg" : "brass"}>
                          {f.onem === "major" ? "MAJÖR" : "minör"}
                        </Badge>
                        <span className={`font-mono text-xs ${gecikti ? "text-neg" : "text-muted"}`}>
                          {gecikti ? "GECİKTİ · " : "termin "}
                          {formatDate(f.terminTarihi)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Belge riski */}
        <section className="card p-4">
          <h2 className="mb-1 text-sm font-semibold">Belge Riski (30 gün)</h2>
          <p className="mb-3 text-xs text-muted">
            Denetimde sorulacak, geçerliliği dolan/dolmak üzere olan belgeler.
          </p>
          {expiringDocs.length === 0 ? (
            <p className="text-sm text-muted">Riskli belge yok.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {expiringDocs.map((d) => {
                const doldu = d.gecerlilikTarihi < now;
                return (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm">{d.ad}</div>
                      <div className="text-xs text-muted">Sorumlu: {d.sorumlu.ad}</div>
                    </div>
                    <Badge tone="neg">{doldu ? "SÜRESİ DOLDU" : formatDate(d.gecerlilikTarihi)}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/veri" className="mt-3 inline-block text-xs text-brass hover:underline">
            Belgeleri Veri Yönetimi&apos;nde güncelle →
          </Link>
        </section>
      </div>
    </div>
  );
}
