"use client";
import { saveAppointment, saveGoal, saveRoutineTask } from "@/actions/agenda";
import { APPOINTMENT_TYPES, GOAL_METRICS, ROUTINE_KINDS, WEEKDAYS } from "@/lib/constants";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea, TimesInput } from "./form";
import { useState } from "react";

type ApptInitial = { id: string; type: string; title: string; professional: string | null; location: string | null; scheduledAt: string; status: string; notes: string | null };

export function AppointmentForm({ initial, defaultAt, presetType }: { initial?: ApptInitial; defaultAt: string; presetType?: string }) {
  return (
    <ActionForm action={saveAppointment}>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field name="type" label="Tipo">
        <div className="flex flex-wrap gap-2">
          {APPOINTMENT_TYPES.map((t) => (
            <label key={t.key} className="chip cursor-pointer">
              <input type="radio" name="type" value={t.key} defaultChecked={(initial?.type ?? presetType ?? "consulta") === t.key} className="sr-only" />
              {t.label}
            </label>
          ))}
        </div>
      </Field>
      <Field name="title" label="Descrição">
        <Input name="title" defaultValue={initial?.title} placeholder="Ex.: Cardiologista, Vacina da gripe…" />
      </Field>
      <Field name="scheduledAt" label="Data e horário">
        <Input name="scheduledAt" type="datetime-local" defaultValue={initial?.scheduledAt ?? defaultAt} />
      </Field>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field name="professional" label="Profissional (opcional)"><Input name="professional" defaultValue={initial?.professional ?? ""} /></Field>
        <Field name="location" label="Local (opcional)"><Input name="location" defaultValue={initial?.location ?? ""} /></Field>
      </div>
      {initial && (
        <Field name="status" label="Situação">
          <Select name="status" defaultValue={initial.status}>
            <option value="agendado">Agendado</option>
            <option value="realizado">Realizado</option>
            <option value="cancelado">Cancelado</option>
          </Select>
        </Field>
      )}
      <Field name="notes" label="Anotações (opcional)" hint="Ex.: levar exames, perguntas para o médico, orientações recebidas.">
        <Textarea name="notes" defaultValue={initial?.notes ?? ""} rows={4} />
      </Field>
      <SubmitButton className="w-full">Salvar</SubmitButton>
    </ActionForm>
  );
}

export function RoutineForm() {
  const [kind, setKind] = useState("pressao");
  return (
    <ActionForm action={saveRoutineTask} resetOnSuccess>
      <Field name="kind" label="Lembrar de">
        <div className="flex flex-wrap gap-2">
          {ROUTINE_KINDS.map((k) => (
            <label key={k.key} className="chip cursor-pointer">
              <input type="radio" name="kind" value={k.key} checked={kind === k.key} onChange={() => setKind(k.key)} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
      </Field>
      {kind === "outro" && <Field name="label" label="Descrição"><Input name="label" placeholder="Ex.: Caminhada, beber água…" /></Field>}
      <Field name="times" label="Horários"><TimesInput initial={["08:00"]} /></Field>
      <Field name="daysOfWeek" label="Dias" hint="Deixe todos marcados para todos os dias.">
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d, i) => (
            <label key={d} className="chip cursor-pointer px-3.5">
              <input type="checkbox" name="daysOfWeek" value={i} defaultChecked className="sr-only" />
              {d}
            </label>
          ))}
        </div>
      </Field>
      <SubmitButton size="md">Criar lembrete</SubmitButton>
    </ActionForm>
  );
}

export function GoalForm({ existing }: { existing: { metric: string; targetMin: number | null; targetMax: number | null; source: string; notes: string | null }[] }) {
  const [metric, setMetric] = useState<string>(GOAL_METRICS[0].key);
  const def = GOAL_METRICS.find((g) => g.key === metric)!;
  const cur = existing.find((e) => e.metric === metric);
  const dec = (n?: number | null) => (n == null ? "" : String(n).replace(".", ","));
  return (
    <ActionForm action={saveGoal} key={metric}>
      <Field name="metric" label="Indicador">
        <Select name="metric" value={metric} onChange={(e) => setMetric(e.target.value)}>
          {GOAL_METRICS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {def.kind !== "max" && <Field name="targetMin" label={`Mínimo (${def.unit})`}><Input name="targetMin" inputMode="decimal" defaultValue={dec(cur?.targetMin)} /></Field>}
        <Field name="targetMax" label={`${def.kind === "max" ? "Até" : "Máximo"} (${def.unit})`}><Input name="targetMax" inputMode="decimal" defaultValue={dec(cur?.targetMax)} /></Field>
      </div>
      <Field name="source" label="Quem definiu esta meta?">
        <div className="flex flex-wrap gap-2">
          <label className="chip cursor-pointer"><input type="radio" name="source" value="medico" defaultChecked={cur?.source !== "pessoal"} className="sr-only" />Combinada com meu médico</label>
          <label className="chip cursor-pointer"><input type="radio" name="source" value="pessoal" defaultChecked={cur?.source === "pessoal"} className="sr-only" />Meta pessoal</label>
        </div>
      </Field>
      <Field name="notes" label="Observação (opcional)"><Input name="notes" defaultValue={cur?.notes ?? ""} placeholder="Ex.: definida na consulta de março" /></Field>
      <p className="mb-4 text-[0.85rem] text-muted">Metas são individualizadas: dependem da sua idade, condições e tratamento. O app não sugere metas.</p>
      <SubmitButton size="md">{cur ? "Atualizar meta" : "Salvar meta"}</SubmitButton>
    </ActionForm>
  );
}
