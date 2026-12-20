/** Chave pública VAPID para o navegador se inscrever (lida em tempo de execução, sem precisar de novo build). */
import { NextResponse } from "next/server";
import { pushEnabled, vapidPublicKey } from "@/lib/push";

export const runtime = "nodejs";

export async function GET() {
  const enabled = pushEnabled();
  return NextResponse.json({ enabled, key: enabled ? vapidPublicKey() : null }, { headers: { "Cache-Control": "no-store" } });
}
