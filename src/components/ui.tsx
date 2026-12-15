/** Componentes visuais básicos (server-safe). */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronLeft, Info } from "lucide-react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const btn = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover shadow-sm",
  secondary: "bg-sage-100 text-forest-800 hover:bg-sage-200",
  ghost: "text-forest-700 hover:bg-sage-50",
  outline: "border border-line bg-surface text-ink hover:border-sage-300",
  danger: "bg-clay-soft text-clay-ink hover:bg-clay-soft/70",
};
export type BtnVariant = keyof typeof btn;
export const btnClass = (v: BtnVariant = "primary", size: "md" | "lg" | "sm" = "md") =>
  cx(
    "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none",
    size === "lg" && "px-6 py-4 text-[1.05rem] min-h-14",
    size === "md" && "px-5 py-3 min-h-12",
    size === "sm" && "px-3.5 py-2 text-sm min-h-10",
    btn[v],
  );

export function LinkButton({ variant = "primary", size = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVariant; size?: "md" | "lg" | "sm" }) {
  return <Link {...p} className={cx(btnClass(variant, size), className)} />;
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div {...p} className={cx("card", className)} />;
}

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: ReactNode; back?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back} className="mb-2 -ml-1 inline-flex items-center gap-1 rounded-lg py-1 pr-2 text-[0.95rem] font-medium text-forest-700 hover:bg-sage-50">
            <ChevronLeft className="size-5" aria-hidden /> Voltar
          </Link>
        )}
        <h1 className="font-display text-[1.9rem] leading-tight tracking-tight md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-ink-2">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 pt-1">{action}</div>}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between gap-3 first:mt-0">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-3 grid size-14 place-items-center rounded-full bg-sage-50 text-sage-500">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[0.95rem] text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function DemoBadge({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex shrink-0 items-center rounded-full bg-amber-soft px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide text-amber-ink" title="Dado de exemplo">
      Exemplo
    </span>
  );
}

export function Badge({ tone = "sage", children }: { tone?: "sage" | "amber" | "clay" | "gray"; children: ReactNode }) {
  const t = {
    sage: "bg-sage-100 text-forest-800",
    amber: "bg-amber-soft text-amber-ink",
    clay: "bg-clay-soft text-clay-ink",
    gray: "bg-sand text-ink-2",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8rem] font-semibold", t)}>{children}</span>;
}

/** Aviso fixo de responsabilidade médica. */
export function Disclaimer({ className }: { className?: string }) {
  return (
    <p className={cx("flex items-start gap-2 rounded-2xl bg-sand px-4 py-3 text-[0.85rem] leading-relaxed text-ink-2", className)}>
      <Info className="mt-0.5 size-4 shrink-0 text-sage-500" aria-hidden />
      <span>
        O Meu Compasso é uma ferramenta de registro e acompanhamento. Não faz diagnósticos e não substitui a avaliação do seu médico ou equipe de saúde.
        Em caso de urgência, ligue <strong>192 (SAMU)</strong>.
      </span>
    </p>
  );
}

export function Stat({ label, value, unit, hint }: { label: string; value: ReactNode; unit?: string; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-sand/60 px-4 py-3">
      <p className="text-[0.8rem] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl tracking-tight">
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-medium text-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-[0.8rem] text-muted">{hint}</p>}
    </div>
  );
}
