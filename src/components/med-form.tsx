"use client";
import { useState } from "react";
import { saveMedication } from "@/actions/medications";
import { MED_FORMS, MED_FREQUENCIES, WEEKDAYS } from "@/lib/constants";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea, TimesInput } from "./form";

type MedInitial = { id: string; name: string; dosage: string | null; form: string | null; times: string[]; frequency: string; daysOfWeek: number[]; startDate: string; endDate: string | null; notes: string | null };

export function MedicationForm({ today, initial }: { today: string; initial?: MedInitial }) {
  const [freq, setFreq] = useState(initial?.frequency ?? "diario");
  return (
    <ActionForm action={saveMedication}>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field name="name" label="Nome do medicamento">
        <Input name="name" defaultValue={initial?.name} placeholder="Ex.: Losartana" autoFocus={!initial} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="dosage" label="Dosagem">
          <Input name="dosage" defaultValue={initial?.dosage ?? ""} placeholder="Ex.: 50 mg" />
        </Field>
        <Field name="form" label="Apresentação">
          <Select name="form" defaultValue={initial?.form ?? "Comprimido"}>
            {MED_FORMS.map((f) => <option key={f}>{f}</option>)}
          </Select>
        </Field>
      </div>
      <Field name="frequency" label="Frequência">
        <div className="flex flex-wrap gap-2">
          {MED_FREQUENCIES.map((f) => (
            <label key={f.key} className="chip cursor-pointer">
              <input type="radio" name="frequency" value={f.key} checked={freq === f.key} onChange={() => setFreq(f.key)} className="sr-only" />
              {f.label}
            </label>
          ))}
        </div>
      </Field>
      {freq === "dias_semana" && (
        <Field name="daysOfWeek" label="Em quais dias?">
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d, i) => (
              <label key={d} className="chip cursor-pointer px-3.5">
                <input type="checkbox" name="daysOfWeek" value={i} defaultChecked={initial?.daysOfWeek.includes(i)} className="sr-only" />
                {d}
              </label>
            ))}
          </div>
        </Field>
      )}
      {freq !== "se_necessario" ? (
        <Field name="times" label="Horários" hint="Como prescrito pelo seu médico.">
          <TimesInput initial={initial?.times} />
        </Field>
      ) : (
        <p className="mb-4 rounded-2xl bg-sand/70 px-4 py-3 text-[0.9rem] text-ink-2">Sem horário fixo: você registra cada dose quando tomar.</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field name="startDate" label="Início"><Input name="startDate" type="date" defaultValue={initial?.startDate ?? today} /></Field>
        <Field name="endDate" label="Término (se houver)"><Input name="endDate" type="date" defaultValue={initial?.endDate ?? ""} /></Field>
      </div>
      <Field name="notes" label="Observações (opcional)">
        <Textarea name="notes" defaultValue={initial?.notes ?? ""} placeholder="Ex.: tomar após o café da manhã" />
      </Field>
      <p className="mb-4 text-[0.85rem] text-muted">O Meu Compasso registra o tratamento como você informou. Não altere doses ou horários sem orientação do seu médico.</p>
      <SubmitButton className="w-full">{initial ? "Salvar alterações" : "Cadastrar medicamento"}</SubmitButton>
    </ActionForm>
  );
}
