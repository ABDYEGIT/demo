"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LOCKED_MODULES, MENU_ITEMS, type Role } from "@/lib/roles";
import { RoleSwitcher } from "./RoleSwitcher";

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" className="shrink-0 text-muted" aria-hidden>
      <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function Shell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items = MENU_ITEMS.filter((m) => m.roles.includes(role));
  // Kilitli modüller iç kullanıcılara görünür (satış stratejisi); müşteri ve operatör görmez
  const showLocked = role === "patron" || role === "planlama";

  const isActive = (href: string) =>
    href === "/durus" ? pathname === "/durus" : pathname === href || pathname.startsWith(href + "/");

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {items.map((m) => (
        <Link
          key={m.href}
          href={m.href}
          onClick={() => setOpen(false)}
          className={`rounded-md px-3 py-2 text-sm transition-colors ${
            isActive(m.href) ? "bg-brass/15 text-brass font-medium" : "text-ink/90 hover:bg-line/40"
          }`}
        >
          {m.label}
        </Link>
      ))}
      {showLocked && (
        <>
          <div className="mt-4 mb-1 px-3 text-[11px] uppercase tracking-wider text-muted">Diğer Modüller</div>
          {LOCKED_MODULES.map((m) => (
            <Link
              key={m.slug}
              href={`/kilitli/${m.slug}`}
              onClick={() => setOpen(false)}
              className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                pathname === `/kilitli/${m.slug}` ? "bg-line/50 text-ink" : "text-muted hover:bg-line/40"
              }`}
            >
              {m.label}
              <LockIcon />
            </Link>
          ))}
        </>
      )}
    </nav>
  );

  return (
    <div className="min-h-screen">
      {/* Üst bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-panel/95 px-4 backdrop-blur">
        <button
          className="lg:hidden btn !px-2 !py-1.5"
          onClick={() => setOpen(!open)}
          aria-label="Menüyü aç/kapat"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <Link href="/" className="flex items-baseline gap-2 min-w-0">
          <span className="font-display font-bold text-brass tracking-tight">FabrikaPanel</span>
          <span className="hidden md:inline text-sm text-muted truncate">· Örnek Tekstil A.Ş. — Çerkezköy</span>
        </Link>
        <div className="ml-auto">
          <RoleSwitcher role={role} />
        </div>
      </header>

      <div className="flex">
        {/* Sol menü — masaüstü */}
        <aside className="hidden lg:block w-60 shrink-0 border-r border-line min-h-[calc(100vh-3.5rem)] sticky top-14 self-start">
          {nav}
        </aside>

        {/* Sol menü — mobil çekmece */}
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-64 bg-panel border-r border-line overflow-y-auto">
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <span className="font-display font-bold text-brass">FabrikaPanel</span>
                <button className="text-muted" onClick={() => setOpen(false)} aria-label="Kapat">
                  ✕
                </button>
              </div>
              {nav}
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
