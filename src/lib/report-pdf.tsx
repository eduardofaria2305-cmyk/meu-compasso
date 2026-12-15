/**
 * Relatório para o médico em PDF (gerado no servidor com @react-pdf/renderer).
 * Layout A4, tipografia sóbria, gráficos vetoriais e tabelas.
 */
import "server-only";
import { Document, Line, Page, Polyline, Circle, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Appointment, BloodPressure, BodyMeasure, EmergencyContact, Glucose, LabResult, Medication, User } from "@prisma/client";
import { ageFrom, fmtDate, fmtDateOnly, fmtDateTime, fmtTime } from "./dates";
import { CONDITIONS, GLUCOSE_CONTEXTS, appointmentTypeLabel, glucoseContextLabel } from "./constants";
import { bmi, fmtNum, fmtLab, mean } from "./stats";
import { freqText } from "./medications";

export type ReportData = {
  user: User & { emergencyContacts: EmergencyContact[] };
  from: Date;
  to: Date;
  sections: Set<string>;
  notes: string;
  bps: BloodPressure[];
  gls: Glucose[];
  bodies: BodyMeasure[];
  labs: LabResult[];
  meds: Medication[];
  appts: Appointment[];
  adherence: { rate: number | null; taken: number; expected: number; perMed: { id: string; name: string; taken: number; expected: number }[] };
};

const C = { ink: "#1F2A24", muted: "#6B716B", line: "#E4DED1", forest: "#2F5640", sage: "#E2EBDD", sand: "#F2EDE3", green: "#1F7A52", amber: "#B87C22", violet: "#7B5BB0" };

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 56, paddingHorizontal: 40, fontSize: 9.5, fontFamily: "Helvetica", color: C.ink, lineHeight: 1.35 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 2, borderBottomColor: C.forest, paddingBottom: 10, marginBottom: 16 },
  brand: { fontSize: 9, color: C.forest, fontFamily: "Helvetica-Bold", letterSpacing: 1 },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold", marginTop: 3 },
  meta: { fontSize: 8.5, color: C.muted, textAlign: "right" },
  h2: { fontSize: 12, fontFamily: "Helvetica-Bold", color: C.forest, marginTop: 16, marginBottom: 6 },
  card: { backgroundColor: C.sand, borderRadius: 6, padding: 10 },
  row: { flexDirection: "row" },
  label: { fontSize: 7.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  value: { fontSize: 10, marginTop: 1 },
  statBox: { flex: 1, backgroundColor: C.sand, borderRadius: 6, padding: 8, marginRight: 6 },
  statVal: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 2 },
  th: { paddingRight: 6, fontSize: 7.5, color: C.muted, textTransform: "uppercase", fontFamily: "Helvetica-Bold", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: C.line },
  td: { paddingVertical: 3.5, paddingRight: 6, borderBottomWidth: 0.5, borderBottomColor: C.line },
  small: { fontSize: 8, color: C.muted },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted, borderTopWidth: 0.5, borderTopColor: C.line, paddingTop: 6 },
});

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={s.statBox}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.statVal}>
        {value}
        {unit ? <Text style={{ fontSize: 8, fontFamily: "Helvetica", color: C.muted }}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

type Col<T> = { h: string; w: number; get: (r: T) => string; align?: "left" | "right" };
function Table<T>({ rows, cols, max = 60, note }: { rows: T[]; cols: Col<T>[]; max?: number; note?: string }) {
  const shown = rows.slice(0, max);
  return (
    <View>
      <View style={s.row} fixed minPresenceAhead={24}>
        {cols.map((c) => <Text key={c.h} style={[s.th, { width: `${c.w}%`, textAlign: c.align ?? "left" }]}>{c.h}</Text>)}
      </View>
      {shown.map((r, i) => (
        <View key={i} style={s.row} wrap={false}>
          {cols.map((c) => <Text key={c.h} style={[s.td, { width: `${c.w}%`, textAlign: c.align ?? "left" }]}>{c.get(r)}</Text>)}
        </View>
      ))}
      {rows.length > max && <Text style={[s.small, { marginTop: 4 }]}>Exibindo os {max} registros mais recentes de {rows.length}. {note ?? ""}</Text>}
    </View>
  );
}

/** Gráfico de linhas simples em SVG vetorial. */
function Chart({ series, from, to, unit, decimals = 0, tz }: { series: { color: string; label: string; pts: { t: number; v: number }[] }[]; from: number; to: number; unit: string; decimals?: number; tz: string }) {
  const W = 515, H = 130, L = 34, B = 16, T = 6;
  const all = series.flatMap((x) => x.pts.map((p) => p.v));
  if (all.length < 2) return null;
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = Math.max((hi - lo) * 0.15, 1);
  lo = Math.floor(lo - pad); hi = Math.ceil(hi + pad);
  const x = (t: number) => L + ((t - from) / Math.max(to - from, 1)) * (W - L - 6);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => lo + f * (hi - lo));
  const xt = [0, 0.25, 0.5, 0.75, 1].map((f) => from + f * (to - from));
  return (
    <View style={{ marginVertical: 6 }}>
      <View style={[s.row, { marginBottom: 2 }]}>
        {series.length > 1 && series.map((x) => (
          <View key={x.label} style={[s.row, { alignItems: "center", marginRight: 12 }]}>
            <View style={{ width: 10, height: 2, backgroundColor: x.color, marginRight: 4 }} />
            <Text style={s.small}>{x.label}</Text>
          </View>
        ))}
        <Text style={[s.small, { marginLeft: "auto" }]}>{unit}</Text>
      </View>
      <Svg width={W} height={H}>
        {ticks.map((v, i) => (
          <Line key={i} x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={C.line} strokeWidth={0.6} />
        ))}
        {ticks.map((v, i) => (
          <Text key={`t${i}`} x={L - 4} y={y(v) + 2.5} style={{ fontSize: 6.5 }} fill={C.muted} textAnchor="end">{fmtNum(v, decimals)}</Text>
        ))}
        {xt.map((t, i) => (
          <Text key={`x${i}`} x={x(t)} y={H - 3} style={{ fontSize: 6.5 }} fill={C.muted} textAnchor={i === 0 ? "start" : i === 4 ? "end" : "middle"}>{fmtDate(new Date(t), tz).slice(0, 5)}</Text>
        ))}
        {series.map((sr) => (
          <Polyline key={sr.label} points={sr.pts.map((p) => `${x(p.t)},${y(p.v)}`).join(" ")} stroke={sr.color} strokeWidth={1.4} fill="none" />
        ))}
        {series.flatMap((sr) => (sr.pts.length <= 40 ? sr.pts.map((p, i) => <Circle key={`${sr.label}${i}`} cx={x(p.t)} cy={y(p.v)} r={1.8} fill={sr.color} />) : []))}
      </Svg>
    </View>
  );
}

