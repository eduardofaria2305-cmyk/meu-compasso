"use client";
/** Navegação: menu lateral no computador, barra inferior no celular. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, CalendarDays, Compass, ClipboardList, FileText, FlaskConical, HeartPulse, Home, LineChart, LogOut, Menu, Pill, Plus, Scale, Droplet, UserRound, X,
} from "lucide-react";
import { Logo } from "./logo";
import { cx } from "./ui";
import { signOut } from "@/actions/auth";
import { ThemeToggle } from "./theme";

export const NAV = [
  { href: "/", label: "Início", icon: Home },
  { href: "/saude", label: "Minha saúde", icon: HeartPulse },
  { href: "/registros", label: "Meus registros", icon: ClipboardList },
  { href: "/exames", label: "Meus exames", icon: FlaskConical },
  { href: "/medicamentos", label: "Medicamentos", icon: Pill },
  { href: "/acompanhamento", label: "Meu acompanhamento", icon: LineChart },
  { href: "/semana", label: "Minha semana", icon: Compass },
  { href: "/agenda", label: "Consultas e vacinas", icon: CalendarDays },
  { href: "/relatorio", label: "Relatório para o médico", icon: FileText },
  { href: "/perfil", label: "Meu perfil", icon: UserRound },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function Sidebar({ name }: { name: string }) {
  const path = usePathname();
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-surface/60 px-4 py-6 lg:flex">
      <Link href="/" className="mb-8 px-2">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Principal">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(path, href) ? "page" : undefined}
            className={cx(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition",
              isActive(path, href) ? "bg-sage-100 text-forest-800" : "text-ink-2 hover:bg-sand",
            )}
          >
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6 border-t border-line pt-4">
        <p className="truncate px-3 text-sm text-muted">Conectado como</p>
        <p className="truncate px-3 font-semibold">{name}</p>
        <ThemeToggle className="mt-2 w-full" />
        <form action={signOut}>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-ink-2 hover:bg-sand">
            <LogOut className="size-5" aria-hidden /> Sair
          </button>
        </form>
      </div>
    </aside>
  );
}

const QUICK = [
  { href: "/saude/pressao/novo", label: "Pressão", icon: HeartPulse },
  { href: "/saude/glicemia/novo", label: "Glicemia", icon: Droplet },
  { href: "/saude/peso/novo", label: "Peso e medidas", icon: Scale },
  { href: "/exames/novo", label: "Resultado de exame", icon: FlaskConical },
  { href: "/medicamentos", label: "Dose de medicamento", icon: Pill },
  { href: "/agenda/novo", label: "Consulta ou vacina", icon: CalendarDays },
];

/** Barra inferior: 4 destinos + botão central "Registrar". */
export function BottomNav() {
  const path = usePathname();
  const [sheet, setSheet] = useState<"add" | "more" | null>(null);
  useEffect(() => setSheet(null), [path]);
  const items = [
    { href: "/", label: "Início", icon: Home },
    { href: "/saude", label: "Saúde", icon: Activity },
    null,
    { href: "/medicamentos", label: "Remédios", icon: Pill },
  ];
  return (
    <>
      <nav aria-label="Principal" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {items.map((it) =>
            it ? (
              <Link key={it.href} href={it.href} aria-current={isActive(path, it.href) ? "page" : undefined} className={cx("flex flex-col items-center gap-1 py-2.5 text-[0.75rem] font-semibold", isActive(path, it.href) ? "text-forest-700" : "text-muted")}>
                <it.icon className="size-6" aria-hidden />
                {it.label}
              </Link>
            ) : (
              <div key="add" className="flex justify-center">
                <button onClick={() => setSheet("add")} className="-mt-5 grid size-16 place-items-center rounded-full bg-brand text-on-brand shadow-lg shadow-brand/30 active:scale-95" aria-label="Registrar">
                  <Plus className="size-8" aria-hidden />
                </button>
              </div>
            ),
          )}
          <button onClick={() => setSheet("more")} className="flex flex-col items-center gap-1 py-2.5 text-[0.75rem] font-semibold text-muted">
            <Menu className="size-6" aria-hidden /> Mais
          </button>
        </div>
      </nav>
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={sheet === "add" ? "O que você quer registrar?" : "Menu"}>
          <button className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setSheet(null)} aria-label="Fechar" />
          <div className="fade-in absolute inset-x-0 bottom-0 rounded-t-3xl bg-paper px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl">{sheet === "add" ? "O que você quer registrar?" : "Menu"}</h2>
              <button onClick={() => setSheet(null)} className="grid size-11 place-items-center rounded-full bg-sand" aria-label="Fechar">
                <X className="size-5" />
              </button>
            </div>
            {sheet === "add" ? (
              <div className="grid grid-cols-2 gap-3">
                {QUICK.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className="card flex flex-col items-start gap-3 p-4 font-semibold active:scale-[0.98]">
                    <span className="grid size-11 place-items-center rounded-xl bg-sage-100 text-forest-700">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    {label}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {NAV.slice(2).map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-[1.05rem] font-medium hover:bg-sand">
                    <Icon className="size-5 text-forest-700" aria-hidden /> {label}
                  </Link>
                ))}
                <ThemeToggle className="w-full py-3.5 text-[1.05rem]" />
                <form action={signOut}>
                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-[1.05rem] text-ink-2 hover:bg-sand">
                    <LogOut className="size-5" aria-hidden /> Sair
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
