import Link from "next/link";
import { signUp } from "@/actions/auth";
import { ActionForm, Field, Input, SubmitButton } from "@/components/form";
import { DeviceTimezoneField } from "@/components/tz-field";

export const metadata = { title: "Criar conta" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Seu espaço de cuidado.</h1>
      <p className="mb-8 mt-2 text-ink-2">Crie sua conta em menos de um minuto.</p>
      <ActionForm action={signUp}>
        <DeviceTimezoneField />
        <Field name="name" label="Como podemos te chamar?">
          <Input name="name" autoComplete="given-name" required />
        </Field>
        <Field name="email" label="E-mail">
          <Input name="email" type="email" autoComplete="email" inputMode="email" required />
        </Field>
        <Field name="password" label="Crie uma senha" hint="Pelo menos 8 caracteres.">
          <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
        <fieldset className="mt-6 space-y-3 rounded-2xl bg-sand/70 p-4">
          <legend className="sr-only">Consentimentos</legend>
          <Field name="terms" className="mb-0">
            <label className="flex items-start gap-3 text-[0.95rem]">
              <input type="checkbox" name="terms" className="mt-1 size-5 accent-brand" />
              <span>
                Li e aceito os <Link href="/termos" target="_blank" className="font-semibold text-forest-700 underline">Termos de uso</Link> e a{" "}
                <Link href="/privacidade" target="_blank" className="font-semibold text-forest-700 underline">Política de privacidade</Link>.
              </span>
            </label>
          </Field>
          <Field name="health" className="mb-0">
            <label className="flex items-start gap-3 text-[0.95rem]">
              <input type="checkbox" name="health" className="mt-1 size-5 accent-brand" />
              <span>
                Autorizo, de forma específica, o armazenamento dos <strong>dados de saúde</strong> que eu registrar, exclusivamente para meu próprio acompanhamento. Posso revogar a qualquer momento excluindo minha conta.
              </span>
            </label>
          </Field>
        </fieldset>
        <SubmitButton className="mt-6 w-full">Criar minha conta</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-ink-2">
        Já tem conta? <Link href="/entrar" className="font-semibold text-forest-700 underline-offset-4 hover:underline">Entrar</Link>
      </p>
    </>
  );
}
