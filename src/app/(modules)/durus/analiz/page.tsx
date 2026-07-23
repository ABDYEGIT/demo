import { requireRole } from "@/lib/roles.server";
import { formatMinutes, formatPercent } from "@/lib/format";
import { OeeTrendChart, ParetoChart, ShiftBarChart } from "@/components/charts";
import { getAnalizData } from "./data";

function parseDate(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const d = new Date(value + "T00:00:00");
  return isNaN(d.getTime()) ? fallback : d;
}

const toInputValue = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function AnalizPage({
  searchParams,
}: {
  searchParams: { baslangic?: string; bitis?: string; makine?: string; vardiya?: string };
}) {
  requireRole(["patron", "planlama"]);

  const now = new Date();
  const start = parseDate(searchParams.baslangic, new Date(now.getTime() - 29 * 86400000));
  const end = parseDate(searchParams.bitis, now);
  const machineId = searchParams.makine ? Number(searchParams.makine) : undefined;
  const vardiya = ["A", "B", "C"].includes(searchParams.vardiya ?? "") ? searchParams.vardiya : undefined;

  const d = await getAnalizData({ start, end, machineId, vardiya });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Duruş Analizi</h1>
        <p className="text-sm text-muted">
          Seçili aralıkta {d.eventCount} duruş · toplam {formatMinutes(d.totalDowntimeMin)}
        </p>
      </div>

      {/* Filtreler — tek satır, GET formu */}
      <form className="card flex flex-wrap items-end gap-3 p-4" method="get">
        <label className="text-xs text-muted">
          Başlangıç
          <input type="date" name="baslangic" defaultValue={toInputValue(start)} className="input mt-1" />
        </label>
        <label className="text-xs text-muted">
          Bitiş
          <input type="date" name="bitis" defaultValue={toInputValue(end)} className="input mt-1" />
        </label>
        <label className="text-xs text-muted">
          Makine
          <select name="makine" defaultValue={machineId ?? ""} className="input mt-1 !w-44">
            <option value="">Tümü</option>
            {d.machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.kod} — {m.ad}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-muted">
          Vardiya
          <select name="vardiya" defaultValue={vardiya ?? ""} className="input mt-1 !w-28">
            <option value="">Tümü</option>
            <option value="A">A (08–16)</option>
            <option value="B">B (16–24)</option>
            <option value="C">C (00–08)</option>
          </select>
        </label>
        <button type="submit" className="btn-brass">
          Uygula
        </button>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Pareto */}
        <section className="card p-4 xl:col-span-2">
          <h2 className="text-sm font-semibold">Duruş Nedenleri — Pareto</h2>
          <p className="mb-2 text-xs text-muted">
            Çubuklar toplam duruştaki pay (%), çizgi kümülatif pay. Dakikalar araç ipucunda.
          </p>
          {d.pareto.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Seçili aralıkta duruş kaydı yok.</p>
          ) : (
            <ParetoChart data={d.pareto} />
          )}
        </section>

        {/* Vardiya karşılaştırması */}
        <section className="card p-4">
          <h2 className="mb-2 text-sm font-semibold">Vardiya Karşılaştırması (OEE)</h2>
          <ShiftBarChart data={d.shiftComparison} />
        </section>

        {/* Günlük trend */}
        <section className="card p-4">
          <h2 className="mb-2 text-sm font-semibold">Günlük OEE Trendi</h2>
          <OeeTrendChart data={d.trend} />
        </section>

        {/* Makine OEE tablosu */}
        <section className="card p-4 xl:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Makine Bazlı OEE (Kullanılabilirlik × Performans × Kalite)</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-head">Makine</th>
                  <th className="table-head">Hat</th>
                  <th className="table-head text-right">Kullanılabilirlik</th>
                  <th className="table-head text-right">Performans</th>
                  <th className="table-head text-right">Kalite</th>
                  <th className="table-head text-right">OEE</th>
                  <th className="table-head w-1/4">&nbsp;</th>
                </tr>
              </thead>
              <tbody>
                {d.machineTable.map((m) => (
                  <tr key={m.kod} className="hover:bg-line/20">
                    <td className="table-cell">
                      <span className="font-mono text-xs text-brass">{m.kod}</span>{" "}
                      <span className="hidden md:inline">{m.ad}</span>
                    </td>
                    <td className="table-cell text-muted">{m.hat}</td>
                    <td className="table-cell text-right font-mono">{formatPercent(m.availability)}</td>
                    <td className="table-cell text-right font-mono">{formatPercent(m.performance)}</td>
                    <td className="table-cell text-right font-mono">{formatPercent(m.quality)}</td>
                    <td
                      className={`table-cell text-right font-mono font-medium ${
                        m.oee < 0.55 ? "text-neg" : m.oee >= 0.72 ? "text-pos" : "text-brass"
                      }`}
                    >
                      {formatPercent(m.oee)}
                    </td>
                    <td className="table-cell">
                      <div className="h-2 w-full min-w-[80px] rounded bg-bg">
                        <div
                          className={`h-full rounded ${
                            m.oee < 0.55 ? "bg-neg/80" : m.oee >= 0.72 ? "bg-pos/70" : "bg-brass/70"
                          }`}
                          style={{ width: `${Math.min(100, m.oee * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
