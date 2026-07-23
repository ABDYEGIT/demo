"use client";

/**
 * CSV içe aktarma sihirbazı — 3 adım:
 * 1) Dosya seç ve ayrıştır (noktalı virgül/virgül otomatik)
 * 2) Kolon eşleme + ilk 5 satır önizleme
 * 3) Doğrulama (satır satır hatalar) → Onayla ve aktar
 */
import { useMemo, useState } from "react";
import Papa from "papaparse";
import type { TableDef } from "@/lib/tables";

interface RowError {
  row: number;
  errors: { column: string; message: string }[];
}

interface ValidationResult {
  total: number;
  valid?: number;
  inserted?: number;
  invalid: number;
  rowErrors: RowError[];
}

const norm = (s: string) => s.trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, "");

export function ImportDialog({
  tableKey,
  def,
  onClose,
  onImported,
}: {
  tableKey: string;
  def: TableDef;
  onClose: () => void;
  onImported: (message: string) => void;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({}); // kolon anahtarı → csv başlığı
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    setError(null);
    setValidation(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const hdrs = (res.meta.fields ?? []).filter(Boolean);
        if (hdrs.length === 0) {
          setError("CSV başlık satırı okunamadı.");
          return;
        }
        setFileName(file.name);
        setHeaders(hdrs);
        setCsvRows(res.data);
        // Otomatik eşleme: başlık, kolon etiketi veya anahtarıyla eşleşiyorsa bağla
        const auto: Record<string, string> = {};
        for (const col of def.columns) {
          const hit = hdrs.find((h) => norm(h) === norm(col.label) || norm(h) === norm(col.key));
          if (hit) auto[col.key] = hit;
        }
        setMapping(auto);
      },
      error: () => setError("Dosya ayrıştırılamadı."),
    });
  }

  const mappedRows = useMemo(
    () =>
      csvRows.map((r) => {
        const out: Record<string, string> = {};
        for (const col of def.columns) {
          const src = mapping[col.key];
          if (src) out[col.key] = r[src] ?? "";
        }
        return out;
      }),
    [csvRows, mapping, def]
  );

  const requiredUnmapped = def.columns.filter((c) => c.required && !mapping[c.key]);

  async function runImport(dryRun: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/veri/${tableKey}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: mappedRows, dryRun }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "İşlem başarısız.");
        return;
      }
      if (dryRun) setValidation(data);
      else onImported(`${data.inserted} satır içe aktarıldı${data.invalid ? `, ${data.invalid} satır atlandı` : ""}.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-base font-semibold">{def.label} — CSV İçe Aktar</h2>
          <button className="text-muted hover:text-ink" onClick={onClose} aria-label="Kapat">
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {/* Adım 1: dosya */}
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">1 · Dosya</div>
            <label className="btn cursor-pointer">
              Dosya Seç (.csv)
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </label>
            {fileName && (
              <span className="ml-3 text-sm text-muted">
                {fileName} · {csvRows.length} satır
              </span>
            )}
            <p className="mt-1.5 text-xs text-muted">
              Ayraç olarak noktalı virgül veya virgül kullanılabilir. İlk satır başlık olmalı. Tarihler
              GG.AA.YYYY, FK kolonları için: {def.columns.filter((c) => c.fkHint).map((c) => c.fkHint).join(", ") || "yok"}.
            </p>
          </div>

          {/* Adım 2: kolon eşleme */}
          {headers.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                2 · Kolon Eşleme
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {def.columns.map((col) => (
                  <label key={col.key} className="flex items-center gap-2 text-sm">
                    <span className="w-36 shrink-0 truncate">
                      {col.label}
                      {col.required && <span className="text-neg"> *</span>}
                    </span>
                    <select
                      className="input !py-1.5"
                      value={mapping[col.key] ?? ""}
                      onChange={(e) => {
                        setValidation(null);
                        setMapping((m) => ({ ...m, [col.key]: e.target.value }));
                      }}
                    >
                      <option value="">— eşleme yok —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {requiredUnmapped.length > 0 && (
                <p className="mt-2 text-xs text-neg">
                  Zorunlu kolonlar eşlenmedi: {requiredUnmapped.map((c) => c.label).join(", ")}
                </p>
              )}

              {/* Önizleme */}
              <div className="mt-3 overflow-x-auto rounded border border-line/60">
                <table className="w-full">
                  <thead>
                    <tr>
                      {def.columns.map((c) => (
                        <th key={c.key} className="table-head">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {mappedRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        {def.columns.map((c) => (
                          <td key={c.key} className="table-cell text-xs">
                            {r[c.key] || <span className="text-muted">—</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {mappedRows.length > 5 && (
                <p className="mt-1 text-xs text-muted">İlk 5 satır gösteriliyor ({mappedRows.length} toplam).</p>
              )}
            </div>
          )}

          {/* Adım 3: doğrulama sonucu */}
          {validation && (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                3 · Doğrulama Sonucu
              </div>
              <div className="flex flex-wrap gap-3 text-sm">
                <span className="rounded bg-pos/15 px-2 py-1 text-pos">{validation.valid} geçerli</span>
                <span className={`rounded px-2 py-1 ${validation.invalid ? "bg-neg/15 text-neg" : "bg-line/40 text-muted"}`}>
                  {validation.invalid} hatalı
                </span>
              </div>
              {validation.rowErrors.length > 0 && (
                <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded border border-neg/30 bg-neg/5 p-3 text-xs">
                  {validation.rowErrors.map((re) => (
                    <li key={re.row}>
                      <span className="font-mono text-neg">Satır {re.row}:</span>{" "}
                      {re.errors.map((e) => e.message).join(" ")}
                    </li>
                  ))}
                </ul>
              )}
              {validation.invalid > 0 && (
                <p className="mt-2 text-xs text-muted">
                  Onaylarsan yalnızca geçerli satırlar aktarılır; hatalı satırlar atlanır.
                </p>
              )}
            </div>
          )}

          {error && <p className="text-sm text-neg">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button className="btn" onClick={onClose}>
            Vazgeç
          </button>
          <button
            className="btn"
            disabled={busy || mappedRows.length === 0 || requiredUnmapped.length > 0}
            onClick={() => runImport(true)}
          >
            {busy && !validation ? "Doğrulanıyor…" : "Doğrula"}
          </button>
          <button
            className="btn-brass"
            disabled={busy || !validation || (validation.valid ?? 0) === 0}
            onClick={() => runImport(false)}
            title={!validation ? "Önce doğrula" : undefined}
          >
            Onayla ve Aktar
          </button>
        </div>
      </div>
    </div>
  );
}
