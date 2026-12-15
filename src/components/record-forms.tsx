"use client";
/** Formulários de registro rápidos: poucos campos, números grandes, "agora" como padrão. */
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, LineChart } from "lucide-react";
import { saveBody, saveGlucose, savePressure } from "@/actions/records";
import { GLUCOSE_CONTEXTS } from "@/lib/constants";
import type { ActionState } from "@/lib/forms";
import { ActionForm, Field, Input, SafetyNoticeBox, SubmitButton, Textarea, WhenInput } from "./form";
import { btnClass, cx } from "./ui";

function Saved({ s, again, title, value, chartHref }: { s: ActionState; again: () => void; title: string; value: string; chartHref: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-sage-100 text-forest-700">
        <CheckCircle2 className="size-9" aria-hidden />
      </div>
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-2 font-display text-5xl tracking-tight text-forest-800">{value}</p>
      {s.notice && <div className="mt-6 text-left"><SafetyNoticeBox notice={s.notice} /></div>}
      <div className="mt-8 grid gap-3">
        <Link href={chartHref} className={btnClass("primary", "lg")}>
          <LineChart className="size-5" aria-hidden /> Ver minha evolução
        </Link>
        <button onClick={again} className={btnClass("secondary", "lg")}>Fazer outro registro</button>
        <Link href="/" className={btnClass("ghost", "md")}>Voltar ao início</Link>
      </div>
    </div>
  );
}

function Notes({ defaultValue }: { defaultValue?: string | null }) {
  const [open, setOpen] = useState(!!defaultValue);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mb-4 text-[0.95rem] font-semibold text-forest-700">
        + Adicionar observação
      </button>
    );
  return (
    <Field name="notes" label="Observação (opcional)">
      <Textarea name="notes" defaultValue={defaultValue ?? ""} placeholder="Ex.: medi após caminhada, estava com dor de cabeça…" maxLength={500} />
    </Field>
  );
}

// ---------------- Pressão ----------------

export function PressureForm({ now, initial }: { now: string; initial?: { id: string; systolic: number; diastolic: number; heartRate: number | null; measuredAt: string; notes: string | null } }) {
  const [vals, setVals] = useState({ s: "", d: "" });
  return (
    <ActionForm
      action={savePressure}
      successView={initial ? undefined : (s, again) => <Saved s={s} again={() => { setVals({ s: "", d: "" }); again(); }} title="Pressão registrada!" value={`${vals.s}/${vals.d}`} chartHref="/saude/pressao" />}
      onSuccess={(s) => { if (initial && !s.notice) window.location.assign("/saude/pressao"); }}
    >
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid grid-cols-2 gap-3">
        <Field name="systolic" label={<>Máxima <span className="font-normal text-muted">(sistólica)</span></>}>
          <Input name="systolic" inputMode="numeric" pattern="[0-9]*" placeholder="120" defaultValue={initial?.systolic} className="input-xl" autoFocus={!initial} onChange={(e) => setVals((v) => ({ ...v, s: e.target.value }))} aria-label="Pressão máxima (sistólica) em mmHg" />
        </Field>
        <Field name="diastolic" label={<>Mínima <span className="font-normal text-muted">(diastólica)</span></>}>
          <Input name="diastolic" inputMode="numeric" pattern="[0-9]*" placeholder="80" defaultValue={initial?.diastolic} className="input-xl" onChange={(e) => setVals((v) => ({ ...v, d: e.target.value }))} aria-label="Pressão mínima (diastólica) em mmHg" />
        </Field>
      </div>
      <p className="-mt-2 mb-5 text-center text-[0.85rem] text-muted">Valores em mmHg, como aparecem no aparelho (ex.: 12 por 8 = 120 / 80).</p>
      <Field name="heartRate" label={<>Batimentos <span className="font-normal text-muted">(opcional, bpm)</span></>}>
        <Input name="heartRate" inputMode="numeric" pattern="[0-9]*" placeholder="72" defaultValue={initial?.heartRate ?? undefined} />
      </Field>
      <WhenInput defaultValue={initial?.measuredAt ?? now} startOpen={!!initial} />
      <Notes defaultValue={initial?.notes} />
      <SubmitButton className="w-full">{initial ? "Salvar alterações" : "Salvar"}</SubmitButton>
    </ActionForm>
  );
}

