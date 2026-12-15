"use client";
import { changePassword, deleteAccount, saveConditions, saveEmergencyContact, saveProfile } from "@/actions/profile";
import { CONDITIONS } from "@/lib/constants";
import { BR_TIMEZONES, tzLabel } from "@/lib/timezones";
import { ActionForm, Field, Input, Select, SubmitButton, Textarea } from "./form";

type P = { name: string; birthDate: string; sex: string | null; heightCm: number | null; allergies: string | null; timezone: string };

export function ProfileForm({ p }: { p: P }) {
  return (
    <ActionForm action={saveProfile}>
      <Field name="name" label="Nome"><Input name="name" defaultValue={p.name} autoComplete="name" /></Field>
      <div className="grid gap-x-3 sm:grid-cols-3">
        <Field name="birthDate" label="Data de nascimento"><Input name="birthDate" type="date" defaultValue={p.birthDate} /></Field>
        <Field name="sex" label="Sexo" hint="Usado só quando relevante.">
          <Select name="sex" defaultValue={p.sex ?? ""}>
            <option value="">Prefiro não informar</option>
            <option value="F">Feminino</option>
            <option value="M">Masculino</option>
          </Select>
        </Field>
        <Field name="heightCm" label="Altura (cm)"><Input name="heightCm" inputMode="decimal" defaultValue={p.heightCm ?? ""} /></Field>
      </div>
      <Field name="timezone" label="Fuso horário" hint="Brasília vale para a maior parte do país. Define o horário dos lembretes, doses e registros.">
        <Select name="timezone" defaultValue={p.timezone}>
          {BR_TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          {!BR_TIMEZONES.some((t) => t.value === p.timezone) && <option value={p.timezone}>{tzLabel(p.timezone)}</option>}
        </Select>
      </Field>
      <Field name="allergies" label="Alergias informadas"><Textarea name="allergies" defaultValue={p.allergies ?? ""} placeholder="Ex.: dipirona, frutos do mar" /></Field>
      <SubmitButton size="md">Salvar dados</SubmitButton>
    </ActionForm>
  );
}

export function ConditionsForm({ conditions, other, modules, next, submitLabel = "Salvar preferências" }: { conditions: string[]; other: string | null; modules: { pressao: boolean; glicemia: boolean; peso: boolean }; next?: string; submitLabel?: string }) {
  return (
    <ActionForm action={saveConditions}>
      {next && <input type="hidden" name="next" value={next} />}
      <Field name="conditions" label="O que você quer acompanhar?">
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((c) => (
            <label key={c.key} className="chip cursor-pointer">
              <input type="checkbox" name="conditions" value={c.key} defaultChecked={conditions.includes(c.key)} className="sr-only" />
              {c.label}
            </label>
          ))}
        </div>
      </Field>
      <Field name="otherConditions" label="Outras condições (opcional)"><Input name="otherConditions" defaultValue={other ?? ""} placeholder="Ex.: hipotireoidismo, asma" /></Field>
      <Field name="modules" label="Mostrar no meu painel">
        <div className="flex flex-wrap gap-2">
          {[["pressao", "Pressão arterial"], ["glicemia", "Glicemia"], ["peso", "Peso e medidas"]].map(([k, l]) => (
            <label key={k} className="chip cursor-pointer">
              <input type="checkbox" name="modules" value={k} defaultChecked={modules[k as keyof typeof modules]} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
      </Field>
      <SubmitButton size={next ? "lg" : "md"} className={next ? "w-full" : ""}>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}

export function EmergencyContactForm() {
  return (
    <ActionForm action={saveEmergencyContact} resetOnSuccess>
      <div className="grid gap-x-3 sm:grid-cols-3">
        <Field name="name" label="Nome"><Input name="name" /></Field>
        <Field name="phone" label="Telefone"><Input name="phone" type="tel" inputMode="tel" /></Field>
        <Field name="relation" label="Relação (opcional)"><Input name="relation" placeholder="Ex.: filha" /></Field>
      </div>
      <SubmitButton size="sm" variant="secondary">Adicionar contato</SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePassword}>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field name="current" label="Senha atual"><Input name="current" type="password" autoComplete="current-password" /></Field>
        <Field name="next" label="Nova senha"><Input name="next" type="password" autoComplete="new-password" /></Field>
      </div>
      <SubmitButton size="sm" variant="secondary">Alterar senha</SubmitButton>
    </ActionForm>
  );
}

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccount}>
      <p className="mb-4 text-[0.95rem] text-ink-2">Todos os seus registros, exames, arquivos e medicamentos serão apagados de forma definitiva. Recomendamos exportar seus dados antes.</p>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field name="confirm" label="Digite EXCLUIR"><Input name="confirm" autoComplete="off" /></Field>
        <Field name="password" label="Sua senha"><Input name="password" type="password" autoComplete="current-password" /></Field>
      </div>
      <SubmitButton size="md" variant="danger">Excluir minha conta e meus dados</SubmitButton>
    </ActionForm>
  );
}
