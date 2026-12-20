# Meu Compasso

**Sua saúde, no seu ritmo.** Plataforma web (PWA, mobile-first) de acompanhamento pessoal de saúde: pressão arterial, glicemia, peso e medidas, exames laboratoriais, arquivos de saúde, medicamentos, consultas e vacinas, metas individualizadas e relatório em PDF para o médico.

> Ferramenta de registro e acompanhamento. Não faz diagnósticos, não recomenda medicamentos e não substitui avaliação profissional.

---

## 1. Arquitetura

| Camada | Escolha | Por quê |
|---|---|---|
| Framework | **Next.js 16 (App Router) + React 19 + TypeScript** | Um único projeto para interface e servidor; Server Components buscam dados direto do banco (menos JavaScript no celular); Server Actions para salvar com validação no servidor. |
| Banco | **PostgreSQL + Prisma 6** | Relacional, confiável para dados de saúde, migrações versionadas, tipos gerados. Pode ser hospedado no Brasil. |
| Autenticação | **Própria**: bcrypt (custo 12) + sessões no banco | Token aleatório de 256 bits em cookie `httpOnly`/`SameSite=Lax`/`Secure`; no banco fica só o SHA-256. Sem dependência de terceiros para dados sensíveis. |
| Arquivos | Disco local fora de `/public` (`src/lib/storage.ts`) | Entregues só ao dono por rota autenticada; tipo validado pela assinatura binária. Trocar por S3/R2 privado altera só esse arquivo. |
| Gráficos | **Recharts** | Interativos (tooltip, crosshair), leves, paleta validada para daltonismo. |
| PDF | **@react-pdf/renderer** no servidor | PDF vetorial real (não “imprimir página”), com gráficos SVG, tabelas paginadas e numeração. |
| Estilo | **Tailwind CSS 4** com design system em `src/app/globals.css` | Tokens de cor/tipografia num só lugar. |
| PWA | `manifest.webmanifest` + `public/sw.js` | Instalável; atalhos na tela inicial; página offline. **Dados de saúde nunca ficam em cache** no aparelho. |

### Segurança e LGPD (o que está implementado)
- Isolamento por usuário: toda consulta/alteração filtra pelo `userId` da sessão (`updateMany/deleteMany where {id, userId}`); ids de outros usuários retornam 404.
- Consentimento específico e destacado para dados sensíveis (art. 11), com versão e data gravadas.
- Exportação completa em JSON (portabilidade, art. 18 V) e exclusão definitiva de conta + arquivos (art. 18 VI).
- Limite de tentativas de login, cabeçalhos de segurança (HSTS, nosniff, frame DENY), troca de senha encerra todas as sessões.
- Orientações de segurança (`src/lib/safety.ts`) para valores muito fora do comum — sempre orientação, nunca classificação. **Revise os limiares com a equipe clínica.**
- Políticas em `/privacidade` e `/termos` são modelos: preencha controlador e encarregado e revise juridicamente.

## 2. Estrutura

```
prisma/schema.prisma        Modelo de dados (todas as tabelas com userId e cascata)
src/actions/                Server Actions (salvar/editar/excluir) — validação no servidor
src/lib/                    auth, datas com fuso, períodos, medicamentos/adesão, segurança, PDF, armazenamento, dados de exemplo
src/components/             Design system (ui, form), navegação, gráficos, formulários de cada módulo
src/app/(auth)/             Entrar / Criar conta
src/app/(app)/              Telas autenticadas
  page.tsx                  Início (painel)
  saude/{pressao,glicemia,peso}   Diários com gráfico, estatísticas, histórico, editar/excluir
  registros/                Linha do tempo de tudo
  exames/ (+arquivos)       Exames com evolução e referência do laudo; Arquivos de saúde
  medicamentos/ (+historico)   Tratamentos, doses do dia, adesão
  acompanhamento/           Painel longitudinal + metas
  agenda/                   Consultas, retornos, exames agendados, vacinas
  rotina/                   Lembretes de medição e hábitos
  relatorio/                Relatório PDF para o médico
  perfil/                   Dados, condições, módulos, contatos, privacidade, exemplos, conta
src/app/api/                arquivos (download autenticado), relatorio (PDF), exportar (JSON), lembretes
public/                     manifest, service worker, ícones
```

## 3. Rodando localmente

Pré-requisitos: Node 20+ e PostgreSQL 14+.

```bash
cp .env.example .env            # ajuste DATABASE_URL
npm install
npx prisma migrate deploy       # cria as tabelas
npm run build && npm start      # http://localhost:3000
# ou: npm run dev
```

Para conhecer o app com dados, crie uma conta e use **“Ver com dados de exemplo”** no Início (ou Perfil → Dados de exemplo). Esses registros aparecem com o selo **Exemplo** e são removidos com um clique, sem tocar nos dados reais.

## 4. Deploy

