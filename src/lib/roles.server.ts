import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_ROLE, ROLE_COOKIE, ROLE_HOME, type Role } from "./roles";

export function getRole(): Role {
  const value = cookies().get(ROLE_COOKIE)?.value;
  if (value === "patron" || value === "planlama" || value === "operator" || value === "musteri") return value;
  return DEFAULT_ROLE;
}

/** Sayfa bu rollerden birine açık değilse kullanıcıyı kendi ana ekranına gönderir. */
export function requireRole(allowed: Role[]): Role {
  const role = getRole();
  if (!allowed.includes(role)) redirect(ROLE_HOME[role]);
  return role;
}
