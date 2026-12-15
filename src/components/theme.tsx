"use client";
/** Tema claro / noturno / automático (segue o sistema). Preferência salva em cookie. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_COOKIE, THEMES, type ThemePref } from "@/lib/theme";
import { cx } from "./ui";

const LIGHT_BAR = "#FAF8F3";
const DARK_BAR = "#121815";

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => { mq.removeEventListener("change", cb); mo.disconnect(); };
}
function snapshot(): boolean {
  const t = document.documentElement.dataset.theme;
  if (t === "dark") return true;
  if (t === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** true quando o tema efetivo é o noturno. */
export function useIsDark() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

export function applyTheme(pref: ThemePref) {
  document.documentElement.dataset.theme = pref;
  document.cookie = `${THEME_COOKIE}=${pref}; path=/; max-age=31536000; samesite=lax`;
  const dark = pref === "dark" || (pref === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? DARK_BAR : LIGHT_BAR));
}

function usePref(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>("auto");
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setPref(t === "light" || t === "dark" ? t : "auto");
  }, []);
  return [pref, (p) => { setPref(p); applyTheme(p); }];
}

const ICON = { auto: Monitor, light: Sun, dark: Moon } as const;

/** Seletor completo (página de perfil). */
export function ThemePicker() {
  const [pref, set] = usePref();
  return (
    <div role="radiogroup" aria-label="Aparência" className="grid grid-cols-3 gap-2">
      {THEMES.map(({ value, label }) => {
        const Icon = ICON[value];
        const on = pref === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => set(value)}
            className={cx(
              "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-3 font-semibold transition",
              on ? "border-brand bg-sage-50 text-forest-800" : "border-line bg-surface text-ink-2 hover:border-sage-300",
            )}
          >
            <Icon className="size-6" aria-hidden /> {label}
          </button>
        );
      })}
    </div>
  );
}

/** Botão compacto: alterna entre claro e noturno. */
export function ThemeToggle({ className }: { className?: string }) {
  const isDark = useIsDark();
  const [, set] = usePref();
  return (
    <button
      type="button"
      onClick={() => set(isDark ? "light" : "dark")}
      className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink-2 hover:bg-sand", className)}
      aria-label={isDark ? "Mudar para o modo claro" : "Mudar para o modo noturno"}
    >
      {isDark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
      {isDark ? "Modo claro" : "Modo noturno"}
    </button>
  );
}

/** Mantém a cor da barra do navegador alinhada ao tema efetivo. */
export function ThemeMeta() {
  const isDark = useIsDark();
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    if (t !== "light" && t !== "dark") return; // automático: as tags com "media" já resolvem
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", isDark ? DARK_BAR : LIGHT_BAR));
  }, [isDark]);
  return null;
}
