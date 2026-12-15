"use client";
/**
 * Formulários: um único padrão para todos os módulos.
 * <ActionForm> liga o formulário a uma Server Action, mostra erros por campo,
 * mensagem de sucesso, orientação de segurança e redireciona quando pedido.
 */
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Phone } from "lucide-react";
import type { ActionState } from "@/lib/forms";
import { btnClass, cx, type BtnVariant } from "./ui";

const Ctx = createContext<ActionState>({});
const PendingCtx = createContext(false);
export const useFormState = () => useContext(Ctx);

export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onSuccess,
  successView,
}: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (s: ActionState) => void;
  /** Conteúdo que substitui o formulário após salvar (ex.: "ver evolução"). */
  successView?: (s: ActionState, again: () => void) => ReactNode;
}) {
  const [state, formAction, isPending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [showSuccess, setShowSuccess] = useState(false);
  useEffect(() => {
    if (!state.ok) return;
    if (resetOnSuccess) ref.current?.reset();
    onSuccess?.(state);
    if (successView) setShowSuccess(true);
    else if (state.redirectTo && !state.notice) router.push(state.redirectTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (showSuccess && successView) return <div className="fade-in">{successView(state, () => setShowSuccess(false))}</div>;

  return (
    <Ctx.Provider value={state}><PendingCtx.Provider value={isPending}>
      <form
        ref={ref}
        action={formAction}
        className={className}
        noValidate
        onSubmit={(e) => {
          // Envia sem o "reset" automático do React 19: em caso de erro, o que a pessoa digitou permanece nos campos.
          e.preventDefault();
          const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => formAction(fd));
        }}
      >
        {state.error && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-2xl bg-clay-soft px-4 py-3 text-[0.95rem] text-clay-ink">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden /> {state.error}
          </div>
        )}
        {state.ok && state.message && !successView && <SuccessMessage text={state.message} />}
        {state.ok && state.notice && !successView && <SafetyNoticeBox notice={state.notice} />}
        {children}
      </form>
    </PendingCtx.Provider></Ctx.Provider>
  );
}

export function SuccessMessage({ text }: { text: string }) {
  return (
    <div role="status" className="fade-in mb-4 flex items-center gap-2 rounded-2xl bg-sage-100 px-4 py-3 font-semibold text-forest-800">
      <CheckCircle2 className="size-5" aria-hidden /> {text}
    </div>
  );
}

export function SafetyNoticeBox({ notice }: { notice: NonNullable<ActionState["notice"]> }) {
  const urgent = notice.level === "urgente";
  return (
    <div role="alert" className={cx("fade-in mb-4 rounded-2xl border px-4 py-4", urgent ? "border-clay/30 bg-clay-soft" : "border-amber-ink/20 bg-amber-soft")}>
      <p className={cx("flex items-center gap-2 font-bold", urgent ? "text-clay-ink" : "text-amber-ink")}>
        <AlertTriangle className="size-5" aria-hidden /> {notice.title}
      </p>
      <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink">{notice.message}</p>
      {urgent && (
        <a href="tel:192" className={cx(btnClass("primary", "sm"), "mt-3 bg-clay hover:bg-clay-ink")}>
          <Phone className="size-4" aria-hidden /> Ligar 192 (SAMU)
        </a>
      )}
      <p className="mt-2 text-[0.8rem] text-ink-2">Esta é uma orientação de segurança, não um diagnóstico.</p>
    </div>
  );
}

export function Field({ name, label, hint, children, className }: { name: string; label?: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  const s = useFormState();
  const err = s.fieldErrors?.[name];
  return (
    <div className={cx("mb-4", className)}>
      {label && (
        <label htmlFor={`f-${name}`} className="label">
          {label}
        </label>
      )}
      {children}
      {err ? (
        <p id={`e-${name}`} className="mt-1.5 text-[0.9rem] font-medium text-clay-ink">
          {err}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-[0.85rem] text-muted">{hint}</p>
      )}
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { name: string };
export function Input({ name, className, ...p }: InputProps) {
  const s = useFormState();
  const err = !!s.fieldErrors?.[name];
  return <input id={`f-${name}`} name={name} aria-invalid={err || undefined} aria-describedby={err ? `e-${name}` : undefined} className={cx("input", className)} {...p} />;
}

export function Textarea({ name, className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { name: string }) {
  return <textarea id={`f-${name}`} name={name} rows={3} className={cx("input resize-y", className)} {...p} />;
}

export function Select({ name, className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { name: string }) {
  const s = useFormState();
  return (
    <select id={`f-${name}`} name={name} aria-invalid={!!s.fieldErrors?.[name] || undefined} className={cx("input appearance-none bg-[length:20px] bg-[right_0.9rem_center] bg-no-repeat pr-10", className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23737a73' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...p}>
      {children}
    </select>
  );
}

export function SubmitButton({ children, variant = "primary", size = "lg", className }: { children: ReactNode; variant?: BtnVariant; size?: "md" | "lg" | "sm"; className?: string }) {
  const { pending: nativePending } = useFormStatus();
  const pending = useContext(PendingCtx) || nativePending;
  return (
    <button type="submit" disabled={pending} className={cx(btnClass(variant, size), className)}>
      {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
      {pending ? "Salvando…" : children}
    </button>
  );
}

/** Lista editável de horários (medicamentos, lembretes). */
export function TimesInput({ name = "times", initial = ["08:00"] }: { name?: string; initial?: string[] }) {
  const [times, setTimes] = useState(initial.length ? initial : ["08:00"]);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {times.map((t, i) => (
        <div key={i} className="flex items-center gap-1 rounded-xl border border-line bg-surface pl-2">
          <input type="time" name={name} value={t} onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))} className="rounded-xl px-2 py-2.5 text-[1.05rem] outline-none" aria-label={`Horário ${i + 1}`} />
          {times.length > 1 && (
            <button type="button" onClick={() => setTimes(times.filter((_, j) => j !== i))} className="px-2.5 py-2 text-muted hover:text-clay" aria-label="Remover horário">
              ×
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => setTimes([...times, "20:00"])} className={btnClass("secondary", "sm")}>
        + Horário
      </button>
    </div>
  );
}

/** Data/hora com padrão "agora" escondido atrás de um link — menos campos na tela. */
export function WhenInput({ defaultValue, name = "measuredAt", label = "Quando foi?", startOpen = false }: { defaultValue: string; name?: string; label?: string; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const s = useFormState();
  const forced = open || !!s.fieldErrors?.[name];
  if (!forced)
    return (
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-sand/70 px-4 py-3 text-[0.95rem]">
        <span className="text-ink-2">
          Registrando para <strong className="text-ink">agora</strong>
        </span>
        <button type="button" onClick={() => setOpen(true)} className="font-semibold text-forest-700 underline-offset-4 hover:underline">
          Alterar data/hora
        </button>
        <input type="hidden" name={name} value="" />
      </div>
    );
  return (
    <Field name={name} label={label}>
      <Input type="datetime-local" name={name} defaultValue={defaultValue} />
    </Field>
  );
}
