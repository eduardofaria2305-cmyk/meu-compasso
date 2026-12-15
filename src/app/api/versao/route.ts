/** Versão publicada (commit) — útil para conferir se um deploy terminou. */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ commit: (process.env.RENDER_GIT_COMMIT ?? "local").slice(0, 7) }, { headers: { "Cache-Control": "no-store" } });
}
