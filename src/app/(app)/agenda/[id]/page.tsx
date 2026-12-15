import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toLocalInput } from "@/lib/dates";
import { deleteAppointment } from "@/actions/agenda";
import { Card, PageHeader } from "@/components/ui";
import { AppointmentForm } from "@/components/agenda-forms";
import { DeleteButton } from "@/components/buttons";

export const metadata = { title: "Compromisso" };

export default async function EditAppt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const a = await db.appointment.findFirst({ where: { id, userId: user.id } });
  if (!a) notFound();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title={a.title} back="/agenda" />
      <Card className="p-5 sm:p-7"><AppointmentForm defaultAt="" initial={{ ...a, scheduledAt: toLocalInput(a.scheduledAt, user.timezone) }} /></Card>
      <div className="mt-4"><DeleteButton action={deleteAppointment.bind(null, a.id)} redirectTo="/agenda" what="este compromisso" /></div>
    </div>
  );
}
