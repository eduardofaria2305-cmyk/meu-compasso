import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePeriod } from "@/lib/period";
import { CHART, GLUCOSE_CONTEXTS, glucoseContextLabel } from "@/lib/constants";
import { addDaysKey, dayKey, fmtDateShort, fromLocal, weekday } from "@/lib/dates";
import { fmtNum, mean, stdev } from "@/lib/stats";
import { glucoseNotice } from "@/lib/safety";
import { Badge, Card, Disclaimer, LinkButton, PageHeader, SectionTitle, Stat, cx } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { HBarChart, TrendChart, type Band, type Series } from "@/components/charts";
import { History } from "@/components/history";

export const metadata = { title: "Glicemia" };

const SERIES_COLORS: Record<string, string> = { jejum: CHART.green, antes_refeicao: CHART.amber, apos_refeicao: CHART.violet, ao_deitar: CHART.red, outro: "#737a73" };

export default async function GlucosePage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz);
  const ctx = GLUCOSE_CONTEXTS.some((c) => c.key === sp.m) ? sp.m : null;
  const [all, goals] = await Promise.all([
    db.glucose.findMany({ where: { userId: user.id, measuredAt: { gte: period.from, lt: period.to } }, orderBy: { measuredAt: "desc" } }),
    db.goal.findMany({ where: { userId: user.id, metric: { in: ["glicemia_jejum", "glicemia_pos"] } } }),
  ]);
  const rows = ctx ? all.filter((r) => r.context === ctx) : all;
  const present = GLUCOSE_CONTEXTS.filter((c) => all.some((r) => r.context === c.key));
  const shown = ctx ? present.filter((c) => c.key === ctx) : present;
  const series: Series[] = shown.map((c) => ({ key: c.key, label: c.label, color: SERIES_COLORS[c.key] }));
  const data = [...rows].reverse().map((r) => ({ t: r.measuredAt.getTime(), [r.context]: r.value })) as { t: number }[];

  const gJ = goals.find((g) => g.metric === "glicemia_jejum");
  const gP = goals.find((g) => g.metric === "glicemia_pos");
  const bands: Band[] = [];
  if (gJ && (ctx === "jejum" || (!ctx && present.length === 1 && present[0].key === "jejum"))) bands.push({ min: gJ.targetMin, max: gJ.targetMax, label: "Sua meta (jejum)" });
  if (gP && ctx === "apos_refeicao") bands.push({ min: gP.targetMin, max: gP.targetMax, label: "Sua meta (após refeição)" });

  const vals = rows.map((r) => r.value);
  const avg = mean(vals);
  const sd = stdev(vals);
  const byCtx = present.map((c) => {
    const v = all.filter((r) => r.context === c.key).map((r) => r.value);
    return { key: c.key, label: c.short, value: Math.round(mean(v)!), n: v.length };
  });

  // Médias semanais (ou mensais em períodos longos)
  const monthly = (period.to.getTime() - period.from.getTime()) / 864e5 > 120;
  const buckets = new Map<string, number[]>();
  for (const r of rows) {
    const d = dayKey(r.measuredAt, tz);
    const k = monthly ? d.slice(0, 7) : addDaysKey(d, -((weekday(r.measuredAt, tz) + 6) % 7));
    buckets.set(k, [...(buckets.get(k) ?? []), r.value]);
  }
  const bucketRows = [...buckets.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([k, v]) => ({
    label: monthly ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${k}-15T12:00:00Z`)) : `Semana de ${fmtDateShort(fromLocal(k, "12:00", tz), tz)}`,
    avg: mean(v)!, min: Math.min(...v), max: Math.max(...v), n: v.length,
  }));

  // Padrões descritivos (sem interpretação clínica)
  const insights: string[] = [];
  const f = byCtx.find((b) => b.key === "jejum");
  const p = byCtx.find((b) => b.key === "apos_refeicao");
  if (f && p && f.n >= 3 && p.n >= 3) insights.push(`Suas medições depois das refeições tiveram média ${fmtNum(Math.abs(p.value - f.value))} mg/dL ${p.value >= f.value ? "acima" : "abaixo"} das medições em jejum.`);
  if (byCtx.length >= 2) {
    const top = [...byCtx].sort((a, b) => b.value - a.value)[0];
    insights.push(`O momento com a maior média no período foi “${glucoseContextLabel(top.key).toLowerCase()}” (${top.value} mg/dL).`);
  }
  if (avg && sd && vals.length >= 5) insights.push(`A variação entre suas medições (coeficiente de variação) foi de ${fmtNum((sd / avg) * 100)}%.`);
  if (gJ && f) {
    const fv = all.filter((r) => r.context === "jejum").map((r) => r.value);
    const inR = fv.filter((v) => (gJ.targetMin == null || v >= gJ.targetMin) && (gJ.targetMax == null || v <= gJ.targetMax)).length;
    insights.push(`${inR} de ${fv.length} medições em jejum (${fmtNum((inR / fv.length) * 100)}%) ficaram dentro da meta que você cadastrou.`);
  }
  const low = vals.filter((v) => v < 70).length;
  if (low) insights.push(`${low} medição(ões) abaixo de 70 mg/dL no período — vale levar ao seu médico.`);

  const extra = { ...(sp.p ? { p: sp.p } : {}), ...(sp.de ? { de: sp.de, ate: sp.ate ?? "" } : {}) };
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ ...extra, ...o }).toString();

  return (
    <>
      <PageHeader title="Glicemia" back="/saude" action={<LinkButton href="/saude/glicemia/novo"><Plus className="size-5" aria-hidden /> Registrar</LinkButton>} />
      <PeriodFilter base="/saude/glicemia" period={period} extra={ctx ? { m: ctx } : {}} />

      <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1">
        {[{ key: "", short: "Todos os momentos" }, ...present].map((c) => (
          <Link key={c.key} href={qs(c.key ? { m: c.key } : {})} scroll={false} className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-[0.85rem] font-semibold", (ctx ?? "") === c.key ? "bg-sage-200 text-forest-900" : "bg-sand text-ink-2")}>
            {c.short}
          </Link>
        ))}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Média" value={fmtNum(avg)} unit="mg/dL" hint={ctx ? glucoseContextLabel(ctx) : "Todos os momentos"} />
        <Stat label="Menor" value={vals.length ? Math.min(...vals) : "—"} unit="mg/dL" />
        <Stat label="Maior" value={vals.length ? Math.max(...vals) : "—"} unit="mg/dL" />
        <Stat label="Medições" value={vals.length} hint={`em ${period.label.toLowerCase()}`} />
      </div>

      <Card className="p-5">
        <h2 className="mb-3 font-bold">Evolução</h2>
        <TrendChart tz={tz} data={data as never} series={series} unit="mg/dL" bands={bands} height={280} />
      </Card>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 font-bold">Comparação entre momentos</h2>
          <p className="mb-4 text-[0.85rem] text-muted">Média de cada momento no período.</p>
          <HBarChart data={byCtx} unit="mg/dL" color={CHART.violet} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold">O que seus registros mostram</h2>
          {insights.length ? (
            <ul className="space-y-2.5 text-[0.95rem] leading-relaxed text-ink-2">
              {insights.map((t, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-sage-400" />{t}</li>)}
            </ul>
          ) : (
            <p className="text-[0.95rem] text-muted">Continue registrando: com mais medições, mostramos aqui padrões das suas medições.</p>
          )}
          <p className="mt-4 text-[0.8rem] text-muted">Observações descritivas dos seus próprios dados — não são diagnóstico.</p>
        </Card>
      </div>

      {bucketRows.length > 0 && (
        <>
          <SectionTitle>{monthly ? "Médias mensais" : "Médias semanais"}</SectionTitle>
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="text-[0.8rem] uppercase tracking-wide text-muted">
                <tr className="border-b border-line"><th className="px-5 py-3 font-semibold">Período</th><th className="px-3 py-3 text-right font-semibold">Média</th><th className="px-3 py-3 text-right font-semibold">Menor</th><th className="px-3 py-3 text-right font-semibold">Maior</th><th className="px-5 py-3 text-right font-semibold">Nº</th></tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {bucketRows.map((b) => (
                  <tr key={b.label}><td className="px-5 py-3 capitalize">{b.label}</td><td className="px-3 py-3 text-right font-semibold">{fmtNum(b.avg)}</td><td className="px-3 py-3 text-right">{b.min}</td><td className="px-3 py-3 text-right">{b.max}</td><td className="px-5 py-3 text-right text-muted">{b.n}</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}

      <SectionTitle>Histórico</SectionTitle>
      <History tz={tz} rows={rows.map((r) => ({
        id: r.id, at: r.measuredAt, href: `/saude/glicemia/${r.id}`, demo: r.isDemo,
        main: <>{r.value} <span className="font-normal text-muted">mg/dL</span></>,
        sub: [glucoseContextLabel(r.context), r.notes].filter(Boolean).join(" · "),
        flag: glucoseNotice(r.value) ? <Badge tone="amber">Atenção</Badge> : undefined,
      }))} />
      <Disclaimer className="mt-8" />
    </>
  );
}
