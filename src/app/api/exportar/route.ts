/** Portabilidade (LGPD art. 18, V): exporta todos os dados do usuário em JSON. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Não autorizado", { status: 401 });
  const data = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    include: {
      emergencyContacts: true, pressures: true, glucoses: true, bodyMeasures: true, labResults: true,
      files: { select: { id: true, name: true, category: true, mimeType: true, sizeBytes: true, documentDate: true, notes: true, createdAt: true } },
      medications: { include: { logs: true } }, appointments: true, goals: true, routineTasks: true,
    },
  });
  const { passwordHash: _omit, ...safe } = data;
  void _omit;
  const body = JSON.stringify({ exportadoEm: new Date().toISOString(), aviso: "Arquivos anexados podem ser baixados individualmente em Arquivos de saúde.", dados: safe }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="meu-compasso-dados-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