// ---------------- Glicemia ----------------

export function GlucoseForm({ now, initial, suggested }: { now: string; suggested?: string; initial?: { id: string; value: number; context: string; measuredAt: string; notes: string | null } }) {
  const [val, setVal] = useState("");
  return (
    <ActionForm
      action={saveGlucose}
      successView={initial ? undefined : (s, again) => <Saved s={s} again={() => { setVal(""); again(); }} title="Glicemia registrada!" value={`${val} mg/dL`} chartHref="/saude/glicemia" />}
      onSuccess={(s) => { if (initial && !s.notice) window.location.assign("/saude/glicemia"); }}
    >
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field name="value" label="Valor da glicemia (mg/dL)">
        <Input name="value" inputMode="numeric" pattern="[0-9]*" placeholder="100" defaultValue={initial?.value} className="input-xl" autoFocus={!initial} onChange={(e) => setVal(e.target.value)} />
      </Field>
      <Field name="context" label="Quando você mediu?">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {GLUCOSE_CONTEXTS.map((c) => (
            <label key={c.key} className="chip cursor-pointer">
              <input type="radio" name="context" value={c.key} defaultChecked={(initial?.context ?? suggested) === c.key} className="sr-only" />
              {c.label}
            </label>
          ))}
        </div>
      </Field>
      <WhenInput defaultValue={initial?.measuredAt ?? now} startOpen={!!initial} />
      <Notes defaultValue={initial?.notes} />
      <SubmitButton className="w-full">{initial ? "Salvar alterações" : "Salvar"}</SubmitButton>
    </ActionForm>
  );
}

// ---------------- Peso e medidas ----------------

export function BodyForm({ now, heightCm, initial }: { now: string; heightCm: number | null; initial?: { id: string; weightKg: number | null; heightCm: number | null; waistCm: number | null; measuredAt: string; notes: string | null } }) {
  const [w, setW] = useState("");
  const [h, setH] = useState(String(initial?.heightCm ?? heightCm ?? ""));
  const wn = Number(w.replace(",", "."));
  const hn = Number(h.replace(",", "."));
  const imc = wn > 0 && hn > 0 ? wn / (hn / 100) ** 2 : null;
  return (
    <ActionForm
      action={saveBody}
      successView={initial ? undefined : (s, again) => <Saved s={s} again={() => { setW(""); again(); }} title="Medidas registradas!" value={w ? `${w} kg` : "✓"} chartHref="/saude/peso" />}
      onSuccess={() => { if (initial) window.location.assign("/saude/peso"); }}
    >
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <Field name="weightKg" label="Peso (kg)">
        <Input name="weightKg" inputMode="decimal" placeholder="70,5" defaultValue={initial?.weightKg?.toString().replace(".", ",") ?? undefined} className="input-xl" autoFocus={!initial} onChange={(e) => setW(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field name="heightCm" label="Altura (cm)" hint={heightCm ? "Do seu perfil" : "Necessária para o IMC"}>
          <Input name="heightCm" inputMode="decimal" placeholder="170" value={h} onChange={(e) => setH(e.target.value)} />
        </Field>
        <Field name="waistCm" label={<>Cintura <span className="font-normal text-muted">(cm, opcional)</span></>} hint="Circunferência abdominal">
          <Input name="waistCm" inputMode="decimal" placeholder="90" defaultValue={initial?.waistCm ?? undefined} />
        </Field>
      </div>
      {imc && (
        <div className={cx("mb-4 rounded-2xl bg-sage-50 px-4 py-3 text-[0.95rem]")}>
          IMC calculado: <strong className="font-display text-xl">{imc.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong> kg/m²
          <p className="mt-1 text-[0.8rem] text-muted">O IMC é um indicador de triagem populacional, não um diagnóstico individual.</p>
        </div>
      )}
      <WhenInput defaultValue={initial?.measuredAt ?? now} startOpen={!!initial} />
      <Notes defaultValue={initial?.notes} />
      <SubmitButton className="w-full">{initial ? "Salvar alterações" : "Salvar"}</SubmitButton>
    </ActionForm>
  );
}
