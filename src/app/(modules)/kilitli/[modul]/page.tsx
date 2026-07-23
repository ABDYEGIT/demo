import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/roles.server";
import { LOCKED_MODULES } from "@/lib/roles";

export default function KilitliModulPage({ params }: { params: { modul: string } }) {
  requireRole(["patron", "planlama"]);
  const mod = LOCKED_MODULES.find((m) => m.slug === params.modul);
  if (!mod) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-6">
      <div className="card p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-brass/40 bg-brass/10">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-brass" aria-hidden>
            <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold">{mod.label}</h1>
        <p className="mt-1 text-sm font-medium text-brass">Bu modül pakete dahil değil</p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">{mod.tanitim}</p>
        <a href="mailto:satis@fabrikapanel.example?subject=Mod%C3%BCl%20talebi" className="btn-brass mt-5">
          Açmak için iletişime geçin
        </a>
      </div>

      {/* Temsili ekran görüntüsü — basit illüstrasyon */}
      <div className="card overflow-hidden opacity-70" aria-hidden>
        <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="ml-3 h-2 w-40 rounded bg-line/70" />
        </div>
        <div className="grid grid-cols-4 gap-3 p-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded bg-bg p-3">
              <div className="h-2 w-12 rounded bg-line/70" />
              <div className="mt-2 h-4 w-16 rounded bg-brass/25" />
            </div>
          ))}
          <div className="col-span-4 rounded bg-bg p-3 sm:col-span-2">
            <div className="h-2 w-24 rounded bg-line/70" />
            <div className="mt-3 flex h-24 items-end gap-2">
              {[35, 60, 45, 80, 55, 70, 40, 65].map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-line/60" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="col-span-4 space-y-2 rounded bg-bg p-3 sm:col-span-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-2 flex-1 rounded bg-line/60" />
                <div className="h-2 w-10 rounded bg-line/40" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link href="/" className="text-sm text-muted hover:text-ink">
          ← Panele dön
        </Link>
      </div>
    </div>
  );
}
