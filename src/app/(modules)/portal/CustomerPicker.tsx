"use client";

import { useRouter } from "next/navigation";

/** İç roller (patron/planlama) portali istedikleri müşterinin gözünden önizler. */
export function PortalCustomerPicker({
  customers,
  selectedId,
}: {
  customers: { id: number; ad: string }[];
  selectedId: number;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      <span className="hidden sm:inline">Önizleme:</span>
      <select
        className="input !w-auto py-1.5"
        value={selectedId}
        onChange={(e) => router.push(`/portal?musteri=${e.target.value}`)}
        aria-label="Müşteri önizlemesi"
      >
        {customers.map((c) => (
          <option key={c.id} value={c.id}>
            {c.ad}
          </option>
        ))}
      </select>
    </label>
  );
}
