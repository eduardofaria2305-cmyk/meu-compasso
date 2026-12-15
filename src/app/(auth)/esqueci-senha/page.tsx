import Link from "next/link";
import { requestPasswordReset } from "@/actions/password-reset";
import { ActionForm, Field, Input, SubmitButton } from "@/components/form";
import { emailEnabled } from "@/lib/email";

export const metadata = { title: "Esqueci minha senha" };
export const dynamic = "force-dynamic";

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Esqueceu a senha?</h1>
      {emailEnabled() ? (
        <>
          <p className="mb-8 mt-2 text-ink-2">Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.</p>
          <ActionForm action={requestPasswordReset}>
            <Field name="email" label="E-mail">
              <Input name="email" type="email" autoComplete="email" inputMode="email" required />
            </Field>
            <SubmitButton className="mt-2 w-full">Enviar link</SubmitButton>
          </ActionForm>
        </>
      ) : (
        <p className="mb-8 mt-2 text-ink-2">A recuperação por e-mail ainda não está ativa neste endereço. Fale com o suporte do Meu Compasso para recuperar o acesso.</p>
      )}
      <p className="mt-6 text-center">
        <Link href="/entrar" className="font-semibold text-forest-700 underline-offset-4 hover:underline">Voltar para entrar</Link>
      </p>
    </>
  );
}
