/**
 * Agendador interno do Web Push: a cada minuto, envia os lembretes que venceram.
 * Roda só no servidor Node e só com as chaves VAPID configuradas.
 * Desligue com PUSH_SCHEDULER=off (por exemplo, se usar um agendador externo em /api/push/disparar).
 * Vários servidores ao mesmo tempo não duplicam envios: cada lembrete é reservado no banco antes de sair.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.PUSH_SCHEDULER === "off") return;
  const { pushEnabled, dispatchDueReminders } = await import("./lib/push");
  if (!pushEnabled()) {
    console.log("[push] desligado (defina VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY para ativar)");
    return;
  }
  const g = globalThis as unknown as { __mcPushStarted?: boolean };
  if (g.__mcPushStarted) return;
  g.__mcPushStarted = true;
  const tick = () => dispatchDueReminders().catch((e) => console.error("[push] erro no agendador:", e));
  // Alinha ao início de cada minuto (os horários dos lembretes são em minutos cheios).
  setTimeout(() => { tick(); setInterval(tick, 60_000); }, 60_000 - (Date.now() % 60_000) + 2_000);
  console.log("[push] agendador de lembretes ativo");
}
