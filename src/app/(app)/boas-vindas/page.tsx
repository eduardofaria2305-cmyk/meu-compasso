import { requireUser } from "@/lib/auth";
import { Card, Disclaimer } from "@/components/ui";
import { ConditionsForm } from "@/components/profile-forms";
import { LogoMark } from "@/components/logo";

export const metadata = { title: "Boas-vindas" };

export default async function Welcome() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl py-4">
      <LogoMark className="mb-6 size-14" />
      <h1 className="font-display text-4xl tracking-tight">Que bom ter você aqui, {user.name.split(" ")[0]}.</h1>
      <p className="mb-6 mt-3 text-lg text-ink-2">Vamos deixar o Meu Compasso com a sua cara. Escolha o que você quer acompanhar — dá para mudar depois no perfil.</p>
      <Card className="p-5 sm:p-7">
        <ConditionsForm conditions={user.conditions} other={user.otherConditions} modules={{ pressao: true, glicemia: true, peso: true }} next="/" submitLabel="Começar" />
      </Card>
      <Disclaimer className="mt-6" />
    </div>
  );
}
