/** Entrega um arquivo de saúde somente ao dono, sem cache compartilhado. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { readStored } from "@/lib/storage";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Não autorizado", { status: 401 });
  const { id } = await params;
  const f = await db.healthFile.findFirst({ where: { id, userId: user.id } });
  if (!f) return new NextResponse("Não encontrado", { status: 404 });
  const buf = await readStored(f.storageKey).catch(() => null);
  if (!buf) return new NextResponse("Arquivo indisponível", { status: 410 });
  const download = new URL(req.url).searchParams.has("baixar");
  const ext = f.storageKey.split(".").pop();
  const fname = encodeURIComponent(`${f.name}.${ext}`);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": f.mimeType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${fname}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Imagens abrem isoladas; PDFs precisam do visualizador nativo do navegador.
      ...(f.mimeType.startsWith("image/") ? { "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" } : {}),
    },
  });
}
