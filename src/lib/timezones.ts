/** Fusos horários do Brasil (sem horário de verão desde 2019). */
export const BR_TIMEZONES = [
  { value: "America/Sao_Paulo", label: "Horário de Brasília (UTC−3)" },
  { value: "America/Manaus", label: "AM, MT, MS, RO, RR (UTC−4)" },
  { value: "America/Rio_Branco", label: "Acre (UTC−5)" },
  { value: "America/Noronha", label: "Fernando de Noronha (UTC−2)" },
];
export const DEFAULT_TZ = "America/Sao_Paulo";

export function isValidTimezone(tz: string): boolean {
  if (!tz || tz.length > 64 || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(tz)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
export const tzLabel = (tz: string) => BR_TIMEZONES.find((t) => t.value === tz)?.label ?? tz.replace(/_/g, " ");
