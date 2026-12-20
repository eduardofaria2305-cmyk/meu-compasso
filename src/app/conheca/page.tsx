import Link from "next/link";
import type { Metadata } from "next";
import { Bell, CalendarDays, ClipboardList, Compass, Eye, FileText, FlaskConical, HeartPulse, Lock, Moon, Pill, ShieldCheck, Smartphone, Type, WifiOff } from "lucide-react";
import { Logo } from "@/components/logo";
import { CompassRose } from "@/components/compass";
import { ThemeToggle } from "@/components/theme";
import { btnClass, cx } from "@/components/ui";
import type { Compass as CompassData } from "@/lib/compass";

export const metadata: Metadata = {
  title: { absolute: "Meu Compasso — sua saúde, no seu ritmo" },
  description: "Organize pressão, glicemia, peso, exames, medicamentos e consultas em um só lugar, e leve um relatório claro para o seu médico. Simples, acessível e privado.",
  robots: { index: true, follow: true },
};

// Ilustração da bússola (dados fictícios, só para mostrar o visual).
const SAMPLE: CompassData = {
  pillars: [
    { key: "constancia", label: "Constância", short: "Constância", score: 86, detail: "", tip: "", href: "#" },
    { key: "medicamentos", label: "Medicamentos em dia", short: "Remédios", score: 95, detail: "", tip: "", href: "#" },
    { key: "rotina", label: "Rotina cumprida", short: "Rotina", score: 70, detail: "", tip: "", href: "#" },
    { key: "organizacao", label: "Organização", short: "Organização", score: 60, detail: "", tip: "Cadastre um contato de emergência.", href: "#" },
  ],
  overall: 78, heading: "Bom caminho", next: { text: "", href: "#" }, streak: 12, bestStreak: 12, achievements: [], activeDays: new Set(),
};

const FEATURES = [
  { icon: HeartPulse, title: "Pressão, glicemia e peso", text: "Registre em segundos, com números grandes e campos claros. Veja a evolução em gráficos fáceis de ler." },
  { icon: Pill, title: "Medicamentos e lembretes", text: "Cadastre horários e marque cada dose com um toque. O app avisa quando chega a hora, mesmo fechado." },
  { icon: FlaskConical, title: "Exames organizados", text: "Guarde resultados e laudos em PDF ou foto, e acompanhe colesterol, HbA1c e outros ao longo do tempo." },
  { icon: CalendarDays, title: "Consultas e vacinas", text: "Uma agenda simples para não esquecer retornos, exames marcados e vacinas." },
  { icon: FileText, title: "Relatório para o médico", text: "Um PDF organizado, com gráficos e tabelas do período que você escolher, pronto para levar à consulta." },
  { icon: Compass, title: "Bússola do Autocuidado", text: "Acompanhe seus hábitos de cuidado — constância, remédios em dia, rotina e organização — e celebre suas conquistas." },
];

const ACCESS = [
  { icon: Type, text: "Letras grandes e botões amplos" },
  { icon: Eye, text: "Cores suaves, com alto contraste" },
  { icon: Moon, text: "Modo noturno que descansa a vista" },
  { icon: Smartphone, text: "Instala no celular como um app" },
  { icon: WifiOff, text: "Abre mesmo com internet fraca" },
  { icon: Bell, text: "Lembretes de remédios e medições" },
];

