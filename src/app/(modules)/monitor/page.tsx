import { requireRole } from "@/lib/roles.server";
import { getMonitorData } from "./data";
import { MonitorClient } from "./MonitorClient";

export default async function MonitorPage({ searchParams }: { searchParams: { hat?: string } }) {
  requireRole(["patron", "planlama"]);
  const data = await getMonitorData(searchParams.hat);

  if (!data) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center text-sm text-muted">
        Monitör için üretim verisi bulunamadı. Veri Yönetimi&apos;nden &quot;Verileri sıfırla (seed)&quot; ile
        demo verisini kurabilirsin.
      </div>
    );
  }

  return <MonitorClient data={data} />;
}
