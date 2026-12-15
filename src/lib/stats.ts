/** Estatística descritiva simples — nunca interpretação clínica. */

export function mean(xs: number[]) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}
export function stdev(xs: number[]) {
  const m = mean(xs);
  if (m == null || xs.length < 2) return null;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}
export function round(x: number | null | undefined, d = 0) {
  if (x == null || Number.isNaN(x)) return null;
  const f = 10 ** d;
  return Math.round(x * f) / f;
}
export function fmtNum(x: number | null | undefined, d = 0) {
  if (x == null) return "—";
  return x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
export function bmi(weightKg?: number | null, heightCm?: number | null) {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** Resultado de exame: até 2 casas, sem zeros à direita (7,1 · 0,98 · 109). */
export function fmtLab(x: number | null | undefined) {
  if (x == null) return "—";
  return x.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}
