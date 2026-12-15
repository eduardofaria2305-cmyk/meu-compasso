"use client";
/** Filtro de período via URL (?p=30d ou ?de=&ate=), compartilhável e sem estado oculto. */
import Link from "next/link";
import { useState } from "react";
import { PERIODS } from "@/lib/period";
import { cx } from "./ui";

type P = { key: string; fromKey: string; toKey: string };

export function PeriodFilter({ base, period, extra = {} }: { base: string; period: P; extra?: Record<string, string> }) {
  const [custom, setCustom] = useState(period.key === "custom");
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ ...extra, ...o }).toString();
  const pill = (on: boolean) =>
    cx("shrink-0 rounded-full px-4 py-2 text-[0.9rem] font-semibold transition", on ? "bg-forest-700 text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-sage-300");
  return (
    <div className="no-print mb-5">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Período">
        {PERIODS.map((p) => (
          <Link key={p.key} href={base + qs({ p: p.key })} scroll={false} aria-current={period.key === p.key ? "true" : undefined} className={pill(period.key === p.key && !custom)} onClick={() => setCustom(false)}>
            {p.label}
          </Link>
        ))}
        <button type="button" onClick={() => setCustom(!custom)} className={pill(custom)} aria-expanded={custom}>
          Personalizado
        </button>
      </div>
      {custom && (
        <form action={base} className="fade-in mt-3 flex flex-wrap items-end gap-2">
          {Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <label className="text-sm font-semibold text-ink-2">
            De
            <input type="date" name="de" defaultValue={period.fromKey} className="input mt-1 py-2" required />
          </label>
          <label className="text-sm font-semibold text-ink-2">
            Até
            <input type="date" name="ate" defaultValue={period.toKey} className="input mt-1 py-2" />
          </label>
          <button className="min-h-12 rounded-xl bg-sage-100 px-5 font-semibold text-forest-800">Aplicar</button>
        </form>
      )}
    </div>
  );
}
