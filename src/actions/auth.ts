"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { clearFailures, createSession, destroySession, hashPassword, registerFailure, tooManyAttempts, verifyPassword } from "@/lib/auth";
import { CONSENT_VERSION } from "@/lib/constants";
import { type ActionState, FieldErrors, str } from "@/lib/forms";
import { DEFAULT_TZ, isValidTimezone } from "@/lib/timezones";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signUp(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name", 80);
  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  const fe = new FieldErrors();
  if (name.length < 2) fe.add("name", "Como podemos te chamar?");
  if (!emailRe.test(email)) fe.add("email", "Informe um e-mail válido.");
  if (password.length < 8) fe.add("password", "A senha precisa ter pelo menos 8 caracteres.");
  if (fd.get("terms") !== "on") fe.add("terms", "É preciso aceitar os termos para continuar.");
  if (fd.get("health") !== "on") fe.add("health", "Sem este consentimento não podemos guardar seus dados de saúde.");
  if (fe.any) return fe.state();

  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { fieldErrors: { email: "Já existe uma conta com este e-mail." }, error: "Não foi possível criar a conta." };

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      conditions: [],
      timezone: isValidTimezone(str(fd, "timezone", 64)) ? str(fd, "timezone", 64) : DEFAULT_TZ,
      consentVersion: CONSENT_VERSION,
      consentAt: new Date(),
    },
  });
  await createSession(user.id);
  redirect("/boas-vindas");
}

export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email", 200).toLowerCase();
  const password = str(fd, "password", 200);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${email}|${ip}`;
  if (tooManyAttempts(key)) return { error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." };
  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) {
    registerFailure(key);
    return { error: "E-mail ou senha incorretos." };
  }
  clearFailures(key);
  await createSession(user.id);
  redirect("/");
}

export async function signOut() {
  await destroySession();
  redirect("/entrar");
}
