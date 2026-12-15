/**
 * Envio de e-mails transacionais (recuperação de senha) pela API da Resend.
 * Ative definindo RESEND_API_KEY e EMAIL_FROM (ex.: "Meu Compasso <nao-responda@seudominio.com.br>").
 * Sem essas variáveis, o recurso fica oculto — nada é simulado.
 */
import "server-only";

export const emailEnabled = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM) || process.env.EMAIL_DEBUG_LOG === "1";

/** Endereço público do app, usado nos links dos e-mails (nunca derivado do cabeçalho Host). */
export function appUrl() {
  return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");
}

export async function sendEmail({ to, subject, text, html }: { to: string; subject: string; text: string; html: string }) {
  if (process.env.EMAIL_DEBUG_LOG === "1" && !process.env.RESEND_API_KEY) {
    // Somente para testes locais: imprime o e-mail no log do servidor.
    console.log(`[email:debug] para=${to} assunto=${subject}\n${text}`);
    return true;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
  });
  if (!res.ok) console.error("[email] falha no envio", res.status, await res.text().catch(() => ""));
  return res.ok;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function resetEmail(name: string, link: string) {
  const first = name.split(" ")[0];
  const text = `Olá, ${first}!\n\nRecebemos um pedido para redefinir a senha da sua conta no Meu Compasso.\nPara criar uma nova senha, abra o link abaixo (válido por 1 hora):\n\n${link}\n\nSe não foi você, ignore este e-mail: sua senha continua a mesma.\n\nMeu Compasso — sua saúde, no seu ritmo.`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#FAF8F3;font-family:Arial,Helvetica,sans-serif;color:#1F2A24">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<p style="font-size:14px;letter-spacing:2px;color:#2F5640;font-weight:bold">MEU COMPASSO</p>
<h1 style="font-size:24px;margin:24px 0 12px">Olá, ${esc(first)}!</h1>
<p style="font-size:17px;line-height:1.5">Recebemos um pedido para redefinir a senha da sua conta. Toque no botão abaixo para criar uma nova senha. O link vale por <strong>1 hora</strong>.</p>
<p style="margin:28px 0"><a href="${esc(link)}" style="display:inline-block;background:#2F5640;color:#fff;text-decoration:none;font-weight:bold;font-size:17px;padding:16px 28px;border-radius:14px">Criar nova senha</a></p>
<p style="font-size:15px;line-height:1.5;color:#4D564F">Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>
</div></body></html>`;
  return { subject: "Redefinir sua senha — Meu Compasso", text, html };
}
