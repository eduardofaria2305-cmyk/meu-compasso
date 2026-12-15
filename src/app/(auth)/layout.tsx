import Link from "next/link";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-forest-800 p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Logo />
        <div className="relative z-10 max-w-md">
          <p className="font-display text-5xl leading-[1.05] tracking-tight">Sua saúde,<br />no seu ritmo.</p>
          <p className="mt-5 text-lg text-sage-200">Pressão, glicemia, peso, exames, medicamentos e consultas — organizados em um espaço só seu, para acompanhar ao longo dos anos.</p>
        </div>
        <p className="relative z-10 text-sm text-sage-300">Seus dados são seus. Protegidos e nunca compartilhados sem sua autorização.</p>
        <svg className="absolute -bottom-40 -right-40 size-[36rem] opacity-[0.12]" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="96" fill="none" stroke="#C8D8C0" strokeWidth="1" />
          <circle cx="100" cy="100" r="70" fill="none" stroke="#C8D8C0" strokeWidth="1" />
          <circle cx="100" cy="100" r="44" fill="none" stroke="#C8D8C0" strokeWidth="1" />
          <path d="M100 10 112 100 100 190 88 100Z" fill="#C8D8C0" />
        </svg>
      </section>
      <section className="flex flex-col px-6 py-8 sm:px-10">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
        <p className="text-center text-sm text-muted">
          <Link href="/privacidade" className="underline-offset-4 hover:underline">Privacidade</Link> ·{" "}
          <Link href="/termos" className="underline-offset-4 hover:underline">Termos de uso</Link> ·{" "}
          <Link href="/ajuda-urgente" className="underline-offset-4 hover:underline">Ajuda urgente</Link>
        </p>
      </section>
    </div>
  );
}
