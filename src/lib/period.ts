/**
 * Filtros de período usados em gráficos, históricos e relatório.
 * Lidos da URL (?p=30d ou ?de=AAAA-MM-DD&ate=AAAA-MM-DD) para que o filtro
 * funcione sem JavaScript e possa ser compartilhado/atualizado.
 */
import { addDaysKey, dayKey, fromLocal, DEFAULT_TZ } from "./dates";

export const PERIODS = [
  { key: "7d", label: "7 dias", days: 7 },
  { key: "30d", label: "30 dias", days: 30 },
  { key: "90d", label: "90 dias", days: 90 },
  { key: "6m", label: "6 meses", days: 182 },
  { key: "1a", label: "1 ano", days: 365 },
] as const;

export type Period = { key: string; label: string; from: Date; to: Date; fromKey: string; toKey: string };

export function resolvePeriod(
  sp: Record<string, string | string[] | undefined>,
  tz = DEFAULT_TZ,
  fallback = "30d",
): Period {
  const today = dayKey(new Date(), tz);
  const de = typeof sp.de === "string" ? sp.de : undefined;
  const ate = typeof sp.ate === "string" ? sp.ate : undefined;
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (de && iso.test(de)) {
    const toKey = ate && iso.test(ate) ? ate : today;
    const [a, b] = de <= toKey ? [de, toKey] : [toKey, de];
    return {
      key: "custom",
      label: "Personalizado",
      fromKey: a,
      toKey: b,
      from: fromLocal(a, "00:00", tz),
      to: fromLocal(addDaysKey(b, 1), "00:00", tz),
    };
  }
  const key = typeof sp.p === "string" ? sp.p : fallback;
  const p = PERIODS.find((x) => x.key === key) ?? PERIODS.find((x) => x.key === fallback)!;
  const fromKey = addDaysKey(today, -(p.days - 1));
  return {
    key: p.key,
    label: p.label,
    fromKey,
    toKey: today,
    from: fromLocal(fromKey, "00:00", tz),
    to: fromLocal(addDaysKey(today, 1), "00:00", tz),
  };
}
