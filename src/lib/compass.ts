/**
 * Bússola do Autocuidado — mede HÁBITOS (constância, medicamentos em dia,
 * rotina cumprida, organização). Nunca avalia valores de saúde nem sugere
 * diagnóstico: um dia com pressão alta registrada conta tanto quanto um
 * dia com pressão normal, porque o que se valoriza é o ato de se cuidar.
 */
import "server-only";
import type { User } from "@prisma/client";
import { db } from "./db";
import { addDaysKey, dayKey, fromLocal, weekday } from "./dates";
import { adherence } from "./medications";

export type PillarKey = "constancia" | "medicamentos" | "rotina" | "organizacao";
export type Pillar = {
  key: PillarKey;
  label: string;
  short: string;
  score: number; // 0–100
  detail: string;
  tip: string;
  href: string;
};
export type Achievement = { key: string; label: string; desc: string; unlocked: boolean; progress?: string };
export type Compass = {
  pillars: Pillar[];
  overall: number | null;
  heading: string;
  next: { text: string; href: string } | null;
  streak: number;
  bestStreak: number;
  achievements: Achievement[];
  activeDays: Set<string>;
};

export function headingFor(score: number | null) {
  if (score == null) return "Comece sua jornada";
  if (score >= 85) return "Rumo firme";
  if (score >= 60) return "Bom caminho";
  if (score >= 30) return "Ajustando a rota";
  return "Primeiros passos";
}

/** Dias (AAAA-MM-DD, no fuso do usuário) com algum gesto de cuidado. */
async function activityDays(user: User, since?: Date) {
  const tz = user.timezone;
  const w = since ? { gte: since } : undefined;
  const [bp, gl, bd, logs, checks, labs] = await Promise.all([
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: w }, select: { measuredAt: true } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: w }, select: { measuredAt: true } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: w }, select: { measuredAt: true } }),
    db.medicationLog.findMany({ where: { userId: user.id, status: "tomado", scheduledFor: w }, select: { scheduledFor: true } }),
    db.routineCheck.findMany({ where: { userId: user.id }, select: { day: true } }),
    db.labResult.findMany({ where: { userId: user.id, createdAt: w }, select: { createdAt: true } }),
  ]);
  const recordDays = new Set<string>();
  for (const r of [...bp, ...gl, ...bd]) recordDays.add(dayKey(r.measuredAt, tz));
  const all = new Set(recordDays);
  for (const l of logs) all.add(dayKey(l.scheduledFor, tz));
  for (const c of checks) all.add(c.day);
  for (const l of labs) all.add(dayKey(l.createdAt, tz));
  return { recordDays, all, records: bp.length + gl.length + bd.length };
}

