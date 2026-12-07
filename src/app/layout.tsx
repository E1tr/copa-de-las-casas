import type { Metadata, Viewport } from "next";
import { Cinzel, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  weight: ["600", "700", "800"],
});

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
    <html lang="es" className={`${jakarta.variable} ${cinzel.variable} dark`}>
      <body className="font-sans antialiased bg-[#0b0d12] text-[#f3f1ea] selection:bg-amber-500/30 selection:text-amber-100">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
