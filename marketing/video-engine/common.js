// Motor de animação determinístico: window.R(t) desenha o quadro do instante t (s).
const W = 1080, H = 1920;
const stage = document.getElementById('stage');
const C = { paper: '#faf8f3', sand: '#f2ede3', ink: '#1f2a24', ink2: '#4d564f', sage: '#8aa67e', sage2: '#c8d8c0', sage1: '#e2ebdd',
  forest: '#2f5640', forest8: '#234231', forest9: '#1a3125', clay: '#b4472f', amber: '#e6b66a', cream: '#faf8f3' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const P = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  out5: t => 1 - Math.pow(1 - t, 5),
  in: t => t * t * t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  el: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
};
const SFX = [];
const sfx = (t, k) => SFX.push([+t.toFixed(3), k]);
window.SFX = SFX;

function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  (parent || stage).appendChild(e);
  return e;
}
function css(e, o) { Object.assign(e.style, o); return e; }
function tf(e, x = 0, y = 0, s = 1, r = 0, extra = '') { e.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg) ${extra}`; }
function op(e, o) { e.style.opacity = o; e.style.visibility = o <= 0.001 ? 'hidden' : 'visible'; }

const scenes = [];
function scene(a, b, build) {
  const root = el('div', 'scene');
  const upd = build(root, a, b);
  scenes.push({ a, b, root, upd });
}
// Dobra de tempo da narração: window.WARP = [[t_original, t_final], ...]
function warp(x, fwd) {
  const K = window.WARP; if (!K) return x;
  const a = fwd ? 0 : 1, b = fwd ? 1 : 0;
  for (let i = 0; i < K.length - 1; i++) {
    if (x <= K[i + 1][a]) { const span = K[i + 1][a] - K[i][a]; return span <= 0 ? K[i + 1][b] : lerp(K[i][b], K[i + 1][b], (x - K[i][a]) / span); }
  }
  return K[K.length - 1][b] + (x - K[K.length - 1][a]);
}
window.OUT = () => ({
  dur: window.WARP ? window.WARP[window.WARP.length - 1][1] : window.DURATION,
  sfx: SFX.map(([t, k]) => [+warp(t, true).toFixed(3), k]),
  music: Object.assign({}, window.MUSIC, window.MUSIC && { drop: warp(window.MUSIC.drop, true) }),
});
window.R = (tau) => {
  const t = Math.min(warp(tau, false), (window.DURATION || 1e9) - 1e-4);
  for (const s of scenes) {
    const on = t >= s.a && t < s.b;
    s.root.style.display = on ? 'block' : 'none';
    if (on) s.upd(t - s.a, s.b - s.a, t);
  }
};

// ---------- Texto com revelação palavra a palavra ----------
// "*palavra*" = destaque em itálico; "\n" = quebra de linha
function words(parent, text, cls, style) {
  const box = el('div', cls, parent);
  if (style) css(box, style);
  const ws = [];
  let accOn = false;
  text.split('\n').forEach((line, li) => {
    if (li) el('br', null, box);
    line.split(' ').forEach((w, i) => {
      if (!w) return;
      const starts = w.startsWith('*');
      if (starts) accOn = true;
      const acc = accOn;
      if (w.replace(/[.,!?…]+$/, '').endsWith('*')) accOn = false;
      const clean = w.replace(/\*/g, '');
      const o = el('span', 'w', box);
      const inner = el('span', 'wi' + (acc ? ' acc' : ''), o, clean);
      ws.push(inner);
      box.appendChild(document.createTextNode(' '));
    });
  });
  box.ws = ws;
  return box;
}
// entra em `a`, sai em `b` (opcional)
function reveal(box, t, a, b = 1e9, stg = 0.055, dur = 0.5) {
  box.ws.forEach((w, i) => {
    const pin = E.out5(P(t, a + i * stg, a + i * stg + dur));
    const pout = E.in(P(t, b + i * stg * .5, b + i * stg * .5 + .32));
    const y = (1 - pin) * 110 - pout * 110;
    w.style.transform = `translateY(${y}%) rotate(${(1 - pin) * 6}deg)`;
  });
}

// ---------- Logo ----------
function logoSVG(size, needleId) {
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}"><rect width="40" height="40" rx="12" fill="#2F5640"/><circle cx="20" cy="20" r="11" fill="none" stroke="#C8D8C0" stroke-width="1.6" opacity=".7"/><g id="${needleId || ''}" style="transform-origin:20px 20px"><path d="M20 8.5 23.2 20 20 31.5 16.8 20Z" fill="#FAF8F3"/><path d="M20 8.5 23.2 20h-6.4Z" fill="#8AA67E"/></g><circle cx="20" cy="20" r="1.8" fill="#2F5640"/></svg>`;
}

