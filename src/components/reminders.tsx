"use client";
/**
 * Lembretes locais.
 * Enquanto o app estiver aberto (ou instalado e em segundo plano, quando o
 * sistema permitir), consulta /api/lembretes a cada minuto e avisa na hora
 * prevista — por notificação do sistema, se autorizada, e por um aviso na tela.
 * Notificações com o app totalmente fechado exigem Web Push (ver README).
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";

type Item = { id: string; at: string; title: string; body: string; href: string };

export function Reminders() {
  const [toast, setToast] = useState<Item | null>(null);
  const check = useCallback(async () => {
    if (localStorage.getItem("mc-reminders") === "off") return;
    try {
      const res = await fetch("/api/lembretes", { cache: "no-store" });
      if (!res.ok) return;
      const items: Item[] = await res.json();
      const now = Date.now();
      const shown = new Set<string>(JSON.parse(localStorage.getItem("mc-shown") || "[]"));
      for (const it of items) {
        const t = new Date(it.at).getTime();
        if (t <= now && now - t < 15 * 60e3 && !shown.has(it.id)) {
          shown.add(it.id);
          setToast(it);
          if ("Notification" in window && Notification.permission === "granted") {
            const reg = await navigator.serviceWorker?.getRegistration();
            const opts = { body: it.body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: it.id, data: { href: it.href } };
            if (reg) reg.showNotification(it.title, opts);
            else new Notification(it.title, opts);
          }
        }
      }
      localStorage.setItem("mc-shown", JSON.stringify([...shown].slice(-200)));
    } catch {}
  }, []);
  useEffect(() => {
    check();
    const i = setInterval(check, 60e3);
    return () => clearInterval(i);
  }, [check]);
  if (!toast) return null;
  return (
    <div role="status" className="fade-in fixed inset-x-4 bottom-28 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-forest-800 p-4 text-white shadow-xl lg:bottom-6">
      <Bell className="mt-0.5 size-5 shrink-0 text-sage-200" aria-hidden />
      <Link href={toast.href} onClick={() => setToast(null)} className="flex-1">
        <p className="font-semibold">{toast.title}</p>
        <p className="text-[0.9rem] text-sage-100">{toast.body}</p>
      </Link>
      <button onClick={() => setToast(null)} aria-label="Fechar"><X className="size-5" /></button>
    </div>
  );
}

/** Preferência de lembretes (perfil). */
export function ReminderSettings() {
  const [perm, setPerm] = useState<string>("default");
  const [on, setOn] = useState(true);
  useEffect(() => {
    setPerm("Notification" in window ? Notification.permission : "unsupported");
    setOn(localStorage.getItem("mc-reminders") !== "off");
  }, []);
  return (
    <div className="space-y-3">
      <label className="flex items-center justify-between gap-4">
        <span>
          <span className="block font-semibold">Lembretes no app</span>
          <span className="text-[0.9rem] text-muted">Avisos na hora dos medicamentos, medições e consultas.</span>
        </span>
        <input type="checkbox" className="size-6 accent-forest-700" checked={on} onChange={(e) => { setOn(e.target.checked); localStorage.setItem("mc-reminders", e.target.checked ? "on" : "off"); }} />
      </label>
      {perm === "unsupported" ? (
        <p className="text-[0.9rem] text-muted">Este navegador não oferece notificações. No iPhone, instale o app na Tela de Início (iOS 16.4+).</p>
      ) : perm === "granted" ? (
        <p className="text-[0.9rem] text-forest-700">✓ Notificações do sistema autorizadas.</p>
      ) : perm === "denied" ? (
        <p className="text-[0.9rem] text-muted">As notificações foram bloqueadas. Libere nas configurações do navegador.</p>
      ) : (
        <button className="rounded-xl bg-sage-100 px-4 py-2.5 font-semibold text-forest-800" onClick={async () => setPerm(await Notification.requestPermission())}>
          Permitir notificações do sistema
        </button>
      )}
    </div>
  );
}
