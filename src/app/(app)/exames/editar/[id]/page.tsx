import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateOnlyKey, dayKey } from "@/lib/dates";
import { deleteLabResult } from "@/actions/exams";
import { Card, PageHeader } from "@/components/ui";
import { LabForm } from "@/components/exam-forms";
import { DeleteButton } from "@/components/buttons";

export const metadata = { title: "Editar exame" };

export default async function EditExam({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const r = await db.labResult.findFirst({ where: { id, userId: user.id } });
  if (!r) notFound();
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Editar resultado" back={`/exames/${encodeURIComponent(r.examName)}`} />
      {r.fileId && <p className="mb-3"><Link href={`/api/arquivos/${r.fileId}`} target="_blank" className="font-semibold text-forest-700 underline">Abrir laudo anexado</Link></p>}
      <Card className="p-5 sm:p-7">
        <LabForm today={dayKey(new Date(), user.timezone)} initial={{ ...r, performedAt: dateOnlyKey(r.performedAt), hasFile: !!r.fileId }} />
      </Card>
      <div className="mt-4"><DeleteButton action={deleteLabResult.bind(null, r.id)} redirectTo="/exames" what="este resultado" /></div>
    </div>
  );
}
