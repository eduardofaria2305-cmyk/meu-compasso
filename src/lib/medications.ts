/** Agenda de doses e adesão — derivadas do cadastro feito pelo usuário. */
import type { Medication, MedicationLog } from "@prisma/client";
import { MED_FREQUENCIES, WEEKDAYS } from "./constants";
import { addDaysKey, dateOnlyKey, dayKey, fromLocal, weekday, DEFAULT_TZ } from "./dates";

export type DoseStatus = "tomado" | "esquecido" | "pendente" | "atrasado";
export type Dose = { med: Medication; time: string; scheduledFor: Date; status: DoseStatus; day: string };

export function isScheduledOn(med: Medication, day: string, tz = DEFAULT_TZ) {
  if (med.frequency === "se_necessario") return false;
  if (dateOnlyKey(med.startDate) > day) return false;
  if (med.endDate && dateOnlyKey(med.endDate) < day) return false;
  if (med.status === "suspenso" && med.suspendedAt && dayKey(med.suspendedAt, tz) < day) return false;
  if (med.status === "suspenso" && !med.suspendedAt) return false;
  if (med.frequency === "dias_semana") {
    const wd = weekday(fromLocal(day, "12:00", tz), tz);
    return med.daysOfWeek.includes(wd);
  }
  return true;
}

export function dosesForDay(meds: Medication[], logs: MedicationLog[], day: string, tz = DEFAULT_TZ): Dose[] {
  const now = Date.now();
  const byKey = new Map(logs.map((l) => [`${l.medicationId}|${l.scheduledFor.getTime()}`, l]));
  const out: Dose[] = [];
  for (const med of meds) {
    if (!isScheduledOn(med, day, tz)) continue;
    for (const time of [...med.times].sort()) {
      const scheduledFor = fromLocal(day, time, tz);
      if (med.status === "suspenso" && med.suspendedAt && scheduledFor > med.suspendedAt) continue;
      const log = byKey.get(`${med.id}|${scheduledFor.getTime()}`);
      let status: DoseStatus = "pendente";
      if (log) status = log.status as DoseStatus;
      else if (scheduledFor.getTime() + 60 * 60e3 < now) status = "atrasado";
      out.push({ med, time, scheduledFor, status, day });
    }
  }
  return out.sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime());
}

/** Adesão no período: doses tomadas ÷ doses previstas até agora. */
export function adherence(meds: Medication[], logs: MedicationLog[], fromKey: string, toKey: string, tz = DEFAULT_TZ) {
  const now = new Date();
  let expected = 0,
    taken = 0,
    missed = 0;
  const perDay: { day: string; expected: number; taken: number }[] = [];
  const perMed = new Map<string, { id: string; name: string; expected: number; taken: number }>();
  for (let d = fromKey; d <= toKey; d = addDaysKey(d, 1)) {
    const doses = dosesForDay(meds, logs, d, tz).filter((x) => x.scheduledFor <= now);
    const t = doses.filter((x) => x.status === "tomado").length;
    expected += doses.length;
    taken += t;
    missed += doses.filter((x) => x.status === "esquecido").length;
    perDay.push({ day: d, expected: doses.length, taken: t });
    for (const x of doses) {
      const m = perMed.get(x.med.id) ?? { id: x.med.id, name: x.med.name, expected: 0, taken: 0 };
      m.expected++;
      if (x.status === "tomado") m.taken++;
      perMed.set(x.med.id, m);
    }
  }
  return { expected, taken, missed, rate: expected ? taken / expected : null, perDay, perMed: [...perMed.values()] };
}

/** Próxima dose pendente a partir de agora (hoje ou amanhã). */
export function nextDose(meds: Medication[], logs: MedicationLog[], tz = DEFAULT_TZ) {
  const today = dayKey(new Date(), tz);
  const now = Date.now();
  for (const d of [today, addDaysKey(today, 1)]) {
    const dose = dosesForDay(meds, logs, d, tz).find((x) => x.status === "pendente" && x.scheduledFor.getTime() >= now - 60 * 60e3);
    if (dose) return dose;
  }
  return null;
}

/** Texto curto: "08:00 e 20:00 · Todos os dias". */
export function freqText(m: { frequency: string; times: string[]; daysOfWeek: number[] }) {
  if (m.frequency === "se_necessario") return "Quando necessário";
  const days = m.frequency === "dias_semana" ? m.daysOfWeek.map((d) => WEEKDAYS[d]).join(", ") : MED_FREQUENCIES[0].label;
  return `${m.times.join(" e ")} · ${days}`;
}

