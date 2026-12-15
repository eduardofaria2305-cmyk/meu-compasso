import { requireUser } from "@/lib/auth";
import { addDaysKey, dayKey } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";
import { AppointmentForm } from "@/components/agenda-forms";

export const metadata = { title: "Novo compromisso" };

export default async function NewAppt({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { tipo } = await searchParams;
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Novo compromisso" back="/agenda" />
      <Card className="p-5 sm:p-7"><AppointmentForm presetType={tipo} defaultAt={`${addDaysKey(dayKey(new Date(), user.timezone), 7)}T09:00`} /></Card>
    </div>
  );
}