// ---------- Celular ----------
const STATUS_ICONS = (col) => `<span style="display:flex;gap:7px;align-items:center">
<svg width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3.2" height="4" rx="1" fill="${col}"/><rect x="5" y="5.5" width="3.2" height="6.5" rx="1" fill="${col}"/><rect x="10" y="3" width="3.2" height="9" rx="1" fill="${col}"/><rect x="15" y="0" width="3.2" height="12" rx="1" fill="${col}"/></svg>
<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.2c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.4 10.4 0 0 0 8.5.5 10.4 10.4 0 0 0 1.1 3.5l1.2 1.2A8.7 8.7 0 0 1 8.5 2.2Zm0 3.4c1.5 0 2.8.6 3.8 1.5l1.2-1.2a7 7 0 0 0-10 0l1.2 1.2c1-1 2.3-1.5 3.8-1.5Zm0 3.4c-.6 0-1.1.2-1.5.6L8.5 11.1 10 9.6c-.4-.4-.9-.6-1.5-.6Z" fill="${col}"/></svg>
<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="${col}" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.2" fill="${col}"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="${col}" opacity=".45"/></svg></span>`;

function phone(parent, n = 4) {
  const p = el('div', 'phone', parent);
  const scr = el('div', 'screen', p);
  el('div', 'island', scr);
  const sb = el('div', 'sbar', scr);
  const view = el('div', 'view', scr);
  const imgs = [], navs = [], pluses = [];
  for (let i = 0; i < n; i++) {
    const g = el('div', 'abs', view); css(g, { inset: 0 });
    const im = el('img', 'ly', g);
    const nv = el('img', 'navo', g);
    const pl = el('div', 'plus', g, `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`);
    imgs.push({ g, im, nv, pl });
  }
  const hb = el('div', 'homebar', scr); const hbi = el('i', null, hb);
  const taps = [el('div', 'tap', view), el('div', 'tap', view)];
  let lastTop = null;
  const api = {
    el: p, screen: scr, view,
    // layers: [{src:'pressao-full', y, o, x, nav:'pressao'}]
    set(layers) {
      imgs.forEach((L, i) => {
        const d = layers[i];
        if (!d) { L.g.style.display = 'none'; return; }
        L.g.style.display = 'block';
        const src = `shots/${d.src}.png`;
        if (L.im.dataset.s !== src) { L.im.src = src; L.im.dataset.s = src; }
        L.im.style.transform = `translate(0px,${-(d.y || 0)}px)`;
        L.g.style.transform = `translate(${d.x || 0}px,${d.dy || 0}px) scale(${d.s || 1})`;
        op(L.g, d.o == null ? 1 : d.o);
        if (d.nav) {
          const ns = `nav/${d.nav}.png`;
          if (L.nv.dataset.s !== ns) { L.nv.src = ns; L.nv.dataset.s = ns; }
          L.nv.style.display = 'block'; L.pl.style.display = 'grid';
          L.pl.style.background = (M[d.nav + '-top'] || {}).plus || C.forest;
        } else { L.nv.style.display = 'none'; L.pl.style.display = 'none'; }
      });
      // barra de status acompanha a camada mais visível
      let best = layers[0]; for (const d of layers) if ((d.o == null ? 1 : d.o) >= (best.o == null ? 1 : best.o)) best = d;
      if (best) {
        const m = M[best.src] || {}; const bg = best.bar || m.c || C.paper;
        const dark = parseInt(bg.slice(1, 3), 16) < 90;
        const col = dark ? '#e8ede9' : '#1f2a24';
        const key = bg + col;
        if (lastTop !== key) { sb.innerHTML = `<span>9:41</span>${STATUS_ICONS(col)}`; sb.style.background = bg; sb.style.color = col; scr.style.background = bg; hbi.style.background = col; lastTop = key; }
      }
    },
    // toque: posição em px CSS do app (390x664), progresso 0..1
    tap(i, x, y, t) {
      const e = taps[i]; if (t <= 0 || t >= 1) { e.style.display = 'none'; return; }
      e.style.display = 'block'; e.style.left = x + 'px'; e.style.top = y + 'px';
      const press = t < .35 ? E.out(t / .35) : 1;
      const rel = P(t, .35, 1);
      e.style.background = `rgba(31,42,36,${.28 * (1 - rel)})`;
      e.style.boxShadow = `0 0 0 ${rel * 34}px rgba(138,166,126,${.45 * (1 - rel)})`;
      e.style.transform = `scale(${.6 + press * .5 - rel * .1})`;
    },
  };
  return api;
}
function place(ph, cx, cy, s = 1.7, rx = 0, ry = 0, rz = 0, o = 1) {
  css(ph.el, { left: cx - 209 + 'px', top: cy - 387 + 'px', transform: `perspective(2400px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})` });
  op(ph.el, o);
}

