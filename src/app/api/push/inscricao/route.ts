/** Inscreve (POST) ou remove (DELETE) este aparelho nas notificações push do usuário logado. */
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sameOrigin } from "@/lib/origin";
import { pushEnabled } from "@/lib/push";

export const runtime = "nodejs";

const b64url = z.string().min(16).max(200).regex(/^[A-Za-z0-9_-]+=*$/);
const Sub = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), "endpoint precisa ser https"),
  keys: z.object({ p256dh: b64url, auth: b64url }),
});

async function guard(req: Request) {
  if (!sameOrigin(req)) return { error: new NextResponse("Origem inválida", { status: 403 }) };
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "não autenticado" }, { status: 401 }) };
  return { user };
}

export async function POST(req: Request) {
  const g = await guard(req);
  if (g.error) return g.error;
  if (!pushEnabled()) return NextResponse.json({ error: "push desativado no servidor" }, { status: 503 });
  const parsed = Sub.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "inscrição inválida" }, { status: 400 });
  const { endpoint, keys } = parsed.data;
  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 300) || null;
  // O mesmo aparelho pode trocar de conta: o endpoint passa a pertencer a quem está logado agora.
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: g.user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent },
    update: { userId: g.user.id, p256dh: keys.p256dh, auth: keys.auth, userAgent },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await guard(req);
  if (g.error) return g.error;
  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  const { count } = await db.pushSubscription.deleteMany({ where: { userId: g.user.id, endpoint } });
  return NextResponse.json({ ok: true, removed: count });
}
