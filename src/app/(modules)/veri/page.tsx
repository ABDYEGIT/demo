import { requireRole } from "@/lib/roles.server";
import { VeriClient } from "./VeriClient";

export default function VeriPage() {
  requireRole(["planlama"]);
  return <VeriClient />;
}
