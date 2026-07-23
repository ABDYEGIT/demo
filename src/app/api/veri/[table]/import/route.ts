import { NextRequest, NextResponse } from "next/server";
import { getTableDef } from "@/lib/tables";
import { getDelegate, prismaErrorMessage, validateAndCoerce, type CellError } from "@/lib/tables.server";

export const dynamic = "force-dynamic";

interface ImportBody {
  rows: Record<string, unknown>[]; // kolon anahtarına eşlenmiş ham değerler
  dryRun: boolean;
}

/**
 * CSV içe aktarma: dryRun=true → yalnızca satır satır doğrulama sonucu döner.
 * dryRun=false → geçerli satırları ekler; hatalı satırlar atlanır ve raporlanır.
 */
export async function POST(req: NextRequest, { params }: { params: { table: string } }) {
  const def = getTableDef(params.table);
  const delegate = getDelegate(params.table);
  if (!def || !delegate) return NextResponse.json({ error: "Tablo bulunamadı." }, { status: 404 });

  const body = (await req.json()) as ImportBody;
  if (!Array.isArray(body.rows) || body.rows.length === 0)
    return NextResponse.json({ error: "İçe aktarılacak satır yok." }, { status: 400 });
  if (body.rows.length > 2000)
    return NextResponse.json({ error: "Tek seferde en fazla 2000 satır aktarılabilir." }, { status: 400 });

  const results: { row: number; errors: CellError[] }[] = [];
  const validData: Record<string, unknown>[] = [];

  for (let i = 0; i < body.rows.length; i++) {
    const { data, errors } = await validateAndCoerce(def, body.rows[i]);
    if (errors.length > 0) results.push({ row: i + 1, errors });
    else validData.push(data);
  }

  if (body.dryRun) {
    return NextResponse.json({
      total: body.rows.length,
      valid: validData.length,
      invalid: results.length,
      rowErrors: results,
    });
  }

  let inserted = 0;
  const insertErrors: { row: number; errors: CellError[] }[] = [...results];
  for (let i = 0, v = 0; i < body.rows.length; i++) {
    if (results.some((r) => r.row === i + 1)) continue; // doğrulamada elendi
    try {
      await delegate.create({ data: validData[v] });
      inserted++;
    } catch (e: unknown) {
      insertErrors.push({ row: i + 1, errors: [{ column: "-", message: prismaErrorMessage(e) }] });
    }
    v++;
  }

  return NextResponse.json({
    total: body.rows.length,
    inserted,
    invalid: insertErrors.length,
    rowErrors: insertErrors,
  });
}
