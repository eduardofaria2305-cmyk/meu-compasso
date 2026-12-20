/** Envia uma notificação de teste para os aparelhos do usuário logado. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/origin";
import { sendTest } from "@/lib/push";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse("Origem inválida", { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });
  return NextResponse.json({ sent: await sendTest(user.id) });
}
