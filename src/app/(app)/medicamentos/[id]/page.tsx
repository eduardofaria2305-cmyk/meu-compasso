import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDaysKey, dateOnlyKey, dayKey, fmtDate } from "@/lib/dates";
import { adherence } from "@/lib/medications";
import { deleteMedication, setMedicationStatus } from "@/actions/medications";
import { Card, PageHeader, Stat } from "@/components/ui";
import { MedicationForm } from "@/components/med-form";
import { ActionButton, DeleteButton } from "@/components/buttons";

export const metadata = { title: "Medicamento" };

export default async function EditMed({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const tz = user.timezone;
  const m = await db.medication.findFirst({ where: { id, userId: user.id }, include: { logs: { where: { scheduledFor: { gte: new Date(Date.now() - 31 * 864e5) } } } } });
  if (!m) notFound();
  const today = dayKey(new Date(), tz);
  const adh = adherence([m], m.logs, addDaysKey(today, -29), today, tz);
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title={m.name} subtitle={m.status === "suspenso" && m.suspendedAt ? `Suspenso do acompanhamento em ${fmtDate(m.suspendedAt, tz)}` : undefined} back="/medicamentos" />
      {adh.expected > 0 && (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <Stat label="Em dia" value={`${Math.round((adh.rate ?? 0) * 100)}%`} hint="30 dias" />
          <Stat label="Tomadas" value={adh.taken} />
          <Stat label="Esquecidas" value={adh.missed} />
        </div>
      )}
      <Card className="p-5 sm:p-7">
        <MedicationForm today={today} initial={{ ...m, startDate: dateOnlyKey(m.startDate), endDate: m.endDate ? dateOnlyKey(m.endDate) : null }} />
      </Card>
      <div className="mt-4 grid gap-3">
        {m.status === "ativo" ? (
          <ActionButton action={setMedicationStatus.bind(null, m.id, "suspenso")} variant="outline" size="lg" confirm="Suspender este medicamento do acompanhamento? O histórico será mantido." className="w-full">
            Suspender do acompanhamento
          </ActionButton>
        ) : (
          <ActionButton action={setMedicationStatus.bind(null, m.id, "ativo")} variant="secondary" size="lg" className="w-full">Retomar acompanhamento</ActionButton>
        )}
        <DeleteButton action={deleteMedication.bind(null, m.id)} redirectTo="/medicamentos" what="este medicamento e todo o histórico de doses" />
        <p className="text-center text-[0.85rem] text-muted">“Suspender” apenas tira o medicamento da rotina, mantendo o histórico. Não suspenda o tratamento sem orientação médica.</p>
      </div>
    </div>
  );
}
