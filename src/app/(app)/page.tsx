import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, Droplet, FlaskConical, HeartPulse, Pill, Scale, Sparkles, Activity } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getToday } from "@/lib/routine";
import { nextDose, adherence } from "@/lib/medications";
import { addDaysKey, fmtDateTime, fmtLongToday, fmtRelativeDay, fmtTime } from "@/lib/dates";
import { glucoseContextLabel, CHART } from "@/lib/constants";
import { bmi, fmtNum, mean } from "@/lib/stats";
import { Card, Disclaimer, DemoBadge, LinkButton, SectionTitle, cx } from "@/components/ui";
import { Sparkline } from "@/components/charts";
import { DoseRow, RoutineRow } from "@/components/today";
import { InstallCard } from "@/components/pwa";
import { ActionButton } from "@/components/buttons";
import { loadDemo } from "@/actions/profile";
import { getCompass } from "@/lib/compass";
import { CompassCard } from "@/components/compass";

export const metadata = { title: "Início" };

const MESSAGES = [
  "Cada registro é um passo no seu ritmo.",
  "Cuidar de si também é constância.",
  "Pequenos hábitos, grandes caminhos.",
  "Seu acompanhamento, sem pressa e sem culpa.",
  "Hoje é um bom dia para cuidar de você.",
  "Conhecer seus números é uma forma de autocuidado.",
  "Um dia de cada vez, no seu compasso.",
];

