import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePeriod } from "@/lib/period";
import { CHART } from "@/lib/constants";
import { bmi, fmtNum } from "@/lib/stats";
import { Card, Disclaimer, LinkButton, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { TrendChart, type Band } from "@/components/charts";
import { History } from "@/components/history";

export const metadata = { title: "Peso e medidas" };

export default async function WeightPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz, "90d");
  const [rows, goals] = await Promise.all([
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: { gte: period.from, lt: period.to } }, orderBy: { measuredAt: "desc" } }),
    db.goal.findMany({ where: { userId: user.id, metric: { in: ["peso", "circunferencia"] } } }),
  ]);
  const asc = [...rows].reverse();
  const w = asc.filter((r) => r.weightKg != null);
  const waist = asc.filter((r) => r.waistCm != null);
  const last = w[w.length - 1];
  const first = w[0];
  const lastBmi = last ? bmi(last.weightKg, last.heightCm ?? user.heightCm) : null;
  const gW = goals.find((g) => g.metric === "peso");
  const gC = goals.find((g) => g.metric === "circunferencia");
  const wBands: Band[] = gW ? [{ min: gW.targetMin, max: gW.targetMax, label: "Sua meta" }] : [];

  return (
    <>
      <PageHeader title="Peso e medidas" back="/saude" action={<LinkButton href="/saude/peso/novo"><Plus className="size-5" aria-hidden /> Registrar</LinkButton>} />
      <PeriodFilter base="/saude/peso" period={period} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Peso atual" value={last ? fmtNum(last.weightKg, 1) : "—"} unit="kg" />
        <Stat label="Variação no período" value={last && first && w.length > 1 ? `${last.weightKg! - first.weightKg! > 0 ? "+" : ""}${fmtNum(last.weightKg! - first.weightKg!, 1)}` : "—"} unit="kg" />
        <Stat label="IMC" value={fmtNum(lastBmi, 1)} unit="kg/m²" hint="Indicador de triagem" />
        <Stat label="Cintura" value={waist.length ? fmtNum(waist[waist.length - 1].waistCm, 0) : "—"} unit="cm" />
      </div>
      <Card className="p-5">
        <h2 className="mb-3 font-bold">Evolução do peso</h2>
        <TrendChart tz={tz} withTime={false} decimals={1} data={w.map((r) => ({ t: r.measuredAt.getTime(), w: r.weightKg }))} series={[{ key: "w", label: "Peso", color: CHART.amber }]} unit="kg" bands={wBands} />
      </Card>
      {waist.length > 0 && (
        <Card className="mt-4 p-5">
          <h2 className="mb-3 font-bold">Circunferência abdominal</h2>
          <TrendChart tz={tz} withTime={false} data={waist.map((r) => ({ t: r.measuredAt.getTime(), c: r.waistCm }))} series={[{ key: "c", label: "Cintura", color: CHART.green }]} unit="cm" bands={gC?.targetMax ? [{ max: gC.targetMax, label: "Sua meta" }] : []} height={200} />
        </Card>
      )}
      <p className="mt-3 rounded-2xl bg-sand px-4 py-3 text-[0.85rem] text-ink-2">
        O IMC é usado como indicador de triagem e não considera fatores como massa muscular, idade ou composição corporal. A interpretação deve ser feita com seu profissional de saúde.
      </p>
      <SectionTitle>Histórico</SectionTitle>
      <History tz={tz} rows={rows.map((r) => {
        const b = bmi(r.weightKg, r.heightCm ?? user.heightCm);
        return {
          id: r.id, at: r.measuredAt, href: `/saude/peso/${r.id}`, demo: r.isDemo,
          main: r.weightKg ? <>{fmtNum(r.weightKg, 1)} <span className="font-normal text-muted">kg</span></> : <>Cintura {fmtNum(r.waistCm)} cm</>,
          sub: [b && `IMC ${fmtNum(b, 1)}`, r.weightKg && r.waistCm && `cintura ${fmtNum(r.waistCm)} cm`, r.notes].filter(Boolean).join(" · ") || undefined,
        };
      })} />
      <Disclaimer className="mt-8" />
    </>
  );
}
