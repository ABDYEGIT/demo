import type { Metadata } from "next";
import "./globals.css";
import { getRole } from "@/lib/roles.server";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "FabrikaPanel — Örnek Tekstil A.Ş.",
  description: "Modüler fabrika yönetim platformu — demo",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const role = getRole();
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Inter:wght@400;500&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Shell role={role}>{children}</Shell>
      </body>
    </html>
  );
}
