/** Ajudantes para ler FormData em Server Actions com validação. */

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  notice?: { level: "atencao" | "urgente"; title: string; message: string } | null;
  redirectTo?: string;
};

export const str = (fd: FormData, k: string, max = 2000) => {
  const v = fd.get(k);
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
};
export const optStr = (fd: FormData, k: string, max = 2000) => str(fd, k, max) || null;

/** Aceita vírgula decimal ("72,5"). */
export const num = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(/\s/g, "").replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

export class FieldErrors {
  errors: Record<string, string> = {};
  add(k: string, msg: string) {
    if (!this.errors[k]) this.errors[k] = msg;
  }
  get any() {
    return Object.keys(this.errors).length > 0;
  }
  state(): ActionState {
    return { error: "Confira os campos destacados.", fieldErrors: this.errors };
  }
  /** Valida número obrigatório/opcional dentro de limites plausíveis. */
  range(k: string, v: number | null, min: number, max: number, label: string, required = true) {
    if (v == null) {
      if (required) this.add(k, `Informe ${label}.`);
      return;
    }
    if (Number.isNaN(v)) return this.add(k, `Use apenas números.`);
    if (v < min || v > max) this.add(k, `Valor fora do esperado (${min} a ${max}). Confira a digitação.`);
  }
}
