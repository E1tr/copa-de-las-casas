import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { AzkabanProvider } from "@/components/AzkabanProvider";

export const metadata: Metadata = {
  title: "Copa de las Casas — Hogwarts Edition",
  description:
    "Ranking mensual, Quiz de Prefecto y salseo oficial de la Copa de las Casas entre amigos.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className="font-sans antialiased bg-[#0b0d12] text-[#f3f1ea] selection:bg-amber-500/30 selection:text-amber-100">
        <AuthProvider>
          <AzkabanProvider>{children}</AzkabanProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
