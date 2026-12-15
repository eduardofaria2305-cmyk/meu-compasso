/**
 * Utilitários de data com fuso horário do usuário.
 * Tudo é salvo em UTC no banco; a conversão acontece apenas na entrada e na exibição.
 */
import { TZDate } from "@date-fns/tz";

export const DEFAULT_TZ = "America/Sao_Paulo";

function parts(date: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(date)) o[p.type] = p.value;
  return o;
}

/** "AAAA-MM-DD" do dia no fuso do usuário. */
export function dayKey(date: Date, tz = DEFAULT_TZ) {
  const p = parts(date, tz);
  return `${p.year}-${p.month}-${p.day}`;
}

/** "HH:mm" no fuso do usuário. */
export function timeKey(date: Date, tz = DEFAULT_TZ) {
  const p = parts(date, tz);
  return `${p.hour}:${p.minute}`;
}

/** Dia da semana 0 (domingo) … 6 (sábado) no fuso do usuário. */
export function weekday(date: Date, tz = DEFAULT_TZ) {
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[parts(date, tz).weekday];
}

/** Valor para <input type="datetime-local">. */
export function toLocalInput(date: Date, tz = DEFAULT_TZ) {
  return `${dayKey(date, tz)}T${timeKey(date, tz)}`;
}

/** Converte "AAAA-MM-DD" + "HH:mm" (horário de parede do usuário) em instante UTC. */
export function fromLocal(day: string, time = "00:00", tz = DEFAULT_TZ): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, h || 0, mi || 0, tz).getTime());
}

/** Converte valor de <input type="datetime-local"> em Date. */
export function fromLocalInput(value: string, tz = DEFAULT_TZ): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  if (!m) return null;
  return fromLocal(m[1], m[2], tz);
}

/** Datas "só dia" (@db.Date) vêm como meia-noite UTC: formatar sempre em UTC. */
export function dateOnlyKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
export function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

export function addDaysKey(day: string, n: number) {
  const d = new Date(`${day}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- Formatação para exibição (pt-BR) ----------

export function fmtDate(date: Date, tz = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
export function fmtDateShort(date: Date, tz = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "short" }).format(date).replace(".", "");
}
export function fmtTime(date: Date, tz = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(date);
}
export function fmtDateTime(date: Date, tz = DEFAULT_TZ) {
  return `${fmtDate(date, tz)} às ${fmtTime(date, tz)}`;
}
export function fmtDateOnly(date: Date) {
  return fmtDate(date, "UTC");
}
export function fmtLongToday(tz = DEFAULT_TZ) {
  const s = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "hoje", "ontem" ou a data. */
export function fmtRelativeDay(date: Date, tz = DEFAULT_TZ) {
  const today = dayKey(new Date(), tz);
  const k = dayKey(date, tz);
  if (k === today) return "Hoje";
  if (k === addDaysKey(today, -1)) return "Ontem";
  if (k === addDaysKey(today, 1)) return "Amanhã";
  return fmtDate(date, tz);
}

export function ageFrom(birth: Date | null | undefined) {
  if (!birth) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const m = now.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}
