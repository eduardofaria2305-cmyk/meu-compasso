"use server";
/**
 * Registros de pressão, glicemia e peso/medidas.
 * Toda operação filtra por userId da sessão (updateMany/deleteMany com userId),
 * de modo que um id de outro usuário simplesmente não é encontrado.
 */
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fromLocalInput } from "@/lib/dates";
import { type ActionState, FieldErrors, num, optStr, str } from "@/lib/forms";
import { glucoseNotice, pressureNotice } from "@/lib/safety";
import { GLUCOSE_CONTEXTS } from "@/lib/constants";

function when(fd: FormData, tz: string, fe: FieldErrors) {
  const raw = str(fd, "measuredAt");
  if (!raw) return new Date();
  const d = fromLocalInput(raw, tz);
  if (!d) fe.add("measuredAt", "Data ou horário inválido.");
  else if (d.getTime() > Date.now() + 5 * 60e3) fe.add("measuredAt", "A data não pode estar no futuro.");
  return d ?? new Date();
}

function refresh() {
  revalidatePath("/", "layout");
}

// ---------------- Pressão arterial ----------------

export async function savePressure(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const systolic = num(fd, "systolic");
  const diastolic = num(fd, "diastolic");
  const heartRate = num(fd, "heartRate");
  fe.range("systolic", systolic, 50, 300, "a pressão máxima (sistólica)");
  fe.range("diastolic", diastolic, 20, 200, "a pressão mínima (diastólica)");
  fe.range("heartRate", heartRate, 20, 250, "", false);
  if (systolic && diastolic && !fe.any && diastolic >= systolic)
    fe.add("diastolic", "A mínima costuma ser menor que a máxima. Confira se os valores não estão invertidos.");
  const measuredAt = when(fd, user.timezone, fe);
  if (fe.any) return fe.state();
  const data = {
    systolic: Math.round(systolic!),
    diastolic: Math.round(diastolic!),
    heartRate: heartRate == null ? null : Math.round(heartRate),
    measuredAt,
    notes: optStr(fd, "notes", 500),
  };
  if (id) {
    const r = await db.bloodPressure.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Registro não encontrado." };
  } else {
    await db.bloodPressure.create({ data: { ...data, userId: user.id } });
  }
  refresh();
  return {
    ok: true,
    message: id ? "Registro atualizado." : "Pressão registrada!",
    notice: pressureNotice(data.systolic, data.diastolic, data.heartRate),
  };
}

export async function deletePressure(id: string) {
  const user = await requireUser();
  await db.bloodPressure.deleteMany({ where: { id, userId: user.id } });
  refresh();
}

// ---------------- Glicemia ----------------

export async function saveGlucose(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const value = num(fd, "value");
  fe.range("value", value, 10, 800, "o valor da glicemia");
  const context = str(fd, "context");
  if (!GLUCOSE_CONTEXTS.some((c) => c.key === context)) fe.add("context", "Escolha o momento da medição.");
  const measuredAt = when(fd, user.timezone, fe);
  if (fe.any) return fe.state();
  const data = { value: Math.round(value!), context, measuredAt, notes: optStr(fd, "notes", 500) };
  if (id) {
    const r = await db.glucose.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Registro não encontrado." };
  } else {
    await db.glucose.create({ data: { ...data, userId: user.id } });
  }
  refresh();
  return { ok: true, message: id ? "Registro atualizado." : "Glicemia registrada!", notice: glucoseNotice(data.value) };
}

export async function deleteGlucose(id: string) {
  const user = await requireUser();
  await db.glucose.deleteMany({ where: { id, userId: user.id } });
  refresh();
}

// ---------------- Peso e medidas ----------------

export async function saveBody(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const weightKg = num(fd, "weightKg");
  const heightCm = num(fd, "heightCm");
  const waistCm = num(fd, "waistCm");
  fe.range("weightKg", weightKg, 2, 400, "o peso", false);
  fe.range("heightCm", heightCm, 40, 250, "a altura", false);
  fe.range("waistCm", waistCm, 30, 250, "a circunferência", false);
  if (weightKg == null && waistCm == null && !fe.any) fe.add("weightKg", "Informe o peso ou a circunferência abdominal.");
  const measuredAt = when(fd, user.timezone, fe);
  if (fe.any) return fe.state();
  const height = heightCm ?? user.heightCm ?? null;
  const data = { weightKg, heightCm: height, waistCm, measuredAt, notes: optStr(fd, "notes", 500) };
  if (id) {
    const r = await db.bodyMeasure.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Registro não encontrado." };
  } else {
    await db.bodyMeasure.create({ data: { ...data, userId: user.id } });
  }
  // A altura informada passa a ser a altura do perfil.
  if (heightCm && heightCm !== user.heightCm) await db.user.update({ where: { id: user.id }, data: { heightCm } });
  refresh();
  return { ok: true, message: id ? "Registro atualizado." : "Medidas registradas!" };
}

export async function deleteBody(id: string) {
  const user = await requireUser();
  await db.bodyMeasure.deleteMany({ where: { id, userId: user.id } });
  refresh();
}
