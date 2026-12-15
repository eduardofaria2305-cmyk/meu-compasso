"use client";
/** Registra o service worker (instalação PWA + modo offline básico). */
import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);
  return null;
}

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Cartão "Instalar o app" — Android/desktop usam o prompt nativo; iPhone recebe instruções. */
export function InstallCard() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone || localStorage.getItem("mc-install-dismissed")) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIos(isIos);
    if (isIos) setHidden(false);
    const h = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (hidden) return null;
  const dismiss = () => {
    localStorage.setItem("mc-install-dismissed", "1");
    setHidden(true);
  };
  return (
    <div className="card fade-in relative mb-6 flex items-start gap-4 bg-sage-50 p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-forest-700 text-white"><Download className="size-5" aria-hidden /></span>
      <div className="flex-1">
        <p className="font-semibold">Instale o Meu Compasso no seu celular</p>
        {ios ? (
          <p className="mt-1 text-[0.9rem] text-ink-2">No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</p>
        ) : (
          <>
            <p className="mt-1 text-[0.9rem] text-ink-2">Acesso rápido pela tela inicial, como um aplicativo.</p>
            <button
              onClick={async () => {
                await evt?.prompt();
                dismiss();
              }}
              className="mt-3 rounded-xl bg-forest-700 px-4 py-2 font-semibold text-white"
            >
              Instalar agora
            </button>
          </>
        )}
      </div>
      <button onClick={dismiss} className="grid size-9 place-items-center rounded-full text-muted hover:bg-white" aria-label="Dispensar">
        <X className="size-4" />
      </button>
    </div>
  );
}
