import type { Metadata } from "next";
import { Providers } from "@/core/layout/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Satyr — Gestão de Projetos PSCIP",
  description: "Sistema modular para gestão de projetos PSCIP / CBMSE, clientes e contratos",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
