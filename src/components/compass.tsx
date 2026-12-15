/** Rosa dos ventos da Bússola do Autocuidado (SVG puro, acessível). */
import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import type { Compass as CompassData } from "@/lib/compass";
import { Card, cx } from "./ui";

const SIZE = 240;
const C = SIZE / 2;
const R = 92;

function polar(angleDeg: number, r: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
}

export function CompassRose({ data, size = SIZE }: { data: CompassData; size?: number }) {
  const n = data.pillars.length;
  const angles = data.pillars.map((_, i) => (360 / n) * i);
  const weakestIdx = data.pillars.reduce((w, p, i, arr) => (p.score < arr[w].score ? i : w), 0);
  const needleAngle = data.next ? angles[weakestIdx] : 0;
  const label = data.pillars.map((p) => `${p.label}: ${p.score} de 100`).join("; ");

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={size} height={size} role="img" aria-label={`Bússola do Autocuidado. ${label}.`} className="compass-rose shrink-0 overflow-visible">
      {/* Anéis de referência */}
      {[1, 0.75, 0.5, 0.25].map((f) => (
        <circle key={f} cx={C} cy={C} r={R * f} className={cx("fill-none", f === 1 ? "stroke-sage-300" : "stroke-line")} strokeWidth={f === 1 ? 1.5 : 1} strokeDasharray={f === 1 ? undefined : "2 4"} />
      ))}
      {/* Marcas de grau */}
      {Array.from({ length: 36 }, (_, i) => {
        const [x1, y1] = polar(i * 10, R + 4);
        const [x2, y2] = polar(i * 10, R + (i % 9 === 0 ? 11 : 7));
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-sage-300" strokeWidth={i % 9 === 0 ? 2 : 1} />;
      })}
      {/* Pétalas: comprimento proporcional à pontuação */}
      {data.pillars.map((p, i) => {
        const len = Math.max(0.1, p.score / 100) * R;
        const half = n <= 2 ? 22 : 360 / n / 2.6;
        const [tx, ty] = polar(angles[i], len);
        const [lx, ly] = polar(angles[i] - half, len * 0.32);
        const [rx, ry] = polar(angles[i] + half, len * 0.32);
        return (
          <g key={p.key} className="compass-petal" style={{ transformOrigin: `${C}px ${C}px`, animationDelay: `${i * 90}ms` }}>
            <path d={`M${C},${C} L${lx},${ly} L${tx},${ty} Z`} className="fill-sage-400" />
            <path d={`M${C},${C} L${rx},${ry} L${tx},${ty} Z`} className="fill-brand" />
          </g>
        );
      })}
      {/* Agulha: aponta o próximo passo */}
      {data.next && (
        <g className="compass-needle" style={{ transformOrigin: `${C}px ${C}px`, ["--needle" as string]: `${needleAngle}deg` }}>
          <path d={`M${C},${C - R + 18} L${C + 5},${C} L${C},${C + 14} L${C - 5},${C} Z`} className="fill-clay" opacity={0.9} />
        </g>
      )}
      <circle cx={C} cy={C} r={7} className="fill-surface stroke-brand" strokeWidth={2.5} />
      {/* Rótulos */}
      {data.pillars.map((p, i) => {
        const [x, y] = polar(angles[i], R + 26);
        const anchor = Math.abs(x - C) < 4 ? "middle" : x > C ? "start" : "end";
        return (
          <text key={p.key} x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className="fill-ink-2 text-[11px] font-semibold">
            {p.short}
          </text>
        );
      })}
    </svg>
  );
}

export function CompassCard({ data }: { data: CompassData }) {
  return (
    <Card className="mb-8 overflow-hidden p-5 sm:p-6">
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
        <div className="relative px-6 pt-2">
          <CompassRose data={data} size={230} />
        </div>
        <div className="w-full min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[0.85rem] font-semibold uppercase tracking-wider text-muted">Bússola do Autocuidado</p>
            {data.streak > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-[0.85rem] font-semibold text-amber-ink">
                <Flame className="size-4" aria-hidden /> {data.streak} {data.streak === 1 ? "dia" : "dias"} seguidos
              </span>
            )}
          </div>
          <h2 className="mt-1 font-display text-3xl tracking-tight">
            {data.heading}
            {data.overall != null && <span className="ml-2 text-xl text-muted">{data.overall}<span className="text-base">/100</span></span>}
          </h2>
          <p className="mt-1 text-[0.95rem] text-ink-2">Mede seus hábitos de cuidado — não avalia seus resultados de saúde.</p>
          <ul className="mt-4 space-y-2.5">
            {data.pillars.map((p) => (
              <li key={p.key}>
                <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
                  <span className="font-semibold">{p.label}</span>
                  <span className="shrink-0 tabular-nums text-ink-2">{p.score}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand" aria-hidden>
                  <div className="compass-bar h-full rounded-full bg-brand" style={{ width: `${Math.max(2, p.score)}%` }} />
                </div>
                <p className="mt-0.5 text-[0.85rem] text-muted">{p.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {data.next && (
              <Link href={data.next.href} className="group inline-flex min-h-12 flex-1 items-center gap-3 rounded-2xl border border-clay/30 bg-clay-soft/60 px-4 py-2.5 text-[0.95rem] font-medium text-ink hover:bg-clay-soft">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-clay text-[0.75rem] font-bold text-paper" aria-hidden>↑</span>
                <span className="min-w-0 flex-1"><span className="block text-[0.8rem] font-semibold text-clay-ink">Próximo passo</span>{data.next.text}</span>
                <ArrowRight className="size-5 shrink-0 transition group-hover:translate-x-0.5" aria-hidden />
              </Link>
            )}
            <Link href="/semana" className="inline-flex min-h-12 items-center gap-2 rounded-2xl px-3 font-semibold text-forest-700 hover:bg-sage-50">
              Minha semana <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