function streaks(days: Set<string>, today: string) {
  // Sequência atual: termina hoje, ou ontem se hoje ainda não houve registro.
  let d = days.has(today) ? today : addDaysKey(today, -1);
  let current = 0;
  while (days.has(d)) { current++; d = addDaysKey(d, -1); }
  const sorted = [...days].sort();
  let best = 0, run = 0, prev = "";
  for (const k of sorted) {
    run = prev && addDaysKey(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { current, best };
}

export async function getCompass(user: User): Promise<Compass> {
  const tz = user.timezone;
  const today = dayKey(new Date(), tz);
  const from14 = addDaysKey(today, -13);
  const from7 = addDaysKey(today, -6);
  const from60 = addDaysKey(today, -59);

  const [act, meds, logs60, tasks, checks7, rec7, contacts, labCount, fileCount, goals, apptDone, fullUser] = await Promise.all([
    activityDays(user),
    db.medication.findMany({ where: { userId: user.id } }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: fromLocal(from60, "00:00", tz) } } }),
    db.routineTask.findMany({ where: { userId: user.id, active: true } }),
    db.routineCheck.findMany({ where: { userId: user.id, day: { gte: from7 } } }),
    Promise.all([
      db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: { gte: fromLocal(from7, "00:00", tz) } }, select: { measuredAt: true } }),
      db.glucose.findMany({ where: { userId: user.id, measuredAt: { gte: fromLocal(from7, "00:00", tz) } }, select: { measuredAt: true } }),
      db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: { gte: fromLocal(from7, "00:00", tz) } }, select: { measuredAt: true } }),
    ]),
    db.emergencyContact.count({ where: { userId: user.id } }),
    db.labResult.count({ where: { userId: user.id } }),
    db.healthFile.count({ where: { userId: user.id } }),
    db.goal.findMany({ where: { userId: user.id }, select: { source: true } }),
    db.appointment.count({ where: { userId: user.id, status: "realizado" } }),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { birthDate: true, heightCm: true, allergies: true } }),
  ]);

  const pillars: Pillar[] = [];
  const tracksSomething = user.trackPressure || user.trackGlucose || user.trackWeight;

  // 1) Constância — dias com registro de medição nos últimos 14 dias.
  if (tracksSomething) {
    let n = 0;
    for (let d = from14; d <= today; d = addDaysKey(d, 1)) if (act.recordDays.has(d)) n++;
    const firstLink = user.trackPressure ? "/saude/pressao/novo" : user.trackGlucose ? "/saude/glicemia/novo" : "/saude/peso/novo";
    pillars.push({
      key: "constancia", label: "Constância", short: "Constância",
      score: Math.round((n / 14) * 100),
      detail: `${n} de 14 dias com registro`,
      tip: act.recordDays.has(today) ? "Ótimo: hoje já tem registro. Amanhã, mantenha o ritmo." : "Faça um registro hoje para manter o ritmo.",
      href: firstLink,
    });
  }

  // 2) Medicamentos em dia — adesão dos últimos 14 dias (só se houver doses previstas).
  const adh14 = adherence(meds, logs60, from14, today, tz);
  if (adh14.expected > 0) {
    pillars.push({
      key: "medicamentos", label: "Medicamentos em dia", short: "Remédios",
      score: Math.round((adh14.rate ?? 0) * 100),
      detail: `${adh14.taken} de ${adh14.expected} doses marcadas como tomadas`,
      tip: "Marque cada dose assim que tomar — isso ajuda você e seu médico.",
      href: "/medicamentos",
    });
  }

  // 3) Rotina cumprida — itens planejados nos últimos 7 dias.
  if (tasks.length) {
    const recByDay = new Map<string, Record<string, number>>();
    const bump = (d: Date, kind: string) => {
      const k = dayKey(d, tz);
      const m = recByDay.get(k) ?? {};
      m[kind] = (m[kind] ?? 0) + 1;
      recByDay.set(k, m);
    };
    rec7[0].forEach((r) => bump(r.measuredAt, "pressao"));
    rec7[1].forEach((r) => bump(r.measuredAt, "glicemia"));
    rec7[2].forEach((r) => bump(r.measuredAt, "peso"));
    let planned = 0, done = 0;
    const nowKey = `${today} ${new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date())}`;
    for (let d = from7; d <= today; d = addDaysKey(d, 1)) {
      const wd = weekday(fromLocal(d, "12:00", tz), tz);
      for (const t of tasks) {
        if (t.createdAt > fromLocal(addDaysKey(d, 1), "00:00", tz)) continue;
        if (t.daysOfWeek.length && !t.daysOfWeek.includes(wd)) continue;
        [...t.times].sort().forEach((time, idx) => {
          if (`${d} ${time}` > nowKey) return; // ainda não chegou a hora
          planned++;
          const auto = ["pressao", "glicemia", "peso"].includes(t.kind);
          if (auto ? (recByDay.get(d)?.[t.kind] ?? 0) > idx : checks7.some((c) => c.taskId === t.id && c.day === d && c.time === time)) done++;
        });
      }
    }
    if (planned > 0) {
      pillars.push({
        key: "rotina", label: "Rotina cumprida", short: "Rotina",
        score: Math.round((done / planned) * 100),
        detail: `${done} de ${planned} itens da rotina nos últimos 7 dias`,
        tip: "Confira sua rotina de hoje e marque o que já fez.",
        href: "/rotina",
      });
    }
  }

  // 4) Organização — cadastro pronto para uma emergência ou consulta.
  const org = [
    { ok: !!fullUser.birthDate, tip: "Informe sua data de nascimento no perfil.", href: "/perfil" },
    { ok: !!fullUser.heightCm, tip: "Informe sua altura no perfil (para o cálculo do IMC).", href: "/perfil" },
    { ok: contacts > 0, tip: "Cadastre um contato de emergência.", href: "/perfil" },
    { ok: !!fullUser.allergies?.trim(), tip: "Informe suas alergias no perfil (ou escreva “nenhuma conhecida”).", href: "/perfil" },
    { ok: labCount + fileCount > 0, tip: "Guarde seu primeiro exame ou documento de saúde.", href: "/exames/novo" },
  ];
  const orgOk = org.filter((o) => o.ok).length;
  const orgMissing = org.find((o) => !o.ok);
  pillars.push({
    key: "organizacao", label: "Organização", short: "Organização",
    score: Math.round((orgOk / org.length) * 100),
    detail: `${orgOk} de ${org.length} itens do cadastro prontos`,
    tip: orgMissing?.tip ?? "Cadastro completo. Mantenha-o atualizado.",
    href: orgMissing?.href ?? "/perfil",
  });

  const overall = pillars.length ? Math.round(pillars.reduce((a, p) => a + p.score, 0) / pillars.length) : null;
  const weakest = [...pillars].sort((a, b) => a.score - b.score)[0];
  const next = weakest && weakest.score < 100 ? { text: weakest.tip, href: weakest.href } : null;
  const { current, best } = streaks(act.all, today);

  // Semana perfeita de medicamentos: 7 dias seguidos com todas as doses tomadas.
  const adh60 = adherence(meds, logs60, from60, today, tz);
  let run = 0, perfectWeek = false;
  for (const d of adh60.perDay) {
    if (d.expected > 0 && d.taken === d.expected) { run++; if (run >= 7) perfectWeek = true; }
    else if (d.expected > 0) run = 0;
  }

  const achievements: Achievement[] = [
    { key: "primeiro", label: "Primeiro passo", desc: "Fez o primeiro registro de saúde", unlocked: act.records > 0 },
    { key: "seq7", label: "Uma semana no ritmo", desc: "7 dias seguidos se cuidando", unlocked: best >= 7, progress: best < 7 ? `${Math.min(current, 7)}/7` : undefined },
    { key: "seq30", label: "Um mês de constância", desc: "30 dias seguidos se cuidando", unlocked: best >= 30, progress: best < 30 && best >= 7 ? `${Math.min(current, 30)}/30` : undefined },
    { key: "cem", label: "Cem registros", desc: "100 medições registradas", unlocked: act.records >= 100, progress: act.records < 100 ? `${act.records}/100` : undefined },
    { key: "exame", label: "Arquivo em dia", desc: "Guardou o primeiro exame ou documento", unlocked: labCount + fileCount > 0 },
    { key: "remedios", label: "Semana perfeita", desc: "7 dias com todas as doses marcadas", unlocked: perfectWeek },
    { key: "perfil", label: "Pronto para emergências", desc: "Cadastro de organização completo", unlocked: orgOk === org.length },
    { key: "meta", label: "Meta combinada", desc: "Registrou uma meta definida com o médico", unlocked: goals.some((g) => g.source === "medico") },
    { key: "consulta", label: "Consulta registrada", desc: "Marcou uma consulta como realizada", unlocked: apptDone > 0 },
  ];

  return { pillars, overall, heading: headingFor(overall), next, streak: current, bestStreak: best, achievements, activeDays: act.all };
}

