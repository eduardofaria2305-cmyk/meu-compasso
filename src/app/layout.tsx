import type { Metadata, Viewport } from "next";
import { Fraunces, Figtree } from "next/font/google";
import { PwaRegister } from "@/components/pwa";
import "./globals.css";

const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["SOFT", "opsz"] });

export const metadata: Metadata = {
  title: { default: "Meu Compasso", template: "%s · Meu Compasso" },
  description: "Sua saúde, no seu ritmo. Acompanhe pressão, glicemia, peso, exames, medicamentos e consultas em um só lugar.",
  applicationName: "Meu Compasso",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Meu Compasso", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#FAF8F3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-dvh font-sans">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
