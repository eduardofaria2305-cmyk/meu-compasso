import { FileDown, FileText } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { addDaysKey, dayKey } from "@/lib/dates";
import { Card, PageHeader, btnClass } from "@/components/ui";
import { ReportPresets } from "@/components/report-presets";

export const metadata = { title: "Relatório para o médico" };

const SECTIONS = [
  { key: "medicamentos", label: "Medicamentos cadastrados e adesão" },
  { key: "pressao", label: "Histórico de pressão arterial" },
  { key: "glicemia", label: "Histórico de glicemia" },
  { key: "peso", label: "Evolução do peso e medidas" },
  { key: "exames", label: "Resultados laboratoriais" },
  { key: "consultas", label: "Consultas, exames e vacinas" },
];

export default async function ReportPage() {
  const user = await requireUser();
  const today = dayKey(new Date(), user.timezone);
  const presets = [
    { label: "30 dias", from: addDaysKey(today, -29) },
    { label: "90 dias", from: addDaysKey(today, -89) },
    { label: "6 meses", from: addDaysKey(today, -181) },
    { label: "1 ano", from: addDaysKey(today, -364) },
  ];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Relatório para o médico" subtitle="Um resumo organizado para levar à consulta — com gráficos e tabelas." />
      <Card className="p-5 sm:p-7">
        <form action="/api/relatorio" method="post" target="_blank">
          <fieldset className="mb-6">
            <legend className="label">Período</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-[0.9rem] font-semibold text-ink-2">De<input type="date" name="de" id="de" defaultValue={presets[1].from} max={today} className="input mt-1" /></label>
              <label className="text-[0.9rem] font-semibold text-ink-2">Até<input type="date" name="ate" defaultValue={today} max={today} className="input mt-1" /></label>
            </div>
            <ReportPresets presets={presets} />
          </fieldset>
          <fieldset className="mb-6">
            <legend className="label">Incluir no relatório</legend>
            <div className="space-y-2">
              {SECTIONS.map((s) => (
                <label key={s.key} className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
                  <input type="checkbox" name="s" value={s.key} defaultChecked className="size-5 accent-forest-700" />
                  {s.label}
                </label>
              ))}
            </div>
            <p className="mt-2 text-[0.85rem] text-muted">Sua identificação (nome, idade, condições e alergias informadas) sempre aparece no topo.</p>
          </fieldset>
          <label className="label" htmlFor="notas">Observações para o médico (opcional)</label>
          <textarea id="notas" name="notas" rows={4} maxLength={3000} className="input mb-6 resize-y" placeholder="Ex.: tenho sentido tontura pela manhã; dúvidas sobre o horário do remédio…" />
          <div className="grid gap-3 sm:grid-cols-2">
            <button className={btnClass("primary", "lg")}><FileText className="size-5" aria-hidden /> Visualizar PDF</button>
            <button name="baixar" value="1" className={btnClass("secondary", "lg")}><FileDown className="size-5" aria-hidden /> Baixar PDF</button>
          </div>
        </form>
      </Card>
      <p className="mt-4 px-2 text-[0.85rem] text-muted">O relatório é gerado na hora, só para você. Compartilhe com quem quiser — nada é enviado automaticamente a terceiros.</p>
    </div>
  );
}