/** Retrospectiva: últimos 7 dias comparados aos 7 anteriores. Apenas hábitos. */
export async function getWeek(user: User) {
  const tz = user.timezone;
  const today = dayKey(new Date(), tz);
  const from = addDaysKey(today, -6);
  const prevFrom = addDaysKey(today, -13);
  const start = fromLocal(prevFrom, "00:00", tz);
  const [bp, gl, bd, meds, logs, labs, files, checks] = await Promise.all([
    db.bloodPressure.findMany({ where: { userId: user.id, measuredAt: { gte: start } }, select: { measuredAt: true } }),
    db.glucose.findMany({ where: { userId: user.id, measuredAt: { gte: start } }, select: { measuredAt: true } }),
    db.bodyMeasure.findMany({ where: { userId: user.id, measuredAt: { gte: start } }, select: { measuredAt: true } }),
    db.medication.findMany({ where: { userId: user.id } }),
    db.medicationLog.findMany({ where: { userId: user.id, scheduledFor: { gte: start } } }),
    db.labResult.count({ where: { userId: user.id, createdAt: { gte: fromLocal(from, "00:00", tz) } } }),
    db.healthFile.count({ where: { userId: user.id, createdAt: { gte: fromLocal(from, "00:00", tz) } } }),
    db.routineCheck.count({ where: { userId: user.id, day: { gte: from } } }),
  ]);
  const all = [...bp, ...gl, ...bd].map((r) => dayKey(r.measuredAt, tz));
  const inCur = (k: string) => k >= from && k <= today;
  const inPrev = (k: string) => k >= prevFrom && k < from;
  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(from, i));
  const adhCur = adherence(meds, logs, from, today, tz);
  const adhPrev = adherence(meds, logs, prevFrom, addDaysKey(from, -1), tz);
  return {
    from, to: today, days,
    activeDays: new Set(all.filter(inCur)),
    measurements: all.filter(inCur).length,
    measurementsPrev: all.filter(inPrev).length,
    daysWithRecord: new Set(all.filter(inCur)).size,
    daysWithRecordPrev: new Set(all.filter(inPrev)).size,
    byKind: {
      pressao: bp.filter((r) => inCur(dayKey(r.measuredAt, tz))).length,
      glicemia: gl.filter((r) => inCur(dayKey(r.measuredAt, tz))).length,
      peso: bd.filter((r) => inCur(dayKey(r.measuredAt, tz))).length,
    },
    dosesTaken: adhCur.taken,
    dosesExpected: adhCur.expected,
    adherence: adhCur.rate,
    adherencePrev: adhPrev.rate,
    perDayDoses: adhCur.perDay,
    newDocs: labs + files,
    routineChecks: checks,
  };
}
