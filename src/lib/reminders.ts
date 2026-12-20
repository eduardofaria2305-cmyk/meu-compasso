/** Lembretes do dia (doses, medições da rotina e consultas): usados pelos avisos no app e pelo Web Push. */
import type { User } from "@prisma/client";
import { getToday } from "./routine";
import { fmtTime } from "./dates";

export type ReminderItem = { id: string; at: Date; title: string; body: string; href: string };

/** Janela em que um lembrete ainda é entregue depois do horário (aparelho desligado, servidor reiniciando…). */
export const REMINDER_WINDOW_MS = 15 * 60e3;

export async function reminderItems(user: User): Promise<ReminderItem[]> {
  const { doses, routine, appts } = await getToday(user);
  return [
    ...doses.filter((d) => d.status === "pendente").map((d) => ({
      id: `dose-${d.med.id}-${d.scheduledFor.getTime()}`,
      at: d.scheduledFor,
      title: `Hora do ${d.med.name}`,
      body: [d.med.dosage, d.med.form].filter(Boolean).join(" · ") || "Toque para marcar como tomado",
      href: "/medicamentos",
    })),
    ...routine.filter((r) => !r.done).map((r) => ({
      id: `rot-${r.taskId}-${r.at.getTime()}`,
      at: r.at,
      title: r.label,
      body: "Lembrete da sua rotina",
      href: r.kind === "pressao" ? "/saude/pressao/novo" : r.kind === "glicemia" ? "/saude/glicemia/novo" : r.kind === "peso" ? "/saude/peso/novo" : "/",
    })),
    ...appts.map((a) => ({
      id: `appt-${a.id}`,
      at: new Date(a.scheduledAt.getTime() - 60 * 60e3),
      title: `Em 1 hora: ${a.title}`,
      body: `${fmtTime(a.scheduledAt, user.timezone)}${a.location ? ` · ${a.location}` : ""}`,
      href: `/agenda/${a.id}`,
    })),
  ];
}

/** Versão sem detalhes de saúde, para a tela de bloqueio (preferência "notificação discreta"). */
export function discreet(item: ReminderItem): ReminderItem {
  const kind = item.id.startsWith("dose-") ? "Hora de um medicamento" : item.id.startsWith("appt-") ? "Compromisso em 1 hora" : "Lembrete da sua rotina";
  return { ...item, title: "Meu Compasso", body: `${kind} · toque para ver` };
}
