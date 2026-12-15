import Link from "next/link";
import { notFound } from "next/navigation";
import { Paperclip, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDateOnly } from "@/lib/dates";
import { fmtNum } from "@/lib/stats";
import { CHART } from "@/lib/constants";
import { Badge, Card, DemoBadge, LinkButton, PageHeader, SectionTitle } from "@/components/ui";
import { TrendChart } from "@/components/charts";

export default async function ExamDetail({ params }: { params: Promise<{ nome: string }> }) {
  const { nome } = await params;
  const name = decodeURIComponent(nome);
  const user = await requireUser();
  const rows = await db.labResult.findMany({ where: { userId: user.id, examName: name }, orderBy: { performedAt: "desc" } });
  if (!rows.length) notFound();
  const nums = [...rows].reverse().filter((r) => r.value != null);
  const last = rows[0];
  const d = nums.some((r) => r.value! % 1) ? (nums.some((r) => Math.round(r.value! * 10) !== r.value! * 10) ? 2 : 1) : 0;
  const unit = last.unit ?? "";
  const ref = rows.find((r) => r.refMin != null || r.refMax != null);
  const bands = ref ? [{ min: ref.refMin, max: ref.refMax, label: "Referência do laudo" }] : [];
  const goalKey = /hba1c|glicada/i.test(name) ? "hba1c" : /^ldl/i.test(name) ? "ldl" : null;
  const goal = goalKey ? await db.goal.findUnique({ where: { userId_metric: { userId: user.id, metric: goalKey } } }) : null;
  if (goal?.targetMax != null) bands.push({ min: null, max: goal.targetMax, label: `Meta ${goal.source === "medico" ? "médica" : "pessoal"}` });

  return (
    <>
      <PageHeader title={name} back="/exames" action={<LinkButton href={`/exames/novo?nome=${encodeURIComponent(name)}`}><Plus className="size-5" aria-hidden /> Novo resultado</LinkButton>} />
      {nums.length > 0 && (
        <Card className="mb-4 p-5">
          <h2 className="mb-3 font-bold">Evolução</h2>
          <TrendChart tz="UTC" withTime={false} decimals={d} data={nums.map((r) => ({ t: r.performedAt.getTime(), v: r.value }))} series={[{ key: "v", label: name, color: CHART.green }]} unit={unit} bands={bands} />
        </Card>
      )}
      {nums.length >= 2 && (
        <div className="mb-4 flex flex-wrap gap-2 text-[0.95rem] text-ink-2">
          {nums.map((r, i) => (
            <span key={r.id} className="rounded-full bg-sand px-3 py-1">
              {new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" }).format(r.performedAt)}: <strong className="text-ink">{fmtNum(r.value, d)}{unit === "%" ? "%" : ""}</strong>
              {i > 0 && <span className="ml-1 text-muted">({r.value! - nums[i - 1].value! > 0 ? "+" : ""}{fmtNum(r.value! - nums[i - 1].value!, d)})</span>}
            </span>
          ))}
        </div>
      )}
      <SectionTitle>Todos os resultados</SectionTitle>
      <Card className="divide-y divide-line">
        {rows.map((r) => {
          const outside = r.value != null && ((r.refMin != null && r.value < r.refMin) || (r.refMax != null && r.value > r.refMax));
          const refStr = r.refText || [r.refMin != null && `mín. ${fmtNum(r.refMin, 2)}`, r.refMax != null && `máx. ${fmtNum(r.refMax, 2)}`].filter(Boolean).join(" · ");
          return (
            <Link key={r.id} href={`/exames/editar/${r.id}`} className="flex items-start gap-4 px-5 py-4 hover:bg-sand/40">
              <div className="w-24 shrink-0 text-[0.95rem] font-semibold text-muted">{fmtDateOnly(r.performedAt)}</div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl">{r.value != null ? fmtNum(r.value, d) : r.valueText} <span className="font-sans text-sm text-muted">{r.unit}</span><DemoBadge show={r.isDemo} /></p>
                <p className="text-[0.85rem] text-muted">{[refStr && `Ref.: ${refStr}`, r.laboratory].filter(Boolean).join(" · ")}</p>
                {r.notes && <p className="mt-1 text-[0.9rem] text-ink-2">{r.notes}</p>}
                <div className="mt-1 flex gap-2">
                  {outside && <Badge tone="amber">Fora da referência do laudo</Badge>}
                  {r.fileId && <Badge tone="gray"><Paperclip className="size-3" /> Laudo anexado</Badge>}
                </div>
              </div>
            </Link>
          );
        })}
      </Card>
    </>
  );
}
