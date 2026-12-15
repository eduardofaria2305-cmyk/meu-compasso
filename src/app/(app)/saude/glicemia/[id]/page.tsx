import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toLocalInput } from "@/lib/dates";
import { deleteGlucose } from "@/actions/records";
import { PageHeader, Card } from "@/components/ui";
import { GlucoseForm } from "@/components/record-forms";
import { DeleteButton } from "@/components/buttons";

export const metadata = { title: "Editar glicemia" };

export default async function EditGlucose({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const r = await db.glucose.findFirst({ where: { id, userId: user.id } });
  if (!r) notFound();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Editar registro" back="/saude/glicemia" />
      <Card className="p-5 sm:p-7">
        <GlucoseForm now={toLocalInput(new Date(), user.timezone)} initial={{ id: r.id, value: r.value, context: r.context, notes: r.notes, measuredAt: toLocalInput(r.measuredAt, user.timezone) }} />
      </Card>
      <div className="mt-4"><DeleteButton action={deleteGlucose.bind(null, r.id)} redirectTo="/saude/glicemia" /></div>
    </div>
  );
}
