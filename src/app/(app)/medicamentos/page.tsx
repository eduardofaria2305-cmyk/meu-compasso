import Link from "next/link";
import { ChevronRight, History, Pill, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDaysKey, fmtDateOnly, fmtRelativeDay, fmtTime } from "@/lib/dates";
import { adherence, freqText } from "@/lib/medications";
import { getToday } from "@/lib/routine";
import { logAsNeeded } from "@/actions/medications";
import { Badge, Card, DemoBadge, EmptyState, LinkButton, PageHeader, SectionTitle } from "@/components/ui";
import { DoseRow } from "@/components/today";
import { ActionButton } from "@/components/buttons";

export const metadata = { title: "Medicamentos" };

export default async function MedsPage() {
  const user = await requireUser();
  const tz = user.timezone;
  const { doses, meds, today } = await getToday(user);
  const logs30 = await db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: new Date(Date.now() - 31 * 864e5) } }, orderBy: { scheduledFor: "desc" } });
  const adh = adherence(meds, logs30, addDaysKey(today, -29), today, tz);
  const active = meds.filter((m) => m.status === "ativo").sort((a, b) => a.name.localeCompare(b.name));
  const suspended = meds.filter((m) => m.status === "suspenso");
  const asNeeded = active.filter((m) => m.frequency === "se_necessario");

  return (
    <>
      <PageHeader title="Meus medicamentos" subtitle="Seus tratamentos, lembretes e doses do dia." action={<LinkButton href="/medicamentos/novo"><Plus className="size-5" aria-hidden /> Adicionar</LinkButton>} />
      {meds.length === 0 ? (
        <EmptyState icon={<Pill className="size-7" />} title="Nenhum medicamento cadastrado" text="Cadastre seus medicamentos com os horários prescritos para receber lembretes e acompanhar as doses." action={<LinkButton href="/medicamentos/novo">Cadastrar medicamento</LinkButton>} />
      ) : (
        <>
          <SectionTitle>Doses de hoje</SectionTitle>
          <Card className="px-5 py-1">
            {doses.length ? (
              <ul className="divide-y divide-line">
                {doses.map((d) => <DoseRow key={`${d.med.id}${d.time}`} medId={d.med.id} name={d.med.name} detail={d.med.dosage ?? undefined} time={d.time} scheduledFor={d.scheduledFor.toISOString()} status={d.status} />)}
              </ul>
            ) : (
              <p className="py-5 text-center text-muted">Nenhuma dose programada para hoje.</p>
            )}
          </Card>

          {asNeeded.length > 0 && (
            <>
              <SectionTitle>Quando necessário</SectionTitle>
              <Card className="divide-y divide-line px-5">
                {asNeeded.map((m) => {
                  const last = logs30.find((l) => l.medicationId === m.id && l.status === "tomado");
                  return (
                    <div key={m.id} className="flex items-center gap-3 py-3">
                      <div className="flex-1">
                        <p className="font-semibold">{m.name} <span className="font-normal text-muted">{m.dosage}</span></p>
                        <p className="text-[0.85rem] text-muted">{last ? `Última dose: ${fmtRelativeDay(last.scheduledFor, tz)}, ${fmtTime(last.scheduledFor, tz)}` : "Nenhuma dose registrada nos últimos 30 dias"}</p>
                      </div>
                      <ActionButton action={logAsNeeded.bind(null, m.id)} variant="primary">Tomei agora</ActionButton>
                    </div>
                  );
                })}
              </Card>
            </>
          )}

          <SectionTitle action={<Link href="/medicamentos/historico" className="inline-flex items-center gap-1 text-[0.95rem] font-semibold text-forest-700"><History className="size-4" aria-hidden /> Histórico</Link>}>
            Em uso ({active.length})
          </SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((m) => {
              const pm = adh.perMed.find((p) => p.id === m.id);
              return (
                <Link key={m.id} href={`/medicamentos/${m.id}`} className="card flex items-center gap-4 p-5 transition hover:border-sage-300">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sage-100 text-forest-700"><Pill className="size-6" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{m.name} <span className="font-medium text-ink-2">{m.dosage}</span><DemoBadge show={m.isDemo} /></p>
                    <p className="text-[0.9rem] text-muted">{[m.form, freqText(m)].filter(Boolean).join(" · ")}</p>
                    {m.endDate && <p className="text-[0.85rem] text-muted">Até {fmtDateOnly(m.endDate)}</p>}
                    {pm && pm.expected > 0 && <p className="mt-1 text-[0.85rem] text-ink-2">{Math.round((pm.taken / pm.expected) * 100)}% das doses marcadas como tomadas (30 dias)</p>}
                  </div>
                  <ChevronRight className="size-5 text-muted" aria-hidden />
                </Link>
              );
            })}
          </div>

          {suspended.length > 0 && (
            <>
              <SectionTitle>Suspensos do acompanhamento</SectionTitle>
              <Card className="divide-y divide-line">
                {suspended.map((m) => (
                  <Link key={m.id} href={`/medicamentos/${m.id}`} className="flex items-center gap-3 px-5 py-3.5 text-ink-2 hover:bg-sand/40">
                    <span className="flex-1">{m.name} {m.dosage}</span>
                    <Badge tone="gray">Suspenso</Badge>
                  </Link>
                ))}
              </Card>
            </>
          )}
        </>
      )}
      <p className="mt-8 rounded-2xl bg-sand px-4 py-3 text-[0.85rem] text-ink-2">
        O Meu Compasso não recomenda doses, horários ou interrupção de medicamentos. Siga sempre a prescrição do profissional responsável.
      </p>
    </>
  );
}
