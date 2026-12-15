"use client";
/** Botões que chamam Server Actions diretamente (excluir, marcar dose, etc.). */
import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { btnClass, cx, type BtnVariant } from "./ui";

export function ActionButton({
  action, children, variant = "secondary", size = "sm", confirm, redirectTo, className, label,
}: {
  action: () => Promise<unknown>; children: ReactNode; variant?: BtnVariant; size?: "sm" | "md" | "lg"; confirm?: string; redirectTo?: string; className?: string; label?: string;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      className={cx(btnClass(variant, size), className)}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          await action();
          if (redirectTo) router.push(redirectTo);
          else router.refresh();
        });
      }}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function DeleteButton({ action, redirectTo, what = "este registro" }: { action: () => Promise<unknown>; redirectTo?: string; what?: string }) {
  return (
    <ActionButton action={action} variant="danger" size="lg" confirm={`Excluir ${what}? Esta ação não pode ser desfeita.`} redirectTo={redirectTo} className="w-full">
      <Trash2 className="size-5" aria-hidden /> Excluir
    </ActionButton>
  );
}
