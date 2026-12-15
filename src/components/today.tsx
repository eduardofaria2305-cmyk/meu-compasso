"use client";
/** Linhas interativas da rotina: doses e lembretes. */
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Check, ChevronRight, Circle, Pill, RotateCcw } from "lucide-react";
import { logDose } from "@/actions/medications";
import { toggleRoutineCheck } from "@/actions/agenda";
import { cx } from "./ui";

export function DoseRow({ medId, name, detail, time, scheduledFor, status }: { medId: string; name: string; detail?: string; time: string; scheduledFor: string; status: string }) {
  // Estado local: a confirmação aparece na hora, mesmo com servidor lento,
  // e volta ao valor anterior se o salvamento falhar.
  const [pending, start] = useTransition();
  const [st, setSt, revertSt] = useConfirmed(`dose|${medId}|${scheduledFor}`, status);
  const act = (s: "tomado" | "esquecido" | "") => {
    const prev = st;
    setSt(s || "pendente");
    start(async () => {
      try {
        await logDose(medId, scheduledFor, s);
      } catch {
        revertSt(prev);
        alert("Não foi possível salvar. Verifique sua conexão e tente novamente.");
      }
    });
  };
  const done = st === "tomado";
  const missed = st === "esquecido";
  return (
    <li className={cx("flex flex-wrap items-center gap-x-3 gap-y-2 py-3", pending && "opacity-70")}>
      <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl", done ? "bg-forest-700 text-white" : missed ? "bg-sand text-muted" : "bg-sage-100 text-forest-700")}>
        {done ? <Check className="size-5" aria-hidden /> : <Pill className="size-5" aria-hidden />}
      </span>
      <div className="min-w-[9rem] flex-1">
        <p className={cx("break-words font-semibold", (done || missed) && "text-ink-2")}>{name}</p>
        <p className="text-[0.9rem] text-muted">
          {time}
          {detail && ` · ${detail}`}
          {done && " · tomado ✓"}
          {missed && " · dose esquecida"}
          {st === "atrasado" && <span className="font-semibold text-amber-ink"> · ainda não marcado</span>}
        </p>
      </div>
      {done || missed ? (
        <button onClick={() => act("")} className="grid size-11 place-items-center rounded-xl text-muted hover:bg-sand" aria-label={`Desfazer marcação de ${name}`}>
          <RotateCcw className="size-4" />
        </button>
      ) : (
        <div className="ml-auto flex gap-1.5">
          <button onClick={() => act("esquecido")} className="min-h-11 rounded-xl px-3 text-[0.85rem] font-semibold text-muted hover:bg-sand">Esqueci</button>
          <button onClick={() => act("tomado")} className="min-h-11 rounded-xl bg-forest-700 px-4 font-semibold text-white active:scale-95">Tomei</button>
        </div>
      )}
    </li>
  );
}

/**
 * Marcações feitas pela pessoa nesta aba. Se a tela for recriada com dados
 * antigos (cache do navegador em servidor lento), a marcação recente prevalece
 * até o servidor confirmá-la ou por até 2 minutos.
 */
const recent = new Map<string, { value: string; at: number }>();
const TTL = 120_000;
function useConfirmed<T extends string | boolean>(key: string, server: T) {
  const pick = () => {
    const r = recent.get(key);
    if (r && Date.now() - r.at < TTL && String(server) !== r.value) return (typeof server === "boolean" ? r.value === "true" : r.value) as T;
    recent.delete(key);
    return server;
  };
  const [v, setV] = useState<T>(pick);
  useEffect(() => setV(pick()), [server]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (nv: T) => {
    recent.set(key, { value: String(nv), at: Date.now() });
    setV(nv);
  };
  const revert = (pv: T) => {
    recent.delete(key);
    setV(pv);
  };
  return [v, set, revert] as const;
}

const kindHref: Record<string, string> = { pressao: "/saude/pressao/novo", glicemia: "/saude/glicemia/novo", peso: "/saude/peso/novo" };

export function RoutineRow({ taskId, kind, label, time, day, done, auto }: { taskId: string; kind: string; label: string; time: string; day: string; done: boolean; auto: boolean }) {
  const [pending, start] = useTransition();
  const [d, setD, revertD] = useConfirmed(`rot|${taskId}|${day}|${time}`, done);
  const inner = (
    <>
      <span className={cx("grid size-11 shrink-0 place-items-center rounded-xl", d ? "bg-forest-700 text-white" : "bg-sand text-sage-500")}>
        {d ? <Check className="size-5" aria-hidden /> : <Circle className="size-5" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cx("font-semibold", d && "text-ink-2")}>{label}</p>
        <p className="text-[0.9rem] text-muted">{time}{d ? " · feito ✓" : ""}</p>
      </div>
    </>
  );
  if (auto)
    return (
      <li>
        <Link href={kindHref[kind] ?? "/"} className="flex items-center gap-3 py-3">
          {inner}
          {!d && <span className="inline-flex items-center rounded-xl bg-sage-100 px-3 py-2 text-[0.85rem] font-semibold text-forest-800">Registrar <ChevronRight className="size-4" /></span>}
        </Link>
      </li>
    );
  return (
    <li>
      <button disabled={pending} onClick={() => { const prev = d; setD(!d); start(async () => { try { await toggleRoutineCheck(taskId, day, time); } catch { revertD(prev); } }); }} className="flex w-full items-center gap-3 py-3 text-left" aria-pressed={d}>
        {inner}
      </button>
    </li>
  );
}
