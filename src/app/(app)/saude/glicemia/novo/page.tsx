import { requireUser } from "@/lib/auth";
import { timeKey, toLocalInput } from "@/lib/dates";
import { PageHeader, Card } from "@/components/ui";
import { GlucoseForm } from "@/components/record-forms";

export const metadata = { title: "Registrar glicemia" };

export default async function NewGlucose() {
  const user = await requireUser();
  const h = Number(timeKey(new Date(), user.timezone).slice(0, 2));
  // Sugestão inicial pelo horário — o usuário confirma ou troca com um toque.
  const suggested = h >= 4 && h < 9 ? "jejum" : h >= 21 || h < 4 ? "ao_deitar" : undefined;
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Registrar glicemia" back="/saude/glicemia" />
      <Card className="p-5 sm:p-7">
        <GlucoseForm now={toLocalInput(new Date(), user.timezone)} suggested={suggested} />
      </Card>
    </div>
  );
}
