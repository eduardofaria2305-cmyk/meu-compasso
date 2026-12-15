import { PublicPage } from "@/components/public-page";

export const metadata = { title: "Termos de uso" };

export default function Terms() {
  return (
    <PublicPage title="Termos de uso" updated="dezembro de 2026">
      <p>Ao usar o Meu Compasso, você concorda com estes termos.</p>
      <h2>1. O que o Meu Compasso é</h2>
      <p>Uma ferramenta pessoal de <strong>registro e acompanhamento</strong> de informações de saúde. Ele organiza o que você informa e mostra gráficos e resumos descritivos.</p>
      <h2>2. O que o Meu Compasso não é</h2>
      <ul>
        <li>Não é um dispositivo médico e não faz diagnósticos.</li>
        <li>Não recomenda, altera ou suspende medicamentos.</li>
        <li>Não substitui consultas, exames ou a avaliação de profissionais de saúde.</li>
        <li>Não monitora seus dados em tempo real nem aciona serviços de emergência.</li>
      </ul>
      <h2>3. Suas responsabilidades</h2>
      <p>Manter sua senha em sigilo, registrar informações corretas e seguir sempre as orientações da sua equipe de saúde. Em situações de urgência, ligue 192 (SAMU).</p>
      <h2>4. Orientações de segurança</h2>
      <p>Quando um valor muito fora do comum é registrado, o app exibe orientações gerais de segurança. Elas são propositalmente amplas, não avaliam seu caso individual e não dispensam avaliação profissional.</p>
      <h2>5. Conta e dados</h2>
      <p>Você pode exportar ou excluir seus dados a qualquer momento. Veja a Política de privacidade.</p>
    </PublicPage>
  );
}
