import Link from "next/link";
import { Logo } from "./logo";

export function PublicPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 font-display text-4xl tracking-tight">{title}</h1>
      {updated && <p className="mt-2 text-sm text-muted">Atualizado em {updated}</p>}
      <div className="prose-mc mt-8 space-y-4 text-[1rem] leading-relaxed text-ink-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">{children}</div>
    </div>
  );
}
