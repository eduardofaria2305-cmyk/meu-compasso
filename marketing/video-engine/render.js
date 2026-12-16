// uso: node render.js v1 preview 1,3,5   |  node render.js v1 video out.mp4 [fps]
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs"); const path = require("path");
const [v, mode, arg, fpsArg] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on("pageerror", e => console.error("ERR", e.message));
  await p.goto("file://" + path.join(__dirname, "stage.html") + "?v=" + v);
  await p.evaluate(() => document.fonts.ready);
  // pré-carrega todas as imagens
  await p.evaluate(async () => {
    const srcs = new Set(); document.querySelectorAll("img").forEach(i => i.src && srcs.add(i.src));
    for (let t = 0; t < window.DURATION; t += 0.1) { R(t); document.querySelectorAll("img").forEach(i => i.src && srcs.add(i.src)); }
    await Promise.all([...srcs].map(s => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = s; })));
  });
  const dur = await p.evaluate(() => window.DURATION);
  fs.writeFileSync(path.join(__dirname, `${v}.sfx.json`), JSON.stringify(await p.evaluate(() => ({ sfx: window.SFX, dur: window.DURATION, music: window.MUSIC }))));
  const draw = async (t) => { await p.evaluate((t) => R(t), t); await p.evaluate(() => Promise.all([...document.images].filter(i => i.style.display !== 'none' && !i.complete).map(i => i.decode().catch(() => {})))); };
  if (mode === "preview") {
    for (const t of arg.split(",").map(Number)) { await draw(t); await p.screenshot({ path: path.join(__dirname, `prev/${v}-${t}.png`) }); }
  } else {
    const fps = +(fpsArg || 30), n = Math.round(dur * fps);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", arg], { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < n; i++) {
      await draw(i / fps);
      const buf = await p.screenshot({ type: "jpeg", quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
      if (i % 90 === 0) console.log(`${v}: ${i}/${n}`);
    }
    ff.stdin.end(); await new Promise(r => ff.on("close", r));
  }
  await b.close();
})();
