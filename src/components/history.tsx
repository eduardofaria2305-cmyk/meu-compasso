/** Histórico cronológico agrupado por dia (serve também como "visão em tabela" dos gráficos). */
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { dayKey, fmtRelativeDay, fmtTime } from "@/lib/dates";
import { DemoBadge } from "./ui";

export type HistoryRow = { id: string; at: Date; href: string; main: ReactNode; sub?: ReactNode; demo?: boolean; flag?: ReactNode };

export function History({ rows, tz, empty = "Nenhum registro neste período." }: { rows: HistoryRow[]; tz: string; empty?: string }) {
  if (!rows.length) return <p className="card px-5 py-8 text-center text-muted">{empty}</p>;
  const groups = new Map<string, HistoryRow[]>();
  for (const r of rows) {
    const k = dayKey(r.at, tz);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([k, items]) => (
        <section key={k}>
          <h3 className="mb-1.5 px-1 text-[0.85rem] font-bold uppercase tracking-wide text-muted">{fmtRelativeDay(items[0].at, tz)}</h3>
          <ul className="card divide-y divide-line">
            {items.map((r) => (
              <li key={r.id}>
                <Link href={r.href} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-sand/40">
                  <span className="w-12 shrink-0 text-[0.95rem] font-semibold tabular-nums text-muted">{fmtTime(r.at, tz)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {r.main}
                      <DemoBadge show={r.demo} />
                    </span>
                    {r.sub && <span className="block truncate text-[0.9rem] text-muted">{r.sub}</span>}
                  </span>
                  {r.flag}
                  <ChevronRight className="size-5 shrink-0 text-muted/60" aria-label="Editar" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
