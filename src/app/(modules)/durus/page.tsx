import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/roles.server";
import { DurusBoard } from "./DurusBoard";

export default async function DurusPage() {
  requireRole(["planlama", "operator"]);

  const [machines, reasons, operators, activeEvents] = await Promise.all([
    prisma.machine.findMany({ orderBy: { kod: "asc" } }),
    prisma.downtimeReason.findMany({ orderBy: { kategori: "asc" } }),
    prisma.employee.findMany({
      where: { bolum: { in: ["Ekstrüzyon", "Konfeksiyon"] } },
      orderBy: { ad: "asc" },
    }),
    prisma.downtimeEvent.findMany({
      where: { bitis: null },
      include: { reason: true },
    }),
  ]);

  return (
    <DurusBoard
      machines={machines.map((m) => {
        const active = activeEvents.find((e) => e.machineId === m.id);
        return {
          id: m.id,
          kod: m.kod,
          ad: m.ad,
          hat: m.hat,
          activeEvent: active
            ? { id: active.id, baslangic: active.baslangic.toISOString(), neden: active.reason.ad }
            : null,
        };
      })}
      reasons={reasons.map((r) => ({ id: r.id, kod: r.kod, ad: r.ad, kategori: r.kategori }))}
      operators={operators.map((o) => ({ id: o.id, ad: o.ad, sicilNo: o.sicilNo }))}
    />
  );
}
