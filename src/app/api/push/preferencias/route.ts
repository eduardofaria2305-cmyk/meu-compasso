/** Preferência "notificação discreta": sem nome de remédio ou compromisso na tela de bloqueio. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sameOrigin } from "@/lib/origin";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse("Origem inválida", { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (typeof body?.discreet !== "boolean") return NextResponse.json({ error: "valor inválido" }, { status: 400 });
  await db.user.update({ where: { id: user.id }, data: { pushDiscreet: body.discreet } });
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  return NextResponse.json({ discreet: user.pushDiscreet }, { headers: { "Cache-Control": "no-store" } });
}
