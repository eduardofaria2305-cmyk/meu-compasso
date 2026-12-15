"use client";
/**
 * Gráficos (Recharts). Paleta validada para daltonismo; linhas de 2px,
 * pontos ≥ 8px, grade discreta, tooltip com data/hora em pt-BR.
 * O histórico em lista abaixo de cada gráfico funciona como "visão em tabela".
 */
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CHART } from "@/lib/constants";
import { useIsDark } from "./theme";

/** Versões validadas da paleta para o fundo noturno (#1B2320). */
const DARK: Record<string, string> = {
  [CHART.green]: "#3FA877", [CHART.amber]: "#C28A2A", [CHART.violet]: "#A88BE0", [CHART.red]: "#E57A66",
};
function usePalette() {
  const dark = useIsDark();
  return {
    c: (hex: string) => (dark ? DARK[hex] ?? hex : hex),
    grid: dark ? "#2A3530" : CHART.grid,
    axis: dark ? "#94A097" : CHART.axis,
    band: dark ? "rgba(63,168,119,0.12)" : CHART.band,
    ring: dark ? "#1B2320" : "#FFFFFF",
    label: dark ? "#C1CAC4" : "#4d564f",
    cursor: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
  };
}

export type Series = { key: string; label: string; color: string };
export type Point = { t: number } & Record<string, number | null>;
export type Band = { min?: number | null; max?: number | null; label: string };

const fmtDay = (t: number, tz: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit" }).format(t);
const fmtFull = (t: number, tz: string, withTime: boolean) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(t);
const nf = (v: number, d: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: d });

export function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-4 text-[0.85rem] text-ink-2">
      {series.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span className="h-[3px] w-4 rounded-full" style={{ background: s.color }} /> {s.label}
        </span>
      ))}
    </div>
  );
}

