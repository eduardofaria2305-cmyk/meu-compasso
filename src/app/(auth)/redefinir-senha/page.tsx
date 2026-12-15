import Link from "next/link";
import { resetPassword } from "@/actions/password-reset";
import { ActionForm, Field, Input, SubmitButton } from "@/components/form";

export const metadata = { title: "Criar nova senha" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { t } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Criar nova senha</h1>
      {t ? (
        <>
          <p className="mb-8 mt-2 text-ink-2">Escolha uma senha com pelo menos 8 caracteres. Por segurança, você sairá de todos os aparelhos.</p>
          <ActionForm action={resetPassword}>
            <input type="hidden" name="token" value={t} />
            <Field name="password" label="Nova senha"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
            <Field name="confirm" label="Repita a nova senha"><Input name="confirm" type="password" autoComplete="new-password" minLength={8} required /></Field>
            <SubmitButton className="mt-2 w-full">Salvar nova senha</SubmitButton>
          </ActionForm>
        </>
      ) : (
        <p className="mb-8 mt-2 text-ink-2">Link inválido. Abra o link exatamente como recebeu no e-mail ou peça um novo.</p>
      )}
      <p className="mt-6 text-center">
        <Link href="/esqueci-senha" className="font-semibold text-forest-700 underline-offset-4 hover:underline">Pedir um novo link</Link>
      </p>
    </>
  );
}
