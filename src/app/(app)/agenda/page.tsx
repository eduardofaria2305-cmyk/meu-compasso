import Link from "next/link";
import { CalendarDays, Plus, Syringe } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtDate, fmtTime } from "@/lib/dates";
import { appointmentTypeLabel } from "@/lib/constants";
import { setAppointmentStatus } from "@/actions/agenda";
import { Badge, Card, DemoBadge, EmptyState, LinkButton, PageHeader, SectionTitle, cx } from "@/components/ui";
import { ActionButton } from "@/components/buttons";

export const metadata = { title: "Consultas e vacinas" };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { tipo } = await searchParams;
  const user = await requireUser();
  const tz = user.timezone;
  const all = await db.appointment.findMany({ where: { userId: user.id, ...(tipo ? { type: tipo } : {}) }, orderBy: { scheduledAt: "asc" } });
  const now = new Date();
  const upcoming = all.filter((a) => a.status === "agendado" && a.scheduledAt >= new Date(now.getTime() - 12 * 3600e3));
  const pendingPast = all.filter((a) => a.status === "agendado" && a.scheduledAt < new Date(now.getTime() - 12 * 3600e3));
  const past = all.filter((a) => a.status !== "agendado").reverse();
  const vaccines = all.filter((a) => a.type === "vacina" && a.status === "realizado");

  const Row = ({ a, actions }: { a: (typeof all)[0]; actions?: boolean }) => {
    const d = a.scheduledAt;
    return (
      <div className="flex items-center gap-4 px-5 py-4">
        <Link href={`/agenda/${a.id}`} className="flex min-w-0 flex-1 items-center gap-4">
          <div className="w-14 shrink-0 rounded-2xl bg-sand py-2 text-center">
            <p className="text-[0.7rem] font-bold uppercase text-muted">{new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: tz }).format(d).replace(".", "")}</p>
            <p className="font-display text-2xl leading-none">{new Intl.DateTimeFormat("pt-BR", { day: "numeric", timeZone: tz }).format(d)}</p>
          </div>
          <div className="min-w-0">
            <p className={cx("font-semibold", a.status === "cancelado" && "text-muted line-through")}>{a.title}<DemoBadge show={a.isDemo} /></p>
            <p className="truncate text-[0.9rem] text-muted">{appointmentTypeLabel(a.type)} · {fmtTime(d, tz)}{a.professional ? ` · ${a.professional}` : ""}{a.location ? ` · ${a.location}` : ""}</p>
          </div>
        </Link>
        {actions && <ActionButton action={setAppointmentStatus.bind(null, a.id, "realizado")}>Realizado</ActionButton>}
        {!actions && a.status === "realizado" && <Badge>Realizado</Badge>}
        {!actions && a.status === "cancelado" && <Badge tone="gray">Cancelado</Badge>}
      </div>
    );
  };

  return (
    <>
      <PageHeader title="Consultas e vacinas" subtitle="Seu calendário pessoal de saúde." action={<LinkButton href="/agenda/novo"><Plus className="size-5" aria-hidden /> Agendar</LinkButton>} />
      <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1">
        {[["", "Tudo"], ["consulta", "Consultas"], ["retorno", "Retornos"], ["exame", "Exames"], ["vacina", "Vacinas"], ["procedimento", "Procedimentos"]].map(([k, l]) => (
          <Link key={k} href={k ? `/agenda?tipo=${k}` : "/agenda"} className={cx("shrink-0 rounded-full px-4 py-2 text-[0.9rem] font-semibold", (tipo ?? "") === k ? "bg-brand text-on-brand" : "bg-surface text-ink-2 ring-1 ring-line")}>{l}</Link>
        ))}
      </div>
      {all.length === 0 ? (
        <EmptyState icon={<CalendarDays className="size-7" />} title="Nenhum compromisso" text="Cadastre consultas, retornos, exames agendados e vacinas para receber lembretes e manter seu histórico." action={<LinkButton href="/agenda/novo">Agendar compromisso</LinkButton>} />
      ) : (
        <>
          <SectionTitle>Próximos</SectionTitle>
          <Card className="divide-y divide-line">{upcoming.length ? upcoming.map((a) => <Row key={a.id} a={a} />) : <p className="px-5 py-6 text-center text-muted">Nenhum compromisso agendado.</p>}</Card>
          {pendingPast.length > 0 && (
            <>
              <SectionTitle>Já passaram — foram realizados?</SectionTitle>
              <Card className="divide-y divide-line">{pendingPast.map((a) => <Row key={a.id} a={a} actions />)}</Card>
            </>
          )}
          {vaccines.length > 0 && !tipo && (
            <>
              <SectionTitle>Vacinas registradas</SectionTitle>
              <Card className="flex flex-wrap gap-2 p-5">
                {vaccines.map((v) => <Link key={v.id} href={`/agenda/${v.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-3 py-1.5 text-[0.9rem]"><Syringe className="size-4 text-sage-500" aria-hidden />{v.title} · {fmtDate(v.scheduledAt, tz)}</Link>)}
              </Card>
            </>
          )}
          {past.length > 0 && (
            <>
              <SectionTitle>Histórico</SectionTitle>
              <Card className="divide-y divide-line">{past.map((a) => <Row key={a.id} a={a} />)}</Card>
            </>
          )}
        </>
      )}
    </>
  );
}
