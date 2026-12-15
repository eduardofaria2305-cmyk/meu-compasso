/** Gera o PDF do relatório para o médico. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDaysKey, dayKey, fromLocal } from "@/lib/dates";
import { adherence } from "@/lib/medications";
import { renderReport } from "@/lib/report-pdf";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/entrar", req.url), 303);
  const origin = req.headers.get("origin");
  // Atrás de proxy (Render), req.url traz o endereço interno; o host público vem nos cabeçalhos.
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  let originHost = "";
  try { originHost = origin ? new URL(origin).host : ""; } catch { /* origem malformada */ }
  if (origin && originHost !== host) return new NextResponse("Origem inválida", { status: 403 });

  const fd = await req.formData();
  const tz = user.timezone;
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  const today = dayKey(new Date(), tz);
  let de = String(fd.get("de") ?? "");
  let ate = String(fd.get("ate") ?? "");
  if (!iso.test(de)) de = addDaysKey(today, -89);
  if (!iso.test(ate)) ate = today;
  if (de > ate) [de, ate] = [ate, de];
  const from = fromLocal(de, "00:00", tz);
  const to = fromLocal(addDaysKey(ate, 1), "00:00", tz);
  const sections = new Set(fd.getAll("s").map(String));
  const notes = String(fd.get("notas") ?? "").slice(0, 3000);
  const range = { gte: from, lt: to };

  const [full, bps, gls, bodies, labs, meds, logs, appts] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: user.id }, include: { emergencyContacts: true } }),
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: range }, orderBy: { measuredAt: "asc" } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: range }, orderBy: { measuredAt: "asc" } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: range }, orderBy: { measuredAt: "asc" } }),
    db.labResult.findMany({ where: { userId: user.id, performedAt: { gte: new Date(`${de}T00:00:00Z`), lte: new Date(`${ate}T00:00:00Z`) } }, orderBy: { performedAt: "asc" } }),
    db.medication.findMany({ where: { userId: user.id }, orderBy: [{ status: "asc" }, { name: "asc" }] }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: range } }),
    db.appointment.findMany({ where: { userId: user.id, scheduledAt: range }, orderBy: { scheduledAt: "asc" } }),
  ]);
  const adh = adherence(meds, logs, de, ate, tz);
  const pdf = await renderReport({ user: full, from, to, sections, notes, bps, gls, bodies, labs, meds, appts, adherence: adh });
  const name = `relatorio-meu-compasso-${de}-a-${ate}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${fd.get("baixar") ? "attachment" : "inline"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
