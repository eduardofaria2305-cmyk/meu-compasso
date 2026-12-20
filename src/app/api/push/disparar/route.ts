/**
 * Dispara os lembretes vencidos. Para agendadores externos (Render Cron Job, cron-job.org…),
 * útil quando há mais de uma instância ou o agendador interno está desligado.
 * Exige o cabeçalho  Authorization: Bearer <CRON_SECRET>.  Sem CRON_SECRET definido, a rota não existe.
 */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { dispatchDueReminders } from "@/lib/push";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new NextResponse(null, { status: 404 });
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return new NextResponse(null, { status: 401 });
  return NextResponse.json(await dispatchDueReminders());
}
