/**
 * Veri Yönetimi sunucu yardımcıları: satır okuma/yazma, doğrulama,
 * CSV içe aktarmada FK çözümleme.
 */
import { prisma } from "./prisma";
import { getTableDef, type ColumnDef, type TableDef } from "./tables";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Delegate = {
  findMany: (args?: any) => Promise<any[]>;
  create: (args: any) => Promise<any>;
  update: (args: any) => Promise<any>;
  delete: (args: any) => Promise<any>;
};

const DELEGATES: Record<string, Delegate> = {
  musteriler: prisma.customer,
  urunler: prisma.product,
  siparisler: prisma.order,
  makineler: prisma.machine,
  personel: prisma.employee,
  belgeler: prisma.document,
  durusNedenleri: prisma.downtimeReason,
};

export function getDelegate(tableKey: string): Delegate | undefined {
  return DELEGATES[tableKey];
}

const toDateOnly = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Satırları istemciye uygun düz değerlere çevirir (tarih → YYYY-AA-GG). */
export function serializeRow(def: TableDef, row: Record<string, unknown>) {
  const out: Record<string, unknown> = { id: row.id };
  for (const col of def.columns) {
    const v = row[col.key];
    out[col.key] = col.type === "date" && v instanceof Date ? toDateOnly(v) : v;
  }
  return out;
}

/** FK kolonları için {value,label} seçenekleri. label CSV eşleşme anahtarıdır. */
export async function getFkOptions(def: TableDef) {
  const result: Record<string, { value: number; label: string }[]> = {};
  for (const col of def.columns) {
    if (col.type !== "fk") continue;
    if (col.fkTable === "musteriler") {
      const rows = await prisma.customer.findMany({ orderBy: { ad: "asc" } });
      result[col.key] = rows.map((r) => ({ value: r.id, label: r.ad }));
    } else if (col.fkTable === "personel") {
      const rows = await prisma.employee.findMany({ orderBy: { ad: "asc" } });
      result[col.key] = rows.map((r) => ({ value: r.id, label: `${r.sicilNo} — ${r.ad}` }));
    }
  }
  return result;
}

export interface CellError {
  column: string;
  message: string;
}

/** Ham (string ağırlıklı) girdiyi doğrular ve Prisma verisine çevirir. */
export async function validateAndCoerce(
  def: TableDef,
  raw: Record<string, unknown>
): Promise<{ data: Record<string, unknown>; errors: CellError[] }> {
  const data: Record<string, unknown> = {};
  const errors: CellError[] = [];

  for (const col of def.columns) {
    const rawVal = raw[col.key];
    const str = rawVal === null || rawVal === undefined ? "" : String(rawVal).trim();

    if (str === "") {
      if (col.required) errors.push({ column: col.key, message: `${col.label} zorunlu.` });
      continue;
    }

    switch (col.type) {
      case "text":
        data[col.key] = str;
        break;
      case "number": {
        // tr-TR yazımını da kabul et: 1.234,56
        const normalized = str.includes(",") ? str.replace(/\./g, "").replace(",", ".") : str;
        const n = Number(normalized);
        if (isNaN(n)) errors.push({ column: col.key, message: `${col.label}: "${str}" sayı değil.` });
        else data[col.key] = n;
        break;
      }
      case "int": {
        const n = Number(str);
        if (!Number.isInteger(n)) errors.push({ column: col.key, message: `${col.label}: "${str}" tam sayı değil.` });
        else data[col.key] = n;
        break;
      }
      case "date": {
        const d = parseDateInput(str);
        if (!d) errors.push({ column: col.key, message: `${col.label}: "${str}" tarih değil (GG.AA.YYYY veya YYYY-AA-GG).` });
        else data[col.key] = d;
        break;
      }
      case "select": {
        const opt = col.options?.find((o) => o.value === str || o.label.toLocaleLowerCase("tr-TR") === str.toLocaleLowerCase("tr-TR"));
        if (!opt)
          errors.push({
            column: col.key,
            message: `${col.label}: "${str}" geçersiz. Seçenekler: ${col.options?.map((o) => o.value).join(", ")}.`,
          });
        else data[col.key] = opt.value;
        break;
      }
      case "fk": {
        const id = await resolveFk(col, str);
        if (id === null)
          errors.push({ column: col.key, message: `${col.label}: "${str}" bulunamadı (${col.fkHint} bekleniyor).` });
        else data[col.key] = id;
        break;
      }
    }
  }
  return { data, errors };
}