### Render (recomendado para começar)
O arquivo `render.yaml` cria o app e o banco de uma vez:
1. Render → **New → Blueprint** → conecte o GitHub e escolha este repositório → **Apply**.
2. Aguarde o build (~5 min). O link fica em `https://meu-compasso.onrender.com` (ou parecido).

Plano gratuito: o app "dorme" após 15 min sem uso (o primeiro acesso leva ~1 min) e o banco gratuito expira em 30 dias. Para uso real, mude para `starter` (web) e `basic` (banco) no painel. Os arquivos ficam no PostgreSQL (`STORAGE_DRIVER=database`), pois o disco do plano gratuito não é persistente.

### Outros hosts
Qualquer host Node + Postgres (Railway, Render, Fly.io, VPS). Em produção:
- HTTPS obrigatório (cookies `Secure` e PWA dependem disso).
- `UPLOAD_DIR` em volume persistente — ou migre `src/lib/storage.ts` para bucket privado com criptografia.
- Rode `npm run db:deploy` a cada versão.
- Backups automáticos e criptografados do banco.

## 5. Recursos da versão 1.0

- **Modo noturno**: automático (segue o aparelho), claro ou noturno — em *Perfil › Aparência*, no menu lateral e no menu “Mais”. A escolha fica num cookie (`mc-theme`) e é aplicada antes da primeira pintura, sem “piscar”. Os gráficos usam uma paleta própria, validada para o fundo escuro.
- **Bússola do Autocuidado** (tela inicial): mede **hábitos**, nunca resultados de saúde — constância de registros (14 dias), medicamentos em dia (14 dias), rotina cumprida (7 dias) e organização do cadastro. Pilares que não se aplicam ficam ocultos. A agulha aponta o próximo passo.
- **Minha semana** (`/semana`): retrospectiva dos últimos 7 dias, destaques em tom de incentivo, conquistas e um **cartão para compartilhar** (PNG 1080×1350, gerado em `/api/semana/cartao`) que contém só hábitos — nenhum valor clínico.
- **Recuperação de senha** por e-mail (Resend). Defina `RESEND_API_KEY` e `EMAIL_FROM` (domínio verificado na Resend). Sem elas, o link fica oculto. O token é de uso único, vale 1 hora, só o hash fica no banco, e a troca encerra todas as sessões.
- **Fuso horário**: detectado no cadastro e ajustável no perfil (Brasília, UTC−4, Acre, Noronha).
- **Apresentação do produto** (`/conheca`): quem chega sem sessão em `/` é levado a ela (`src/proxy.ts`).

Testes: `npm run test:e2e` (fluxos principais) e `npm run test:features` (versão 1.0). Para testar a recuperação de senha localmente, rode o servidor com `EMAIL_DEBUG_LOG=1` e passe `RESET_LOG=<arquivo de log do servidor>`.

## 6. Lembretes e notificações

Com o app aberto, `/api/lembretes` é consultado a cada minuto e a pessoa recebe aviso na tela na hora da dose, da medição planejada e 1 h antes da consulta.

**Com o app fechado (Web Push):** em *Rotina → Notificações*, a pessoa toca em "Ativar notificações"; o navegador cria uma inscrição (`PushSubscription`) guardada por aparelho. A cada minuto o servidor (`src/instrumentation.ts`) calcula os lembretes vencidos de todos os usuários inscritos (`src/lib/reminders.ts`) e envia via VAPID (`src/lib/push.ts`). Cada lembrete é registrado em `PushDelivery` antes do envio, então nunca chega em dobro — nem com várias instâncias. Inscrições expiradas (404/410) são removidas sozinhas.

- **Modo discreto:** a notificação mostra só "Meu Compasso · Hora de um medicamento", sem nome de remédio, para quem divide a tela do celular.
- **iPhone/iPad:** só funciona com o app instalado na tela de início (iOS 16.4+); a tela explica isso.
- **Configuração:** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` (gere com `npx web-push generate-vapid-keys`). Sem elas o recurso fica desligado e a tela avisa.
- **Servidor que "dorme"** (plano gratuito do Render): o agendador interno para junto. Use um plano que não dorme ou um cron externo chamando `POST /api/push/disparar` com `Authorization: Bearer $CRON_SECRET` a cada minuto (`PUSH_SCHEDULER=off` desliga o interno).

## 7. Roadmap sugerido
1. Verificação de e-mail; MFA opcional.
2. Notificações push também para exames e vacinas que vencem.
3. Criptografia de arquivos em repouso / bucket privado.
4. Compartilhamento temporário do relatório com o médico (link com expiração e consentimento).
5. Integração com aparelhos (Bluetooth/Health Connect/Apple Saúde).
6. Testes automatizados no CI (o roteiro E2E usado na validação cobre cadastro, todos os módulos, PDF, exportação, isolamento entre usuários e exclusão de conta).