export function TrendChart({
  data, series, unit, bands = [], height = 240, tz = "America/Sao_Paulo", withTime = true, decimals = 0, emptyText = "Ainda não há registros neste período.",
}: {
  data: Point[]; series: Series[]; unit: string; bands?: Band[]; height?: number; tz?: string; withTime?: boolean; decimals?: number; emptyText?: string;
}) {
  const pal = usePalette();
  if (!data.length) return <div className="grid place-items-center rounded-2xl bg-sand/50 text-center text-[0.95rem] text-muted" style={{ height }}>{emptyText}</div>;
  const values = data.flatMap((d) => series.map((s) => d[s.key]).filter((v): v is number => v != null));
  const bandVals = bands.flatMap((b) => [b.min, b.max]).filter((v): v is number => v != null);
  const lo = Math.min(...values, ...bandVals);
  const hi = Math.max(...values, ...bandVals);
  const pad = Math.max((hi - lo) * 0.15, hi * 0.02, 1);
  const domain = [Math.max(0, Math.floor((lo - pad) * 10 ** decimals) / 10 ** decimals), Math.ceil((hi + pad) * 10 ** decimals) / 10 ** decimals];
  const single = data.length === 1;
  series = series.map((x) => ({ ...x, color: pal.c(x.color) }));

  return (
    <div>
      <Legend series={series} />
      <div style={{ height }} role="img" aria-label={`Gráfico de ${series.map((s) => s.label).join(" e ")}, ${data.length} registros`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={pal.grid} vertical={false} />
            <XAxis dataKey="t" type="number" scale="time" domain={single ? [data[0].t - 864e5, data[0].t + 864e5] : ["dataMin", "dataMax"]} tickFormatter={(t) => fmtDay(t, tz)} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis domain={domain} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => nf(v, decimals)} />
            {bands.map((b, i) =>
              b.min != null && b.max != null ? (
                <ReferenceArea key={i} y1={b.min} y2={b.max} fill={pal.band} stroke="none" ifOverflow="extendDomain" label={{ value: b.label, position: "insideTopLeft", fill: pal.axis, fontSize: 11 }} />
              ) : (
                <ReferenceLine key={i} y={(b.max ?? b.min)!} stroke={pal.c(CHART.green)} strokeDasharray="5 4" strokeOpacity={0.6} ifOverflow="extendDomain" label={{ value: b.label, position: "insideTopLeft", fill: pal.axis, fontSize: 11 }} />
              ),
            )}
            <Tooltip
              cursor={{ stroke: pal.axis, strokeDasharray: "3 3" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-lg">
                    <p className="mb-1 font-semibold text-ink">{fmtFull(Number(label), tz, withTime)}</p>
                    {payload.map((p) => (
                      <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink-2">
                        <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                        {series.find((s) => s.key === p.dataKey)?.label}: <strong className="text-ink">{nf(Number(p.value), decimals)}</strong> {unit}
                      </p>
                    ))}
                  </div>
                ) : null
              }
            />
            {series.map((s) => (
              <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} type="monotone" connectNulls isAnimationActive={false}
                dot={data.length <= 40 ? { r: 4, fill: s.color, stroke: pal.ring, strokeWidth: 2 } : false}
                activeDot={{ r: 6, stroke: pal.ring, strokeWidth: 2 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Mini-gráfico para cartões do painel (sem eixos). */
export function Sparkline({ values, color = CHART.green, height = 40 }: { values: number[]; color?: string; height?: number }) {
  const pal = usePalette();
  if (values.length < 2) return <div style={{ height }} />;
  color = pal.c(color);
  const data = values.map((v, i) => ({ i, v }));
  return (
    <div style={{ height }} aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 2, bottom: 2, left: 2 }}>
          <defs>
            <linearGradient id={`g${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.18} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin - 2", "dataMax + 2"]} />
          <Area dataKey="v" stroke={color} strokeWidth={2} fill={`url(#g${color.slice(1)})`} type="monotone" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras horizontais com rótulo de valor (ex.: média de glicemia por momento). */
export function HBarChart({ data, unit, color = CHART.green }: { data: { label: string; value: number; n: number }[]; unit: string; color?: string }) {
  const pal = usePalette();
  if (!data.length) return <p className="text-[0.95rem] text-muted">Sem dados suficientes no período.</p>;
  color = pal.c(color);
  return (
    <div style={{ height: data.length * 52 + 8 }} role="img" aria-label="Comparação de médias">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={14}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis type="category" dataKey="label" width={88} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: pal.cursor }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-lg">
                  <p className="font-semibold">{payload[0].payload.label}</p>
                  <p className="text-ink-2">
                    Média <strong className="text-ink">{nf(Number(payload[0].value), 0)}</strong> {unit} · {payload[0].payload.n} medições
                  </p>
                </div>
              ) : null
            }
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {data.map((_, i) => <Cell key={i} fill={color} />)}
            <LabelList dataKey="value" position="right" formatter={(v: unknown) => `${nf(Number(v), 0)} ${unit}`} style={{ fill: pal.label, fontSize: 13, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Colunas por dia (adesão, frequência de registros). */
export function DayBars({ data, tz = "America/Sao_Paulo", unit = "", max, height = 160, color = CHART.green, label = "Valor" }: { data: { t: number; v: number }[]; tz?: string; unit?: string; max?: number; height?: number; color?: string; label?: string }) {
  const pal = usePalette();
  if (!data.length) return null;
  color = pal.c(color);
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }} barCategoryGap={2}>
          <CartesianGrid stroke={pal.grid} vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => fmtDay(t, tz)} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis domain={[0, max ?? "auto"]} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: pal.cursor }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-lg">
                  <p className="font-semibold">{fmtFull(Number(payload[0].payload.t), tz, false)}</p>
                  <p className="text-ink-2">{label}: <strong className="text-ink">{nf(Number(payload[0].value), 0)}{unit}</strong></p>
                </div>
              ) : null
            }
          />
          <Bar dataKey="v" fill={color} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