/** FK değeri: sayısal ID ya da anahtar alan (müşteri adı / sicil no). */
async function resolveFk(col: ColumnDef, value: string): Promise<number | null> {
  const asId = Number(value);
  if (col.fkTable === "musteriler") {
    if (Number.isInteger(asId) && asId > 0) {
      const byId = await prisma.customer.findUnique({ where: { id: asId } });
      if (byId) return byId.id;
    }
    const byName = await prisma.customer.findFirst({ where: { ad: value } });
    return byName?.id ?? null;
  }
  if (col.fkTable === "personel") {
    if (Number.isInteger(asId) && asId > 0) {
      const byId = await prisma.employee.findUnique({ where: { id: asId } });
      if (byId) return byId.id;
    }
    const bySicil = await prisma.employee.findFirst({ where: { OR: [{ sicilNo: value }, { ad: value }] } });
    return bySicil?.id ?? null;
  }
  return null;
}

function parseDateInput(value: string): Date | null {
  // YYYY-MM-DD
  let m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  // DD.MM.YYYY veya DD/MM/YYYY
  m = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/** CSV dışa aktarım: FK'lar okunur etikete çevrilir, tarih GG.AA.YYYY yazılır. */
export async function exportCsv(tableKey: string): Promise<string | null> {
  const def = getTableDef(tableKey);
  const delegate = getDelegate(tableKey);
  if (!def || !delegate) return null;

  const rows = await delegate.findMany({ orderBy: { id: "asc" } });
  const fkOptions = await getFkOptions(def);

  const header = def.columns.map((c) => c.label);
  const lines = [csvLine(header)];
  for (const row of rows) {
    const cells = def.columns.map((col) => {
      const v = row[col.key];
      if (v === null || v === undefined) return "";
      if (col.type === "date" && v instanceof Date)
        return `${String(v.getDate()).padStart(2, "0")}.${String(v.getMonth() + 1).padStart(2, "0")}.${v.getFullYear()}`;
      if (col.type === "fk") {
        const opt = fkOptions[col.key]?.find((o) => o.value === v);
        // Müşteri adı / sicil no olarak dışa ver — içe aktarım aynı değeri çözebilir
        return opt ? opt.label.split(" — ")[0] : String(v);
      }
      if (col.type === "number") return String(v).replace(".", ",");
      return String(v);
    });
    lines.push(csvLine(cells));
  }
  return "\uFEFF" + lines.join("\r\n"); // BOM: Excel'de Türkçe karakterler için
}

export function prismaErrorMessage(e: unknown): string {
  const err = e as { code?: string; meta?: { target?: string[] } };
  if (err?.code === "P2002")
    return `Benzersizlik ihlali: ${(err.meta?.target ?? []).join(", ")} alanı zaten kayıtlı.`;
  if (err?.code === "P2003") return "İlişkili kayıt bulunamadı (yabancı anahtar hatası).";
  if (err?.code === "P2025") return "Kayıt bulunamadı — sayfayı yenileyip tekrar deneyin.";
  return "Kayıt işlenemedi.";
}

function csvLine(cells: string[]): string {
  return cells
    .map((c) => {
      if (/[";\n\r]/.test(c)) return `"${c.replace(/"/g, '""')}"`;
      return c;
    })
    .join(";"); // Türkçe Excel varsayılanı: noktalı virgül
}
