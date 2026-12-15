import { Bell } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { WEEKDAYS } from "@/lib/constants";
import { deleteRoutineTask } from "@/actions/agenda";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { RoutineForm } from "@/components/agenda-forms";
import { ActionButton } from "@/components/buttons";
import { ReminderSettings } from "@/components/reminders";

export const metadata = { title: "Lembretes" };

export default async function RoutinePage() {
  const user = await requireUser();
  const tasks = await db.routineTask.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Lembretes" subtitle="Registros e hábitos que você quer lembrar de fazer. Aparecem em “Minha rotina de hoje”." back="/" />
      <Card className="mb-6 p-5"><ReminderSettings /></Card>
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-bold">Novo lembrete</h2>
        <RoutineForm />
      </Card>
      <SectionTitle>Seus lembretes</SectionTitle>
      <Card className="divide-y divide-line">
        {tasks.length === 0 && <p className="px-5 py-6 text-center text-muted">Nenhum lembrete criado. Lembretes de medicamentos são criados automaticamente ao cadastrar o medicamento.</p>}
        {tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-3 px-5 py-4">
            <Bell className="size-5 text-sage-500" aria-hidden />
            <div className="flex-1">
              <p className="font-semibold">{t.label}</p>
              <p className="text-[0.9rem] text-muted">{t.times.join(", ")} · {t.daysOfWeek.length ? t.daysOfWeek.map((d) => WEEKDAYS[d]).join(", ") : "Todos os dias"}</p>
            </div>
            <ActionButton action={deleteRoutineTask.bind(null, t.id)} variant="ghost" confirm="Excluir este lembrete?">Excluir</ActionButton>
          </div>
        ))}
      </Card>
    </div>
  );
}
