/**
 * Dados de EXEMPLO para conhecer o app. Todos são gravados com isDemo = true,
 * aparecem com o selo "Exemplo" e podem ser removidos de uma vez no Perfil.
 */
import { db } from "./db";
import { addDaysKey, dayKey, fromLocal, parseDateOnly } from "./dates";

// Pseudoaleatório determinístico para que os exemplos sejam reproduzíveis.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export async function loadDemoData(userId: string, tz: string) {
  const r = rng(42);
  const today = dayKey(new Date(), tz);
  const pressures = [];
  const glucoses = [];
  const bodies = [];
  for (let i = 89; i >= 0; i--) {
    const d = addDaysKey(today, -i);
    const trend = i / 90; // valores melhorando lentamente ao longo do tempo
    if (r() < 0.8) {
      pressures.push({
        userId, isDemo: true,
        systolic: Math.round(128 + 10 * trend + (r() - 0.5) * 14),
        diastolic: Math.round(82 + 5 * trend + (r() - 0.5) * 9),
        heartRate: Math.round(72 + (r() - 0.5) * 14),
        measuredAt: fromLocal(d, `07:${String(10 + Math.floor(r() * 40)).padStart(2, "0")}`, tz),
      });
    }
    if (r() < 0.35 && i > 0) {
      pressures.push({
        userId, isDemo: true,
        systolic: Math.round(124 + 8 * trend + (r() - 0.5) * 14),
        diastolic: Math.round(79 + 4 * trend + (r() - 0.5) * 8),
        heartRate: Math.round(76 + (r() - 0.5) * 12),
        measuredAt: fromLocal(d, "20:30", tz),
      });
    }
    if (r() < 0.85) glucoses.push({ userId, isDemo: true, context: "jejum", value: Math.round(112 + 18 * trend + (r() - 0.5) * 22), measuredAt: fromLocal(d, "06:50", tz) });
    if (r() < 0.45 && i > 0) glucoses.push({ userId, isDemo: true, context: "apos_refeicao", value: Math.round(150 + 20 * trend + (r() - 0.5) * 40), measuredAt: fromLocal(d, "14:00", tz) });
    if (r() < 0.25 && i > 0) glucoses.push({ userId, isDemo: true, context: "ao_deitar", value: Math.round(130 + 10 * trend + (r() - 0.5) * 30), measuredAt: fromLocal(d, "22:15", tz) });
    if (i % 7 === 0) bodies.push({ userId, isDemo: true, weightKg: Math.round((84 + 3.5 * trend + (r() - 0.5) * 0.8) * 10) / 10, heightCm: 170, waistCm: Math.round(98 + 3 * trend), measuredAt: fromLocal(d, "07:00", tz) });
  }
  await db.bloodPressure.createMany({ data: pressures });
  await db.glucose.createMany({ data: glucoses });
  await db.bodyMeasure.createMany({ data: bodies });

  const y = Number(today.slice(0, 4));
  const labs: [string, number, string, number | null, number | null, string][] = [];
  const dates = [`${y}-01-15`, `${y}-04-12`, `${y}-07-20`, `${y}-10-18`].filter((d) => d <= today);
  const hba = [7.8, 7.2, 6.9, 6.8];
  const ldl = [148, 132, 118, 109];
  const hdl = [41, 43, 44, 46];
  const tg = [210, 182, 165, 150];
  const cr = [0.98, 1.01, 0.97, 1.0];
  dates.forEach((d, k) => {
    labs.push(["Hemoglobina glicada (HbA1c)", hba[k], "%", 4.0, 5.6, d]);
    labs.push(["LDL", ldl[k], "mg/dL", null, 130, d]);
    labs.push(["HDL", hdl[k], "mg/dL", 40, null, d]);
    labs.push(["Triglicerídeos", tg[k], "mg/dL", null, 150, d]);
    labs.push(["Creatinina", cr[k], "mg/dL", 0.7, 1.3, d]);
  });
  await db.labResult.createMany({
    data: labs.map(([examName, value, unit, refMin, refMax, d]) => ({
      userId, isDemo: true, examName, value, unit, refMin, refMax,
      performedAt: parseDateOnly(d)!, laboratory: "Laboratório Exemplo",
    })),
  });

  const start = parseDateOnly(addDaysKey(today, -60))!;
  const los = await db.medication.create({ data: { userId, isDemo: true, name: "Losartana", dosage: "50 mg", form: "Comprimido", times: ["08:00"], frequency: "diario", daysOfWeek: [], startDate: start } });
  const met = await db.medication.create({ data: { userId, isDemo: true, name: "Metformina", dosage: "850 mg", form: "Comprimido", times: ["08:00", "20:00"], frequency: "diario", daysOfWeek: [], startDate: start, notes: "Tomar junto com as refeições" } });
  const logs = [];
  const now = Date.now();
  for (let i = 30; i >= 0; i--) {
    const d = addDaysKey(today, -i);
    for (const [m, t] of [[los, "08:00"], [met, "08:00"], [met, "20:00"]] as const) {
      const at = fromLocal(d, t, tz);
      if (at.getTime() > now) continue;
      const x = r();
      if (x < 0.88) logs.push({ userId, medicationId: m.id, scheduledFor: at, status: "tomado" });
      else if (x < 0.95) logs.push({ userId, medicationId: m.id, scheduledFor: at, status: "esquecido" });
    }
  }
  await db.medicationLog.createMany({ data: logs, skipDuplicates: true });

  await db.appointment.createMany({
    data: [
      { userId, isDemo: true, type: "consulta", title: "Endocrinologista", professional: "Dra. Exemplo", location: "Clínica Exemplo", scheduledAt: fromLocal(addDaysKey(today, 9), "14:30", tz), status: "agendado" },
      { userId, isDemo: true, type: "exame", title: "Coleta de sangue (HbA1c e perfil lipídico)", location: "Laboratório Exemplo", scheduledAt: fromLocal(addDaysKey(today, 3), "07:30", tz), status: "agendado", notes: "Jejum de 8 horas" },
      { userId, isDemo: true, type: "vacina", title: "Vacina da gripe", scheduledAt: fromLocal(addDaysKey(today, -40), "10:00", tz), status: "realizado" },
      { userId, isDemo: true, type: "consulta", title: "Cardiologista", professional: "Dr. Exemplo", scheduledAt: fromLocal(addDaysKey(today, -55), "09:00", tz), status: "realizado" },
    ],
  });
}

export async function removeDemoData(userId: string) {
  const where = { userId, isDemo: true };
  await db.$transaction([
    db.bloodPressure.deleteMany({ where }),
    db.glucose.deleteMany({ where }),
    db.bodyMeasure.deleteMany({ where }),
    db.labResult.deleteMany({ where }),
    db.medication.deleteMany({ where }),
    db.appointment.deleteMany({ where }),
  ]);
}

export async function hasDemoData(userId: string) {
  const n = await db.bloodPressure.count({ where: { userId, isDemo: true } });
  const m = await db.medication.count({ where: { userId, isDemo: true } });
  return n + m > 0;
}
