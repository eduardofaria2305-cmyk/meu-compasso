const { chromium, devices } = require("playwright");
const fs = require("fs");
const BASE = "http://localhost:3000";
const OUT = process.argv[2] || require("path").join(__dirname, "shots");
const HIDE = `span[title="Dado de exemplo"]{display:none!important} nextjs-portal{display:none!important} *{caret-color:transparent!important}`;
const NONAV = `nav[aria-label="Principal"]{display:none!important}`;
(async () => {
  const b = await chromium.launch({ args: ["--lang=pt-BR"] });
  const ctx = await b.newContext({ ...devices["iPhone 13"], locale: "pt-BR", timezoneId: "America/Sao_Paulo", colorScheme: "light" });
  await ctx.addInitScript(() => { try { localStorage.setItem("mc-install-dismissed", "1"); } catch {} });
  const page = await ctx.newPage();
  const settle = async () => { await page.waitForLoadState("networkidle"); await page.addStyleTag({ content: HIDE }); await page.waitForTimeout(1200); };
  const top = async (n) => { await settle(); await page.screenshot({ path: `${OUT}/${n}-top.png` }); console.log("top", n); };
  const full = async (n) => {
    await settle();
    const h = await page.addStyleTag({ content: NONAV });
    await page.screenshot({ path: `${OUT}/${n}-full.png`, fullPage: true });
    await h.evaluate(e => e.remove()); console.log("full", n);
  };
  await page.goto(BASE + "/conheca"); await top("conheca"); await full("conheca");
  await page.goto(BASE + "/criar-conta"); await top("criar-conta");
  await page.fill('input[name="name"]', "Maria Aparecida");
  await page.fill('input[name="email"]', `demo${Date.now()}@exemplo.com`);
  await page.fill('input[name="password"]', "senhaSegura123");
  await page.check('input[name="terms"]'); await page.check('input[name="health"]');
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await page.waitForURL("**/boas-vindas");
  await page.getByText("Hipertensão").click();
  await page.getByText("Diabetes").first().click().catch(()=>{});
  await top("boas-vindas");
  await page.getByRole("button", { name: "Começar" }).click();
  await page.waitForURL(BASE + "/");
  await page.getByRole("button", { name: /dados de exemplo/ }).click();
  await page.getByText("Losartana").first().waitFor();
  const screens = [["inicio","/"],["pressao","/saude/pressao"],["glicemia","/saude/glicemia"],["peso","/saude/peso"],
    ["exames","/exames"],["medicamentos","/medicamentos"],["acompanhamento","/acompanhamento"],
    ["agenda","/agenda"],["rotina","/rotina"],["relatorio","/relatorio"],["semana","/semana"],["arquivos","/exames/arquivos"],["registros","/registros"]];
  for (const [n, u] of screens) { await page.goto(BASE + u);
    if (n === "relatorio") { await page.waitForLoadState("networkidle"); await page.evaluate(() => document.querySelectorAll('input[type="date"]').forEach(i => { const [y,m,d] = i.value.split("-"); i.type = "text"; i.value = `${d}/${m}/${y}`; })); }
    await top(n); await full(n); }
  // fluxo registrar pressão
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: /Registrar/ }).first().click(); await page.waitForTimeout(700);
  await top("sheet");
  await page.goto(BASE + "/saude/pressao/novo"); await top("pnovo-0");
  await page.fill('input[name="systolic"]', "12"); await top("pnovo-1");
  await page.fill('input[name="systolic"]', "122"); await top("pnovo-2");
  await page.fill('input[name="diastolic"]', "78"); await top("pnovo-3");
  await page.fill('input[name="heartRate"]', "70"); await top("pnovo-4");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.getByText("Pressão registrada!").waitFor(); await top("pnovo-salvo");
  // dose
  await page.goto(BASE + "/medicamentos"); await top("med-antes");
  await page.getByRole("button", { name: "Tomei" }).first().click(); await page.waitForTimeout(1500); await top("med-depois");
  fs.writeFileSync(`${OUT}/cartao.png`, await (await page.request.get(BASE + "/api/semana/cartao")).body());
  // dark
  await page.goto(BASE + "/");
  await page.getByRole("button", { name: "Mais" }).click();
  await page.getByRole("button", { name: "Mudar para o modo noturno" }).click();
  await page.waitForTimeout(800);
  for (const [n, u] of [["inicio-dark","/"],["pressao-dark","/saude/pressao"],["semana-dark","/semana"],["medicamentos-dark","/medicamentos"],["acompanhamento-dark","/acompanhamento"]]) {
    await page.goto(BASE + u); await top(n); await full(n);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
