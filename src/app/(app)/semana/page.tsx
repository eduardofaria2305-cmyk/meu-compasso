import { Award, CalendarCheck, ClipboardCheck, Compass as CompassIcon, FileCheck2, Flame, Footprints, HeartHandshake, Lock, Pill, ShieldCheck, Sparkles, Stethoscope, Target } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCompass, getWeek } from "@/lib/compass";
import { weekday, fromLocal } from "@/lib/dates";
import { Card, PageHeader, SectionTitle, cx } from "@/components/ui";
import { CompassRose } from "@/components/compass";
import { ShareWeek } from "@/components/share-week";

export const metadata = { title: "Minha semana" };

const ICONS: Record<string, typeof Award> = {
  primeiro: Footprints, seq7: Flame, seq30: Sparkles, cem: Award, exame: FileCheck2, remedios: Pill, perfil: ShieldCheck, meta: Target, consulta: Stethoscope,
};
const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const fmtRange = (a: string, b: string) => {
  const f = (k: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${k}T12:00:00Z`));
  return `${f(a)} a ${f(b)}`;
};

function Delta({ now, prev, suffix = "" }: { now: number; prev: number; suffix?: string }) {
  if (now === prev) return <span className="text-muted">igual à semana anterior</span>;
  const up = now > prev;
  return <span className={up ? "text-forest-700" : "text-muted"}>{up ? "+" : "−"}{Math.abs(now - prev)}{suffix} em relação à semana anterior</span>;
}

export default async function WeekPage() {
  const user = await requireUser();
  const tz = user.timezone;
  const [w, compass] = await Promise.all([getWeek(user), getCompass(user)]);
  const firstName = user.name.split(" ")[0];
  const unlocked = compass.achievements.filter((a) => a.unlocked);
  const adhPct = w.adherence != null ? Math.round(w.adherence * 100) : null;

  // Destaques — sempre em tom de incentivo, nunca de cobrança.
  const highlights: string[] = [];
  if (w.daysWithRecord >= 5) highlights.push(`Você registrou suas medições em ${w.daysWithRecord} dos 7 dias. Isso é constância de verdade.`);
  else if (w.daysWithRecord > w.daysWithRecordPrev) highlights.push(`Mais dias com registro que na semana anterior (${w.daysWithRecord} contra ${w.daysWithRecordPrev}).`);
  if (adhPct === 100) highlights.push("Todas as doses previstas foram marcadas como tomadas. Semana impecável!");
  else if (adhPct != null && w.adherencePrev != null && w.adherence! > w.adherencePrev) highlights.push("Você marcou mais doses que na semana anterior.");
  if (compass.streak >= 3) highlights.push(`Sequência atual de ${compass.streak} dias seguidos se cuidando.`);
  if (w.newDocs > 0) highlights.push(`${w.newDocs} ${w.newDocs === 1 ? "novo exame ou documento guardado" : "novos exames ou documentos guardados"}.`);
  if (!highlights.length) highlights.push("Toda semana é uma nova chance de começar. Um registro hoje já coloca a bússola em movimento.");

  return (
    <>
      <PageHeader title="Minha semana" subtitle={`Retrospectiva de ${fmtRange(w.from, w.to)}`} />

      <Card className="mb-6 overflow-hidden bg-deep p-6 text-deep-ink sm:p-8">
        <p className="text-[0.85rem] font-semibold uppercase tracking-wider text-deep-soft">Seus 7 dias</p>
        <p className="mt-1 font-display text-3xl leading-tight sm:text-4xl">
          {w.daysWithRecord >= 5 ? `${firstName}, que semana!` : w.daysWithRecord > 0 ? `${firstName}, você seguiu no seu ritmo.` : `${firstName}, vamos começar juntos?`}
        </p>
        <ol className="mt-6 grid grid-cols-7 gap-2" aria-label="Dias da semana com algum cuidado registrado">
          {w.days.map((d) => {
            const on = compass.activeDays.has(d);
            const wd = weekday(fromLocal(d, "12:00", tz), tz);
            return (
              <li key={d} className="flex flex-col items-center gap-1.5">
                <span className={cx("grid aspect-square w-full max-w-12 place-items-center rounded-full border-2 text-lg font-bold", on ? "border-transparent bg-[#7cc79a] text-[#0f1a14]" : "border-white/25 text-deep-soft")} aria-hidden>
                  {on ? "✓" : ""}
                </span>
                <span className="text-[0.8rem] text-deep-soft">{WD[wd]}</span>
                <span className="sr-only">{on ? "com cuidado registrado" : "sem registro"}</span>
              </li>
            );
          })}
        </ol>
        {compass.streak > 0 && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 font-semibold">
            <Flame className="size-5 text-[#e6b66a]" aria-hidden /> {compass.streak} {compass.streak === 1 ? "dia" : "dias"} seguidos · recorde: {compass.bestStreak}
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <CalendarCheck className="size-6 text-forest-700" aria-hidden />
          <p className="mt-2 font-display text-3xl">{w.daysWithRecord}<span className="text-lg text-muted">/7</span></p>
          <p className="font-semibold">Dias com registro</p>
          <p className="mt-1 text-[0.85rem]"><Delta now={w.daysWithRecord} prev={w.daysWithRecordPrev} /></p>
        </Card>
        <Card className="p-4">
          <ClipboardCheck className="size-6 text-forest-700" aria-hidden />
          <p className="mt-2 font-display text-3xl">{w.measurements}</p>
          <p className="font-semibold">Medições</p>
          <p className="mt-1 text-[0.85rem] text-muted">
            {[user.trackPressure && `${w.byKind.pressao} de pressão`, user.trackGlucose && `${w.byKind.glicemia} de glicemia`, user.trackWeight && `${w.byKind.peso} de peso`].filter(Boolean).join(" · ")}
          </p>
        </Card>
        <Card className="p-4">
          <Pill className="size-6 text-forest-700" aria-hidden />
          <p className="mt-2 font-display text-3xl">{adhPct != null ? `${adhPct}%` : "—"}</p>
          <p className="font-semibold">Doses marcadas</p>
          <p className="mt-1 text-[0.85rem] text-muted">{w.dosesExpected ? `${w.dosesTaken} de ${w.dosesExpected} doses previstas` : "Nenhuma dose com horário"}</p>
        </Card>
        <Card className="p-4">
          <HeartHandshake className="size-6 text-forest-700" aria-hidden />
          <p className="mt-2 font-display text-3xl">{w.newDocs + w.routineChecks}</p>
          <p className="font-semibold">Outros cuidados</p>
          <p className="mt-1 text-[0.85rem] text-muted">{w.newDocs} exames/documentos · {w.routineChecks} itens da rotina</p>
        </Card>
      </div>

      <SectionTitle>Destaques</SectionTitle>
      <Card className="p-5">
        <ul className="space-y-3">
          {highlights.map((h) => (
            <li key={h} className="flex gap-3"><Sparkles className="mt-0.5 size-5 shrink-0 text-amber-ink" aria-hidden /> <span>{h}</span></li>
          ))}
        </ul>
      </Card>

      <SectionTitle>Sua bússola agora</SectionTitle>
      <Card className="flex flex-col items-center gap-6 p-5 sm:flex-row">
        <div className="px-6"><CompassRose data={compass} size={200} /></div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-display text-2xl"><CompassIcon className="size-6 text-forest-700" aria-hidden /> {compass.heading}{compass.overall != null && <span className="text-lg text-muted">{compass.overall}/100</span>}</p>
          <p className="mt-2 text-ink-2">A bússola combina seus hábitos de cuidado: {compass.pillars.map((p) => p.label.toLowerCase()).join(", ")}. Ela não avalia seus resultados de saúde — quem interpreta seus números é o seu médico.</p>
          {compass.next && <p className="mt-3 rounded-xl bg-clay-soft/60 px-4 py-3 text-[0.95rem]"><strong className="text-clay-ink">Próximo passo:</strong> {compass.next.text}</p>}
        </div>
      </Card>

      <SectionTitle action={<span className="text-[0.95rem] font-semibold text-muted">{unlocked.length} de {compass.achievements.length}</span>}>Conquistas</SectionTitle>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {compass.achievements.map((a) => {
          const Icon = a.unlocked ? ICONS[a.key] ?? Award : Lock;
          return (
            <li key={a.key} className={cx("card flex flex-col items-start gap-2 p-4", !a.unlocked && "opacity-70")}>
              <span className={cx("grid size-12 place-items-center rounded-2xl", a.unlocked ? "bg-amber-soft text-amber-ink" : "bg-sand text-muted")}>
                <Icon className="size-6" aria-hidden />
              </span>
              <p className="font-semibold leading-tight">{a.label}</p>
              <p className="text-[0.85rem] text-muted">{a.desc}</p>
              <p className={cx("mt-auto text-[0.8rem] font-semibold", a.unlocked ? "text-forest-700" : "text-muted")}>{a.unlocked ? "Conquistada" : a.progress ? `Progresso: ${a.progress}` : "A conquistar"}</p>
            </li>
          );
        })}
      </ul>

      <SectionTitle>Compartilhe sua conquista</SectionTitle>
      <Card className="p-5">
        <ShareWeek />
      </Card>
    </>
  );
}
