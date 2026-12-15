/**
 * Orientações de segurança.
 *
 * IMPORTANTE: estas regras NÃO classificam nem diagnosticam. Servem apenas para
 * mostrar uma orientação de cuidado quando um valor isolado está muito fora do
 * comum, sempre acompanhada da recomendação de procurar avaliação profissional.
 * Os limiares são deliberadamente amplos e conservadores; revise-os com a equipe
 * clínica responsável antes do lançamento comercial.
 */

export type SafetyNotice = { level: "atencao" | "urgente"; title: string; message: string };

const URGENT_SYMPTOMS_BP =
  "Se você estiver com dor no peito, falta de ar, dor de cabeça forte e repentina, alteração na visão, fraqueza ou formigamento em um lado do corpo, dificuldade para falar ou confusão, ligue 192 (SAMU) ou procure um pronto-atendimento agora.";

export function pressureNotice(sys: number, dia: number, hr?: number | null): SafetyNotice | null {
  if (sys >= 180 || dia >= 120) {
    return {
      level: "urgente",
      title: "Este valor merece atenção",
      message: `Aguarde 5 minutos sentado(a), em repouso, e meça novamente. ${URGENT_SYMPTOMS_BP} Mesmo sem sintomas, se o valor continuar alto, entre em contato com seu médico ou serviço de saúde hoje.`,
    };
  }
  if (sys < 90 || dia < 50) {
    return {
      level: "atencao",
      title: "Valor mais baixo que o habitual",
      message:
        "Se você sentir tontura forte, desmaio, confusão ou mal-estar intenso, procure atendimento (SAMU 192). Caso contrário, comente este registro com seu médico.",
    };
  }
  if (hr != null && (hr < 40 || hr > 130)) {
    return {
      level: "atencao",
      title: "Frequência cardíaca fora do comum",
      message:
        "Confira se a medição foi feita em repouso. Se houver palpitações, falta de ar, dor no peito ou desmaio, procure atendimento imediatamente (SAMU 192).",
    };
  }
  return null;
}

export function glucoseNotice(v: number): SafetyNotice | null {
  if (v < 70) {
    return {
      level: "urgente",
      title: "Glicemia baixa registrada",
      message:
        "Se você tem orientação médica para hipoglicemia, siga o plano combinado com sua equipe de saúde. Se houver confusão, sonolência intensa, desmaio ou se não melhorar, ligue 192 (SAMU). Não dirija até se sentir bem.",
    };
  }
  if (v >= 300) {
    return {
      level: "urgente",
      title: "Glicemia muito alta registrada",
      message:
        "Meça novamente para confirmar. Se houver vômitos, dor abdominal, respiração acelerada, sede intensa, sonolência ou confusão, procure atendimento imediatamente (SAMU 192). Entre em contato com sua equipe de saúde.",
    };
  }
  if (v >= 250) {
    return {
      level: "atencao",
      title: "Valor acima do habitual",
      message: "Acompanhe os próximos registros e siga as orientações da sua equipe de saúde. Se tiver mal-estar, procure atendimento.",
    };
  }
  return null;
}
