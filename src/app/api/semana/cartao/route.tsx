/** Cartão compartilhável da semana (PNG 1080×1350). Só hábitos — nunca valores clínicos. */
import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCompass, getWeek } from "@/lib/compass";
import { fromLocal, weekday } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WD = ["D", "S", "T", "Q", "Q", "S", "S"];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Não autorizado", { status: 401 });
  const [w, c] = await Promise.all([getWeek(user), getCompass(user)]);
  const firstName = user.name.split(" ")[0].slice(0, 20);
  const unlocked = c.achievements.filter((a) => a.unlocked);
  const active = w.days.filter((d) => c.activeDays.has(d)).length;
  const adh = w.adherence != null ? Math.round(w.adherence * 100) : null;

  const stat = (value: string, label: string) => (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "rgba(255,255,255,0.08)", borderRadius: 28, padding: "28px 30px" }}>
      <div style={{ fontSize: 64, fontWeight: 700, color: "#FAF8F3" }}>{value}</div>
      <div style={{ fontSize: 28, color: "#C8D8C0", marginTop: 4 }}>{label}</div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #234231 0%, #1A3125 60%, #14261C 100%)", padding: 80, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="12" fill="#2F5640" />
            <circle cx="20" cy="20" r="11" fill="none" stroke="#C8D8C0" strokeWidth="1.6" opacity=".7" />
            <path d="M20 8.5 23.2 20 20 31.5 16.8 20Z" fill="#FAF8F3" />
            <path d="M20 8.5 23.2 20h-6.4Z" fill="#8AA67E" />
          </svg>
          <div style={{ fontSize: 34, color: "#C8D8C0", letterSpacing: 2 }}>MEU COMPASSO</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 70 }}>
          <div style={{ fontSize: 34, color: "#A9C09E" }}>A semana de autocuidado de</div>
          <div style={{ fontSize: 96, fontWeight: 700, color: "#FAF8F3", lineHeight: 1.05, marginTop: 8 }}>{firstName}</div>
        </div>

        <div style={{ display: "flex", gap: 18, marginTop: 64 }}>
          {w.days.map((d) => {
            const on = c.activeDays.has(d);
            return (
              <div key={d} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, flex: 1 }}>
                <div style={{ width: 96, height: 96, borderRadius: 48, display: "flex", alignItems: "center", justifyContent: "center", background: on ? "#7CC79A" : "transparent", border: on ? "none" : "4px solid rgba(255,255,255,0.22)", fontSize: 48, color: "#0F1A14", fontWeight: 700 }}>
                  {on ? (
                    <svg width="48" height="48" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#0F1A14" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  ) : null}
                </div>
                <div style={{ fontSize: 28, color: "#C8D8C0" }}>{WD[weekday(fromLocal(d, "12:00", user.timezone), user.timezone)]}</div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 24, marginTop: 64 }}>
          {stat(`${active}/7`, "dias se cuidando")}
          {stat(`${c.streak}`, c.streak === 1 ? "dia seguido" : "dias seguidos")}
        </div>
        <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
          {stat(adh != null ? `${adh}%` : `${w.measurements}`, adh != null ? "das doses marcadas" : "registros feitos")}
          {stat(`${unlocked.length}`, unlocked.length === 1 ? "conquista" : "conquistas")}
        </div>

        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 34, color: "#FAF8F3", fontWeight: 600 }}>{`${c.heading} · Bússola ${c.overall ?? 0}/100`}</div>
          <div style={{ fontSize: 26, color: "#A9C09E" }}>Sua saúde, no seu ritmo.</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, headers: { "Cache-Control": "private, no-store" } },
  );
}
