/**
 * Testes dos recursos da versão final: apresentação, modo noturno, Bússola,
 * retrospectiva semanal + cartão, fuso horário e recuperação de senha.
 * Uso: BASE_URL=... [RESET_LOG=caminho/do/log/do/servidor] node tests/features.js
 */
const { chromium, devices } = require("playwright");
const fs = require("fs");
const os = require("os");
const path = require("path");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR || fs.mkdtempSync(path.join(os.tmpdir(), "mc-feat-"));
const RESET_LOG = process.env.RESET_LOG;
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy;
const proxyOpt = PROXY ? { proxy: { server: PROXY, bypass: "localhost,127.0.0.1" } } : {};
const errors = [];
const log = (...a) => console.log("•", ...a);
let page;

function watch(p) {
  p.on("pageerror", (e) => errors.push(`pageerror ${p.url()}: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`console ${p.url()}: ${m.text()}`); });
  p.on("response", (r) => { if (r.status() >= 500) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  p.on("dialog", (d) => { errors.push(`alerta: ${d.message()}`); d.dismiss(); });
}
async function noOverflow(p, label) {
  const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (o > 1) errors.push(`rolagem horizontal (${o}px) em ${label}`);
}

(async () => {
  const b = await chromium.launch();
  const email = `teste${Date.now()}@exemplo.com`;
  const pass1 = "senhaSegura123";
  const pass2 = "novaSenha456";
  console.log("conta de teste:", email);

  // 1) Visitante: raiz leva à apresentação (claro e noturno pelo sistema)
  for (const scheme of ["light", "dark"]) {
    const c = await b.newContext({ ...proxyOpt, ...devices["iPhone 13"], locale: "pt-BR", colorScheme: scheme });
    const p = await c.newPage();
    watch(p);
    await p.goto(BASE + "/");
    if (!p.url().endsWith("/conheca")) throw new Error("raiz sem sessão não levou a /conheca: " + p.url());
    await p.getByRole("heading", { name: /Sua saúde/ }).waitFor();
    await noOverflow(p, `/conheca ${scheme}`);
    const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    if (scheme === "dark" && bg !== "rgb(18, 24, 21)") errors.push(`tema automático não seguiu o sistema escuro (fundo ${bg})`);
    await p.screenshot({ path: `${SHOTS}/f01-conheca-${scheme}.png`, fullPage: true });
    await c.close();
  }
  log("apresentação ok (claro e noturno automático)");

  // 2) Cadastro em Manaus: fuso detectado pelo aparelho
  const ctx = await b.newContext({ ...proxyOpt, ...devices["iPhone 13"], locale: "pt-BR", timezoneId: "America/Manaus" });
  page = await ctx.newPage();
  watch(page);
  await page.goto(BASE + "/criar-conta");
  await page.fill('input[name="name"]', "Maria Aparecida");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', pass1);
  await page.check('input[name="terms"]');
  await page.check('input[name="health"]');
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await page.waitForURL("**/boas-vindas");
  await page.getByText("Hipertensão").click();
  await page.getByRole("button", { name: "Começar" }).click();
  await page.waitForURL(BASE + "/");
  await page.goto(BASE + "/perfil");
  const tz = await page.locator('select[name="timezone"]').inputValue();
  if (tz !== "America/Manaus") throw new Error("fuso não detectado no cadastro: " + tz);
  log("fuso do aparelho salvo no cadastro:", tz);

  // 3) Bússola na tela inicial (conta vazia e com dados de exemplo)
  await page.goto(BASE + "/");
  await page.getByText("Bússola do Autocuidado").first().waitFor();
  await page.getByRole("button", { name: /dados de exemplo/ }).click();
  await page.getByText("Losartana").first().waitFor();
  await page.waitForLoadState("networkidle");
  await page.goto(BASE + "/");
  await page.getByText("Bússola do Autocuidado").first().waitFor();
  await page.locator("svg.compass-rose").first().waitFor();
  const pillars = await page.locator("svg.compass-rose text").allTextContents();
  log("bússola com pilares:", pillars.join(", "));
  if (pillars.length < 2) errors.push("bússola com poucos pilares");
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${SHOTS}/f02-inicio-claro.png`, fullPage: true });
  await noOverflow(page, "início");

  // 4) Modo noturno pelo menu "Mais" — persiste após recarregar
  await page.getByRole("button", { name: "Mais" }).click();
  await page.getByRole("button", { name: "Mudar para o modo noturno" }).click();
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== "dark") throw new Error("modo noturno não aplicado");
  await page.reload();
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== "dark") throw new Error("modo noturno não persistiu");
  const meta = await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content));
  if (!meta.every((c) => c.toLowerCase() === "#121815")) errors.push("cor da barra do navegador não acompanhou o tema: " + meta);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${SHOTS}/f03-inicio-noturno.png`, fullPage: true });
  for (const [url, name] of [["/saude/pressao", "pressao"], ["/acompanhamento", "acompanhamento"], ["/medicamentos", "medicamentos"], ["/registros", "registros"], ["/perfil", "perfil"], ["/relatorio", "relatorio"], ["/exames", "exames"], ["/agenda", "agenda"]]) {
    await page.goto(BASE + url);
    await page.waitForLoadState("networkidle");
    await noOverflow(page, url);
    await page.screenshot({ path: `${SHOTS}/f04-noturno-${name}.png`, fullPage: true });
  }
  // As linhas dos gráficos usam a paleta noturna
  await page.goto(BASE + "/saude/pressao");
  const strokes = await page.locator(".recharts-line-curve").evaluateAll((els) => els.map((e) => e.getAttribute("stroke")));
  if (!strokes.length || strokes.some((s) => !["#3FA877", "#C28A2A", "#A88BE0", "#E57A66"].includes(s))) errors.push("gráfico sem cores do modo noturno: " + strokes);
  log("modo noturno ok (persistência, barra do navegador, gráficos)");

  // 5) Minha semana + conquistas + cartão para compartilhar
  await page.goto(BASE + "/semana");
  await page.getByRole("heading", { name: "Minha semana" }).waitFor();
  await page.getByText("Conquistas").first().waitFor();
  const unlocked = await page.getByText("Conquistada", { exact: true }).count();
  log("conquistas desbloqueadas com dados de exemplo:", unlocked);
  await page.locator('img[alt="Prévia do cartão da sua semana"]').evaluate((img) => img.complete || new Promise((r) => (img.onload = r)));
  const natural = await page.locator('img[alt="Prévia do cartão da sua semana"]').evaluate((img) => img.naturalWidth);
  if (natural !== 1080) errors.push("cartão da semana não carregou: largura " + natural);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/f05-semana-noturno.png`, fullPage: true });
  await noOverflow(page, "/semana");
  const card = await page.request.get(BASE + "/api/semana/cartao");
  if (card.status() !== 200 || card.headers()["content-type"] !== "image/png") throw new Error("cartão: " + card.status());
  fs.writeFileSync(`${SHOTS}/f06-cartao.png`, await card.body());
  const anon = await b.newContext(proxyOpt);
  const anonRes = await anon.request.get(BASE + "/api/semana/cartao");
  if (anonRes.status() !== 401) errors.push("cartão acessível sem login: " + anonRes.status());
  await anon.close();
  log("semana + cartão ok");

  // 6) Volta ao claro pelo perfil; troca o fuso
  await page.goto(BASE + "/perfil");
  await page.getByRole("radio", { name: "Claro" }).click();
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== "light") throw new Error("tema claro não aplicado");
  await page.locator('select[name="timezone"]').selectOption("America/Sao_Paulo");
  await page.getByRole("button", { name: "Salvar dados" }).click();
  await page.getByText("Dados atualizados.").waitFor();
  await page.reload();
  if ((await page.locator('select[name="timezone"]').inputValue()) !== "America/Sao_Paulo") throw new Error("fuso não salvou");
  await page.goto(BASE + "/semana");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/f07-semana-claro.png`, fullPage: true });
  log("tema pelo perfil + troca de fuso ok");

  // 7) Relatório PDF pelo botão real (o navegador envia o cabeçalho Origin)
  await page.goto(BASE + "/relatorio");
  // O formulário abre em nova aba (target=_blank): o download pode vir da aba nova.
  const dlPromise = new Promise((resolve) => {
    page.once("download", resolve);
    ctx.once("page", (p) => p.once("download", resolve));
  });
  await page.getByRole("button", { name: "Baixar PDF" }).click();
  const dl = await Promise.race([dlPromise, new Promise((_, rej) => setTimeout(() => rej(new Error("download do PDF não ocorreu")), 60000))]);
  const pdfPath = `${SHOTS}/f08-relatorio.pdf`;
  await dl.saveAs(pdfPath);
  const head = fs.readFileSync(pdfPath).subarray(0, 5).toString();
  if (head !== "%PDF-") errors.push("botão Baixar PDF não gerou PDF: " + head);
  log("relatório pelo botão ok:", fs.statSync(pdfPath).size, "bytes");

  // 8) Recuperação de senha (só onde o log do servidor estiver acessível)
  if (RESET_LOG) {
    await ctx.clearCookies();
    await page.goto(BASE + "/entrar");
    await page.getByRole("link", { name: "Esqueci minha senha" }).click();
    await page.waitForURL("**/esqueci-senha");
    await page.getByRole("heading", { name: "Esqueceu a senha?" }).waitFor();
    await page.fill('input[name="email"]', email);
    await page.getByRole("button", { name: "Enviar link" }).click();
    await page.getByText(/Se existir uma conta com este e-mail/).waitFor();
    await page.waitForTimeout(500);
    const m = [...fs.readFileSync(RESET_LOG, "utf8").matchAll(/(https?:\/\/\S+\/redefinir-senha\?t=[\w-]+)/g)].pop();
    if (!m) throw new Error("link de redefinição não encontrado no log");
    await page.goto(m[1]);
    await page.fill('input[name="password"]', pass2);
    await page.fill('input[name="confirm"]', pass2);
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await page.waitForURL("**/entrar?senha=redefinida");
    await page.goto(m[1]);
    await page.fill('input[name="password"]', "outraSenha789");
    await page.fill('input[name="confirm"]', "outraSenha789");
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await page.getByText("Este link expirou ou já foi usado").waitFor();
    await page.goto(BASE + "/entrar");
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', pass2);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(BASE + "/");
    log("recuperação de senha ok (link de uso único)");
  } else log("recuperação de senha: pulada (sem acesso ao log do servidor)");

  // 9) Limpeza
  await page.goto(BASE + "/perfil");
  await page.fill('input[name="confirm"]', "EXCLUIR");
  await page.locator('form:has(input[name="confirm"]) input[name="password"]').fill(RESET_LOG ? pass2 : pass1);
  await page.getByRole("button", { name: "Excluir minha conta e meus dados" }).click();
  await page.waitForURL("**/entrar?conta=excluida");
  log("conta de teste removida");

  console.log("\nERROS:", errors.length ? errors : "nenhum");
  console.log("capturas em:", SHOTS);
  await b.close();
})().catch(async (e) => {
  console.error("FALHOU:", e.message);
  if (page) { await page.screenshot({ path: `${SHOTS}/falha.png`, fullPage: true }).catch(() => {}); console.log("tela na falha:", page.url()); }
  console.log("ERROS:", errors);
  process.exit(1);
});
