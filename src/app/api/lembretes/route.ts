/** Itens com horário de hoje, para os lembretes locais do app. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getToday } from "@/lib/routine";
import { fmtTime } from "@/lib/dates";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json([], { status: 401 });
  const { doses, routine, appts } = await getToday(user);
  const items = [
    ...doses.filter((d) => d.status === "pendente").map((d) => ({
      id: `dose-${d.med.id}-${d.scheduledFor.getTime()}`,
      at: d.scheduledFor,
      title: `Hora do ${d.med.name}`,
      body: [d.med.dosage, d.med.form].filter(Boolean).join(" · ") || "Toque para marcar como tomado",
      href: "/medicamentos",
    })),
    ...routine.filter((r) => !r.done).map((r) => ({
      id: `rot-${r.taskId}-${r.at.getTime()}`,
      at: r.at,
      title: r.label,
      body: "Lembrete da sua rotina",
      href: r.kind === "pressao" ? "/saude/pressao/novo" : r.kind === "glicemia" ? "/saude/glicemia/novo" : r.kind === "peso" ? "/saude/peso/novo" : "/",
    })),
    ...appts.map((a) => ({
      id: `appt-${a.id}`,
      at: new Date(a.scheduledAt.getTime() - 60 * 60e3),
      title: `Em 1 hora: ${a.title}`,
      body: `${fmtTime(a.scheduledAt, user.timezone)}${a.location ? ` · ${a.location}` : ""}`,
      href: `/agenda/${a.id}`,
    })),
  ];
  return NextResponse.json(items, { headers: { "Cache-Control": "no-store" } });
}
