import { LogoMark } from "@/components/logo";

export const metadata = { title: "Sem conexão" };
export const dynamic = "force-static";

export default function Offline() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <LogoMark className="mx-auto mb-6 size-14" />
        <h1 className="font-display text-3xl">Você está sem internet</h1>
        <p className="mt-3 text-ink-2">Seus dados ficam guardados com segurança no servidor. Assim que a conexão voltar, é só tocar abaixo.</p>
        <a href="/" className="mt-6 inline-block rounded-2xl bg-forest-700 px-6 py-3 font-semibold text-white">Tentar novamente</a>
        <p className="mt-8 text-sm text-muted">Em caso de urgência, ligue <a href="tel:192" className="font-bold text-clay-ink">192 (SAMU)</a>.</p>
      </div>
    </div>
  );
}
