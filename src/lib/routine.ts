/** "Minha rotina de hoje": doses, medições planejadas, lembretes e compromissos. */
import type { User } from "@prisma/client";
import { db } from "./db";
import { addDaysKey, dayKey, fromLocal, weekday } from "./dates";
import { dosesForDay, type Dose } from "./medications";

export type RoutineItem = { taskId: string; kind: string; label: string; time: string; at: Date; done: boolean; auto: boolean };

export async function getToday(user: User) {
  const tz = user.timezone;
  const today = dayKey(new Date(), tz);
  const start = fromLocal(today, "00:00", tz);
  const end = fromLocal(addDaysKey(today, 1), "00:00", tz);

  const [meds, logs, tasks, checks, bpCount, glCount, wtCount, appts] = await Promise.all([
    db.medication.findMany({ where: { userId: user.id } }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: start, lt: end } } }),
    db.routineTask.findMany({ where: { userId: user.id, active: true } }),
    db.routineCheck.findMany({ where: { userId: user.id, day: today } }),
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: { gte: start, lt: end } }, select: { measuredAt: true } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: { gte: start, lt: end } }, select: { measuredAt: true } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: { gte: start, lt: end } }, select: { measuredAt: true } }),
    db.appointment.findMany({ where: { userId: user.id, status: "agendado", scheduledAt: { gte: start, lt: end } }, orderBy: { scheduledAt: "asc" } }),
  ]);

  const doses: Dose[] = dosesForDay(meds, logs, today, tz);
  const wd = weekday(new Date(), tz);
  const counts: Record<string, number> = { pressao: bpCount.length, glicemia: glCount.length, peso: wtCount.length };
  const routine: RoutineItem[] = [];
  for (const t of tasks) {
    if (t.daysOfWeek.length && !t.daysOfWeek.includes(wd)) continue;
    const times = [...t.times].sort();
    times.forEach((time, idx) => {
      const auto = t.kind in counts;
      // Medições: considera feito quando já existem registros suficientes no dia.
      const done = auto ? counts[t.kind] > idx : checks.some((c) => c.taskId === t.id && c.time === time);
      routine.push({ taskId: t.id, kind: t.kind, label: t.label, time, at: fromLocal(today, time, tz), done, auto });
    });
  }
  routine.sort((a, b) => a.time.localeCompare(b.time));
  return { today, doses, routine, appts, meds, logs };
}
