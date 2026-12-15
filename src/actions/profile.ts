"use server";
import { isValidTimezone } from "@/lib/timezones";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { type ActionState, FieldErrors, num, optStr, str } from "@/lib/forms";
import { CONDITIONS } from "@/lib/constants";
import { deleteStored } from "@/lib/storage";
import { loadDemoData, removeDemoData } from "@/lib/demo";

export async function saveProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const fe = new FieldErrors();
  const name = str(fd, "name", 80);
  if (name.length < 2) fe.add("name", "Informe seu nome.");
  const bd = str(fd, "birthDate");
  const birthDate = bd ? parseDateOnly(bd) : null;
  if (bd && (!birthDate || birthDate > new Date())) fe.add("birthDate", "Data inválida.");
  const heightCm = num(fd, "heightCm");
  fe.range("heightCm", heightCm, 40, 250, "a altura", false);
  const sex = str(fd, "sex");
  const timezone = str(fd, "timezone", 64);
  if (timezone && !isValidTimezone(timezone)) fe.add("timezone", "Fuso horário inválido.");
  if (fe.any) return fe.state();
  await db.user.update({
    where: { id: user.id },
    data: {
      name,
      birthDate,
      heightCm,
      sex: sex === "F" || sex === "M" ? sex : null,
      allergies: optStr(fd, "allergies", 500),
      ...(timezone ? { timezone } : {}),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Dados atualizados." };
}

/** Condições acompanhadas + módulos visíveis (usado no perfil e nas boas-vindas). */
export async function saveConditions(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const conditions = fd.getAll("conditions").map(String).filter((c) => CONDITIONS.some((x) => x.key === c));
  const mods = fd.getAll("modules").map(String);
  await db.user.update({
    where: { id: user.id },
    data: {
      conditions,
      otherConditions: optStr(fd, "otherConditions", 300),
      trackPressure: mods.includes("pressao"),
      trackGlucose: mods.includes("glicemia"),
      trackWeight: mods.includes("peso"),
    },
  });
  revalidatePath("/", "layout");
  const next = str(fd, "next");
  if (next === "/") redirect("/");
  return { ok: true, message: "Preferências salvas." };
}

export async function saveEmergencyContact(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const fe = new FieldErrors();
  const name = str(fd, "name", 80);
  const phone = str(fd, "phone", 30);
  if (!name) fe.add("name", "Informe o nome.");
  if (!/^[\d\s()+-]{8,}$/.test(phone)) fe.add("phone", "Informe um telefone válido.");
  if (fe.any) return fe.state();
  await db.emergencyContact.create({ data: { userId: user.id, name, phone, relation: optStr(fd, "relation", 40) } });
  revalidatePath("/perfil");
  return { ok: true, message: "Contato adicionado." };
}

export async function deleteEmergencyContact(id: string) {
  const user = await requireUser();
  await db.emergencyContact.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/perfil");
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = str(fd, "current", 200);
  const next = str(fd, "next", 200);
  if (!(await verifyPassword(current, user.passwordHash))) return { fieldErrors: { current: "Senha atual incorreta." }, error: "Não foi possível alterar." };
  if (next.length < 8) return { fieldErrors: { next: "Mínimo de 8 caracteres." }, error: "Não foi possível alterar." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  // Encerra as outras sessões por segurança.
  await db.session.deleteMany({ where: { userId: user.id } });
  await destroySession();
  redirect("/entrar?senha=alterada");
}

/** Exclusão definitiva da conta e de TODOS os dados (LGPD art. 18, VI). */
export async function deleteAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (str(fd, "confirm").toUpperCase() !== "EXCLUIR") return { fieldErrors: { confirm: 'Digite EXCLUIR para confirmar.' }, error: "Confirmação necessária." };
  if (!(await verifyPassword(str(fd, "password", 200), user.passwordHash))) return { fieldErrors: { password: "Senha incorreta." }, error: "Senha incorreta." };
  const files = await db.healthFile.findMany({ where: { userId: user.id }, select: { storageKey: true } });
  await db.user.delete({ where: { id: user.id } }); // cascata apaga todas as tabelas
  await Promise.all(files.map((f) => deleteStored(f.storageKey)));
  await destroySession();
  redirect("/entrar?conta=excluida");
}

export async function loadDemo() {
  const user = await requireUser();
  await removeDemoData(user.id);
  await loadDemoData(user.id, user.timezone);
  revalidatePath("/", "layout");
}

export async function removeDemo() {
  const user = await requireUser();
  await removeDemoData(user.id);
  revalidatePath("/", "layout");
}
