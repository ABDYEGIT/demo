"use client";

/**
 * Operatör tablet ekranı — büyük dokunmatik hedefler.
 * Akış: makine seç → DURDU → neden seç → (not) → kaydet.
 * Açık duruş varsa kronometre + ÇALIŞIYOR butonu.
 */
import { useEffect, useMemo, useState, useTransition } from "react";
import { REASON_CATEGORY_LABELS } from "@/lib/status";
import { startDowntime, stopDowntime } from "./actions";

interface MachineVm {
  id: number;
  kod: string;
  ad: string;
  hat: string;
  activeEvent: { id: number; baslangic: string; neden: string } | null;
}
interface ReasonVm {
  id: number;
  kod: string;
  ad: string;
  kategori: string;
}
interface OperatorVm {
  id: number;
  ad: string;
  sicilNo: string;
}

function useElapsed(startIso: string | null) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!startIso) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [startIso]);
  if (!startIso) return "";
  const sec = Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function Chronometer({ startIso }: { startIso: string }) {
  const elapsed = useElapsed(startIso);
  return <span className="font-mono tabular-nums">{elapsed}</span>;
}

export function DurusBoard({
  machines,
  reasons,
  operators,
}: {
  machines: MachineVm[];
  reasons: ReasonVm[];
  operators: OperatorVm[];
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [operatorId, setOperatorId] = useState(operators[0]?.id ?? 0);
  const [pickingReason, setPickingReason] = useState(false);
  const [reasonId, setReasonId] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selected = machines.find((m) => m.id === selectedId) ?? null;
  const grouped = useMemo(() => {
    const map = new Map<string, ReasonVm[]>();
    for (const r of reasons) {
      if (!map.has(r.kategori)) map.set(r.kategori, []);
      map.get(r.kategori)!.push(r);
    }
    return [...map.entries()];
  }, [reasons]);

  function resetFlow() {
    setPickingReason(false);
    setReasonId(null);
    setNote("");
    setError(null);
  }

  function handleStart() {
    if (!selected || !reasonId) return;
    startTransition(async () => {
      const res = await startDowntime({ machineId: selected.id, reasonId, operatorId, not: note });
      if (!res.ok) setError(res.error ?? "Kayıt başarısız.");
      else resetFlow();
    });
  }

  function handleStop(eventId: number) {
    startTransition(async () => {
      await stopDowntime(eventId);
      resetFlow();
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Duruş Kaydı</h1>
          <p className="text-sm text-muted">Makineni seç, durunca DURDU&apos;ya bas.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          Operatör:
          <select
            className="input !w-auto py-2"
            value={operatorId}
            onChange={(e) => setOperatorId(Number(e.target.value))}
          >
            {operators.map((o) => (
              <option key={o.id} value={o.id}>
                {o.ad} ({o.sicilNo})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Makine seçimi */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {machines.map((m) => {
          const stopped = !!m.activeEvent;
          const isSel = m.id === selectedId;
          return (
            <button
              key={m.id}
              onClick={() => {
                setSelectedId(m.id);
                resetFlow();
              }}
              className={`card p-3 text-left transition-all min-h-[92px] ${
                isSel ? "border-brass ring-1 ring-brass/50" : "hover:border-brass/40"
              } ${stopped ? "!bg-neg/10 !border-neg/50" : ""}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-sm text-brass">{m.kod}</span>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${stopped ? "bg-neg animate-pulse" : "bg-pos"}`}
                  aria-label={stopped ? "Duruşta" : "Çalışıyor"}
                />
              </div>
              <div className="mt-1 line-clamp-2 text-xs leading-snug">{m.ad}</div>
              {m.activeEvent && (
                <div className="mt-1.5 text-xs font-semibold text-neg">
                  <Chronometer startIso={m.activeEvent.baslangic} />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Seçili makine aksiyon alanı */}
      {selected && (
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-lg text-brass">{selected.kod}</span>
            <span className="text-lg">{selected.ad}</span>
            <span className="text-sm text-muted">· {selected.hat} hattı</span>
          </div>

          {selected.activeEvent ? (
            /* Makine duruşta: kronometre + ÇALIŞIYOR */
            <div className="flex flex-col items-center gap-5 py-4">
              <div className="text-center">
                <div className="text-sm uppercase tracking-widest text-neg">Duruşta — {selected.activeEvent.neden}</div>
                <div className="mt-1 font-mono text-6xl font-medium text-neg tabular-nums">
                  <Chronometer startIso={selected.activeEvent.baslangic} />
                </div>
              </div>
              <button
                disabled={pending}
                onClick={() => handleStop(selected.activeEvent!.id)}
                className="w-full max-w-md rounded-xl bg-pos py-8 text-3xl font-bold text-bg transition-transform active:scale-[0.98] disabled:opacity-50"
              >
                ÇALIŞIYOR ▶
              </button>
            </div>
          ) : !pickingReason ? (
            /* Makine çalışıyor: DURDU */
            <button
              onClick={() => setPickingReason(true)}
              className="w-full rounded-xl bg-neg py-10 text-4xl font-bold text-bg transition-transform active:scale-[0.98]"
            >
              ■ DURDU
            </button>
          ) : (
            /* Neden seçimi */
            <div className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Duruş nedeni seç</h2>
              {grouped.map(([kategori, list]) => (
                <div key={kategori}>
                  <div className="mb-2 text-xs uppercase tracking-wider text-brass">
                    {REASON_CATEGORY_LABELS[kategori] ?? kategori}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => setReasonId(r.id)}
                        className={`card p-4 text-left text-base min-h-[64px] transition-all ${
                          reasonId === r.id
                            ? "border-brass bg-brass/15 ring-1 ring-brass/50"
                            : "hover:border-brass/40"
                        }`}
                      >
                        <span className="mr-2 font-mono text-xs text-muted">{r.kod}</span>
                        {r.ad}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <textarea
                className="input min-h-[72px] text-base"
                placeholder="Not (opsiyonel) — ör. bakım çağrıldı, malzeme bekleniyor…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              {error && <p className="text-sm text-neg">{error}</p>}

              <div className="flex flex-col gap-3 sm:flex-row">
                <button onClick={resetFlow} className="btn flex-1 py-4 text-lg">
                  Vazgeç
                </button>
                <button
                  disabled={!reasonId || pending}
                  onClick={handleStart}
                  className="flex-[2] rounded-xl bg-neg py-4 text-xl font-bold text-bg transition-transform active:scale-[0.98] disabled:opacity-40"
                >
                  {pending ? "Kaydediliyor…" : "Duruşu Başlat"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!selected && (
        <p className="py-6 text-center text-muted">Kayıt için yukarıdan bir makine seç.</p>
      )}
    </div>
  );
}
