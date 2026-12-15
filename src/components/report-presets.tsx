"use client";
/** Atalhos de período do relatório: preenchem o campo "De". */
export function ReportPresets({ presets }: { presets: { label: string; from: string }[] }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {presets.map((p) => (
        <button key={p.label} type="button" className="rounded-full bg-sand px-3.5 py-1.5 text-[0.85rem] font-semibold text-ink-2 hover:bg-sand-2"
          onClick={() => { const el = document.getElementById("de") as HTMLInputElement | null; if (el) el.value = p.from; }}>
          Últimos {p.label}
        </button>
      ))}
    </div>
  );
}
