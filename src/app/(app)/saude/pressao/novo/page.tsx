import { requireUser } from "@/lib/auth";
import { toLocalInput } from "@/lib/dates";
import { PageHeader, Card } from "@/components/ui";
import { PressureForm } from "@/components/record-forms";

export const metadata = { title: "Registrar pressão" };

export default async function NewPressure() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Registrar pressão" back="/saude/pressao" />
      <Card className="p-5 sm:p-7">
        <PressureForm now={toLocalInput(new Date(), user.timezone)} />
      </Card>
      <p className="mt-4 px-2 text-[0.85rem] leading-relaxed text-muted">
        Dica: meça sentado(a), após 5 minutos de repouso, com o braço apoiado na altura do coração e sem conversar.
      </p>
    </div>
  );
}
