import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toLocalInput } from "@/lib/dates";
import { deletePressure } from "@/actions/records";
import { PageHeader, Card } from "@/components/ui";
import { PressureForm } from "@/components/record-forms";
import { DeleteButton } from "@/components/buttons";

export const metadata = { title: "Editar pressão" };

export default async function EditPressure({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const r = await db.bloodPressure.findFirst({ where: { id, userId: user.id } });
  if (!r) notFound();
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Editar registro" back="/saude/pressao" />
      <Card className="p-5 sm:p-7">
        <PressureForm now={toLocalInput(new Date(), user.timezone)} initial={{ id: r.id, systolic: r.systolic, diastolic: r.diastolic, heartRate: r.heartRate, notes: r.notes, measuredAt: toLocalInput(r.measuredAt, user.timezone) }} />
      </Card>
      <div className="mt-4"><DeleteButton action={deletePressure.bind(null, r.id)} redirectTo="/saude/pressao" /></div>
    </div>
  );
}
