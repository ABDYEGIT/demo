"use client";

import { useRouter } from "next/navigation";
import { ROLE_COOKIE, ROLE_HOME, ROLE_LABELS, type Role } from "@/lib/roles";

export function RoleSwitcher({ role }: { role: Role }) {
  const router = useRouter();

  function changeRole(next: Role) {
    document.cookie = `${ROLE_COOKIE}=${next}; path=/; max-age=31536000`;
    router.push(ROLE_HOME[next]);
    router.refresh();
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden sm:inline text-muted">Rol:</span>
      <select
        aria-label="Rol seçici"
        className="input !w-auto py-1.5 font-medium"
        value={role}
        onChange={(e) => changeRole(e.target.value as Role)}
      >
        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
          <option key={r} value={r}>
            {ROLE_LABELS[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
