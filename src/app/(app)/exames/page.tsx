import Link from "next/link";
import { ChevronRight, FileStack, FlaskConical, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDateOnly } from "@/lib/dates";
import { fmtNum, fmtLab } from "@/lib/stats";
import { Badge, Card, DemoBadge, EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { Sparkline } from "@/components/charts";

export const metadata = { title: "Meus exames" };

export default async function ExamsPage() {
  const user = await requireUser();
  const [results, fileCount] = await Promise.all([
    db.labResult.findMany({ where: { userId: user.id }, orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }] }),
    db.healthFile.count({ where: { userId: user.id } }),
  ]);
  const groups = new Map<string, typeof results>();
  for (const r of results) groups.set(r.examName, [...(groups.get(r.examName) ?? []), r]);
  const list = [...groups.entries()].sort((a, b) => b[1][0].performedAt.getTime() - a[1][0].performedAt.getTime());

  return (
    <>
      <PageHeader title="Meus exames" subtitle="Acompanhe seus resultados laboratoriais ao longo do tempo." action={<LinkButton href="/exames/novo"><Plus className="size-5" aria-hidden /> Adicionar</LinkButton>} />
      <Link href="/exames/arquivos" className="card mb-6 flex items-center gap-4 p-5 transition hover:border-sage-300">
        <span className="grid size-12 place-items-center rounded-2xl bg-amber-soft text-amber-ink"><FileStack className="size-6" aria-hidden /></span>
        <div className="flex-1">
          <p className="text-lg font-bold">Arquivos de saúde</p>
          <p className="text-[0.9rem] text-muted">{fileCount ? `${fileCount} documento(s) guardado(s)` : "Guarde fotos e PDFs de laudos, receitas e vacinas"}</p>
        </div>
        <ChevronRight className="size-5 text-muted" aria-hidden />
      </Link>

      {list.length === 0 ? (
        <EmptyState icon={<FlaskConical className="size-7" />} title="Nenhum exame cadastrado" text="Adicione o resultado de um exame — por exemplo, sua hemoglobina glicada — e acompanhe a evolução a cada novo resultado." action={<LinkButton href="/exames/novo">Adicionar primeiro exame</LinkButton>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map(([name, rs]) => {
            const last = rs[0];
            const nums = rs.filter((r) => r.value != null).map((r) => r.value!).reverse();
            const outside = last.value != null && ((last.refMin != null && last.value < last.refMin) || (last.refMax != null && last.value > last.refMax));
            return (
              <Link key={name} href={`/exames/${encodeURIComponent(name)}`} className="card flex min-w-0 items-center gap-4 p-5 transition hover:border-sage-300">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{name}<DemoBadge show={last.isDemo} /></p>
                  <p className="mt-1 font-display text-2xl tracking-tight">
                    {last.value != null ? fmtLab(last.value) : last.valueText}
                    <span className="ml-1 font-sans text-sm text-muted">{last.unit}</span>
                  </p>
                  <p className="text-[0.85rem] text-muted">
                    {fmtDateOnly(last.performedAt)} · {rs.length} resultado{rs.length > 1 ? "s" : ""}
                  </p>
                  {outside && <div className="mt-1.5"><Badge tone="amber">Fora da referência do laudo</Badge></div>}
                </div>
                {nums.length > 1 && <div className="w-24 shrink-0 sm:w-28"><Sparkline values={nums} /></div>}
              </Link>
            );
          })}
        </div>
      )}
      <Card className="mt-6 p-4 text-[0.85rem] text-ink-2">
        Os valores de referência exibidos são os que você informou a partir do laudo do seu laboratório. A interpretação dos resultados deve ser feita pelo seu médico.
      </Card>
    </>
  );
}
