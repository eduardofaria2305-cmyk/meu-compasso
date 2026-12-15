const { chromium, devices } = require("playwright");
const fs = require("fs");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const os = require("os");
const SHOTS = process.env.SHOTS_DIR || fs.mkdtempSync(require("path").join(os.tmpdir(), "mc-shots-"));
const errors = [];
let page; // exposto para a captura de tela em caso de falha
// Em redes com proxy (HTTPS_PROXY), as requisições diretas do teste também passam por ele.
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy;
const proxyOpt = PROXY ? { proxy: { server: PROXY, bypass: "localhost,127.0.0.1" } } : {};
const log = (...a) => console.log("•", ...a);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...proxyOpt, ...devices["iPhone 13"], locale: "pt-BR", timezoneId: "America/Sao_Paulo" });
  page = await ctx.newPage();
  page.on("dialog", (d) => { if (d.type() === "alert") { errors.push(`alerta em ${page.url()}: ${d.message()}`); d.dismiss(); } });
  page.on("response", (r) => { if (r.request().method() === "POST" && r.status() >= 400) errors.push(`POST ${r.status()} ${r.url()}`); });
  page.on("requestfailed", (r) => errors.push(`falhou ${r.method()} ${r.url()}: ${r.failure()?.errorText}`));
  page.on("pageerror", (e) => errors.push(`pageerror ${page.url()}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console ${page.url()}: ${m.text()}`); });
  const email = `teste${Date.now()}@exemplo.com`;
  console.log("conta de teste:", email);

  // Cadastro: validação + sucesso
  await page.goto(BASE + "/criar-conta");
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await page.getByText("Confira os campos destacados.").waitFor();
  log("validação de cadastro ok");
  await page.fill('input[name="name"]', "Maria Aparecida");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "senhaSegura123");
  await page.check('input[name="terms"]');
  await page.check('input[name="health"]');
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await page.waitForURL("**/boas-vindas");
  await page.screenshot({ path: `${SHOTS}/01-boas-vindas.png` });
  await page.getByText("Hipertensão").click();
  await page.getByText("Diabetes", { exact: true }).click();
  await page.getByRole("button", { name: "Começar" }).click();
  await page.waitForURL(BASE + "/");
  await page.screenshot({ path: `${SHOTS}/02-inicio-vazio.png`, fullPage: true });
  log("cadastro + boas-vindas ok");

  // Fluxo da pessoa de 65 anos: registrar pressão
  const t0 = Date.now();
  await page.getByRole("link", { name: "Registrar pressão" }).first().click();
  await page.fill('input[name="systolic"]', "132");
  await page.fill('input[name="diastolic"]', "84");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Pressão registrada!").waitFor();
  await page.screenshot({ path: `${SHOTS}/03-pressao-salva.png` });
  await page.getByRole("link", { name: "Ver minha evolução" }).click();
  await page.waitForURL("**/saude/pressao");
  log(`fluxo registrar pressão → evolução: ${Date.now() - t0} ms`);
  await page.getByText("132/84").first().waitFor();

  // Valor preocupante → orientação de segurança
  await page.goto(BASE + "/saude/pressao/novo");
  await page.fill('input[name="systolic"]', "190");
  await page.fill('input[name="diastolic"]', "122");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Este valor merece atenção").waitFor();
  await page.screenshot({ path: `${SHOTS}/04-alerta-seguranca.png`, fullPage: true });
  log("orientação de segurança ok");

  // Editar e excluir
  await page.goto(BASE + "/saude/pressao");
  await page.getByText("190/122").first().click();
  await page.fill('input[name="systolic"]', "150");
  await page.fill('input[name="diastolic"]', "92");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.waitForURL("**/saude/pressao");
  await page.getByText("150/92").first().waitFor();
  await page.getByText("150/92").first().click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Excluir" }).click();
  await page.waitForURL("**/saude/pressao");
  if (await page.getByText("150/92").count()) throw new Error("exclusão falhou");
  log("editar/excluir ok");

  // Glicemia
  await page.goto(BASE + "/saude/glicemia/novo");
  await page.fill('input[name="value"]', "108");
  await page.getByText("Em jejum").click();
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Glicemia registrada!").waitFor();
  log("glicemia ok");

  // Peso com IMC
  await page.goto(BASE + "/saude/peso/novo");
  await page.fill('input[name="weightKg"]', "72,4");
  await page.fill('input[name="heightCm"]', "162");
  await page.getByText("IMC calculado").waitFor();
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Medidas registradas!").waitFor();
  log("peso ok");

  // Exame com anexo PDF
  await page.goto(BASE + "/exames/novo");
  await page.fill('input[name="examName"]', "Hemoglobina glicada (HbA1c)");
  await page.fill('input[name="value"]', "7,1");
  await page.fill('input[name="unit"]', "%");
  await page.fill('input[name="refMin"]', "4");
  await page.fill('input[name="refMax"]', "5,6");
  const pdf = SHOTS + "/laudo.pdf";
  fs.writeFileSync(pdf, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
  await page.setInputFiles('input[name="file"]', pdf);
  await page.getByRole("button", { name: "Salvar resultado" }).click();
  await page.waitForURL("**/exames/Hemoglobina*");
  await page.getByText("Laudo anexado").waitFor();
  log("exame + anexo ok");
  // arquivo falso (tipo errado) é recusado
  await page.goto(BASE + "/exames/arquivos");
  const fake = SHOTS + "/falso.png";
  fs.writeFileSync(fake, "não é imagem");
  await page.setInputFiles('input[name="file"]', fake);
  await page.getByRole("button", { name: "Guardar arquivo" }).click();
  await page.getByText(/corrompido|não corresponde/).first().waitFor();
  log("validação de arquivo ok");

  // Medicamento + marcar dose
  await page.goto(BASE + "/medicamentos/novo");
  await page.fill('input[name="name"]', "Losartana");
  await page.fill('input[name="dosage"]', "50 mg");
  await page.locator('input[name="times"]').first().fill("00:00");
  await page.getByRole("button", { name: "+ Horário" }).click();
  await page.getByRole("button", { name: "Cadastrar medicamento" }).click();
  await page.waitForURL("**/medicamentos");
  await page.waitForLoadState("networkidle"); // garante que a página já está interativa
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await page.getByRole("button", { name: "Tomei" }).first().click();
  const marked = page.locator("main").getByText("tomado ✓").filter({ visible: true }).first();
  if (!(await marked.waitFor({ timeout: 10000 }).then(() => true, () => false))) log("AVISO: confirmação visual da dose demorou mais de 10 s");
  await saved; // aguarda o servidor terminar de gravar antes de recarregar
  await page.reload();
  await marked.waitFor();
  log("medicamento + dose ok (persistiu após recarregar)");

  // Consulta
  await page.goto(BASE + "/agenda/novo");
  await page.fill('input[name="title"]', "Cardiologista");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForURL("**/agenda");
  await page.getByText("Cardiologista").first().waitFor();
  log("agenda ok");

  // Meta
  await page.goto(BASE + "/acompanhamento#metas");
  await page.fill('input[name="targetMax"]', "130");
  await page.getByRole("button", { name: "Salvar meta" }).click();
  await page.getByText("Meta salva.").waitFor();
  log("meta ok");

  // Lembrete de rotina
  await page.goto(BASE + "/rotina");
  await page.getByRole("button", { name: "Criar lembrete" }).click();
  await page.getByText("Lembrete criado.").waitFor();
  log("lembrete ok");

  // Dados de exemplo
  await page.goto(BASE + "/perfil");
  await page.getByRole("button", { name: /Carregar exemplos/ }).click();
  await page.getByRole("button", { name: /Remover exemplos/ }).waitFor({ timeout: 20000 });
  log("dados de exemplo carregados");

  // Percorrer todas as telas
  const routes = ["/", "/saude", "/saude/pressao", "/saude/pressao?ver=separado&p=90d", "/saude/glicemia?p=90d", "/saude/glicemia?m=jejum", "/saude/peso", "/registros", "/registros?tipo=glicemia&de=2026-10-01&ate=2026-12-15", "/exames", "/exames/arquivos", "/medicamentos", "/medicamentos/historico", "/acompanhamento", "/acompanhamento?p=1a", "/agenda", "/relatorio", "/perfil", "/rotina", "/ajuda-urgente", "/privacidade"];
  for (const r of routes) {
    const res = await page.goto(BASE + r);
    if (res.status() >= 400) errors.push(`HTTP ${res.status()} em ${r}`);
    await page.waitForTimeout(300);
  }
  await page.goto(BASE + "/");
  await page.screenshot({ path: `${SHOTS}/05-inicio-mobile.png`, fullPage: true });
  await page.goto(BASE + "/saude/pressao?p=90d");
  await page.screenshot({ path: `${SHOTS}/06-pressao-mobile.png`, fullPage: true });
  await page.goto(BASE + "/saude/glicemia?p=90d");
  await page.screenshot({ path: `${SHOTS}/07-glicemia-mobile.png`, fullPage: true });
  await page.goto(BASE + "/medicamentos");
  await page.screenshot({ path: `${SHOTS}/08-medicamentos-mobile.png`, fullPage: true });
  const sp = await ctx.newPage();
  await sp.goto(BASE + "/");
  await sp.getByRole("button", { name: "Registrar" }).click();
  await sp.getByText("O que você quer registrar?").waitFor();
  await sp.screenshot({ path: `${SHOTS}/09-sheet-registrar.png` });
  await sp.close();
  log("todas as telas carregaram");

  // Relatório PDF
  const resp = await page.request.post(BASE + "/api/relatorio", { form: { de: "2026-09-01", ate: "2026-12-15", s: "pressao", notas: "Tontura pela manhã." }, multipart: undefined });
  log("relatório (1 seção):", resp.status(), resp.headers()["content-type"]);
  const full = await page.request.fetch(BASE + "/api/relatorio", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, data: "de=2026-09-01&ate=2026-12-15&s=medicamentos&s=pressao&s=glicemia&s=peso&s=exames&s=consultas&notas=Tontura%20pela%20manh%C3%A3." });
  fs.writeFileSync(SHOTS + "/relatorio.pdf", await full.body());
  log("relatório completo:", full.status(), (await full.body()).length, "bytes");

  // Exportação
  const exp = await page.request.get(BASE + "/api/exportar");
  const json = JSON.parse(await exp.text());
  log("exportação:", exp.status(), "pressões:", json.dados.pressures.length, "senha exposta?", "passwordHash" in json.dados);

  // Isolamento entre usuários
  const ctx2 = await b.newContext({ ...proxyOpt });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + "/criar-conta");
  await p2.fill('input[name="name"]', "Outro");
  await p2.fill('input[name="email"]', "outro" + email);
  await p2.fill('input[name="password"]', "outraSenha123");
  await p2.check('input[name="terms"]'); await p2.check('input[name="health"]');
  await p2.getByRole("button", { name: "Criar minha conta" }).click();
  await p2.waitForURL("**/boas-vindas");
  await page.goto(BASE + "/saude/pressao");
  const href = await page.locator('a[href^="/saude/pressao/c"]').first().getAttribute("href");
  const r2 = await p2.goto(BASE + href);
  log("outro usuário acessando registro alheio →", r2.status());
  const fileHref = await (async () => { await page.goto(BASE + "/exames/arquivos"); return page.locator('a[href^="/api/arquivos/"]').first().getAttribute("href"); })();
  const r3 = await p2.request.get(BASE + fileHref);
  log("outro usuário baixando arquivo alheio →", r3.status());
  const r4 = await page.request.get(BASE + fileHref);
  log("dono baixando o arquivo →", r4.status(), r4.headers()["content-type"]);

  // Desktop
  const dctx = await b.newContext({ ...proxyOpt, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "pt-BR", timezoneId: "America/Sao_Paulo", storageState: await ctx.storageState() });
  const dp = await dctx.newPage();
  dp.on("pageerror", (e) => errors.push(`pageerror desktop: ${e.message}`));
  await dp.goto(BASE + "/"); await dp.screenshot({ path: `${SHOTS}/10-inicio-desktop.png`, fullPage: true });
  await dp.goto(BASE + "/acompanhamento"); await dp.screenshot({ path: `${SHOTS}/11-acompanhamento-desktop.png`, fullPage: true });
  await dp.goto(BASE + "/exames/" + encodeURIComponent("Hemoglobina glicada (HbA1c)")); await dp.screenshot({ path: `${SHOTS}/12-exame-desktop.png`, fullPage: true });

  // Excluir conta
  await page.goto(BASE + "/perfil");
  await page.fill('input[name="confirm"]', "EXCLUIR");
  await page.locator('form:has(input[name="confirm"]) input[name="password"]').fill("senhaSegura123");
  await page.getByRole("button", { name: "Excluir minha conta e meus dados" }).click();
  await page.waitForURL("**/entrar?conta=excluida");
  log("exclusão de conta ok");

  // Remove também a segunda conta de teste
  await p2.goto(BASE + "/perfil");
  await p2.fill('input[name="confirm"]', "EXCLUIR");
  await p2.locator('form:has(input[name="confirm"]) input[name="password"]').fill("outraSenha123");
  await p2.getByRole("button", { name: "Excluir minha conta e meus dados" }).click();
  await p2.waitForURL("**/entrar?conta=excluida");
  log("contas de teste removidas");

  console.log("\nERROS:", errors.length ? errors : "nenhum");
  await b.close();
})().catch(async (e) => { console.error("FALHOU:", e.message);
  if (page) { await page.screenshot({ path: `${SHOTS}/falha.png`, fullPage: true }).catch(() => {}); console.log("tela na falha:", `${SHOTS}/falha.png`, page.url()); } console.log("ERROS:", errors); process.exit(1); });
