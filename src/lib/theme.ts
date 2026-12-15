export const THEME_COOKIE = "mc-theme";
export type ThemePref = "auto" | "light" | "dark";
export const THEMES: { value: ThemePref; label: string }[] = [
  { value: "auto", label: "Automático" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Noturno" },
];
export const parseTheme = (v: string | undefined): ThemePref => (v === "light" || v === "dark" ? v : "auto");
