/**
 * Web Push (notificações com o app fechado).
 *
 * - Chaves VAPID em VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (gere com `npx web-push generate-vapid-keys`).
 *   Sem elas, o push fica desligado e o app continua com os lembretes locais.
 * - O conteúdo vai cifrado de ponta a ponta (RFC 8291): o serviço de push do navegador
 *   (Google, Apple, Mozilla) só repassa, sem conseguir ler.
 * - dispatchDueReminders() roda a cada minuto (src/instrumentation.ts e/ou /api/push/disparar)
 *   e envia cada lembrete uma única vez (tabela PushDelivery).
 */
import webpush, { WebPushError } from "web-push";
import { db } from "./db";
import { discreet, reminderItems, REMINDER_WINDOW_MS, type ReminderItem } from "./reminders";

export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY || "";
}

let configured: boolean | null = null;
export function pushEnabled() {
  if (configured !== null) return configured;
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  // Contato exigido pelos serviços de push: e-mail (mailto:) ou endereço https do app.
  const candidate = process.env.VAPID_SUBJECT || process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "";
  const subject = /^(mailto:|https:\/\/)/.test(candidate) ? candidate : "mailto:push@localhost";
  try {
    webpush.setVapidDetails(subject, pub, priv);
    configured = true;
  } catch (e) {
    console.error("[push] chaves VAPID inválidas:", (e as Error).message);
    configured = false;
  }
  return configured;
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

/** Envia para um aparelho. Remove a inscrição se o serviço disser que ela não existe mais. */
async function sendTo(sub: Sub, payload: object, ttlSeconds: number) {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: ttlSeconds, urgency: "high", timeout: 10_000 },
    );
    await db.pushSubscription.update({ where: { id: sub.id }, data: { lastSentAt: new Date() } }).catch(() => {});
    return true;
  } catch (e) {
    const status = e instanceof WebPushError ? e.statusCode : 0;
    if (status === 404 || status === 410) {
      await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
    } else {
      console.error("[push] falha ao enviar:", status || (e as Error).message);
    }
    return false;
  }
}

function payloadFor(item: ReminderItem) {
  return { title: item.title, body: item.body, tag: item.id, href: item.href };
}

/** Notificação de teste (botão no perfil). */
export async function sendTest(userId: string) {
  if (!pushEnabled()) return 0;
  const subs = await db.pushSubscription.findMany({ where: { userId } });
  const res = await Promise.all(subs.map((s) => sendTo(s, { title: "Tudo certo! ✓", body: "Você vai receber os lembretes do Meu Compasso mesmo com o app fechado.", tag: "teste", href: "/rotina" }, 300)));
  return res.filter(Boolean).length;
}

let running = false;
/** Envia os lembretes que venceram nos últimos 15 minutos e ainda não foram enviados. */
export async function dispatchDueReminders(now = new Date()) {
  if (!pushEnabled() || running) return { users: 0, sent: 0 };
  running = true;
  let sent = 0;
  try {
    const subs = await db.pushSubscription.findMany();
    const byUser = new Map<string, Sub[]>();
    for (const s of subs) byUser.set(s.userId, [...(byUser.get(s.userId) ?? []), s]);
    if (!byUser.size) return { users: 0, sent: 0 };
    const users = await db.user.findMany({ where: { id: { in: [...byUser.keys()] } } });

    for (const user of users) {
      let items: ReminderItem[];
      try { items = await reminderItems(user); } catch (e) { console.error("[push] lembretes:", (e as Error).message); continue; }
      const due = items.filter((it) => it.at.getTime() <= now.getTime() && now.getTime() - it.at.getTime() < REMINDER_WINDOW_MS);
      for (const item of due) {
        // Reserva o envio antes de enviar: se outra instância já reservou, pula.
        const claimed = await db.pushDelivery.create({ data: { userId: user.id, key: item.id } }).then(() => true, () => false);
        if (!claimed) continue;
        const shown = user.pushDiscreet ? discreet(item) : item;
        const ttl = Math.max(60, Math.round((REMINDER_WINDOW_MS - (now.getTime() - item.at.getTime())) / 1000));
        const ok = await Promise.all(byUser.get(user.id)!.map((s) => sendTo(s, payloadFor(shown), ttl)));
        sent += ok.filter(Boolean).length;
      }
    }
    // Limpeza: registros de envio com mais de 3 dias não servem mais para evitar duplicatas.
    await db.pushDelivery.deleteMany({ where: { sentAt: { lt: new Date(now.getTime() - 3 * 864e5) } } });
    return { users: users.length, sent };
  } finally {
    running = false;
  }
}
