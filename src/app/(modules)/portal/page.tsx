import { prisma } from "@/lib/prisma";
import { getRole, requireRole } from "@/lib/roles.server";
import { getPortalDict } from "@/lib/i18n";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { ORDER_STATUSES } from "@/lib/status";
import { PortalCustomerPicker } from "./CustomerPicker";

/** Müşteri rolü bu mock firma olarak görür (auth yerine) */
const MOCK_CUSTOMER_NAME = "Nordwind GmbH";

export default async function PortalPage({
  searchParams,
}: {
  searchParams: { musteri?: string };
}) {
  requireRole(["patron", "planlama", "musteri"]);
  const role = getRole();

  const customers = await prisma.customer.findMany({ orderBy: { ad: "asc" } });
  // Müşteri rolü sabit mock müşteriyi görür; iç roller demo için müşteri seçebilir
  const customer =
    role === "musteri"
      ? customers.find((c) => c.ad === MOCK_CUSTOMER_NAME) ?? customers[0]
      : customers.find((c) => String(c.id) === searchParams.musteri) ??
        customers.find((c) => c.ad === MOCK_CUSTOMER_NAME) ??
        customers[0];

  const t = getPortalDict(customer.dil);
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    include: { lines: { include: { product: true } } },
    orderBy: { tarih: "desc" },
  });
  const now = new Date();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* White-label başlık: fabrika logosu alanı */}
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <div className="flex h-14 w-36 shrink-0 items-center justify-center rounded border border-dashed border-line text-[11px] uppercase tracking-widest text-muted">
          Fabrika Logosu
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Örnek Tekstil A.Ş. — {t.portalTitle}</h1>
          <p className="text-sm text-muted">
            {t.welcome}, <span className="text-ink">{customer.iletisimKisi}</span> · {customer.ad}
          </p>
        </div>
        {role !== "musteri" && (
          <div className="ml-auto">
            <PortalCustomerPicker
              customers={customers.map((c) => ({ id: c.id, ad: c.ad }))}
              selectedId={customer.id}
            />
          </div>
        )}
      </div>

      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
        {t.yourOrders} ({orders.length})
      </h2>

      {orders.length === 0 && <p className="text-sm text-muted">{t.noOrders}</p>}

      <div className="space-y-3">
        {orders.map((o) => {
          const overdue = o.durum !== "sevkEdildi" && o.terminTarihi < now;
          const stageIndex = ORDER_STATUSES.indexOf(o.durum as (typeof ORDER_STATUSES)[number]);
          return (
            <details key={o.id} className="card group open:border-brass/40">
              <summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="font-mono text-sm text-brass">{o.no}</span>
                  <span className="text-xs text-muted">
                    {t.orderDate}: <span className="font-mono text-ink/80">{formatDate(o.tarih)}</span>
                  </span>
                  <span className="text-xs text-muted">
                    {t.dueDate}:{" "}
                    <span className={`font-mono ${overdue ? "text-neg" : "text-ink/80"}`}>
                      {formatDate(o.terminTarihi)}
                    </span>
                  </span>
                  {overdue && (
                    <span className="rounded bg-neg px-2 py-0.5 text-[11px] font-semibold text-bg">
                      {t.overdue}
                    </span>
                  )}
                  <span className="ml-auto font-mono text-sm">{formatMoney(o.tutar, o.paraBirimi)}</span>
                </div>

                {/* Durum çubuğu */}
                <div className="mt-3">
                  <div className="flex items-center gap-1">
                    {ORDER_STATUSES.map((s, i) => (
                      <div
                        key={s}
                        className={`h-1.5 flex-1 rounded-full ${
                          i <= stageIndex ? (overdue ? "bg-neg" : "bg-pos") : "bg-line"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px]">
                    {ORDER_STATUSES.map((s, i) => (
                      <span
                        key={s}
                        className={`${i === stageIndex ? "font-semibold text-ink" : "text-muted"} ${
                          i > 0 && i < ORDER_STATUSES.length - 1 ? "hidden sm:inline" : ""
                        }`}
                      >
                        {t.statuses[s]}
                      </span>
                    ))}
                  </div>
                </div>
              </summary>

              {/* Sipariş kalemleri */}
              <div className="border-t border-line/60 p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{t.lines}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="table-head">{t.product}</th>
                        <th className="table-head text-right">{t.quantity}</th>
                        <th className="table-head text-right">{t.unitPrice}</th>
                        <th className="table-head text-right">{t.lineTotal}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="table-cell">
                            <span className="font-mono text-xs text-brass">{l.product.kod}</span>{" "}
                            {l.product.ad}
                          </td>
                          <td className="table-cell text-right font-mono">
                            {formatNumber(l.miktar)} {l.product.birim}
                          </td>
                          <td className="table-cell text-right font-mono">
                            {formatMoney(l.birimFiyat, o.paraBirimi)}
                          </td>
                          <td className="table-cell text-right font-mono">
                            {formatMoney(l.miktar * l.birimFiyat, o.paraBirimi)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          );
        })}
      </div>

      <p className="pb-4 text-center text-[11px] text-muted">{t.poweredBy}</p>
    </div>
  );
}
