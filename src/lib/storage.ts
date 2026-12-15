/**
 * Armazenamento de arquivos de saúde.
 * STORAGE_DRIVER=database guarda o conteúdo no PostgreSQL (ideal para hospedagens
 * sem disco persistente, como o plano gratuito do Render). Padrão: disco local.
 * Implementação em disco local (pasta fora de /public — arquivos só saem por
 * rota autenticada). Para produção em nuvem, troque estas três funções por um
 * bucket S3/R2 privado com criptografia em repouso; o restante do app não muda.
 */
import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { db } from "./db";

const useDb = process.env.STORAGE_DRIVER === "database";

const ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR ?? "./storage/uploads");
export const MAX_BYTES = (Number(process.env.MAX_UPLOAD_MB) || 15) * 1024 * 1024;
export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

/** Confere a "assinatura" real do arquivo, não só o tipo informado pelo navegador. */
export function sniff(buf: Buffer, declared: string) {
  const hex = buf.subarray(0, 12).toString("hex");
  if (declared === "application/pdf") return buf.subarray(0, 5).toString() === "%PDF-";
  if (declared === "image/jpeg") return hex.startsWith("ffd8ff");
  if (declared === "image/png") return hex.startsWith("89504e47");
  if (declared === "image/webp") return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  if (declared === "image/heic") return buf.subarray(4, 8).toString() === "ftyp";
  return false;
}

export async function saveFile(userId: string, buf: Buffer, mime: string) {
  const key = `${userId}/${Date.now()}-${randomBytes(12).toString("hex")}.${ALLOWED_TYPES[mime]}`;
  if (useDb) {
    await db.storedBlob.create({ data: { key, data: new Uint8Array(buf) } });
    return key;
  }
  const full = path.join(/* turbopackIgnore: true */ ROOT, key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buf, { mode: 0o600 });
  return key;
}

function safePath(key: string) {
  const full = path.resolve(/* turbopackIgnore: true */ ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Caminho inválido");
  return full;
}

export async function readStored(key: string) {
  if (useDb) {
    const b = await db.storedBlob.findUnique({ where: { key } });
    if (!b) throw new Error("Arquivo não encontrado");
    return Buffer.from(b.data);
  }
  return readFile(safePath(key));
}

export async function deleteStored(key: string) {
  if (useDb) {
    await db.storedBlob.deleteMany({ where: { key } });
    return;
  }
  await unlink(safePath(key)).catch(() => {});
}
