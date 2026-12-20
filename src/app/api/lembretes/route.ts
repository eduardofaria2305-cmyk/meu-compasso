/** Itens com horário de hoje, para os lembretes locais do app. */
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { reminderItems } from "@/lib/reminders";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json([], { status: 401 });
  return NextResponse.json(await reminderItems(user), { headers: { "Cache-Control": "no-store" } });
}
