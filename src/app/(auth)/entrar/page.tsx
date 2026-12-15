import Link from "next/link";
import { signIn } from "@/actions/auth";
import { ActionForm, Field, Input, SubmitButton } from "@/components/form";
import { emailEnabled } from "@/lib/email";

export const metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Que bom ver você.</h1>
      <p className="mb-8 mt-2 text-ink-2">Entre para continuar seu acompanhamento.</p>
      {sp.conta === "excluida" && <p className="mb-6 rounded-2xl bg-sage-100 px-4 py-3 text-forest-800">Sua conta e todos os seus dados foram excluídos.</p>}
      {sp.senha === "redefinida" && <p className="mb-6 rounded-2xl bg-sage-100 px-4 py-3 text-forest-800">Nova senha salva. Entre com ela para continuar.</p>}
      {sp.senha === "alterada" && <p className="mb-6 rounded-2xl bg-sage-100 px-4 py-3 text-forest-800">Senha alterada. Entre novamente com a nova senha.</p>}
      <ActionForm action={signIn}>
        <Field name="email" label="E-mail">
          <Input name="email" type="email" autoComplete="email" inputMode="email" required />
        </Field>
        <Field name="password" label="Senha">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field>
        <SubmitButton className="mt-2 w-full">Entrar</SubmitButton>
      </ActionForm>
      {emailEnabled() && (
        <p className="mt-4 text-center">
          <Link href="/esqueci-senha" className="font-medium text-forest-700 underline-offset-4 hover:underline">Esqueci minha senha</Link>
        </p>
      )}
      <p className="mt-6 text-center text-ink-2">
        Ainda não tem conta?{" "}
        <Link href="/criar-conta" className="font-semibold text-forest-700 underline-offset-4 hover:underline">Criar conta grátis</Link>
      </p>
    </>
  );
}
