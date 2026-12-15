import type { Metadata, Viewport } from "next";
import { Fraunces, Figtree } from "next/font/google";
import { PwaRegister } from "@/components/pwa";
import { ThemeMeta } from "@/components/theme";
import "./globals.css";

const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )mc-theme=(light|dark|auto)/);var t=m?m[1]:"auto";var d=document.documentElement;d.dataset.theme=t;if(t!=="auto"){document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.setAttribute("content",t==="dark"?"#121815":"#FAF8F3")})})}}catch(e){}})()`;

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F3" },
    { media: "(prefers-color-scheme: dark)", color: "#121815" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="auto" suppressHydrationWarning className={`${body.variable} ${display.variable}`}>
      <head>
        {/* Aplica o tema salvo antes da primeira pintura (sem "piscar"). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans">
        {children}
        <PwaRegister />
        <ThemeMeta />
      </body>
    </html>
  );
}
