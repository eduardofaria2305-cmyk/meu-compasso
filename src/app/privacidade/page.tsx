import { PublicPage } from "@/components/public-page";

export const metadata = { title: "Política de privacidade" };

// Modelo inicial alinhado à LGPD (Lei 13.709/2018). Revise com assessoria jurídica
// e preencha os dados do controlador e do encarregado antes do lançamento.
export default function Privacy() {
  return (
    <PublicPage title="Política de privacidade" updated="dezembro de 2026">
      <p>O Meu Compasso foi criado para que você registre e acompanhe a própria saúde. Seus dados de saúde são <strong>dados pessoais sensíveis</strong> (LGPD, art. 5º, II) e são tratados com base no seu <strong>consentimento específico e destacado</strong> (art. 11, I).</p>
      <h2>Quais dados tratamos</h2>
      <ul>
        <li>Cadastro: nome, e-mail, senha (armazenada apenas como hash criptográfico).</li>
        <li>Perfil: data de nascimento, sexo, altura, condições, alergias e contatos de emergência que você decidir informar.</li>
        <li>Saúde: pressão arterial, glicemia, peso e medidas, exames, arquivos, medicamentos, consultas, metas e lembretes que você registrar.</li>
        <li>Técnicos: registro de sessões (data e navegador) para manter sua conta segura.</li>
      </ul>
      <h2>Para que usamos</h2>
      <p>Exclusivamente para exibir seus registros, gráficos, lembretes e relatórios <strong>para você</strong>. Não vendemos, não compartilhamos e não usamos seus dados de saúde para publicidade. Relatórios só saem do app quando você mesmo os baixa ou compartilha.</p>
      <h2>Seus direitos (art. 18)</h2>
      <ul>
        <li><strong>Acesso e portabilidade:</strong> exporte todos os seus dados em Perfil → Exportar meus dados.</li>
        <li><strong>Correção:</strong> edite qualquer registro a qualquer momento.</li>
        <li><strong>Eliminação e revogação do consentimento:</strong> exclua sua conta em Perfil → Excluir conta; todos os dados e arquivos são apagados definitivamente.</li>
        <li><strong>Informação:</strong> fale com o encarregado pelo canal indicado abaixo.</li>
      </ul>
      <h2>Segurança</h2>
      <p>Conexão criptografada (HTTPS), senhas com hash bcrypt, sessões com tokens aleatórios em cookies protegidos, isolamento de dados por usuário em todas as consultas, arquivos guardados fora de áreas públicas e entregues apenas ao dono.</p>
      <h2>Retenção</h2>
      <p>Os dados ficam armazenados enquanto sua conta existir. Ao excluir a conta, são eliminados imediatamente da base ativa.</p>
      <h2>Controlador e encarregado</h2>
      <p>[Razão social, CNPJ e endereço do controlador] · Encarregado (DPO): [nome e e-mail de contato].</p>
    </PublicPage>
  );
}
