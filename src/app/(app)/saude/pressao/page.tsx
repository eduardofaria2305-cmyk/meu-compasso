import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolvePeriod } from "@/lib/period";
import { CHART } from "@/lib/constants";
import { fmtNum, mean } from "@/lib/stats";
import { pressureNotice } from "@/lib/safety";
import { Card, Disclaimer, LinkButton, PageHeader, SectionTitle, Stat, Badge, cx } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { TrendChart, type Band } from "@/components/charts";
import { History } from "@/components/history";

export const metadata = { title: "Pressão arterial" };

export default async function PressurePage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz);
  const view = sp.ver === "separado" ? "separado" : "junto";
  const [rows, goals] = await Promise.all([
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: { gte: period.from, lt: period.to } }, orderBy: { measuredAt: "desc" } }),
    db.goal.findMany({ where: { userId: user.id, metric: { in: ["sistolica", "diastolica"] } } }),
  ]);
  const asc = [...rows].reverse();
  const data = asc.map((r) => ({ t: r.measuredAt.getTime(), sys: r.systolic, dia: r.diastolic }));
  const hr = asc.filter((r) => r.heartRate != null).map((r) => ({ t: r.measuredAt.getTime(), hr: r.heartRate }));
  const gSys = goals.find((g) => g.metric === "sistolica");
  const gDia = goals.find((g) => g.metric === "diastolica");
  const sysBand: Band[] = gSys?.targetMax ? [{ max: gSys.targetMax, label: `Meta ${gSys.source === "medico" ? "médica" : "pessoal"}: até ${gSys.targetMax}` }] : [];
  const diaBand: Band[] = gDia?.targetMax ? [{ max: gDia.targetMax, label: `Meta: até ${gDia.targetMax}` }] : [];
  const sys = rows.map((r) => r.systolic);
  const dia = rows.map((r) => r.diastolic);
  const hrs = rows.flatMap((r) => (r.heartRate ? [r.heartRate] : []));
  const extra = { ...(sp.p ? { p: sp.p } : {}), ...(sp.de ? { de: sp.de, ate: sp.ate ?? "" } : {}) };
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ ...extra, ...o }).toString();

  return (
    <>
      <PageHeader title="Pressão arterial" back="/saude" action={<LinkButton href="/saude/pressao/novo" size="md"><Plus className="size-5" aria-hidden /> Registrar</LinkButton>} />
      <PeriodFilter base="/saude/pressao" period={period} extra={view === "separado" ? { ver: "separado" } : {}} />

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Média" value={sys.length ? `${fmtNum(mean(sys))}/${fmtNum(mean(dia))}` : "—"} unit="mmHg" />
        <Stat label="Maior máxima" value={sys.length ? Math.max(...sys) : "—"} unit="mmHg" />
        <Stat label="Menor máxima" value={sys.length ? Math.min(...sys) : "—"} unit="mmHg" />
        <Stat label="Batimentos (média)" value={fmtNum(mean(hrs))} unit="bpm" hint={`${rows.length} aferições`} />
      </div>

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Evolução</h2>
          <div className="flex rounded-xl bg-sand p-1 text-[0.85rem] font-semibold">
            <Link href={qs({})} scroll={false} className={cx("rounded-lg px-3 py-1.5", view === "junto" ? "bg-surface shadow-sm" : "text-muted")}>Juntas</Link>
            <Link href={qs({ ver: "separado" })} scroll={false} className={cx("rounded-lg px-3 py-1.5", view === "separado" ? "bg-surface shadow-sm" : "text-muted")}>Separadas</Link>
          </div>
        </div>
        {view === "junto" ? (
          <TrendChart tz={tz} data={data} unit="mmHg" bands={[...sysBand, ...diaBand]} series={[{ key: "sys", label: "Máxima (sistólica)", color: CHART.green }, { key: "dia", label: "Mínima (diastólica)", color: CHART.amber }]} height={280} />
        ) : (
          <div className="space-y-6">
            <div><h3 className="mb-2 text-[0.95rem] font-semibold text-ink-2">Pressão sistólica (máxima)</h3><TrendChart tz={tz} data={data} unit="mmHg" bands={sysBand} series={[{ key: "sys", label: "Sistólica", color: CHART.green }]} /></div>
            <div><h3 className="mb-2 text-[0.95rem] font-semibold text-ink-2">Pressão diastólica (mínima)</h3><TrendChart tz={tz} data={data} unit="mmHg" bands={diaBand} series={[{ key: "dia", label: "Diastólica", color: CHART.amber }]} /></div>
          </div>
        )}
        {!gSys && rows.length > 0 && <p className="mt-3 text-[0.85rem] text-muted">Quer ver sua meta no gráfico? <Link href="/acompanhamento#metas" className="font-semibold text-forest-700 underline">Defina uma meta combinada com seu médico</Link>.</p>}
      </Card>

      {hr.length > 1 && (
        <Card className="mt-4 p-5">
          <h2 className="mb-3 font-bold">Frequência cardíaca</h2>
          <TrendChart tz={tz} data={hr} unit="bpm" series={[{ key: "hr", label: "Batimentos", color: CHART.red }]} height={180} />
        </Card>
      )}

      <SectionTitle>Histórico</SectionTitle>
      <History tz={tz} rows={rows.map((r) => ({
        id: r.id, at: r.measuredAt, href: `/saude/pressao/${r.id}`, demo: r.isDemo,
        main: <>{r.systolic}/{r.diastolic} <span className="font-normal text-muted">mmHg</span></>,
        sub: [r.heartRate && `${r.heartRate} bpm`, r.notes].filter(Boolean).join(" · ") || undefined,
        flag: pressureNotice(r.systolic, r.diastolic, r.heartRate) ? <Badge tone="amber">Atenção</Badge> : undefined,
      }))} />
      <Disclaimer className="mt-8" />
    </>
  );
}
