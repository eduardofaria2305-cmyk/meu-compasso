import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fromLocal, fmtRelativeDay, fmtTime } from "@/lib/dates";
import { adherence } from "@/lib/medications";
import { resolvePeriod } from "@/lib/period";
import { Card, PageHeader, SectionTitle, Stat } from "@/components/ui";
import { PeriodFilter } from "@/components/period-filter";
import { DayBars } from "@/components/charts";

export const metadata = { title: "Histórico de adesão" };

export default async function AdherencePage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const period = resolvePeriod(sp, tz);
  const [meds, logs] = await Promise.all([
    db.medication.findMany({ where: { userId: user.id } }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: period.from, lt: period.to } }, include: { medication: true }, orderBy: { scheduledFor: "desc" } }),
  ]);
  const adh = adherence(meds, logs, period.fromKey, period.toKey, tz);
  const bars = adh.perDay.filter((d) => d.expected > 0).map((d) => ({ t: fromLocal(d.day, "12:00", tz).getTime(), v: Math.round((d.taken / d.expected) * 100) }));
  return (
    <>
      <PageHeader title="Histórico de adesão" subtitle="Doses marcadas como tomadas em relação às doses programadas." back="/medicamentos" />
      <PeriodFilter base="/medicamentos/historico" period={period} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Em dia" value={adh.rate != null ? `${Math.round(adh.rate * 100)}%` : "—"} />
        <Stat label="Programadas" value={adh.expected} />
        <Stat label="Tomadas" value={adh.taken} />
        <Stat label="Esquecidas" value={adh.missed} hint={`${adh.expected - adh.taken - adh.missed} sem marcação`} />
      </div>
      <Card className="p-5">
        <h2 className="mb-3 font-bold">Doses tomadas por dia (%)</h2>
        {bars.length ? <DayBars data={bars} tz={tz} unit="%" max={100} label="Doses tomadas" /> : <p className="text-muted">Sem doses programadas no período.</p>}
      </Card>
      {adh.perMed.length > 0 && (
        <>
          <SectionTitle>Por medicamento</SectionTitle>
          <Card className="divide-y divide-line">
            {adh.perMed.map((m) => {
              const pct = m.expected ? Math.round((m.taken / m.expected) * 100) : 0;
              return (
                <div key={m.id} className="px-5 py-4">
                  <div className="mb-2 flex justify-between font-semibold"><span>{m.name}</span><span className="tabular-nums">{pct}%</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={m.name}>
                    <div className="h-full rounded-full bg-forest-600" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1.5 text-[0.85rem] text-muted">{m.taken} de {m.expected} doses</p>
                </div>
              );
            })}
          </Card>
        </>
      )}
      <SectionTitle>Registros</SectionTitle>
      <Card className="divide-y divide-line">
        {logs.length === 0 && <p className="px-5 py-6 text-center text-muted">Nenhuma dose marcada no período.</p>}
        {logs.slice(0, 200).map((l) => (
          <div key={l.id} className="flex items-center gap-3 px-5 py-3">
            <span className="w-28 shrink-0 text-[0.9rem] text-muted">{fmtRelativeDay(l.scheduledFor, tz)} {fmtTime(l.scheduledFor, tz)}</span>
            <span className="flex-1 font-semibold">{l.medication.name} <span className="font-normal text-muted">{l.medication.dosage}</span></span>
            <span className={l.status === "tomado" ? "text-forest-700" : "text-amber-ink"}>{l.status === "tomado" ? "Tomado" : "Esquecido"}</span>
          </div>
        ))}
      </Card>
    </>
  );
}