// ---------- Fundo com manchas suaves ----------
function blobs(parent, cols, dark) {
  const bg = el('div', 'abs', parent); css(bg, { inset: 0 });
  const bs = cols.map((c, i) => css(el('div', 'abs', bg), { width: '900px', height: '900px', borderRadius: '50%', background: `radial-gradient(circle, ${c} 0%, transparent 65%)`, filter: 'blur(10px)' }));
  return (t) => bs.forEach((b, i) => {
    const a = t * .35 + i * 2.1;
    tf(b, 540 - 450 + Math.cos(a) * 320 + (i - 1) * 140, 960 - 450 + Math.sin(a * 1.3) * 520 + (i - 1) * 300, 1 + .15 * Math.sin(a * .7));
  });
}

// ---------- Legenda grande no topo ----------
function header(parent, text, top = 150, size = 92, color = C.forest8, align = 'center') {
  return words(parent, text, 'abs disp', { left: '70px', right: '70px', top: top + 'px', fontSize: size + 'px', color, textAlign: align, fontWeight: 500 });
}
// selo numerado / etiqueta
function tag(parent, html, style) {
  return css(el('div', 'abs pill', parent, html), Object.assign({ background: C.forest, color: C.cream, padding: '16px 30px', fontSize: '32px' }, style || {}));
}
function popIn(e, t, a, dur = .45, base = 'translate(-50%,-50%)') {
  const p = P(t, a, a + dur);
  e.style.transform = `${base} scale(${p <= 0 ? 0 : E.back(p)})`;
  op(e, p > 0 ? 1 : 0);
}

// Cartão final (CTA) reutilizável
function ctaScene(a, b, opts = {}) {
  scene(a, b, (root) => {
    css(root, { background: C.forest9 });
    const bl = blobs(root, ['rgba(111,141,99,.55)', 'rgba(63,107,76,.6)', 'rgba(138,166,126,.35)']);
    const lg = css(el('div', 'abs', root, logoSVG(220, 'ndl-cta')), { left: '430px', top: '330px', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.35))' });
    const brand = css(el('div', 'abs disp', root, 'Meu Compasso'), { left: 0, right: 0, top: '600px', textAlign: 'center', fontSize: '96px', color: C.cream, fontWeight: 500 });
    const t1 = words(root, opts.title || 'Comece *grátis*\nhoje mesmo.', 'abs disp', { left: '60px', right: '60px', top: '790px', textAlign: 'center', fontSize: '118px', color: C.cream, fontWeight: 500 });
    t1.classList.add('dark');
    const url = css(el('div', 'abs pill', root, `<span style="font-size:40px">🔗</span> meu-compasso.onrender.com`), { left: '50%', top: '1210px', background: C.cream, color: C.forest8, padding: '30px 46px', fontSize: '44px', boxShadow: '0 30px 60px -20px rgba(0,0,0,.5)' });
    const sub = css(el('div', 'abs', root, opts.sub || 'Grátis · Privado · Em português · Para todas as idades'), { left: 0, right: 0, top: '1340px', textAlign: 'center', fontSize: '34px', color: C.sage2, fontWeight: 600 });
    const cm = opts.comment ? css(el('div', 'abs pill', root, opts.comment), { left: '50%', top: '1500px', background: 'rgba(250,248,243,.12)', color: C.cream, padding: '22px 36px', fontSize: '36px', border: '2px solid rgba(250,248,243,.25)' }) : null;
    const disc = css(el('div', 'abs', root, 'Ferramenta de registro e acompanhamento. Não substitui avaliação médica.'), { left: '80px', right: '80px', bottom: '90px', textAlign: 'center', fontSize: '26px', color: 'rgba(200,216,192,.7)' });
    return (t, d) => {
      bl(t + a);
      const pl = P(t, 0, .7);
      tf(lg, 0, (1 - E.out(pl)) * 60, E.back(pl) || 0.001, (1 - E.out(pl)) * -20); op(lg, pl > 0 ? 1 : 0);
      const n = document.getElementById('ndl-cta');
      if (n) n.style.transform = `rotate(${(1 - E.el(P(t, .1, 1.6))) * 540}deg)`;
      op(brand, E.out(P(t, .35, .8))); tf(brand, 0, (1 - E.out(P(t, .35, .8))) * 30);
      reveal(t1, t, .55);
      popIn(url, t, 1.15, .5, 'translate(-50%,0)');
      const pulse = 1 + .03 * Math.max(0, Math.sin((t - 1.7) * 6)) * (t > 1.7 ? 1 : 0);
      if (t > 1.65) url.style.transform = `translate(-50%,0) scale(${pulse})`;
      op(sub, E.out(P(t, 1.45, 1.9)));
      if (cm) popIn(cm, t, 1.9, .5, 'translate(-50%,0)');
      op(disc, E.out(P(t, 1.6, 2.2)));
    };
  });
  sfx(a, 'whoosh'); sfx(a + .1, 'chime'); sfx(a + 1.15, 'pop');
  if (opts.comment) sfx(a + 1.9, 'pop');
}
