"use server";
/**
 * Medicamentos: o app apenas REGISTRA o tratamento informado pelo usuário.
 * Não sugere doses, horários nem suspensão.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayKey, parseDateOnly } from "@/lib/dates";
import { type ActionState, FieldErrors, optStr, str } from "@/lib/forms";
import { MED_FREQUENCIES } from "@/lib/constants";

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveMedication(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const name = str(fd, "name", 120);
  if (!name) fe.add("name", "Informe o nome do medicamento.");
  const frequency = str(fd, "frequency");
  if (!MED_FREQUENCIES.some((f) => f.key === frequency)) fe.add("frequency", "Escolha a frequência.");
  const times = [...new Set(fd.getAll("times").map(String).map((t) => t.trim()).filter(Boolean))].sort();
  if (times.some((t) => !timeRe.test(t))) fe.add("times", "Horário inválido.");
  if (frequency !== "se_necessario" && times.length === 0) fe.add("times", "Adicione pelo menos um horário.");
  const daysOfWeek = fd.getAll("daysOfWeek").map(Number).filter((n) => n >= 0 && n <= 6);
  if (frequency === "dias_semana" && daysOfWeek.length === 0) fe.add("daysOfWeek", "Escolha os dias da semana.");
  const startDate = parseDateOnly(str(fd, "startDate")) ?? parseDateOnly(dayKey(new Date(), user.timezone))!;
  const ed = str(fd, "endDate");
  const endDate = ed ? parseDateOnly(ed) : null;
  if (ed && !endDate) fe.add("endDate", "Data inválida.");
  if (endDate && endDate < startDate) fe.add("endDate", "O término deve ser depois do início.");
  if (fe.any) return fe.state();

  const data = {
    name,
    dosage: optStr(fd, "dosage", 60),
    form: optStr(fd, "form", 60),
    times: frequency === "se_necessario" ? times : times,
    frequency,
    daysOfWeek: frequency === "dias_semana" ? daysOfWeek : [],
    startDate,
    endDate,
    notes: optStr(fd, "notes", 500),
  };
  if (id) {
    const r = await db.medication.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Medicamento não encontrado." };
  } else {
    await db.medication.create({ data: { ...data, userId: user.id } });
  }
  revalidatePath("/", "layout");
  // Redireciona no servidor: a nova tela chega na mesma resposta, já atualizada.
  redirect("/medicamentos");
}

/** Marca uma dose como tomada/esquecida — ou desfaz (status vazio). */
export async function logDose(medicationId: string, scheduledForIso: string, status: "tomado" | "esquecido" | "") {
  const user = await requireUser();
  const med = await db.medication.findFirst({ where: { id: medicationId, userId: user.id } });
  if (!med) return;
  const scheduledFor = new Date(scheduledForIso);
  if (Number.isNaN(scheduledFor.getTime())) return;
  if (!status) {
    await db.medicationLog.deleteMany({ where: { medicationId, scheduledFor, userId: user.id } });
  } else {
    await db.medicationLog.upsert({
      where: { medicationId_scheduledFor: { medicationId, scheduledFor } },
      create: { userId: user.id, medicationId, scheduledFor, status },
      update: { status, loggedAt: new Date() },
    });
  }
  revalidatePath("/", "layout");
}

/** Dose avulsa (medicamento "quando necessário"). */
export async function logAsNeeded(medicationId: string) {
  const user = await requireUser();
  const med = await db.medication.findFirst({ where: { id: medicationId, userId: user.id } });
  if (!med) return;
  const now = new Date();
  now.setSeconds(0, 0);
  await db.medicationLog.upsert({
    where: { medicationId_scheduledFor: { medicationId, scheduledFor: now } },
    create: { userId: user.id, medicationId, scheduledFor: now, status: "tomado" },
    update: {},
  });
  revalidatePath("/", "layout");
}

export async function setMedicationStatus(id: string, status: "ativo" | "suspenso") {
  const user = await requireUser();
  await db.medication.updateMany({
    where: { id, userId: user.id },
    data: { status, suspendedAt: status === "suspenso" ? new Date() : null },
  });
  revalidatePath("/", "layout");
}

export async function deleteMedication(id: string) {
  const user = await requireUser();
  await db.medication.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}
