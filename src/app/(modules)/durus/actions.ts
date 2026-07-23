"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

function currentShift(d = new Date()): string {
  const h = d.getHours();
  if (h >= 8 && h < 16) return "A";
  if (h >= 16) return "B";
  return "C";
}

export async function startDowntime(input: {
  machineId: number;
  reasonId: number;
  operatorId: number;
  not?: string;
}) {
  // Aynı makinede zaten açık duruş varsa ikinci kez açma
  const existing = await prisma.downtimeEvent.findFirst({
    where: { machineId: input.machineId, bitis: null },
  });
  if (existing) return { ok: false, error: "Bu makinede zaten açık bir duruş var." };

  await prisma.downtimeEvent.create({
    data: {
      machineId: input.machineId,
      reasonId: input.reasonId,
      kaydedenId: input.operatorId,
      baslangic: new Date(),
      bitis: null,
      vardiya: currentShift(),
      not: input.not?.trim() || null,
    },
  });
  revalidatePath("/durus");
  return { ok: true };
}

export async function stopDowntime(eventId: number) {
  await prisma.downtimeEvent.update({
    where: { id: eventId },
    data: { bitis: new Date() },
  });
  revalidatePath("/durus");
  return { ok: true };
}
