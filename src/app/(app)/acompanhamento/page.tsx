import Link from "next/link";
import { Target } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePeriod } from "@/lib/period";
import { addDaysKey, dayKey, fmtDateOnly, fromLocal } from "@/lib/dates";
import { adherence } from "@/lib/medications";
import { CHART, GOAL_METRICS, goalMetric } from "@/lib/constants";
import { fmtNum, fmtLab, mean } from "@/lib/stats";
import { deleteGoal } from "@/actions/agenda";
import { Badge, Card, Disclaimer, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { DayBars, TrendChart, type Band } from "@/components/charts";
import { GoalForm } from "@/components/agenda-forms";
import { ActionButton } from "@/components/buttons";

export const metadata = { title: "Meu acompanhamento" };

const LIPIDS = [
  { match: /^colesterol total/i, key: "ct", label: "Colesterol total", color: CHART.green },
  { match: /^ldl/i, key: "ldl", label: "LDL", color: CHART.amber },
  { match: /^hdl/i, key: "hdl", label: "HDL", color: CHART.violet },
  { match: /^triglic/i, key: "tg", label: "Triglicerídeos", color: CHART.red },
];

export default async function TrackingPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz, "90d");
  const range = { gte: period.from, lt: period.to };
  const [bps, gls, bodies, labs, meds, logs, goals] = await Promise.all([
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: range }, orderBy: { measuredAt: "asc" } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: range }, orderBy: { measuredAt: "asc" } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: range, weightKg: { not: null } }, orderBy: { measuredAt: "asc" } }),
    db.labResult.findMany({ where: { userId: user.id }, orderBy: { performedAt: "asc" } }),
    db.medication.findMany({ where: { userId: user.id } }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: range } }),
    db.goal.findMany({ where: { userId: user.id } }),
  ]);
  const g = (k: string) => goals.find((x) => x.metric === k);
  const bpBands: Band[] = [g("sistolica"), g("diastolica")].flatMap((x) => (x?.targetMax ? [{ max: x.targetMax, label: `Meta ${goalMetric(x.metric)!.label.split(" (")[0].toLowerCase().replace("pressão ", "")}` }] : []));
  const gj = g("glicemia_jejum");
  const hba = labs.filter((l) => /glicada|hba1c/i.test(l.examName) && l.value != null);
  const hbaGoal = g("hba1c");
  const lipidData = new Map<number, Record<string, number>>();
  for (const l of labs) {
    const s = LIPIDS.find((x) => x.match.test(l.examName));
    if (!s || l.value == null) continue;
    const t = l.performedAt.getTime();
    lipidData.set(t, { ...(lipidData.get(t) ?? {}), [s.key]: l.value });
  }
  const lipidSeries = LIPIDS.filter((s) => [...lipidData.values()].some((v) => v[s.key] != null));
  const adh = adherence(meds, logs, period.fromKey, period.toKey, tz);

  // Frequência de registros por dia
  const counts = new Map<string, number>();
  for (const x of [...bps, ...gls, ...bodies]) counts.set(dayKey(x.measuredAt, tz), (counts.get(dayKey(x.measuredAt, tz)) ?? 0) + 1);
  const freq: { t: number; v: number }[] = [];
  for (let d = period.fromKey; d <= period.toKey; d = addDaysKey(d, 1)) freq.push({ t: fromLocal(d, "12:00", tz).getTime(), v: counts.get(d) ?? 0 });
  const activeDays = freq.filter((f) => f.v > 0).length;

  // Últimos resultados de cada exame
  const latest = new Map<string, (typeof labs)[0]>();
  for (const l of labs) latest.set(l.examName, l);

  return (
    <>
      <PageHeader title="Meu acompanhamento" subtitle="Sua saúde ao longo do tempo, em um só lugar." />
      <PeriodFilter base="/acompanhamento" period={period} />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Pressão média" value={bps.length ? `${fmtNum(mean(bps.map((b) => b.systolic)))}/${fmtNum(mean(bps.map((b) => b.diastolic)))}` : "—"} unit="mmHg" hint={`${bps.length} aferições`} />
        <Stat label="Glicemia média" value={fmtNum(mean(gls.map((x) => x.value)))} unit="mg/dL" hint={`${gls.length} medições`} />
        <Stat label="Medicamentos em dia" value={adh.rate != null ? `${Math.round(adh.rate * 100)}%` : "—"} hint={adh.expected ? `${adh.taken}/${adh.expected} doses` : "Sem doses programadas"} />
        <Stat label="Dias com registro" value={activeDays} hint={`de ${freq.length} dias`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {user.trackPressure && (
          <Card className="p-5">
            <h2 className="mb-3 font-bold">Pressão arterial</h2>
            <TrendChart tz={tz} data={bps.map((b) => ({ t: b.measuredAt.getTime(), s: b.systolic, d: b.diastolic }))} series={[{ key: "s", label: "Sistólica", color: CHART.green }, { key: "d", label: "Diastólica", color: CHART.amber }]} unit="mmHg" bands={bpBands} />
          </Card>
        )}
        {user.trackGlucose && (
          <Card className="p-5">
            <h2 className="mb-3 font-bold">Glicemia</h2>
            <TrendChart tz={tz} data={gls.filter((x) => x.context === "jejum" || x.context === "apos_refeicao").map((x) => ({ t: x.measuredAt.getTime(), [x.context]: x.value })) as never}
              series={[{ key: "jejum", label: "Em jejum", color: CHART.green }, { key: "apos_refeicao", label: "Após refeições", color: CHART.violet }].filter((s) => gls.some((x) => x.context === s.key))}
              unit="mg/dL" bands={gj ? [{ min: gj.targetMin, max: gj.targetMax, label: "Meta (jejum)" }] : []} />
          </Card>
        )}
        {user.trackWeight && (
          <Card className="p-5">
            <h2 className="mb-3 font-bold">Peso</h2>
            <TrendChart tz={tz} withTime={false} decimals={1} data={bodies.map((b) => ({ t: b.measuredAt.getTime(), w: b.weightKg }))} series={[{ key: "w", label: "Peso", color: CHART.amber }]} unit="kg" bands={g("peso") ? [{ min: g("peso")!.targetMin, max: g("peso")!.targetMax, label: "Meta" }] : []} />
          </Card>
        )}
        <Card className="p-5">
          <h2 className="mb-1 font-bold">Hemoglobina glicada (HbA1c)</h2>
          <p className="mb-3 text-[0.8rem] text-muted">Todo o histórico de exames</p>
          <TrendChart tz="UTC" withTime={false} decimals={1} data={hba.map((l) => ({ t: l.performedAt.getTime(), v: l.value }))} series={[{ key: "v", label: "HbA1c", color: CHART.green }]} unit="%" bands={hbaGoal?.targetMax ? [{ max: hbaGoal.targetMax, label: `Meta ${hbaGoal.source === "medico" ? "médica" : "pessoal"}` }] : []} emptyText="Adicione resultados de HbA1c em Meus exames." />
        </Card>
        <Card className="p-5">
          <h2 className="mb-1 font-bold">Colesterol e triglicerídeos</h2>
          <p className="mb-3 text-[0.8rem] text-muted">Todo o histórico de exames</p>
          <TrendChart tz="UTC" withTime={false} data={[...lipidData.entries()].sort(([a], [b]) => a - b).map(([t, v]) => ({ t, ...v })) as never} series={lipidSeries.map(({ key, label, color }) => ({ key, label, color }))} unit="mg/dL" emptyText="Adicione resultados de colesterol em Meus exames." />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Frequência dos registros</h2>
          <DayBars data={freq} tz={tz} label="Registros no dia" color={CHART.green} />
        </Card>
      </div>

      {latest.size > 0 && (
        <>
          <SectionTitle action={<Link href="/exames" className="text-[0.95rem] font-semibold text-forest-700">Meus exames</Link>}>Últimos resultados de exames</SectionTitle>
          <Card className="divide-y divide-line">
            {[...latest.values()].sort((a, b) => b.performedAt.getTime() - a.performedAt.getTime()).map((l) => (
              <Link key={l.id} href={`/exames/${encodeURIComponent(l.examName)}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-sand/40">
                <span className="font-semibold">{l.examName}</span>
                <span className="text-right"><strong>{l.value != null ? fmtLab(l.value) : l.valueText}</strong> <span className="text-muted">{l.unit}</span><span className="block text-[0.8rem] text-muted">{fmtDateOnly(l.performedAt)}</span></span>
              </Link>
            ))}
          </Card>
        </>
      )}

      <section id="metas" className="mt-8 scroll-mt-6">
        <SectionTitle>Minhas metas</SectionTitle>
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.1fr]">
          <Card className="p-5">
            <p className="mb-3 flex items-start gap-2 text-[0.9rem] text-ink-2"><Target className="mt-0.5 size-4 shrink-0 text-sage-500" aria-hidden />Metas são individualizadas e, idealmente, definidas com seu médico. Elas aparecem como faixa ou linha tracejada nos gráficos.</p>
            {goals.length === 0 ? <p className="text-muted">Nenhuma meta definida.</p> : (
              <ul className="divide-y divide-line">
                {goals.map((x) => {
                  const d = GOAL_METRICS.find((m) => m.key === x.metric);
                  return (
                    <li key={x.id} className="flex items-center gap-3 py-3">
                      <div className="flex-1">
                        <p className="font-semibold">{d?.label}</p>
                        <p className="text-[0.9rem] text-ink-2">
                          {x.targetMin != null && x.targetMax != null ? `Entre ${fmtNum(x.targetMin, 1)} e ${fmtNum(x.targetMax, 1)}` : x.targetMax != null ? `Até ${fmtNum(x.targetMax, 1)}` : `A partir de ${fmtNum(x.targetMin, 1)}`} {d?.unit}
                          {" "}<Badge tone={x.source === "medico" ? "sage" : "gray"}>{x.source === "medico" ? "Combinada com médico" : "Pessoal"}</Badge>
                        </p>
                        {x.notes && <p className="text-[0.85rem] text-muted">{x.notes}</p>}
                      </div>
                      <ActionButton action={deleteGoal.bind(null, x.id)} variant="ghost" confirm="Remover esta meta?">Remover</ActionButton>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Card className="p-5"><h3 className="mb-4 font-bold">Definir ou atualizar meta</h3><GoalForm existing={goals} /></Card>
        </div>
      </section>
      <Disclaimer className="mt-8" />
    </>
  );
}
