import Link from "next/link";
import { LogoMark } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <LogoMark className="mx-auto mb-6 size-14" />
        <h1 className="font-display text-3xl">Página não encontrada</h1>
        <p className="mt-2 text-ink-2">O endereço pode ter mudado ou o registro foi excluído.</p>
        <Link href="/" className="mt-6 inline-block rounded-2xl bg-forest-700 px-6 py-3 font-semibold text-white">Ir para o início</Link>
      </div>
    </div>
  );
}
