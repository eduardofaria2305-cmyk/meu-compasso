import { Download, Phone, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateOnlyKey, fmtDateTime } from "@/lib/dates";
import { hasDemoData } from "@/lib/demo";
import { deleteEmergencyContact, loadDemo, removeDemo } from "@/actions/profile";
import { Card, PageHeader, SectionTitle, btnClass } from "@/components/ui";
import { ConditionsForm, DeleteAccountForm, EmergencyContactForm, PasswordForm, ProfileForm } from "@/components/profile-forms";
import { ActionButton } from "@/components/buttons";
import { ReminderSettings } from "@/components/reminders";
import { ThemePicker } from "@/components/theme";

export const metadata = { title: "Meu perfil" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [contacts, demo, sessions] = await Promise.all([
    db.emergencyContact.findMany({ where: { userId: user.id } }),
    hasDemoData(user.id),
    db.session.count({ where: { userId: user.id, expiresAt: { gt: new Date() } } }),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Meu perfil" subtitle={user.email} />

      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-bold">Dados pessoais</h2>
        <ProfileForm p={{ name: user.name, birthDate: user.birthDate ? dateOnlyKey(user.birthDate) : "", sex: user.sex, heightCm: user.heightCm, allergies: user.allergies, timezone: user.timezone }} />
      </Card>

      <section id="modulos" className="mt-8 scroll-mt-6">
        <SectionTitle>Condições e módulos</SectionTitle>
        <Card className="p-5 sm:p-6">
          <p className="mb-4 text-[0.95rem] text-ink-2">Personalize o painel: mostre apenas o que faz sentido para você.</p>
          <ConditionsForm conditions={user.conditions} other={user.otherConditions} modules={{ pressao: user.trackPressure, glicemia: user.trackGlucose, peso: user.trackWeight }} />
        </Card>
      </section>

      <SectionTitle>Contatos de emergência</SectionTitle>
      <Card className="p-5 sm:p-6">
        {contacts.length > 0 && (
          <ul className="mb-4 divide-y divide-line">
            {contacts.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="grid size-11 place-items-center rounded-xl bg-sage-100 text-forest-700" aria-label={`Ligar para ${c.name}`}><Phone className="size-5" /></a>
                <div className="flex-1"><p className="font-semibold">{c.name}{c.relation && <span className="font-normal text-muted"> · {c.relation}</span>}</p><p className="text-[0.9rem] text-muted">{c.phone}</p></div>
                <ActionButton action={deleteEmergencyContact.bind(null, c.id)} variant="ghost" confirm={`Remover ${c.name}?`}>Remover</ActionButton>
              </li>
            ))}
          </ul>
        )}
        <EmergencyContactForm />
      </Card>

      <section id="aparencia" className="mt-8 scroll-mt-6">
        <SectionTitle>Aparência</SectionTitle>
        <Card className="p-5">
          <p className="mb-4 text-[0.95rem] text-ink-2">O modo noturno usa tons de verde profundo, sem preto puro, para descansar a vista à noite. No automático, o app segue o ajuste do seu celular ou computador.</p>
          <ThemePicker />
        </Card>
      </section>

      <SectionTitle>Lembretes e notificações</SectionTitle>
      <Card className="p-5 sm:p-6">
        <ReminderSettings />
        <Link href="/rotina" className="mt-4 inline-block font-semibold text-forest-700">Gerenciar lembretes de medição →</Link>
      </Card>

      <section id="dados" className="mt-8 scroll-mt-6">
        <SectionTitle>Privacidade e seus dados</SectionTitle>
        <Card className="space-y-5 p-5 sm:p-6">
          <p className="flex items-start gap-2 text-[0.95rem] text-ink-2">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-forest-700" aria-hidden />
            <span>Consentimento para tratamento de dados de saúde registrado em {fmtDateTime(user.consentAt, user.timezone)} (versão {user.consentVersion}). Seus dados são acessíveis apenas por você e nunca são compartilhados sem sua autorização. <Link href="/privacidade" className="font-semibold text-forest-700 underline">Política de privacidade</Link>.</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="/api/exportar" className={btnClass("secondary", "md")}><Download className="size-5" aria-hidden /> Exportar meus dados (JSON)</a>
            <Link href="/relatorio" className={btnClass("outline", "md")}>Gerar relatório em PDF</Link>
          </div>
          <div className="rounded-2xl bg-amber-soft/60 p-4">
            <p className="font-semibold">Dados de exemplo</p>
            <p className="mb-3 text-[0.9rem] text-ink-2">Carregue registros fictícios (marcados como “Exemplo”) para conhecer os gráficos e relatórios. Eles não se misturam com a remoção dos seus dados reais.</p>
            <div className="flex flex-wrap gap-2">
              <ActionButton action={loadDemo} variant="outline" confirm={demo ? "Recarregar os dados de exemplo?" : undefined}><Sparkles className="size-4" aria-hidden /> {demo ? "Recarregar exemplos" : "Carregar exemplos"}</ActionButton>
              {demo && <ActionButton action={removeDemo} variant="outline" confirm="Remover todos os dados de exemplo?"><Trash2 className="size-4" aria-hidden /> Remover exemplos</ActionButton>}
            </div>
          </div>
        </Card>
      </section>

      <SectionTitle>Segurança</SectionTitle>
      <Card className="p-5 sm:p-6">
        <p className="mb-4 text-[0.9rem] text-muted">{sessions} sessão(ões) ativa(s). Ao alterar a senha, todas são encerradas.</p>
        <PasswordForm />
      </Card>

      <SectionTitle>Excluir conta</SectionTitle>
      <Card className="border-clay/20 p-5 sm:p-6"><DeleteAccountForm /></Card>
    </div>
  );
}
