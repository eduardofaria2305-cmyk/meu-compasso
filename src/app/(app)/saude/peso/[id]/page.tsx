import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toLocalInput } from "@/lib/dates";
import { deleteBody } from "@/actions/records";
import { PageHeader, Card } from "@/components/ui";
import { BodyForm } from "@/components/record-forms";
import { DeleteButton } from "@/components/buttons";

export const metadata = { title: "Editar medidas" };

export default async function EditBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const r = await db.bodyMeasure.findFirst({ where: { id, userId: user.id } });
  if (!r) notFound();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Editar registro" back="/saude/peso" />
      <Card className="p-5 sm:p-7">
        <BodyForm now={toLocalInput(new Date(), user.timezone)} heightCm={user.heightCm} initial={{ id: r.id, weightKg: r.weightKg, heightCm: r.heightCm, waistCm: r.waistCm, notes: r.notes, measuredAt: toLocalInput(r.measuredAt, user.timezone) }} />
      </Card>
      <div className="mt-4"><DeleteButton action={deleteBody.bind(null, r.id)} redirectTo="/saude/peso" /></div>
    </div>
  );
}
