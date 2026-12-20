"use client";
/**
 * Lembretes.
 * - Web Push (app fechado): o servidor envia na hora prevista para os aparelhos inscritos.
 * - Locais (app aberto): consulta /api/lembretes a cada minuto e mostra um aviso na tela;
 *   se este aparelho não estiver inscrito no push, também usa a notificação do sistema.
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
          if (localStorage.getItem("mc-push") !== "on" && "Notification" in window && Notification.permission === "granted") {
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
    syncPush();
    return () => clearInterval(i);
  }, [check]);
  if (!toast) return null;
  return (
    <div role="status" className="fade-in fixed inset-x-4 bottom-28 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-deep p-4 text-deep-ink shadow-xl lg:bottom-6">
      <Bell className="mt-0.5 size-5 shrink-0 text-deep-soft" aria-hidden />
      <Link href={toast.href} onClick={() => setToast(null)} className="flex-1">
        <p className="font-semibold">{toast.title}</p>
        <p className="text-[0.9rem] text-deep-soft">{toast.body}</p>
      </Link>
      <button onClick={() => setToast(null)} aria-label="Fechar"><X className="size-5" /></button>
    </div>
  );
}

// ---------- Web Push ----------
function b64ToBytes(b64: string) {
  const raw = atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "="));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as unknown as { standalone?: boolean }).standalone);

async function postJSON(url: string, body: unknown, method = "POST") {
  return fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

/** Mantém o servidor em dia com a inscrição deste aparelho (troca de conta, renovação de chaves). */
async function syncPush() {
  try {
    if (!pushSupported() || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) { localStorage.removeItem("mc-push"); return; }
    const res = await postJSON("/api/push/inscricao", sub.toJSON());
    if (res.ok) localStorage.setItem("mc-push", "on");
  } catch {}
}

type PushState = "loading" | "unsupported" | "ios-install" | "server-off" | "denied" | "off" | "on";

/** Preferências de lembretes e notificações (Rotina e Perfil). */
export function ReminderSettings() {
  const [on, setOn] = useState(true);
  const [push, setPush] = useState<PushState>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [discreet, setDiscreet] = useState(false);

  const refresh = useCallback(async () => {
    setOn(localStorage.getItem("mc-reminders") !== "off");
    if (!pushSupported()) { setPush(isIOS() && !isStandalone() ? "ios-install" : "unsupported"); return; }
    const k = await fetch("/api/push/chave", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ enabled: false }));
    if (!k.enabled) { setPush("server-off"); return; }
    if (Notification.permission === "denied") { setPush("denied"); return; }
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    setPush(sub && Notification.permission === "granted" ? "on" : "off");
    const p = await fetch("/api/push/preferencias", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (p && typeof p.discreet === "boolean") setDiscreet(p.discreet);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  async function enable() {
    setBusy(true); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setPush(perm === "denied" ? "denied" : "off"); return; }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
      await navigator.serviceWorker.ready;
      const { key } = await fetch("/api/push/chave", { cache: "no-store" }).then((r) => r.json());
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
      const res = await postJSON("/api/push/inscricao", sub.toJSON());
      if (!res.ok) throw new Error();
      localStorage.setItem("mc-push", "on");
      setPush("on");
      setMsg("Pronto! Você vai receber os lembretes mesmo com o app fechado.");
    } catch {
      setMsg("Não foi possível ativar agora. Tente de novo em instantes.");
    } finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await postJSON("/api/push/inscricao", { endpoint: sub.endpoint }, "DELETE"); await sub.unsubscribe(); }
      localStorage.removeItem("mc-push");
      setPush("off");
      setMsg("Notificações desativadas neste aparelho.");
    } finally { setBusy(false); }
  }

  async function test() {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/push/teste", { method: "POST" }).then((x) => x.json()).catch(() => ({ sent: 0 }));
    setMsg(r.sent ? "Notificação de teste enviada. Ela deve chegar em alguns segundos." : "Não conseguimos enviar. Desative e ative de novo neste aparelho.");
    setBusy(false);
  }

  async function toggleDiscreet(v: boolean) {
    setDiscreet(v);
    const r = await postJSON("/api/push/preferencias", { discreet: v });
    if (!r.ok) setDiscreet(!v);
  }

  const btn = "rounded-xl px-4 py-2.5 font-semibold disabled:opacity-60";
  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between gap-4">
        <span>
          <span className="block font-semibold">Avisos com o app aberto</span>
          <span className="text-[0.9rem] text-muted">Aviso na tela na hora dos medicamentos, medições e consultas.</span>
        </span>
        <input type="checkbox" className="size-6 shrink-0 accent-brand" checked={on} onChange={(e) => { setOn(e.target.checked); localStorage.setItem("mc-reminders", e.target.checked ? "on" : "off"); }} />
      </label>

      <div className="border-t border-line pt-4">
        <p className="font-semibold">Notificações com o app fechado</p>
        {push === "loading" ? (
          <p className="text-[0.9rem] text-muted">Verificando…</p>
        ) : push === "on" ? (
          <div className="mt-1 space-y-3">
            <p className="text-[0.9rem] text-forest-700">✓ Ativas neste aparelho. Os lembretes chegam mesmo com o app fechado.</p>
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-[0.95rem] font-semibold">Notificação discreta</span>
                <span className="text-[0.85rem] text-muted">Não mostra o nome do remédio ou do compromisso na tela de bloqueio.</span>
              </span>
              <input type="checkbox" className="size-6 shrink-0 accent-brand" checked={discreet} onChange={(e) => toggleDiscreet(e.target.checked)} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button className={`${btn} bg-sage-100 text-forest-800`} disabled={busy} onClick={test}>Enviar notificação de teste</button>
              <button className={`${btn} text-muted underline-offset-2 hover:underline`} disabled={busy} onClick={disable}>Desativar neste aparelho</button>
            </div>
          </div>
        ) : push === "off" ? (
          <div className="mt-1 space-y-2">
            <p className="text-[0.9rem] text-muted">Receba a hora do remédio, das medições e das consultas mesmo sem abrir o app.</p>
            <button className={`${btn} bg-brand text-on-brand`} disabled={busy} onClick={enable}>{busy ? "Ativando…" : "Ativar notificações"}</button>
          </div>
        ) : push === "denied" ? (
          <p className="mt-1 text-[0.9rem] text-muted">As notificações estão bloqueadas para este site. Libere nas configurações do navegador (ícone de cadeado ao lado do endereço) e volte aqui.</p>
        ) : push === "ios-install" ? (
          <p className="mt-1 text-[0.9rem] text-muted">No iPhone, as notificações funcionam com o app instalado: toque em <strong>Compartilhar</strong> › <strong>Adicionar à Tela de Início</strong>, abra o Meu Compasso por lá e ative aqui (iOS 16.4 ou mais recente).</p>
        ) : push === "server-off" ? (
          <p className="mt-1 text-[0.9rem] text-muted">Em breve. Por enquanto, os avisos aparecem com o app aberto.</p>
        ) : (
          <p className="mt-1 text-[0.9rem] text-muted">Este navegador não oferece notificações. Tente pelo Chrome, Edge, Firefox ou Safari atualizado.</p>
        )}
        {msg && <p role="status" className="mt-2 text-[0.9rem] text-ink-2">{msg}</p>}
      </div>
    </div>
  );
}
