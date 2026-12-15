import { requireUser } from "@/lib/auth";
import { toLocalInput } from "@/lib/dates";
import { PageHeader, Card } from "@/components/ui";
import { BodyForm } from "@/components/record-forms";

export const metadata = { title: "Registrar peso" };

export default async function NewBody() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Registrar peso e medidas" back="/saude/peso" />
      <Card className="p-5 sm:p-7">
        <BodyForm now={toLocalInput(new Date(), user.timezone)} heightCm={user.heightCm} />
      </Card>
    </div>
  );
}
