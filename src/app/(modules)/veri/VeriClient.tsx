"use client";

/**
 * Veri Yönetimi — tüm çekirdek tablolar için tek yerden CRUD.
 * Arama, sıralama, satır içi düzenleme, ekleme, silme (onaylı),
 * CSV içe/dışa aktarma ve seed sıfırlama.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { TABLE_DEFS, getTableDef, type ColumnDef } from "@/lib/tables";
import { ImportDialog } from "./ImportDialog";

type Row = Record<string, unknown> & { id: number };
type FkOptions = Record<string, { value: number; label: string }[]>;

const trDate = (v: unknown) => {
  const m = String(v ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(v ?? "");
};

function displayValue(col: ColumnDef, value: unknown, fkOptions: FkOptions): string {
  if (value === null || value === undefined || value === "") return "—";
  if (col.type === "date") return trDate(value);
  if (col.type === "number") return Number(value).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  if (col.type === "select") return col.options?.find((o) => o.value === value)?.label ?? String(value);
  if (col.type === "fk") return fkOptions[col.key]?.find((o) => o.value === value)?.label ?? String(value);
  return String(value);
}

/** Tek hücre editörü — tipe göre input/select. */
function CellEditor({
  col,
  value,
  fkOptions,
  onCommit,
  onCancel,
  autoFocus = true,
}: {
  col: ColumnDef;
  value: unknown;
  fkOptions: FkOptions;
  onCommit: (v: string) => void;
  onCancel: () => void;
  autoFocus?: boolean;
}) {
  const [val, setVal] = useState(value === null || value === undefined ? "" : String(value));

  const common = {
    autoFocus,
    className: "input !py-1 !px-2 text-sm min-w-[110px]",
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter") onCommit(val);
      if (e.key === "Escape") onCancel();
    },
    onBlur: () => onCommit(val),
  };

  if (col.type === "select" || col.type === "fk") {
    const opts =
      col.type === "select"
        ? col.options ?? []
        : (fkOptions[col.key] ?? []).map((o) => ({ value: String(o.value), label: o.label }));
    return (
      <select
        {...common}
        value={val}
        onChange={(e) => {
          setVal(e.target.value);
          onCommit(e.target.value);
        }}
      >
        <option value="">— seç —</option>
        {opts.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      {...common}
      type={col.type === "date" ? "date" : col.type === "number" || col.type === "int" ? "number" : "text"}
      step={col.type === "number" ? "0.01" : undefined}
      value={val}
      onChange={(e) => setVal(e.target.value)}
    />
  );
}

export function VeriClient() {
  const [tableKey, setTableKey] = useState(TABLE_DEFS[0].key);
  const def = getTableDef(tableKey)!;

  const [rows, setRows] = useState<Row[]>([]);
  const [fkOptions, setFkOptions] = useState<FkOptions>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [editing, setEditing] = useState<{ rowId: number; col: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newRow, setNewRow] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [seedConfirm, setSeedConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "err" } | null>(null);

  const notify = useCallback((text: string, tone: "ok" | "err" = "ok") => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const load = useCallback(async (key: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/veri/${key}`);
      const data = await res.json();
      setRows(data.rows ?? []);
      setFkOptions(data.fkOptions ?? {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSearch("");
    setSortKey(null);
    setEditing(null);
    setAdding(false);
    setNewRow({});
    load(tableKey);
  }, [tableKey, load]);

  const filtered = useMemo(() => {
    let out = rows;
    if (search.trim()) {
      const q = search.toLocaleLowerCase("tr-TR");
      out = rows.filter((r) =>
        def.columns.some((c) => displayValue(c, r[c.key], fkOptions).toLocaleLowerCase("tr-TR").includes(q))
      );
    }
    if (sortKey) {
      const col = def.columns.find((c) => c.key === sortKey)!;
      out = [...out].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (col.type === "number" || col.type === "int" || col.type === "fk")
          return (Number(av ?? 0) - Number(bv ?? 0)) * sortDir;
        return String(av ?? "").localeCompare(String(bv ?? ""), "tr-TR") * sortDir;
      });
    }
    return out;
  }, [rows, search, sortKey, sortDir, def, fkOptions]);

  function toggleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(1);
    }
  }

  async function commitCell(row: Row, col: ColumnDef, raw: string) {
    setEditing(null);
    const current = row[col.key];
    if (String(current ?? "") === raw) return;
    const res = await fetch(`/api/veri/${tableKey}/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [col.key]: raw }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.errors?.[0]?.message ?? data.error ?? "Güncellenemedi.", "err");
      return;
    }
    setRows((rs) => rs.map((r) => (r.id === row.id ? (data.row as Row) : r)));
    notify(`${def.singular} güncellendi.`);
  }

  async function createRow() {
    setBusy(true);
    try {
      const res = await fetch(`/api/veri/${tableKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRow),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.errors?.[0]?.message ?? data.error ?? "Eklenemedi.", "err");
        return;
      }
      setRows((rs) => [...rs, data.row as Row]);
      setAdding(false);
      setNewRow({});
      notify(`${def.singular} eklendi.`);
    } finally {
      setBusy(false);
    }
  }

  async function deleteRow() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/veri/${tableKey}/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error ?? "Silinemedi.", "err");
        return;
      }
      setRows((rs) => rs.filter((r) => r.id !== deleteTarget.id));
      notify(`${def.singular} silindi.`);
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  }

  async function resetSeed() {
    setBusy(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) {
        notify("Seed çalıştırılamadı.", "err");
        return;
      }
      await load(tableKey);
      notify("Demo verisi sıfırlandı.");
    } finally {
      setBusy(false);
      setSeedConfirm(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Veri Yönetimi</h1>
          <p className="text-sm text-muted">
            Çekirdek kayıtlar tek yerden — Excel/CSV evrensel adaptördür.
          </p>
        </div>
        <button className="btn-danger" onClick={() => setSeedConfirm(true)} disabled={busy}>
          Verileri sıfırla (seed)
        </button>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        {/* Tablo listesi */}
        <aside className="lg:w-52 shrink-0">
          <div className="card p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {TABLE_DEFS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTableKey(t.key)}
                className={`whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  t.key === tableKey ? "bg-brass/15 text-brass font-medium" : "hover:bg-line/40"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </aside>

        {/* Tablo alanı */}
        <section className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="input !w-56"
              placeholder={`${def.label} içinde ara…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="text-xs text-muted">{filtered.length} kayıt</span>
            <div className="ml-auto flex flex-wrap gap-2">
              <button className="btn" onClick={() => setAdding(true)} disabled={adding}>
                + Yeni {def.singular}
              </button>
              <a className="btn" href={`/api/veri/${tableKey}/csv`} download>
                CSV Dışa Aktar
              </a>
              <button className="btn" onClick={() => setImportOpen(true)}>
                CSV İçe Aktar
              </button>
            </div>
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  {def.columns.map((c) => (
                    <th
                      key={c.key}
                      className="table-head cursor-pointer select-none hover:text-ink"
                      onClick={() => toggleSort(c.key)}
                    >
                      {c.label}
                      {sortKey === c.key && <span className="ml-1 text-brass">{sortDir === 1 ? "▲" : "▼"}</span>}
                    </th>
                  ))}
                  <th className="table-head w-10">&nbsp;</th>
                </tr>
              </thead>
              <tbody>
                {/* Yeni kayıt satırı */}
                {adding && (
                  <tr className="bg-brass/5">
                    {def.columns.map((c) => (
                      <td key={c.key} className="table-cell">
                        <CellEditor
                          col={c}
                          value={newRow[c.key] ?? ""}
                          fkOptions={fkOptions}
                          autoFocus={c.key === def.columns[0].key}
                          onCommit={(v) => setNewRow((nr) => ({ ...nr, [c.key]: v }))}
                          onCancel={() => setAdding(false)}
                        />
                      </td>
                    ))}
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <button className="btn !px-2 !py-1 text-xs" onClick={createRow} disabled={busy}>
                          Kaydet
                        </button>
                        <button
                          className="btn !px-2 !py-1 text-xs"
                          onClick={() => {
                            setAdding(false);
                            setNewRow({});
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {loading ? (
                  <tr>
                    <td colSpan={def.columns.length + 1} className="table-cell py-8 text-center text-muted">
                      Yükleniyor…
                    </td>
                  </tr>
                ) : filtered.length === 0 && !adding ? (
                  <tr>
                    <td colSpan={def.columns.length + 1} className="table-cell py-8 text-center text-muted">
                      Kayıt bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr key={row.id} className="group hover:bg-line/20">
                      {def.columns.map((c) => {
                        const isEditing = editing?.rowId === row.id && editing.col === c.key;
                        return (
                          <td
                            key={c.key}
                            className="table-cell cursor-pointer"
                            title="Düzenlemek için tıkla"
                            onClick={() => !isEditing && setEditing({ rowId: row.id, col: c.key })}
                          >
                            {isEditing ? (
                              <CellEditor
                                col={c}
                                value={row[c.key]}
                                fkOptions={fkOptions}
                                onCommit={(v) => commitCell(row, c, v)}
                                onCancel={() => setEditing(null)}
                              />
                            ) : (
                              <span
                                className={
                                  c.type === "number" || c.type === "int" || c.type === "date"
                                    ? "font-mono text-xs"
                                    : ""
                                }
                              >
                                {displayValue(c, row[c.key], fkOptions)}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="table-cell">
                        <button
                          className="text-muted opacity-0 transition-opacity hover:text-neg group-hover:opacity-100"
                          onClick={() => setDeleteTarget(row)}
                          aria-label="Satırı sil"
                          title="Sil"
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">
            İpucu: hücreye tıklayıp düzenleyebilirsin. Enter kaydeder, Esc vazgeçer.
          </p>
        </section>
      </div>

      {/* Silme onayı */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-sm p-5">
            <h2 className="text-base font-semibold">{def.singular} silinsin mi?</h2>
            <p className="mt-2 text-sm text-muted">
              Bu işlem geri alınamaz. İlişkili kayıtlar (ör. siparişin kalemleri) da silinir.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn" onClick={() => setDeleteTarget(null)}>
                Vazgeç
              </button>
              <button className="btn-danger" onClick={deleteRow} disabled={busy}>
                Evet, sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Seed onayı */}
      {seedConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-sm p-5">
            <h2 className="text-base font-semibold">Tüm veriler sıfırlansın mı?</h2>
            <p className="mt-2 text-sm text-muted">
              Mevcut tüm kayıtlar silinir ve demo verisi yeniden kurulur. Demo bozulduysa başa dönmenin en hızlı
              yolu budur.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn" onClick={() => setSeedConfirm(false)}>
                Vazgeç
              </button>
              <button className="btn-danger" onClick={resetSeed} disabled={busy}>
                {busy ? "Sıfırlanıyor…" : "Evet, sıfırla"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV içe aktarma sihirbazı */}
      {importOpen && (
        <ImportDialog
          tableKey={tableKey}
          def={def}
          onClose={() => setImportOpen(false)}
          onImported={(msg) => {
            setImportOpen(false);
            load(tableKey);
            notify(msg);
          }}
        />
      )}

      {/* Bildirim */}
      {toast && (
        <div
          className={`fixed bottom-4 right-4 z-50 rounded-md border px-4 py-2.5 text-sm shadow-lg ${
            toast.tone === "ok" ? "border-pos/50 bg-panel text-pos" : "border-neg/50 bg-panel text-neg"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
