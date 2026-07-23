import { redirect } from "next/navigation";
import { getRole } from "@/lib/roles.server";
import { ROLE_HOME } from "@/lib/roles";

export default function Home() {
  redirect(ROLE_HOME[getRole()]);
}
