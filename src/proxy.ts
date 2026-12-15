/** Visitante sem sessão que abre a raiz vê a apresentação do produto. */
import { NextResponse, type NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  if (!req.cookies.has("mc_session")) return NextResponse.redirect(new URL("/conheca", req.url));
  return NextResponse.next();
}

export const config = { matcher: "/" };
