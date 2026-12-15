"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fromLocalInput } from "@/lib/dates";
import { type ActionState, FieldErrors, num, optStr, str } from "@/lib/forms";
import { APPOINTMENT_TYPES, GOAL_METRICS, ROUTINE_KINDS } from "@/lib/constants";

export async function saveAppointment(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const type = str(fd, "type");
  if (!APPOINTMENT_TYPES.some((t) => t.key === type)) fe.add("type", "Escolha o tipo.");
  const title = str(fd, "title", 120);
  if (!title) fe.add("title", "Dê um nome ao compromisso (ex.: Cardiologista).");
  const scheduledAt = fromLocalInput(str(fd, "scheduledAt"), user.timezone);
  if (!scheduledAt) fe.add("scheduledAt", "Informe data e horário.");
  if (fe.any) return fe.state();
  const status = str(fd, "status") || (scheduledAt! < new Date() ? "realizado" : "agendado");
  const data = {
    type,
    title,
    scheduledAt: scheduledAt!,
    professional: optStr(fd, "professional", 120),
    location: optStr(fd, "location", 200),
    notes: optStr(fd, "notes", 1000),
    status: ["agendado", "realizado", "cancelado"].includes(status) ? status : "agendado",
  };
  if (id) {
    const r = await db.appointment.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Compromisso não encontrado." };
  } else {
    await db.appointment.create({ data: { ...data, userId: user.id } });
  }
  revalidatePath("/", "layout");
  // Redireciona no servidor: a nova tela chega na mesma resposta, já atualizada.
  redirect("/agenda");
}

export async function setAppointmentStatus(id: string, status: "agendado" | "realizado" | "cancelado") {
  const user = await requireUser();
  await db.appointment.updateMany({ where: { id, userId: user.id }, data: { status } });
  revalidatePath("/", "layout");
}

export async function deleteAppointment(id: string) {
  const user = await requireUser();
  await db.appointment.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}

// ---------------- Metas individualizadas ----------------

export async function saveGoal(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const metric = str(fd, "metric");
  const def = GOAL_METRICS.find((g) => g.key === metric);
  const fe = new FieldErrors();
  if (!def) return { error: "Escolha o indicador." };
  const targetMin = num(fd, "targetMin");
  const targetMax = num(fd, "targetMax");
  if (targetMin != null && Number.isNaN(targetMin)) fe.add("targetMin", "Use apenas números.");
  if (targetMax != null && Number.isNaN(targetMax)) fe.add("targetMax", "Use apenas números.");
  if (targetMin == null && targetMax == null) fe.add("targetMax", "Informe a meta.");
  if (targetMin != null && targetMax != null && targetMin > targetMax) fe.add("targetMax", "O máximo deve ser maior que o mínimo.");
  if (fe.any) return fe.state();
  const source = str(fd, "source") === "medico" ? "medico" : "pessoal";
  const data = { targetMin, targetMax, source, notes: optStr(fd, "notes", 300) };
  await db.goal.upsert({
    where: { userId_metric: { userId: user.id, metric } },
    create: { userId: user.id, metric, ...data },
    update: data,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Meta salva." };
}

export async function deleteGoal(id: string) {
  const user = await requireUser();
  await db.goal.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}

// ---------------- Rotina / lembretes ----------------

export async function saveRoutineTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const kind = str(fd, "kind");
  const fe = new FieldErrors();
  if (!ROUTINE_KINDS.some((k) => k.key === kind)) fe.add("kind", "Escolha o lembrete.");
  const times = [...new Set(fd.getAll("times").map(String).filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort();
  if (!times.length) fe.add("times", "Adicione pelo menos um horário.");
  const label = str(fd, "label", 80) || ROUTINE_KINDS.find((k) => k.key === kind)?.label || "Lembrete";
  if (kind === "outro" && !str(fd, "label")) fe.add("label", "Descreva o lembrete.");
  const daysOfWeek = fd.getAll("daysOfWeek").map(Number).filter((n) => n >= 0 && n <= 6);
  if (fe.any) return fe.state();
  await db.routineTask.create({ data: { userId: user.id, kind, label, times, daysOfWeek: daysOfWeek.length === 7 ? [] : daysOfWeek } });
  revalidatePath("/", "layout");
  return { ok: true, message: "Lembrete criado." };
}

export async function deleteRoutineTask(id: string) {
  const user = await requireUser();
  await db.routineTask.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}

export async function toggleRoutineCheck(taskId: string, day: string, time: string) {
  const user = await requireUser();
  const task = await db.routineTask.findFirst({ where: { id: taskId, userId: user.id } });
  if (!task || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const existing = await db.routineCheck.findUnique({ where: { taskId_day_time: { taskId, day, time } } });
  if (existing) await db.routineCheck.delete({ where: { id: existing.id } });
  else await db.routineCheck.create({ data: { userId: user.id, taskId, day, time } });
  revalidatePath("/", "layout");
}
