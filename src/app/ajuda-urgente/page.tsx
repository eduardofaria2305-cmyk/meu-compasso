import { Phone } from "lucide-react";
import { PublicPage } from "@/components/public-page";
import { btnClass } from "@/components/ui";

export const metadata = { title: "Quando procurar ajuda" };

export default function UrgentHelp() {
  return (
    <PublicPage title="Quando procurar ajuda">
      <div className="not-prose grid gap-3 sm:grid-cols-2">
        <a href="tel:192" className={btnClass("primary", "lg") + " bg-clay hover:bg-clay-ink"}><Phone className="size-5" aria-hidden /> SAMU — 192</a>
        <a href="tel:193" className={btnClass("outline", "lg")}><Phone className="size-5" aria-hidden /> Bombeiros — 193</a>
      </div>
      <p>O Meu Compasso <strong>não monitora seus dados em tempo real</strong> e não aciona serviços de emergência. Se você sentir que algo não vai bem, confie em você: procure ajuda.</p>
      <h2>Ligue 192 ou vá a um pronto-atendimento se houver:</h2>
      <ul>
        <li>Dor ou aperto no peito, especialmente se espalhar para braço, costas, pescoço ou mandíbula.</li>
        <li>Falta de ar intensa ou repentina.</li>
        <li>Fraqueza, dormência ou formigamento em um lado do corpo; boca torta; dificuldade para falar ou entender.</li>
        <li>Dor de cabeça muito forte e repentina, alteração súbita da visão, confusão ou desmaio.</li>
        <li>Glicemia baixa com confusão, sonolência intensa, convulsão ou que não melhora com o plano orientado pela sua equipe.</li>
        <li>Glicemia muito alta com vômitos, dor abdominal, respiração acelerada ou sonolência.</li>
        <li>Palpitações com mal-estar, tontura forte ou desmaio.</li>
      </ul>
      <h2>Procure seu médico ou serviço de saúde em breve se:</h2>
      <ul>
        <li>Seus registros mudarem de forma importante em relação ao habitual.</li>
        <li>Valores fora das metas combinadas se repetirem.</li>
        <li>Você tiver dúvidas sobre seus medicamentos ou sentir efeitos indesejados.</li>
      </ul>
      <p>Nunca altere ou suspenda medicamentos por conta própria.</p>
    </PublicPage>
  );
}
