import { NextRequest, NextResponse } from "next/server";
import { getTableDef } from "@/lib/tables";
import { getDelegate, prismaErrorMessage, serializeRow, validateAndCoerce } from "@/lib/tables.server";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { table: string; id: string } }) {
  const def = getTableDef(params.table);
  const delegate = getDelegate(params.table);
  const id = Number(params.id);
  if (!def || !delegate || !Number.isInteger(id))
    return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });

  const body = (await req.json()) as Record<string, unknown>;
  // Yalnızca gönderilen kolonları doğrula (hücre bazlı satır içi düzenleme)
  const partialDef = { ...def, columns: def.columns.filter((c) => c.key in body) };
  const { data, errors } = await validateAndCoerce(partialDef, body);
  if (errors.length > 0) return NextResponse.json({ errors }, { status: 400 });

  try {
    const row = await delegate.update({ where: { id }, data });
    return NextResponse.json({ row: serializeRow(def, row) });
  } catch (e: unknown) {
    return NextResponse.json({ error: prismaErrorMessage(e) }, { status: 400 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { table: string; id: string } }) {
  const def = getTableDef(params.table);
  const delegate = getDelegate(params.table);
  const id = Number(params.id);
  if (!def || !delegate || !Number.isInteger(id))
    return NextResponse.json({ error: "Kayıt bulunamadı." }, { status: 404 });

  try {
    await delegate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: prismaErrorMessage(e) }, { status: 400 });
  }
}
