"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { type ActionState, FieldErrors, num, optStr, str } from "@/lib/forms";
import { ALLOWED_TYPES, MAX_BYTES, deleteStored, saveFile, sniff } from "@/lib/storage";
import { FILE_CATEGORIES } from "@/lib/constants";

/** Lê e valida um arquivo enviado; retorna o id do HealthFile criado. */
async function storeUpload(userId: string, file: File, meta: { name?: string; category: string; documentDate: Date | null; notes?: string | null }) {
  if (file.size > MAX_BYTES) throw new Error(`O arquivo ultrapassa ${Math.round(MAX_BYTES / 1048576)} MB.`);
  if (!ALLOWED_TYPES[file.type]) throw new Error("Envie PDF ou foto (JPG, PNG, WEBP, HEIC).");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!sniff(buf, file.type)) throw new Error("O arquivo parece estar corrompido ou não corresponde ao tipo informado.");
  const storageKey = await saveFile(userId, buf, file.type);
  const rec = await db.healthFile.create({
    data: {
      userId,
      name: (meta.name || file.name || "Documento").slice(0, 150),
      category: meta.category,
      mimeType: file.type,
      sizeBytes: file.size,
      storageKey,
      documentDate: meta.documentDate,
      notes: meta.notes ?? null,
    },
  });
  return rec.id;
}

export async function saveLabResult(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "id");
  const fe = new FieldErrors();
  const examName = str(fd, "examName", 120);
  if (!examName) fe.add("examName", "Informe o nome do exame.");
  const value = num(fd, "value");
  const valueText = optStr(fd, "valueText", 120);
  if (value == null && !valueText) fe.add("value", "Informe o resultado.");
  if (value != null && Number.isNaN(value)) fe.add("value", "Use apenas números (ou preencha o resultado descritivo).");
  const refMin = num(fd, "refMin");
  const refMax = num(fd, "refMax");
  if (refMin != null && Number.isNaN(refMin)) fe.add("refMin", "Use apenas números.");
  if (refMax != null && Number.isNaN(refMax)) fe.add("refMax", "Use apenas números.");
  if (refMin != null && refMax != null && refMin > refMax) fe.add("refMax", "O valor máximo deve ser maior que o mínimo.");
  const performedAt = parseDateOnly(str(fd, "performedAt"));
  if (!performedAt) fe.add("performedAt", "Informe a data do exame.");
  else if (performedAt.getTime() > Date.now() + 864e5) fe.add("performedAt", "A data não pode estar no futuro.");
  if (fe.any) return fe.state();

  let fileId: string | undefined;
  const file = fd.get("file");
  if (file instanceof File && file.size > 0) {
    try {
      fileId = await storeUpload(user.id, file, { name: `${examName} — laudo`, category: "exame", documentDate: performedAt });
    } catch (e) {
      return { error: (e as Error).message, fieldErrors: { file: (e as Error).message } };
    }
  }
  const data = {
    examName,
    value: value ?? null,
    valueText,
    unit: optStr(fd, "unit", 30),
    refMin,
    refMax,
    refText: optStr(fd, "refText", 200),
    performedAt: performedAt!,
    laboratory: optStr(fd, "laboratory", 120),
    notes: optStr(fd, "notes", 1000),
    ...(fileId ? { fileId } : {}),
  };
  if (id) {
    const r = await db.labResult.updateMany({ where: { id, userId: user.id }, data });
    if (!r.count) return { error: "Exame não encontrado." };
  } else {
    await db.labResult.create({ data: { ...data, userId: user.id } });
  }
  revalidatePath("/", "layout");
  // Redireciona no servidor: a nova tela chega na mesma resposta, já atualizada.
  redirect(`/exames/${encodeURIComponent(examName)}`);
}

export async function deleteLabResult(id: string) {
  const user = await requireUser();
  await db.labResult.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/", "layout");
}

export async function uploadHealthFile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const file = fd.get("file");
  const category = str(fd, "category");
  const fe = new FieldErrors();
  if (!(file instanceof File) || file.size === 0) fe.add("file", "Escolha um arquivo ou tire uma foto.");
  if (!FILE_CATEGORIES.some((c) => c.key === category)) fe.add("category", "Escolha o tipo de documento.");
  const dd = str(fd, "documentDate");
  const documentDate = dd ? parseDateOnly(dd) : null;
  if (dd && !documentDate) fe.add("documentDate", "Data inválida.");
  if (fe.any) return fe.state();
  try {
    await storeUpload(user.id, file as File, { name: str(fd, "name", 150), category, documentDate, notes: optStr(fd, "notes", 500) });
  } catch (e) {
    return { error: (e as Error).message, fieldErrors: { file: (e as Error).message } };
  }
  revalidatePath("/exames/arquivos");
  return { ok: true, message: "Arquivo guardado com segurança." };
}

export async function deleteHealthFile(id: string) {
  const user = await requireUser();
  const f = await db.healthFile.findFirst({ where: { id, userId: user.id } });
  if (!f) return;
  await db.healthFile.delete({ where: { id: f.id } });
  await deleteStored(f.storageKey);
  revalidatePath("/", "layout");
}
