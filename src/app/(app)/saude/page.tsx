import Link from "next/link";
import { ChevronRight, Droplet, HeartPulse, LifeBuoy, Scale } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtRelativeDay, fmtTime } from "@/lib/dates";
import { CHART, glucoseContextLabel } from "@/lib/constants";
import { bmi, fmtNum } from "@/lib/stats";
import { Card, PageHeader } from "@/components/ui";
import { Sparkline } from "@/components/charts";

export const metadata = { title: "Minha saúde" };

export default async function HealthHub() {
  const user = await requireUser();
  const tz = user.timezone;
  const [bps, gls, bodies] = await Promise.all([
    db.bloodPressure.findMany({ where: { userId: user.id }, orderBy: { measuredAt: "desc" }, take: 20 }),
    db.glucose.findMany({ where: { userId: user.id }, orderBy: { measuredAt: "desc" }, take: 20 }),
    db.bodyMeasure.findMany({ where: { userId: user.id }, orderBy: { measuredAt: "desc" }, take: 12 }),
  ]);
  const modules = [
    { show: user.trackPressure, href: "/saude/pressao", icon: HeartPulse, title: "Pressão arterial", desc: "Diário de aferições e frequência cardíaca",
      value: bps[0] ? `${bps[0].systolic}/${bps[0].diastolic} mmHg` : null, when: bps[0] && `${fmtRelativeDay(bps[0].measuredAt, tz)}, ${fmtTime(bps[0].measuredAt, tz)}`, spark: bps.map((b) => b.systolic).reverse(), color: CHART.green },
    { show: user.trackGlucose, href: "/saude/glicemia", icon: Droplet, title: "Glicemia", desc: "Diário glicêmico, médias e padrões",
      value: gls[0] ? `${gls[0].value} mg/dL` : null, when: gls[0] && `${glucoseContextLabel(gls[0].context)} · ${fmtRelativeDay(gls[0].measuredAt, tz)}`, spark: gls.map((g) => g.value).reverse(), color: CHART.violet },
    { show: user.trackWeight, href: "/saude/peso", icon: Scale, title: "Peso e medidas", desc: "Peso, IMC e circunferência abdominal",
      value: bodies[0]?.weightKg ? `${fmtNum(bodies[0].weightKg, 1)} kg` : null,
      when: bodies[0] && `${fmtRelativeDay(bodies[0].measuredAt, tz)}${bmi(bodies[0].weightKg, bodies[0].heightCm ?? user.heightCm) ? ` · IMC ${fmtNum(bmi(bodies[0].weightKg, bodies[0].heightCm ?? user.heightCm), 1)}` : ""}`,
      spark: bodies.filter((b) => b.weightKg).map((b) => b.weightKg!).reverse(), color: CHART.amber },
  ];
  const hidden = modules.filter((m) => !m.show);
  return (
    <>
      <PageHeader title="Minha saúde" subtitle="Seus diários de acompanhamento." />
      <div className="grid gap-4 md:grid-cols-2">
        {modules.filter((m) => m.show).map((m) => (
          <Link key={m.href} href={m.href} className="card group flex flex-col p-5 transition hover:border-sage-300">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-sage-100 text-forest-700"><m.icon className="size-6" aria-hidden /></span>
              <div className="flex-1">
                <p className="text-lg font-bold">{m.title}</p>
                <p className="text-[0.9rem] text-muted">{m.desc}</p>
              </div>
              <ChevronRight className="size-5 text-muted transition group-hover:translate-x-0.5" aria-hidden />
            </div>
            {m.value ? (
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <p className="font-display text-3xl tracking-tight">{m.value}</p>
                  <p className="text-[0.85rem] text-muted">{m.when}</p>
                </div>
                <div className="w-32"><Sparkline values={m.spark} color={m.color} /></div>
              </div>
            ) : (
              <p className="mt-4 font-semibold text-forest-700">Nenhum registro ainda — toque para começar</p>
            )}
          </Link>
        ))}
        <Link href="/ajuda-urgente" className="card flex items-center gap-3 bg-clay-soft/40 p-5">
          <span className="grid size-12 place-items-center rounded-2xl bg-clay-soft text-clay-ink"><LifeBuoy className="size-6" aria-hidden /></span>
          <div className="flex-1">
            <p className="text-lg font-bold">Quando procurar ajuda</p>
            <p className="text-[0.9rem] text-muted">Sinais de alerta e telefones de emergência</p>
          </div>
          <ChevronRight className="size-5 text-muted" aria-hidden />
        </Link>
      </div>
      {hidden.length > 0 && (
        <Card className="mt-6 p-5 text-[0.95rem] text-ink-2">
          Módulos ocultos: {hidden.map((h) => h.title).join(", ")}. Você pode ativá-los em{" "}
          <Link href="/perfil#modulos" className="font-semibold text-forest-700 underline">Meu perfil</Link>.
        </Card>
      )}
    </>
  );
}
