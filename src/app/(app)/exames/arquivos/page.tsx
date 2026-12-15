import { FileText, ImageIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayKey, fmtDate, fmtDateOnly } from "@/lib/dates";
import { fileCategoryLabel } from "@/lib/constants";
import { deleteHealthFile } from "@/actions/exams";
import { Card, PageHeader, SectionTitle } from "@/components/ui";
import { UploadForm } from "@/components/exam-forms";
import { ActionButton } from "@/components/buttons";

export const metadata = { title: "Arquivos de saúde" };

export default async function FilesPage() {
  const user = await requireUser();
  const files = await db.healthFile.findMany({ where: { userId: user.id }, orderBy: [{ documentDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], include: { labResults: { select: { examName: true }, take: 1 } } });
  return (
    <>
      <PageHeader title="Arquivos de saúde" subtitle="Laudos, receitas e comprovantes guardados em um só lugar. Só você tem acesso." back="/exames" />
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 font-bold">Guardar novo documento</h2>
        <UploadForm today={dayKey(new Date(), user.timezone)} />
      </Card>
      <SectionTitle>Seus documentos ({files.length})</SectionTitle>
      {files.length === 0 ? (
        <p className="card px-5 py-8 text-center text-muted">Nenhum documento guardado ainda.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-4 px-5 py-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sand text-ink-2">
                {f.mimeType === "application/pdf" ? <FileText className="size-5" aria-hidden /> : <ImageIcon className="size-5" aria-hidden />}
              </span>
              <a href={`/api/arquivos/${f.id}`} target="_blank" rel="noopener" className="min-w-0 flex-1">
                <p className="truncate font-semibold text-forest-800 underline-offset-4 hover:underline">{f.name}</p>
                <p className="text-[0.85rem] text-muted">
                  {fileCategoryLabel(f.category)} · {f.documentDate ? fmtDateOnly(f.documentDate) : `enviado em ${fmtDate(f.createdAt, user.timezone)}`} · {(f.sizeBytes / 1024 / 1024).toFixed(1)} MB
                  {f.labResults[0] && ` · ${f.labResults[0].examName}`}
                </p>
              </a>
              <ActionButton action={deleteHealthFile.bind(null, f.id)} variant="ghost" confirm={`Excluir "${f.name}"?`} label={`Excluir ${f.name}`}>Excluir</ActionButton>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
