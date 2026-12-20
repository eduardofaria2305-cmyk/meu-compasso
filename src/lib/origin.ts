/** Recusa requisições de outros sites (CSRF). Atrás de proxy, o host público vem nos cabeçalhos. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // navegadores enviam Origin em POST/DELETE entre sites; sem ele, não é um pedido vindo de outro site (mesma regra do relatório)
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  try { return new URL(origin).host === host; } catch { return false; }
}