function ReportDoc(d: ReportData) {
  const tz = d.user.timezone;
  const u = d.user;
  const has = (k: string) => d.sections.has(k);
  const age = ageFrom(u.birthDate);
  const conds = u.conditions.map((c) => CONDITIONS.find((x) => x.key === c)?.label ?? c).filter((c) => !c.startsWith("Quero"));
  if (u.otherConditions) conds.push(u.otherConditions);
  const from = d.from.getTime(), to = d.to.getTime();
  const desc = <T,>(xs: T[]) => [...xs].reverse();
  const lastBody = d.bodies[d.bodies.length - 1];

  const labGroups = new Map<string, LabResult[]>();
  for (const l of d.labs) labGroups.set(l.examName, [...(labGroups.get(l.examName) ?? []), l]);

  return (
    <Document title={`Relatório de saúde — ${u.name}`} author="Meu Compasso" creator="Meu Compasso" language="pt-BR">
      <Page size="A4" style={s.page}>
        <View style={s.header} fixed>
          <View>
            <Text style={s.brand}>MEU COMPASSO</Text>
            <Text style={s.title}>Relatório de acompanhamento</Text>
          </View>
          <View>
            <Text style={s.meta}>Período: {fmtDate(d.from, tz)} a {fmtDate(new Date(to - 1), tz)}</Text>
            <Text style={s.meta}>Gerado em {fmtDateTime(new Date(), tz)}</Text>
          </View>
        </View>

        {/* Identificação */}
        <View style={s.card}>
          <View style={s.row}>
            <View style={{ flex: 2 }}><Text style={s.label}>Paciente</Text><Text style={[s.value, { fontFamily: "Helvetica-Bold", fontSize: 12 }]}>{u.name}</Text></View>
            <View style={{ flex: 1 }}><Text style={s.label}>Nascimento</Text><Text style={s.value}>{u.birthDate ? `${fmtDateOnly(u.birthDate)}${age != null ? ` (${age} anos)` : ""}` : "—"}</Text></View>
            <View style={{ flex: 1 }}><Text style={s.label}>Sexo</Text><Text style={s.value}>{u.sex === "F" ? "Feminino" : u.sex === "M" ? "Masculino" : "—"}</Text></View>
            <View style={{ flex: 1 }}><Text style={s.label}>Altura</Text><Text style={s.value}>{u.heightCm ? `${fmtNum(u.heightCm)} cm` : "—"}</Text></View>
          </View>
          <View style={[s.row, { marginTop: 8 }]}>
            <View style={{ flex: 2 }}><Text style={s.label}>Condições informadas pelo paciente</Text><Text style={s.value}>{conds.length ? conds.join(", ") : "—"}</Text></View>
            <View style={{ flex: 2 }}><Text style={s.label}>Alergias informadas</Text><Text style={s.value}>{u.allergies || "—"}</Text></View>
          </View>
          {u.emergencyContacts.length > 0 && (
            <View style={{ marginTop: 8 }}><Text style={s.label}>Contato de emergência</Text><Text style={s.value}>{u.emergencyContacts.map((c) => `${c.name}${c.relation ? ` (${c.relation})` : ""} — ${c.phone}`).join("   ·   ")}</Text></View>
          )}
        </View>

        {/* Medicamentos */}
        {has("medicamentos") && (
          <View>
            <Text style={s.h2}>Medicamentos cadastrados</Text>
            {d.meds.length ? (
              <Table rows={d.meds} cols={[
                { h: "Medicamento", w: 20, get: (m) => m.name },
                { h: "Dose", w: 19, get: (m) => [m.dosage, m.form].filter(Boolean).join(" ") },
                { h: "Uso", w: 27, get: (m) => freqText(m) },
                { h: "Início", w: 11, get: (m) => fmtDateOnly(m.startDate) },
                { h: "Situação", w: 23, get: (m) => {
                  const p = d.adherence.perMed.find((x) => x.id === m.id);
                  const st = m.status === "suspenso" ? "Suspenso" : "Em uso";
                  return p && p.expected ? `${st} · ${Math.round((p.taken / p.expected) * 100)}% doses marcadas` : st;
                } },
              ]} />
            ) : <Text style={s.small}>Nenhum medicamento cadastrado.</Text>}
            <Text style={[s.small, { marginTop: 4 }]}>Lista conforme informada pelo paciente. Adesão = doses marcadas como tomadas no app ÷ doses programadas no período.</Text>
          </View>
        )}

        {/* Pressão */}
        {has("pressao") && (
          <View>
            <Text style={s.h2}>Pressão arterial</Text>
            {d.bps.length ? (
              <>
                <View style={s.row}>
                  <Stat label="Média" value={`${fmtNum(mean(d.bps.map((b) => b.systolic)))}/${fmtNum(mean(d.bps.map((b) => b.diastolic)))}`} unit="mmHg" />
                  <Stat label="Sistólica mín.–máx." value={`${Math.min(...d.bps.map((b) => b.systolic))}–${Math.max(...d.bps.map((b) => b.systolic))}`} unit="mmHg" />
                  <Stat label="Diastólica mín.–máx." value={`${Math.min(...d.bps.map((b) => b.diastolic))}–${Math.max(...d.bps.map((b) => b.diastolic))}`} unit="mmHg" />
                  <Stat label="Aferições" value={String(d.bps.length)} />
                </View>
                <Chart tz={tz} from={from} to={to} unit="mmHg" series={[
                  { label: "Sistólica", color: C.green, pts: d.bps.map((b) => ({ t: b.measuredAt.getTime(), v: b.systolic })) },
                  { label: "Diastólica", color: C.amber, pts: d.bps.map((b) => ({ t: b.measuredAt.getTime(), v: b.diastolic })) },
                ]} />
                <Table rows={desc(d.bps)} cols={[
                  { h: "Data", w: 18, get: (b) => fmtDate(b.measuredAt, tz) },
                  { h: "Hora", w: 10, get: (b) => fmtTime(b.measuredAt, tz) },
                  { h: "PA (mmHg)", w: 16, get: (b) => `${b.systolic}/${b.diastolic}` },
                  { h: "FC (bpm)", w: 12, get: (b) => (b.heartRate ? String(b.heartRate) : "—") },
                  { h: "Observação", w: 44, get: (b) => b.notes ?? "" },
                ]} />
              </>
            ) : <Text style={s.small}>Sem registros no período.</Text>}
          </View>
        )}

        {/* Glicemia */}
        {has("glicemia") && (
          <View>
            <Text style={s.h2}>Glicemia capilar</Text>
            {d.gls.length ? (
              <>
                <View style={s.row}>
                  {GLUCOSE_CONTEXTS.filter((c) => d.gls.some((g) => g.context === c.key)).slice(0, 4).map((c) => {
                    const v = d.gls.filter((g) => g.context === c.key).map((g) => g.value);
                    return <Stat key={c.key} label={`${c.short} (n=${v.length})`} value={`${fmtNum(mean(v))}`} unit={`mg/dL · ${Math.min(...v)}–${Math.max(...v)}`} />;
                  })}
                </View>
                <Chart tz={tz} from={from} to={to} unit="mg/dL" series={[
                  { label: "Em jejum", color: C.green, pts: d.gls.filter((g) => g.context === "jejum").map((g) => ({ t: g.measuredAt.getTime(), v: g.value })) },
                  { label: "Após refeições", color: C.violet, pts: d.gls.filter((g) => g.context === "apos_refeicao").map((g) => ({ t: g.measuredAt.getTime(), v: g.value })) },
                  { label: "Outros momentos", color: C.amber, pts: d.gls.filter((g) => !["jejum", "apos_refeicao"].includes(g.context)).map((g) => ({ t: g.measuredAt.getTime(), v: g.value })) },
                ].filter((x) => x.pts.length > 0)} />
                <Table rows={desc(d.gls)} cols={[
                  { h: "Data", w: 18, get: (g) => fmtDate(g.measuredAt, tz) },
                  { h: "Hora", w: 10, get: (g) => fmtTime(g.measuredAt, tz) },
                  { h: "mg/dL", w: 12, get: (g) => String(g.value) },
                  { h: "Momento", w: 24, get: (g) => glucoseContextLabel(g.context) },
                  { h: "Observação", w: 36, get: (g) => g.notes ?? "" },
                ]} />
              </>
            ) : <Text style={s.small}>Sem registros no período.</Text>}
          </View>
        )}

        {/* Peso */}
        {has("peso") && (
          <View>
            <Text style={s.h2}>Peso e medidas</Text>
            {d.bodies.length ? (
              <>
                <View style={s.row}>
                  <Stat label="Peso atual" value={lastBody?.weightKg ? fmtNum(lastBody.weightKg, 1) : "—"} unit="kg" />
                  <Stat label="Variação no período" value={d.bodies.length > 1 && d.bodies[0].weightKg && lastBody.weightKg ? `${lastBody.weightKg - d.bodies[0].weightKg > 0 ? "+" : ""}${fmtNum(lastBody.weightKg - d.bodies[0].weightKg, 1)}` : "—"} unit="kg" />
                  <Stat label="IMC (triagem)" value={fmtNum(bmi(lastBody?.weightKg, lastBody?.heightCm ?? u.heightCm), 1)} unit="kg/m²" />
                  <Stat label="Circ. abdominal" value={fmtNum([...d.bodies].reverse().find((b) => b.waistCm)?.waistCm)} unit="cm" />
                </View>
                <Chart tz={tz} from={from} to={to} unit="kg" decimals={1} series={[{ label: "Peso", color: C.amber, pts: d.bodies.filter((b) => b.weightKg).map((b) => ({ t: b.measuredAt.getTime(), v: b.weightKg! })) }]} />
                <Table rows={desc(d.bodies)} max={30} cols={[
                  { h: "Data", w: 20, get: (b) => fmtDate(b.measuredAt, tz) },
                  { h: "Peso (kg)", w: 16, get: (b) => fmtNum(b.weightKg, 1) },
                  { h: "IMC", w: 12, get: (b) => fmtNum(bmi(b.weightKg, b.heightCm ?? u.heightCm), 1) },
                  { h: "Cintura (cm)", w: 16, get: (b) => fmtNum(b.waistCm) },
                  { h: "Observação", w: 36, get: (b) => b.notes ?? "" },
                ]} />
              </>
            ) : <Text style={s.small}>Sem registros no período.</Text>}
          </View>
        )}

        {/* Exames */}
        {has("exames") && (
          <View>
            <Text style={s.h2}>Resultados laboratoriais</Text>
            {labGroups.size ? (
              <Table rows={[...labGroups.entries()]} max={200} cols={[
                { h: "Exame", w: 28, get: ([n]) => n },
                { h: "Resultados (data: valor)", w: 50, get: ([, rs]) => rs.map((r) => `${fmtDateOnly(r.performedAt)}: ${r.value != null ? fmtLab(r.value) : r.valueText} ${r.unit ?? ""}`.trim()).join("   ·   ") },
                { h: "Referência do laudo", w: 22, get: ([, rs]) => { const r = rs[rs.length - 1]; return r.refText || [r.refMin != null && `mín. ${fmtNum(r.refMin, 2)}`, r.refMax != null && `máx. ${fmtNum(r.refMax, 2)}`].filter(Boolean).join(" e ") || "—"; } },
              ]} />
            ) : <Text style={s.small}>Sem exames no período.</Text>}
            <Text style={[s.small, { marginTop: 4 }]}>Valores de referência transcritos pelo paciente a partir dos laudos.</Text>
          </View>
        )}

        {/* Consultas */}
        {has("consultas") && d.appts.length > 0 && (
          <View>
            <Text style={s.h2}>Consultas, exames e vacinas no período</Text>
            <Table rows={d.appts} cols={[
              { h: "Data", w: 18, get: (a) => fmtDate(a.scheduledAt, tz) },
              { h: "Tipo", w: 16, get: (a) => appointmentTypeLabel(a.type) },
              { h: "Descrição", w: 36, get: (a) => [a.title, a.professional].filter(Boolean).join(" — ") },
              { h: "Situação", w: 30, get: (a) => (a.status === "realizado" ? "Realizado" : a.status === "cancelado" ? "Cancelado" : "Agendado") },
            ]} />
          </View>
        )}

        {/* Observações */}
        {d.notes && (
          <View wrap={false}>
            <Text style={s.h2}>Observações do paciente</Text>
            <View style={s.card}><Text>{d.notes}</Text></View>
          </View>
        )}

        <View style={[s.card, { marginTop: 18, backgroundColor: C.sage }]} wrap={false}>
          <Text style={{ fontSize: 8 }}>
            Dados registrados pelo próprio paciente no aplicativo Meu Compasso, sem validação clínica. Este relatório não contém diagnósticos nem recomendações e destina-se a apoiar a conversa com o profissional de saúde.
          </Text>
        </View>

        <View style={s.footer} fixed>
          <Text>Meu Compasso · {u.name}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

/**
 * A fonte padrão do PDF (Helvetica/WinAnsi) não tem todos os símbolos Unicode.
 * Troca os mais comuns por equivalentes e remove o que não pode ser impresso
 * (ex.: emojis digitados nas observações), evitando caracteres quebrados.
 */
const WINANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
const REPLACE: Record<string, string> = { "≥": ">=", "≤": "<=", "≠": "!=", "→": "->", "←": "<-", "✓": "OK", "✔": "OK", "×": "x", "−": "-", "\u00a0": " " };
export function pdfSafe(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    if (REPLACE[ch] !== undefined) out += REPLACE[ch];
    else if (ch === "\n" || ch === "\t" || (ch >= " " && ch <= "\u00ff") || WINANSI_EXTRA.has(ch)) out += ch;
  }
  return out;
}
function sanitize<T>(v: T): T {
  if (typeof v === "string") return pdfSafe(v) as T;
  if (Array.isArray(v)) return v.map(sanitize) as T;
  if (v instanceof Set) return v;
  if (v && typeof v === "object" && !(v instanceof Date)) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sanitize(x)])) as T;
  }
  return v;
}

export async function renderReport(d: ReportData) {
  return renderToBuffer(<ReportDoc {...sanitize(d)} />);
}
