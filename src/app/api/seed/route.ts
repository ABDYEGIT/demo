import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Demo verisini sıfırlar — Veri Yönetimi'ndeki "Verileri sıfırla" butonu. */
export async function POST() {
  try {
    await runSeed(prisma);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Seed hatası:", e);
    return NextResponse.json({ ok: false, error: "Seed çalıştırılamadı." }, { status: 500 });
  }
}