const FAQ = [
  { q: "O Meu Compasso faz diagnóstico?", a: "Não. O app organiza suas informações e mostra a evolução delas. Quem interpreta seus resultados e decide o tratamento é sempre o seu médico. Em valores muito fora do habitual, o app mostra orientações de segurança para procurar atendimento." },
  { q: "Meus dados ficam seguros?", a: "Seus dados são protegidos por senha forte, conexão criptografada e ficam visíveis só para você. Você pode baixar uma cópia de tudo ou excluir sua conta a qualquer momento, como prevê a LGPD." },
  { q: "Preciso instalar alguma coisa?", a: "Não. Funciona no navegador do celular ou do computador. Se quiser, você pode adicionar à tela inicial e usar como um aplicativo." },
  { q: "Posso usar para cuidar de um familiar?", a: "Sim. Muitas famílias criam uma conta para o pai ou a mãe e ajudam a registrar. O relatório em PDF facilita levar tudo à consulta." },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2" aria-label="Conta">
          <ThemeToggle className="hidden sm:flex" />
          <Link href="/entrar" className={btnClass("ghost", "sm")}>Entrar</Link>
          <Link href="/criar-conta" className={btnClass("primary", "sm")}>Criar conta</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-[1.15fr_1fr] md:pt-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-sage-100 px-4 py-1.5 text-[0.9rem] font-semibold text-forest-800">
              <ShieldCheck className="size-4" aria-hidden /> Privado, em português e feito para todas as idades
            </p>
            <h1 className="mt-5 font-display text-[2.6rem] leading-[1.05] tracking-tight sm:text-6xl">Sua saúde, <span className="text-forest-700">no seu ritmo.</span></h1>
            <p className="mt-5 max-w-xl text-lg text-ink-2">Pressão, glicemia, peso, exames, medicamentos e consultas organizados em um só lugar — com um relatório claro para levar ao seu médico.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/criar-conta" className={btnClass("primary", "lg")}>Começar grátis</Link>
              <Link href="#como-funciona" className={btnClass("outline", "lg")}>Como funciona</Link>
            </div>
            <p className="mt-4 text-[0.95rem] text-muted">Sem cartão de crédito. Você pode testar com dados de exemplo antes de registrar os seus.</p>
          </div>
          <div className="card relative mx-auto w-full max-w-md p-6">
            <p className="text-[0.8rem] font-semibold uppercase tracking-wider text-muted">Bússola do Autocuidado</p>
            <p className="mt-1 font-display text-2xl">Bom caminho <span className="text-lg text-muted">78/100</span></p>
            <div className="mt-2 flex justify-center px-10"><CompassRose data={SAMPLE} size={230} /></div>
            <p className="mt-2 text-center text-[0.85rem] text-muted">Ilustração com dados fictícios. A bússola mede hábitos de cuidado, nunca resultados de saúde.</p>
          </div>
        </section>

        <section className="bg-sand/60 py-16">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="max-w-2xl font-display text-3xl tracking-tight sm:text-4xl">Tudo o que você precisa para acompanhar sua saúde — e nada que atrapalhe.</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="card p-6">
                  <span className="grid size-12 place-items-center rounded-2xl bg-sage-100 text-forest-700"><Icon className="size-6" aria-hidden /></span>
                  <h3 className="mt-4 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-ink-2">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16">
          <h2 className="font-display text-3xl tracking-tight sm:text-4xl">Como funciona</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { t: "Crie sua conta", d: "Leva um minuto. Escolha o que quer acompanhar: pressão, glicemia, peso." },
              { t: "Registre no dia a dia", d: "Anote medições, marque doses e guarde seus exames. Os lembretes ajudam a manter a rotina." },
              { t: "Leve para a consulta", d: "Gere um relatório em PDF do período e mostre ao seu médico uma visão clara da sua evolução." },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand font-display text-xl text-on-brand">{i + 1}</span>
                <div>
                  <h3 className="text-lg font-bold">{s.t}</h3>
                  <p className="mt-1 text-ink-2">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-deep py-16 text-deep-ink">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-2">
            <div>
              <h2 className="font-display text-3xl tracking-tight text-deep-ink sm:text-4xl">Fácil de usar, em qualquer idade.</h2>
              <p className="mt-4 text-lg text-deep-soft">Desenhado com pessoas de 60, 70 e 80 anos em mente, mas confortável para qualquer idade.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {ACCESS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3.5 font-semibold">
                  <Icon className="size-5 shrink-0 text-deep-soft" aria-hidden /> {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
            <div>
              <span className="grid size-12 place-items-center rounded-2xl bg-sage-100 text-forest-700"><Lock className="size-6" aria-hidden /></span>
              <h2 className="mt-4 font-display text-3xl tracking-tight">Seus dados são seus.</h2>
              <p className="mt-3 text-ink-2">Dados de saúde são sensíveis. Por isso, pedimos seu consentimento específico, nunca vendemos informações e você pode exportar ou apagar tudo quando quiser.</p>
              <Link href="/privacidade" className="mt-4 inline-block font-semibold text-forest-700 underline-offset-4 hover:underline">Ler a política de privacidade</Link>
            </div>
            <div className="space-y-3">
              {FAQ.map((f) => (
                <details key={f.q} className="card group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                    {f.q}
                    <span className={cx("grid size-8 shrink-0 place-items-center rounded-full bg-sage-100 text-forest-700 transition group-open:rotate-45")} aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-ink-2">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="card flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <h2 className="font-display text-3xl tracking-tight">Comece hoje, no seu ritmo.</h2>
              <p className="mt-2 text-ink-2">Crie sua conta grátis e veja sua bússola ganhar forma já na primeira semana.</p>
            </div>
            <Link href="/criar-conta" className={btnClass("primary", "lg")}>Criar minha conta</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[0.95rem] text-muted">
          <p>Meu Compasso · O app não substitui consultas, diagnósticos ou tratamentos médicos.</p>
          <nav className="flex flex-wrap gap-4" aria-label="Rodapé">
            <Link href="/ajuda-urgente" className="font-semibold text-clay-ink hover:underline">Ajuda urgente</Link>
            <Link href="/privacidade" className="hover:underline">Privacidade</Link>
            <Link href="/termos" className="hover:underline">Termos de uso</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
