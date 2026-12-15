"use client";
import { useState } from "react";
import { Camera, Paperclip } from "lucide-react";
import { saveLabResult, uploadHealthFile } from "@/actions/exams";
import { COMMON_EXAMS, FILE_CATEGORIES } from "@/lib/constants";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "./form";

type LabInitial = {
  id: string; examName: string; value: number | null; valueText: string | null; unit: string | null; refMin: number | null; refMax: number | null;
  refText: string | null; performedAt: string; laboratory: string | null; notes: string | null; hasFile: boolean;
};

const dec = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function LabForm({ today, initial, presetName, knownNames = [], lastRef }: { today: string; initial?: LabInitial; presetName?: string; knownNames?: string[]; lastRef?: { unit: string | null; refMin: number | null; refMax: number | null; refText: string | null; laboratory: string | null } }) {
  const [name, setName] = useState(initial?.examName ?? presetName ?? "");
  const known = COMMON_EXAMS.find((e) => e.name === name);
  const [unit, setUnit] = useState(initial?.unit ?? lastRef?.unit ?? known?.unit ?? "");
  const [textMode, setTextMode] = useState(!!initial?.valueText && initial.value == null);
  const names = [...new Set([...knownNames, ...COMMON_EXAMS.map((e) => e.name)])];
  return (
    <ActionForm action={saveLabResult}>
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field name="examName" label="Exame" hint="Escolha da lista ou digite qualquer outro exame.">
        <Input name="examName" list="exam-names" value={name} autoComplete="off" placeholder="Ex.: Hemoglobina glicada (HbA1c)"
          onChange={(e) => { setName(e.target.value); const k = COMMON_EXAMS.find((x) => x.name === e.target.value); if (k && !unit) setUnit(k.unit); }} />
        <datalist id="exam-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      </Field>

      <div className="grid grid-cols-[1fr_8rem] gap-3">
        {textMode ? (
          <Field name="value" label="Resultado (texto)">
            <Input name="valueText" defaultValue={initial?.valueText ?? ""} placeholder="Ex.: Não reagente" />
          </Field>
        ) : (
          <Field name="value" label="Resultado">
            <Input name="value" inputMode="decimal" defaultValue={dec(initial?.value)} placeholder="6,9" className="font-display text-2xl" />
          </Field>
        )}
        <Field name="unit" label="Unidade">
          <Input name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="%" />
        </Field>
      </div>
      <button type="button" onClick={() => setTextMode(!textMode)} className="-mt-2 mb-4 text-[0.9rem] font-semibold text-forest-700">
        {textMode ? "Resultado é um número" : "O resultado é um texto (ex.: “Negativo”)"}
      </button>

      <Field name="performedAt" label="Data do exame">
        <Input name="performedAt" type="date" max={today} defaultValue={initial?.performedAt ?? today} />
      </Field>

      <fieldset className="mb-4 rounded-2xl bg-sand/60 p-4">
        <legend className="px-1 text-[0.95rem] font-semibold text-ink-2">Valores de referência do seu laudo</legend>
        <p className="mb-3 text-[0.85rem] text-muted">Copie do laudo do laboratório. Eles variam conforme o método do laboratório e a sua situação clínica, por isso não usamos valores padrão.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field name="refMin" label="Mínimo" className="mb-2"><Input name="refMin" inputMode="decimal" defaultValue={dec(initial?.refMin ?? lastRef?.refMin)} placeholder="—" /></Field>
          <Field name="refMax" label="Máximo" className="mb-2"><Input name="refMax" inputMode="decimal" defaultValue={dec(initial?.refMax ?? lastRef?.refMax)} placeholder="—" /></Field>
        </div>
        <Field name="refText" label="Ou como está escrito no laudo" className="mb-0">
          <Input name="refText" defaultValue={initial?.refText ?? lastRef?.refText ?? ""} placeholder="Ex.: Desejável: inferior a 100 mg/dL" />
        </Field>
      </fieldset>

      <Field name="laboratory" label="Laboratório (opcional)">
        <Input name="laboratory" defaultValue={initial?.laboratory ?? lastRef?.laboratory ?? ""} />
      </Field>
      <Field name="file" label="Foto ou PDF do laudo (opcional)" hint={initial?.hasFile ? "Já existe um arquivo anexado. Enviar outro substitui o vínculo." : "Fica guardado em Arquivos de saúde."}>
        <FilePicker name="file" />
      </Field>
      <Field name="notes" label="Observações (opcional)">
        <Textarea name="notes" defaultValue={initial?.notes ?? ""} />
      </Field>
      <SubmitButton className="w-full">{initial ? "Salvar alterações" : "Salvar resultado"}</SubmitButton>
    </ActionForm>
  );
}

export function FilePicker({ name }: { name: string }) {
  const [file, setFile] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sage-300 bg-surface px-4 font-semibold text-forest-700 hover:bg-sage-50">
        <Camera className="size-5" aria-hidden /> Foto ou arquivo
        <input type="file" name={name} accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
      </label>
      {file && <span className="inline-flex items-center gap-1 text-[0.9rem] text-ink-2"><Paperclip className="size-4" aria-hidden /> {file}</span>}
    </div>
  );
}

export function UploadForm({ today }: { today: string }) {
  return (
    <ActionForm action={uploadHealthFile} resetOnSuccess>
      <Field name="file" label="Arquivo">
        <FilePicker name="file" />
      </Field>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field name="name" label="Nome (opcional)"><Input name="name" placeholder="Ex.: Ecocardiograma 2026" /></Field>
        <Field name="category" label="Tipo">
          <Select name="category" defaultValue="exame">{FILE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</Select>
        </Field>
        <Field name="documentDate" label="Data do documento (opcional)"><Input name="documentDate" type="date" max={today} /></Field>
        <Field name="notes" label="Observação (opcional)"><Input name="notes" /></Field>
      </div>
      <SubmitButton size="md">Guardar arquivo</SubmitButton>
    </ActionForm>
  );
}
