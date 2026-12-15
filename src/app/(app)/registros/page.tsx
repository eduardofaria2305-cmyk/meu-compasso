import Link from "next/link";
import { Download } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePeriod } from "@/lib/period";
import { glucoseContextLabel } from "@/lib/constants";
import { fmtNum } from "@/lib/stats";
import { Card, PageHeader, cx } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { History, type HistoryRow } from "@/components/history";

export const metadata = { title: "Meus registros" };

const TYPES = [["", "Todos"], ["pressao", "Pressão"], ["glicemia", "Glicemia"], ["peso", "Peso"], ["medicamentos", "Doses"]] as const;

export default async function RecordsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz);
  const t = TYPES.some(([k]) => k === sp.tipo) ? sp.tipo : "";
  const range = { gte: period.from, lt: period.to };
  const want = (k: string) => !t || t === k;
  const [bps, gls, bodies, logs] = await Promise.all([
    want("pressao") ? db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: range } }) : [],
    want("glicemia") ? db.glucose.findMany({ where: { userId: user.id, measuredAt: range } }) : [],
    want("peso") ? db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: range } }) : [],
    want("medicamentos") ? db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: range }, include: { medication: true } }) : [],
  ]);
  const Tag = ({ c, children }: { c: string; children: React.ReactNode }) => <span className={cx("mr-2 inline-block rounded-md px-1.5 py-0.5 align-middle text-[0.7rem] font-bold uppercase tracking-wide", c)}>{children}</span>;
  const rows: HistoryRow[] = [
    ...bps.map((r) => ({ id: r.id, at: r.measuredAt, href: `/saude/pressao/${r.id}`, demo: r.isDemo, main: <><Tag c="bg-sage-100 text-forest-800">Pressão</Tag>{r.systolic}/{r.diastolic} mmHg</>, sub: [r.heartRate && `${r.heartRate} bpm`, r.notes].filter(Boolean).join(" · ") || undefined })),
    ...gls.map((r) => ({ id: r.id, at: r.measuredAt, href: `/saude/glicemia/${r.id}`, demo: r.isDemo, main: <><Tag c="bg-violet-soft text-violet-ink">Glicemia</Tag>{r.value} mg/dL</>, sub: [glucoseContextLabel(r.context), r.notes].filter(Boolean).join(" · ") })),
    ...bodies.map((r) => ({ id: r.id, at: r.measuredAt, href: `/saude/peso/${r.id}`, demo: r.isDemo, main: <><Tag c="bg-amber-soft text-amber-ink">Peso</Tag>{r.weightKg ? `${fmtNum(r.weightKg, 1)} kg` : `Cintura ${r.waistCm} cm`}</>, sub: r.notes ?? undefined })),
    ...logs.map((l) => ({ id: l.id, at: l.scheduledFor, href: `/medicamentos/${l.medicationId}`, main: <><Tag c="bg-sand text-ink-2">Dose</Tag>{l.medication.name} {l.medication.dosage}</>, sub: l.status === "tomado" ? "Tomado" : "Esquecido" })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const extra: Record<string, string> = t ? { tipo: t } : {};
  const pq: Record<string, string> = sp.de ? { de: sp.de, ate: sp.ate ?? "" } : sp.p ? { p: sp.p } : {};

  return (
    <>
      <PageHeader title="Meus registros" subtitle="Tudo o que você registrou, em ordem cronológica." action={<Link href="/perfil#dados" className="hidden items-center gap-1.5 text-[0.95rem] font-semibold text-forest-700 sm:inline-flex"><Download className="size-4" aria-hidden /> Exportar</Link>} />
      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
        {TYPES.map(([k, l]) => (
          <Link key={k} href={"/registros?" + new URLSearchParams({ ...pq, ...(k ? { tipo: k } : {}) })} className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-[0.85rem] font-semibold", t === k ? "bg-sage-200 text-forest-900" : "bg-sand text-ink-2")}>{l}</Link>
        ))}
      </div>
      <PeriodFilter base="/registros" period={period} extra={extra} />
      <p className="mb-3 text-[0.9rem] text-muted">{rows.length} registro(s) em {period.key === "custom" ? "período personalizado" : period.label.toLowerCase()}.</p>
      <History tz={tz} rows={rows.slice(0, 500)} />
      {rows.length > 500 && <Card className="mt-4 p-4 text-center text-[0.9rem] text-muted">Mostrando os 500 mais recentes. Use um período menor para ver os demais.</Card>}
    </>
  );
}
