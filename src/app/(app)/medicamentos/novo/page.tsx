import { requireUser } from "@/lib/auth";
import { dayKey } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";
import { MedicationForm } from "@/components/med-form";

export const metadata = { title: "Adicionar medicamento" };

export default async function NewMed() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Adicionar medicamento" back="/medicamentos" />
      <Card className="p-5 sm:p-7"><MedicationForm today={dayKey(new Date(), user.timezone)} /></Card>
    </div>
  );
}
