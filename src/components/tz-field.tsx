"use client";
/** Campo oculto com o fuso horário do aparelho (preenchido no navegador). */
import { useEffect, useState } from "react";

export function DeviceTimezoneField({ name = "timezone" }: { name?: string }) {
  const [tz, setTz] = useState("");
  useEffect(() => {
    try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""); } catch { /* mantém padrão */ }
  }, []);
  return <input type="hidden" name={name} value={tz} />;
}
