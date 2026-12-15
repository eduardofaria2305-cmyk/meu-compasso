import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { Card, PageHeader } from "@/components/ui";
import { LabForm } from "@/components/exam-forms";

export const metadata = { title: "Adicionar exame" };

export default async function NewExam({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { nome } = await searchParams;
  const user = await requireUser();
  const names = await db.labResult.findMany({ where: { userId: user.id }, distinct: ["examName"], select: { examName: true } });
  const last = nome ? await db.labResult.findFirst({ where: { userId: user.id, examName: nome }, orderBy: { performedAt: "desc" } }) : null;
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Adicionar resultado" back={nome ? `/exames/${encodeURIComponent(nome)}` : "/exames"} />
      <Card className="p-5 sm:p-7">
        <LabForm today={dayKey(new Date(), user.timezone)} presetName={nome} knownNames={names.map((n) => n.examName)} lastRef={last ?? undefined} />
      </Card>
    </div>
  );
}
