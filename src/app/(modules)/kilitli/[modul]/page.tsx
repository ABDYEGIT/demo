import { notFound, redirect } from "next/navigation";
import { LOCKED_SLUG_TO_ROUTE } from "@/lib/roles";

/** Eski "kilitli modül" adresleri artık aktif modül ekranlarına yönlenir. */
export default function KilitliModulPage({ params }: { params: { modul: string } }) {
  const route = LOCKED_SLUG_TO_ROUTE[params.modul];
  if (!route) notFound();
  redirect(route);
}
