import { NextRequest, NextResponse } from "next/server";
import { getTableDef } from "@/lib/tables";
import {
  getDelegate,
  getFkOptions,
  prismaErrorMessage,
  serializeRow,
  validateAndCoerce,
} from "@/lib/tables.server";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: { table: string } }) {
  const def = getTableDef(params.table);
  const delegate = getDelegate(params.table);
  if (!def || !delegate) return NextResponse.json({ error: "Tablo bulunamadı." }, { status: 404 });

  const [rows, fkOptions] = await Promise.all([delegate.findMany({ orderBy: { id: "asc" } }), getFkOptions(def)]);
  return NextResponse.json({ rows: rows.map((r) => serializeRow(def, r)), fkOptions });
}

export async function POST(req: NextRequest, { params }: { params: { table: string } }) {
  const def = getTableDef(params.table);
  const delegate = getDelegate(params.table);
  if (!def || !delegate) return NextResponse.json({ error: "Tablo bulunamadı." }, { status: 404 });

  const body = await req.json();
  const { data, errors } = await validateAndCoerce(def, body);
  if (errors.length > 0) return NextResponse.json({ errors }, { status: 400 });

  try {
    const row = await delegate.create({ data });
    return NextResponse.json({ row: serializeRow(def, row) });
  } catch (e: unknown) {
    return NextResponse.json({ error: prismaErrorMessage(e) }, { status: 400 });
  }
}
