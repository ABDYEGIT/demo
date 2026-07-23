import { NextRequest, NextResponse } from "next/server";
import { exportCsv } from "@/lib/tables.server";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: { table: string } }) {
  const csv = await exportCsv(params.table);
  if (csv === null) return NextResponse.json({ error: "Tablo bulunamadı." }, { status: 404 });

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fabrikapanel-${params.table}.csv"`,
    },
  });
}