export default async function HomePage() {
  const user = await requireUser();
  const tz = user.timezone;
  const since30 = new Date(Date.now() - 30 * 864e5);
  const since60 = new Date(Date.now() - 60 * 864e5);

  const [today, bps, gls, bodies, nextAppt, counts, compass] = await Promise.all([
    getToday(user),
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: { gte: since60 } }, orderBy: { measuredAt: "desc" } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: { gte: since60 } }, orderBy: { measuredAt: "desc" } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, weightKg: { not: null } }, orderBy: { measuredAt: "desc" }, take: 12 }),
    db.appointment.findFirst({ where: { userId: user.id, status: "agendado", scheduledAt: { gte: new Date() } }, orderBy: { scheduledAt: "asc" } }),
    Promise.all([db.bloodPressure.count({ where: { userId: user.id } }), db.glucose.count({ where: { userId: user.id } }), db.medication.count({ where: { userId: user.id } })]),
    getCompass(user),
  ]);
  const lastBp = bps[0] ?? (await db.bloodPressure.findFirst({ where: { userId: user.id }, orderBy: { measuredAt: "desc" } }));
  const lastGl = gls[0] ?? (await db.glucose.findFirst({ where: { userId: user.id }, orderBy: { measuredAt: "desc" } }));
  const lastHr = bps.find((b) => b.heartRate != null) ?? (await db.bloodPressure.findFirst({ where: { userId: user.id, heartRate: { not: null } }, orderBy: { measuredAt: "desc" } }));
  const lastBody = bodies[0];
  const nd = nextDose(today.meds, today.logs, tz);
  const empty = counts.every((c) => c === 0);

  // Evolução: últimos 30 dias vs. 30 dias anteriores (apenas descritivo).
  const cur = <T extends { measuredAt: Date }>(xs: T[]) => xs.filter((x) => x.measuredAt >= since30);
  const prev = <T extends { measuredAt: Date }>(xs: T[]) => xs.filter((x) => x.measuredAt < since30);
  const sysNow = mean(cur(bps).map((b) => b.systolic));
  const sysPrev = mean(prev(bps).map((b) => b.systolic));
  const diaNow = mean(cur(bps).map((b) => b.diastolic));
  const fastNow = mean(cur(gls).filter((g) => g.context === "jejum").map((g) => g.value));
  const fastPrev = mean(prev(gls).filter((g) => g.context === "jejum").map((g) => g.value));
  const weightDelta = bodies.length > 1 ? bodies[0].weightKg! - bodies[bodies.length - 1].weightKg! : null;
  const adh = adherence(today.meds, await db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: since30 } } }), addDaysKey(today.today, -29), today.today, tz);

  const firstName = user.name.split(" ")[0];
  const msg = MESSAGES[Number(today.today.slice(8)) % MESSAGES.length];
  const pendingRoutine = today.doses.length + today.routine.length + today.appts.length;

  return (
    <>
      {/* Cabeçalho */}
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.95rem] font-medium text-muted">{fmtLongToday(tz)}</p>
          <h1 className="mt-1 font-display text-[2.1rem] leading-tight tracking-tight md:text-5xl">Olá, {firstName}!</h1>
          <p className="mt-1.5 text-ink-2">{msg}</p>
        </div>
        <Link href="/perfil" className="grid size-12 shrink-0 place-items-center rounded-full bg-sage-200 font-display text-xl text-forest-800" aria-label="Meu perfil">
          {firstName.charAt(0).toUpperCase()}
        </Link>
      </header>

      <InstallCard />

      {empty && (
        <Card className="mb-6 overflow-hidden bg-deep p-6 text-deep-ink">
          <p className="font-display text-2xl">Bem-vindo(a) ao seu espaço de cuidado</p>
          <p className="mt-2 max-w-xl text-deep-soft">
            Comece pelo que faz sentido para você — por exemplo, registrando sua pressão. Se preferir conhecer o app antes, carregue dados de exemplo (identificados como “Exemplo” e removíveis a qualquer momento no Perfil).
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <LinkButton href="/saude/pressao/novo" variant="secondary">Registrar minha pressão</LinkButton>
            <ActionButton action={loadDemo} variant="outline" size="md" className="border-transparent bg-white/10 text-white hover:bg-white/20">
              <Sparkles className="size-4" aria-hidden /> Ver com dados de exemplo
            </ActionButton>
          </div>
        </Card>
      )}

      {!empty && <CompassCard data={compass} />}

      {/* Atalhos rápidos */}
      <nav aria-label="Atalhos rápidos" className="mb-8 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {[
          { href: "/saude/pressao/novo", label: "Registrar pressão", icon: HeartPulse, show: user.trackPressure },
          { href: "/saude/glicemia/novo", label: "Registrar glicemia", icon: Droplet, show: user.trackGlucose },
          { href: "/saude/peso/novo", label: "Registrar peso", icon: Scale, show: user.trackWeight },
          { href: "/exames/novo", label: "Adicionar exame", icon: FlaskConical, show: true },
          { href: "/medicamentos/novo", label: "Registrar medicamento", icon: Pill, show: true },
          { href: "/registros", label: "Ver histórico", icon: ClipboardList, show: true },
        ]
          .filter((a) => a.show)
          .map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="card flex flex-col items-center gap-2 px-2 py-4 text-center text-[0.85rem] font-semibold leading-tight text-ink transition hover:border-sage-300 active:scale-[0.97]">
              <span className="grid size-11 place-items-center rounded-2xl bg-sage-100 text-forest-700">
                <Icon className="size-6" aria-hidden />
              </span>
              {label}
            </Link>
          ))}
      </nav>

      {empty && <CompassCard data={compass} />}

      {/* Resumo de saúde */}
      <SectionTitle>Seus últimos registros</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {user.trackPressure && (
          <SummaryCard href="/saude/pressao" icon={<HeartPulse className="size-5" />} title="Pressão arterial" demo={lastBp?.isDemo}
            value={lastBp ? `${lastBp.systolic}/${lastBp.diastolic}` : null} unit="mmHg"
            when={lastBp ? `${fmtRelativeDay(lastBp.measuredAt, tz)}, ${fmtTime(lastBp.measuredAt, tz)}` : null}
            spark={bps.slice(0, 20).reverse().map((b) => b.systolic)} empty="Registrar pressão" emptyHref="/saude/pressao/novo" />
        )}
        {user.trackGlucose && (
          <SummaryCard href="/saude/glicemia" icon={<Droplet className="size-5" />} title="Glicemia" demo={lastGl?.isDemo}
            value={lastGl ? String(lastGl.value) : null} unit="mg/dL"
            when={lastGl ? `${glucoseContextLabel(lastGl.context)} · ${fmtRelativeDay(lastGl.measuredAt, tz)}, ${fmtTime(lastGl.measuredAt, tz)}` : null}
            spark={gls.slice(0, 20).reverse().map((g) => g.value)} color={CHART.violet} empty="Registrar glicemia" emptyHref="/saude/glicemia/novo" />
        )}
        {user.trackWeight && (
          <SummaryCard href="/saude/peso" icon={<Scale className="size-5" />} title="Peso" demo={lastBody?.isDemo}
            value={lastBody?.weightKg ? fmtNum(lastBody.weightKg, 1) : null} unit="kg"
            when={lastBody ? `${fmtRelativeDay(lastBody.measuredAt, tz)}${bmi(lastBody.weightKg, lastBody.heightCm ?? user.heightCm) ? ` · IMC ${fmtNum(bmi(lastBody.weightKg, lastBody.heightCm ?? user.heightCm), 1)}` : ""}` : null}
            spark={bodies.slice().reverse().map((b) => b.weightKg!)} color={CHART.amber} empty="Registrar peso" emptyHref="/saude/peso/novo" />
        )}
        {user.trackPressure && (
          <SummaryCard href="/saude/pressao" icon={<Activity className="size-5" />} title="Frequência cardíaca" demo={lastHr?.isDemo}
            value={lastHr?.heartRate ? String(lastHr.heartRate) : null} unit="bpm"
            when={lastHr ? `${fmtRelativeDay(lastHr.measuredAt, tz)}, ${fmtTime(lastHr.measuredAt, tz)}` : null} empty="Registre junto com a pressão" emptyHref="/saude/pressao/novo" />
        )}
        <SummaryCard href="/medicamentos" icon={<Pill className="size-5" />} title="Próximo medicamento" demo={nd?.med.isDemo}
          value={nd ? nd.med.name : null} small unit={nd?.med.dosage ?? ""}
          when={nd ? `${fmtRelativeDay(nd.scheduledFor, tz)} às ${nd.time}` : null} empty="Cadastrar medicamento" emptyHref="/medicamentos/novo" />
        <SummaryCard href={nextAppt ? `/agenda/${nextAppt.id}` : "/agenda"} icon={<CalendarDays className="size-5" />} title="Próximo compromisso" demo={nextAppt?.isDemo}
          value={nextAppt ? nextAppt.title : null} small
          when={nextAppt ? fmtDateTime(nextAppt.scheduledAt, tz) : null} empty="Agendar consulta ou exame" emptyHref="/agenda/novo" />
      </div>

      {/* Minha rotina de hoje */}
      <SectionTitle action={<Link href="/rotina" className="text-[0.95rem] font-semibold text-forest-700">Lembretes</Link>}>Minha rotina de hoje</SectionTitle>
      <Card className="px-5 py-2">
        {pendingRoutine === 0 ? (
          <div className="py-6 text-center">
            <p className="font-semibold">Nada programado para hoje.</p>
            <p className="mt-1 text-[0.95rem] text-muted">Cadastre medicamentos ou crie lembretes de medição para montar sua rotina.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <LinkButton href="/medicamentos/novo" variant="secondary" size="sm">Adicionar medicamento</LinkButton>
              <LinkButton href="/rotina" variant="outline" size="sm">Criar lembrete</LinkButton>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {today.appts.map((a) => (
              <li key={a.id}>
                <Link href={`/agenda/${a.id}`} className="flex items-center gap-3 py-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-amber-soft text-amber-ink"><CalendarDays className="size-5" aria-hidden /></span>
                  <div className="flex-1">
                    <p className="font-semibold">{a.title}<DemoBadge show={a.isDemo} /></p>
                    <p className="text-[0.9rem] text-muted">{fmtTime(a.scheduledAt, tz)}{a.location ? ` · ${a.location}` : ""}</p>
                  </div>
                  <ChevronRight className="size-5 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
            {[...today.doses.map((d) => ({ t: d.time, el: <DoseRow key={`${d.med.id}${d.time}`} medId={d.med.id} name={d.med.name} detail={d.med.dosage ?? undefined} time={d.time} scheduledFor={d.scheduledFor.toISOString()} status={d.status} /> })),
              ...today.routine.map((r) => ({ t: r.time, el: <RoutineRow key={`${r.taskId}${r.time}`} taskId={r.taskId} kind={r.kind} label={r.label} time={r.time} day={today.today} done={r.done} auto={r.auto} /> }))]
              .sort((a, b) => a.t.localeCompare(b.t))
              .map((x) => x.el)}
          </ul>
        )}
      </Card>

      {/* Resumo da evolução */}
      <SectionTitle action={<Link href="/acompanhamento" className="text-[0.95rem] font-semibold text-forest-700">Ver tudo</Link>}>Últimos 30 dias</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {user.trackPressure && <Trend label="Pressão média" value={sysNow != null && diaNow != null ? `${fmtNum(sysNow)}/${fmtNum(diaNow)}` : "—"} unit="mmHg" delta={sysNow != null && sysPrev != null ? sysNow - sysPrev : null} deltaLabel="sistólica vs. 30 dias antes" />}
        {user.trackGlucose && <Trend label="Glicemia em jejum" value={fmtNum(fastNow)} unit="mg/dL" delta={fastNow != null && fastPrev != null ? fastNow - fastPrev : null} deltaLabel="vs. 30 dias antes" />}
        {user.trackWeight && <Trend label="Peso" value={lastBody?.weightKg ? fmtNum(lastBody.weightKg, 1) : "—"} unit="kg" delta={weightDelta} deltaLabel={`em ${bodies.length} registros`} decimals={1} />}
        <Trend label="Medicamentos em dia" value={adh.rate != null ? `${Math.round(adh.rate * 100)}%` : "—"} deltaLabel={adh.expected ? `${adh.taken} de ${adh.expected} doses marcadas` : "Sem doses programadas"} />
      </div>
      <p className="mt-2 text-[0.8rem] text-muted">Variações apenas descritivas. Converse com seu médico sobre o que elas significam para você.</p>

      <Disclaimer className="mt-8" />
    </>
  );
}

function SummaryCard({ href, icon, title, value, unit, when, spark, color = CHART.green, empty, emptyHref, demo, small }: {
  href: string; icon: React.ReactNode; title: string; value: string | null; unit?: string; when: string | null; spark?: number[]; color?: string; empty: string; emptyHref: string; demo?: boolean; small?: boolean;
}) {
  if (!value)
    return (
      <Link href={emptyHref} className="card flex flex-col justify-between gap-3 border-dashed p-4 transition hover:border-sage-300">
        <span className="flex items-center gap-2 text-[0.85rem] font-semibold text-muted">{icon} {title}</span>
        <span className="font-semibold text-forest-700">+ {empty}</span>
      </Link>
    );
  return (
    <Link href={href} className="card flex flex-col p-4 transition hover:border-sage-300">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.85rem] font-semibold text-muted">
        <span className="text-sage-500">{icon}</span> {title}
        <DemoBadge show={demo} />
      </span>
      <span className={cx("mt-2 font-display tracking-tight", small ? "line-clamp-2 text-xl leading-snug" : "text-[2rem] leading-none")}>
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-medium text-muted">{unit}</span>}
      </span>
      <span className="mt-1.5 text-[0.8rem] text-muted">{when}</span>
      {spark && spark.length > 1 && <div className="mt-2"><Sparkline values={spark} color={color} height={34} /></div>}
    </Link>
  );
}

function Trend({ label, value, unit, delta, deltaLabel, decimals = 0 }: { label: string; value: string; unit?: string; delta?: number | null; deltaLabel: string; decimals?: number }) {
  return (
    <Card className="p-4">
      <p className="text-[0.85rem] font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl tracking-tight">
        {value}
        {unit && value !== "—" && <span className="ml-1 font-sans text-sm text-muted">{unit}</span>}
      </p>
      <p className="mt-1 text-[0.8rem] text-muted">
        {delta != null && Math.abs(delta) >= 10 ** -decimals && (
          <strong className="mr-1 text-ink-2">{delta > 0 ? "▲" : "▼"} {fmtNum(Math.abs(delta), decimals)}</strong>
        )}
        {delta != null && Math.abs(delta) < 10 ** -decimals && <strong className="mr-1 text-ink-2">Estável</strong>}
        {deltaLabel}
      </p>
    </Card>
  );
}
