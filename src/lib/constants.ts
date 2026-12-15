/** Rótulos e opções compartilhados em toda a interface. */

export const CONSENT_VERSION = "2026-12-v1";

export const CONDITIONS = [
  { key: "diabetes", label: "Diabetes" },
  { key: "hipertensao", label: "Hipertensão" },
  { key: "dislipidemia", label: "Colesterol alterado (dislipidemia)" },
  { key: "obesidade", label: "Obesidade" },
  { key: "cardiovascular", label: "Doença cardiovascular" },
  { key: "prevencao", label: "Quero acompanhar de forma preventiva" },
  { key: "outra", label: "Outra condição" },
] as const;

export const GLUCOSE_CONTEXTS = [
  { key: "jejum", label: "Em jejum", short: "Jejum" },
  { key: "antes_refeicao", label: "Antes de uma refeição", short: "Antes" },
  { key: "apos_refeicao", label: "Depois de uma refeição", short: "Depois" },
  { key: "ao_deitar", label: "Ao deitar", short: "Ao deitar" },
  { key: "outro", label: "Outro momento", short: "Outro" },
] as const;
export const glucoseContextLabel = (k: string) => GLUCOSE_CONTEXTS.find((c) => c.key === k)?.label ?? k;

export const COMMON_EXAMS: { name: string; unit: string }[] = [
  { name: "Hemoglobina glicada (HbA1c)", unit: "%" },
  { name: "Glicemia de jejum", unit: "mg/dL" },
  { name: "Colesterol total", unit: "mg/dL" },
  { name: "HDL", unit: "mg/dL" },
  { name: "LDL", unit: "mg/dL" },
  { name: "Triglicerídeos", unit: "mg/dL" },
  { name: "Creatinina", unit: "mg/dL" },
  { name: "Ureia", unit: "mg/dL" },
  { name: "TSH", unit: "µUI/mL" },
  { name: "T4 livre", unit: "ng/dL" },
  { name: "TGO (AST)", unit: "U/L" },
  { name: "TGP (ALT)", unit: "U/L" },
  { name: "Vitamina D (25-OH)", unit: "ng/mL" },
  { name: "Vitamina B12", unit: "pg/mL" },
  { name: "Hemoglobina", unit: "g/dL" },
  { name: "Hematócrito", unit: "%" },
  { name: "Leucócitos", unit: "/mm³" },
  { name: "Plaquetas", unit: "/mm³" },
];

export const FILE_CATEGORIES = [
  { key: "exame", label: "Resultado de exame" },
  { key: "laudo", label: "Laudo / relatório" },
  { key: "receita", label: "Receita" },
  { key: "vacina", label: "Comprovante de vacina" },
  { key: "imagem", label: "Exame de imagem" },
  { key: "outro", label: "Outro documento" },
] as const;
export const fileCategoryLabel = (k: string) => FILE_CATEGORIES.find((c) => c.key === k)?.label ?? k;

export const MED_FORMS = ["Comprimido", "Cápsula", "Gotas", "Solução oral", "Injeção", "Insulina (caneta)", "Spray / inalação", "Pomada / creme", "Adesivo", "Outro"];

export const MED_FREQUENCIES = [
  { key: "diario", label: "Todos os dias" },
  { key: "dias_semana", label: "Em dias específicos" },
  { key: "se_necessario", label: "Quando necessário" },
] as const;

export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const APPOINTMENT_TYPES = [
  { key: "consulta", label: "Consulta" },
  { key: "retorno", label: "Retorno" },
  { key: "exame", label: "Exame agendado" },
  { key: "vacina", label: "Vacina" },
  { key: "procedimento", label: "Procedimento" },
  { key: "outro", label: "Outro compromisso" },
] as const;
export const appointmentTypeLabel = (k: string) => APPOINTMENT_TYPES.find((c) => c.key === k)?.label ?? k;

export const GOAL_METRICS = [
  { key: "sistolica", label: "Pressão sistólica (máxima)", unit: "mmHg", kind: "max" },
  { key: "diastolica", label: "Pressão diastólica (mínima)", unit: "mmHg", kind: "max" },
  { key: "glicemia_jejum", label: "Glicemia em jejum", unit: "mg/dL", kind: "range" },
  { key: "glicemia_pos", label: "Glicemia após refeições", unit: "mg/dL", kind: "range" },
  { key: "peso", label: "Peso", unit: "kg", kind: "target" },
  { key: "circunferencia", label: "Circunferência abdominal", unit: "cm", kind: "max" },
  { key: "hba1c", label: "Hemoglobina glicada (HbA1c)", unit: "%", kind: "max" },
  { key: "ldl", label: "LDL", unit: "mg/dL", kind: "max" },
] as const;
export const goalMetric = (k: string) => GOAL_METRICS.find((g) => g.key === k);

export const ROUTINE_KINDS = [
  { key: "pressao", label: "Medir a pressão" },
  { key: "glicemia", label: "Medir a glicemia" },
  { key: "peso", label: "Me pesar" },
  { key: "outro", label: "Outro lembrete" },
] as const;

/** Paleta dos gráficos (validada para daltonismo e contraste sobre branco). */
export const CHART = {
  green: "#1F7A52",
  amber: "#B87C22",
  violet: "#7B5BB0",
  red: "#C2493A",
  grid: "#E9E5DC",
  axis: "#8A8D86",
  band: "rgba(31,122,82,0.08)",
};
