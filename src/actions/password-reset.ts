"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { hashPassword, registerFailure, sha256, tooManyAttempts } from "@/lib/auth";
import { appUrl, emailEnabled, resetEmail, sendEmail } from "@/lib/email";
import { type ActionState, FieldErrors, str } from "@/lib/forms";

const SENT = "Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha. Confira também a caixa de spam.";

/** Pede o link de redefinição. A resposta é sempre a mesma, exista ou não a conta. */
export async function requestPasswordReset(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!emailEnabled()) return { error: "A recuperação por e-mail ainda não está disponível." };
  const email = str(fd, "email", 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { fieldErrors: { email: "Informe um e-mail válido." } };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `reset|${ip}`;
  if (tooManyAttempts(key)) return { error: "Muitos pedidos seguidos. Aguarde 15 minutos e tente novamente." };
  registerFailure(key);

  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const recent = await db.passwordReset.count({ where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 15 * 60e3) } } });
    if (recent < 3) {
      const token = randomBytes(32).toString("base64url");
      await db.passwordReset.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60e3) } });
      const mail = resetEmail(user.name, `${appUrl()}/redefinir-senha?t=${token}`);
      await sendEmail({ to: user.email, ...mail });
    }
  }
  return { ok: true, message: SENT };
}

/** Define a nova senha com um token válido; encerra todas as sessões abertas. */
export async function resetPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const token = str(fd, "token", 200);
  const password = str(fd, "password", 200);
  const confirm = str(fd, "confirm", 200);
  const fe = new FieldErrors();
  if (password.length < 8) fe.add("password", "A senha precisa ter pelo menos 8 caracteres.");
  if (password !== confirm) fe.add("confirm", "As senhas não são iguais.");
  if (fe.any) return fe.state();
  const reset = token ? await db.passwordReset.findUnique({ where: { tokenHash: sha256(token) } }) : null;
  if (!reset || reset.usedAt || reset.expiresAt < new Date()) return { error: "Este link expirou ou já foi usado. Peça um novo link." };
  const passwordHash = await hashPassword(password);
  await db.$transaction([
    db.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
    db.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: reset.userId } }),
  ]);
  redirect("/entrar?senha=redefinida");
}
