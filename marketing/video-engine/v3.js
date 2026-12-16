// VÍDEO 3 — "5 coisas que o Meu Compasso faz por você" (≈25 s), formato lista
window.DURATION = 25;
window.MUSIC = { drop: 2.8, bpm: 120 };

scene(0, 2.8, (root) => {
  css(root, { background: C.forest9 });
  const bl = blobs(root, ['rgba(63,107,76,.6)', 'rgba(111,141,99,.35)', 'rgba(35,66,49,.6)']);
  const n5 = css(el('div', 'abs disp', root, '5'), { left: 0, right: 0, top: '300px', textAlign: 'center', fontSize: '460px', color: C.sage, fontWeight: 600, lineHeight: 1 });
  const t1 = words(root, 'coisas que o\n*Meu Compasso*\nfaz por você', 'abs disp dark', { left: 0, right: 0, top: '820px', textAlign: 'center', fontSize: '118px', color: C.cream, fontWeight: 500 });
  const s = css(el('div', 'abs pill', root, '(a última os médicos adoram 👀)'), { left: '50%', top: '1330px', background: 'rgba(250,248,243,.12)', color: C.cream, padding: '20px 34px', fontSize: '38px' });
  return (t) => {
    bl(t);
    const p = P(t, 0, .5); tf(n5, 0, (1 - E.out(p)) * 80, p ? E.back(p) : 0, (1 - E.out(p)) * -15);
    reveal(t1, t, .25, 2.45, .06);
    popIn(s, t, 1.2, .45, 'translate(-50%,0)');
    op(s, P(t, 1.2, 1.3) * (1 - P(t, 2.45, 2.7)));
  };
});
sfx(0, 'boom'); sfx(1.2, 'pop');

const ITEMS = [
  { n: 1, title: 'Registra pressão,\nglicemia e *peso*' },
  { n: 2, title: 'Lembra dos seus\n*remédios*' },
  { n: 3, title: 'Organiza exames,\nconsultas e *vacinas*' },
  { n: 4, title: 'Mede seus *hábitos*\nde autocuidado' },
  { n: 5, title: 'Gera um *relatório*\npara o médico' },
];
const ST = 2.8, LEN = 4.0;
ITEMS.forEach((it, idx) => {
  const a = ST + idx * LEN;
  scene(a, a + LEN, (root) => {
    css(root, { background: idx % 2 ? C.sand : C.paper });
    const bl = blobs(root, idx % 2 ? ['rgba(200,216,192,.9)', 'rgba(250,248,243,1)', 'rgba(226,235,221,.8)'] : ['rgba(226,235,221,.9)', 'rgba(242,237,227,1)', 'rgba(200,216,192,.7)']);
    const prog = css(el('div', 'abs', root), { left: '70px', right: '70px', top: '70px', display: 'flex', gap: '12px' });
    const bars = ITEMS.map(() => { const b = css(el('div', null, prog), { flex: 1, height: '10px', borderRadius: '5px', background: 'rgba(47,86,64,.15)', overflow: 'hidden' }); return css(el('div', null, b), { height: '100%', background: C.forest, width: '0%' }); });
    const num = css(el('div', 'abs disp', root, String(it.n)), { left: '60px', top: '130px', fontSize: '300px', color: C.sage, fontWeight: 600, lineHeight: 1 });
    const hd = words(root, it.title, 'abs disp', { left: '280px', right: '40px', top: '190px', fontSize: '78px', color: C.forest8, fontWeight: 500 });
    const ph = phone(root);
    const extra = {};
    if (it.n === 2) extra.notif = css(el('div', 'abs', root, `<div style="display:flex;gap:22px;align-items:center">${logoSVG(76)}<div style="flex:1"><div style="display:flex;justify-content:space-between;font:700 24px Figtree;color:#737a73"><span>MEU COMPASSO</span><span>agora</span></div><div style="font:700 32px Figtree;color:#1f2a24;margin-top:4px">💊 Hora da Metformina</div><div style="font:500 28px Figtree;color:#4d564f">850 mg · 08:00</div></div></div>`), { left: '60px', right: '60px', top: '560px', background: 'rgba(255,255,255,.95)', borderRadius: '40px', padding: '26px 30px', boxShadow: '0 30px 60px -20px rgba(31,42,36,.45)', zIndex: 20 });
    if (it.n === 4) { extra.card = css(el('img', 'abs', root), { width: '470px', right: '40px', top: '980px', borderRadius: '30px', boxShadow: '0 40px 80px -30px rgba(0,0,0,.55)', zIndex: 20 }); extra.card.src = 'shots/cartao.png'; }
    if (it.n === 5) { extra.pdf = css(el('img', 'abs', root), { width: '620px', right: '40px', top: '700px', borderRadius: '10px', boxShadow: '0 40px 80px -30px rgba(31,42,36,.5)', zIndex: 20 }); extra.pdf.src = 'shots/pdf-1.png'; }
    return (t) => {
      bl(t + a);
      bars.forEach((b, i) => b.style.width = (i < idx ? 100 : i === idx ? clamp(t / LEN) * 100 : 0) + '%');
      const np = P(t, 0, .45); tf(num, (1 - E.out(np)) * -120, 0, np ? E.back(np) : 0); op(num, np > 0 ? 1 : 0);
      reveal(hd, t, .12, LEN - .3, .05);
      const pin = E.out5(P(t, .1, .7)), pout = E.in(P(t, LEN - .35, LEN));
      const cx = (it.n === 4 || it.n === 5) ? 540 - E.io(P(t, 1.6, 2.2)) * 170 : 540;
      place(ph, cx, 1180 + (1 - pin) * 800 + pout * 120, 1.45 - pout * .1, 0, (1 - pin) * (idx % 2 ? -25 : 25), 0, 1 - pout);
      let L;
      if (it.n === 1) {
        const x = E.io(P(t, 2.0, 2.4));
        L = [{ src: 'glicemia-full', y: E.io(P(t, .6, 1.9)) * 520, nav: 'glicemia', o: 1 - x }, { src: 'peso-full', y: 140 + E.io(P(t, 2.2, 3.4)) * 380, nav: 'peso', o: x }];
      } else if (it.n === 2) {
        const x = E.out(P(t, 2.25, 2.45));
        L = [{ src: 'med-antes-top', nav: 'med-antes', o: 1 - x }, { src: 'med-depois-top', nav: 'med-depois', o: x }];
        ph.tap(0, 306, 537, P(t, 1.9, 2.3));
        const ni = E.out5(P(t, .6, 1.0)), no = E.in(P(t, 1.6, 1.85));
        tf(extra.notif, 0, (1 - ni) * -300 - no * 300); op(extra.notif, ni * (1 - no));
      } else if (it.n === 3) {
        const x = E.io(P(t, 1.9, 2.3));
        L = [{ src: 'exames-full', y: E.io(P(t, .6, 1.8)) * 300, nav: 'exames', o: 1 - x }, { src: 'agenda-full', y: E.io(P(t, 2.3, 3.4)) * 200, nav: 'agenda', o: x }];
      } else if (it.n === 4) {
        L = [{ src: 'inicio-full', y: 120 + E.io(P(t, .9, 2.2)) * 260, nav: 'inicio' }];
        const p = P(t, 1.9, 2.5); tf(extra.card, (1 - E.out(p)) * 300, 0, p ? E.back(p) : 0, 6 - E.out(p) * 2); op(extra.card, p > 0 ? 1 - pout : 0);
      } else {
        L = [{ src: 'relatorio-top', nav: 'relatorio' }];
        ph.tap(0, 195, 500, P(t, .9, 1.3));
        const p = P(t, 1.5, 2.2); tf(extra.pdf, (1 - E.out5(p)) * 500, (1 - E.out5(p)) * 200, .4 + .6 * E.out5(p), (1 - E.out5(p)) * 20 + 4); op(extra.pdf, p > 0 ? 1 - pout : 0);
      }
      ph.set(L);
    };
  });
  sfx(a, idx ? 'swish' : 'whoosh'); sfx(a + .05, 'pop');
  if (it.n === 2) { sfx(a + .65, 'notify'); sfx(a + 1.9, 'tap'); sfx(a + 2.3, 'success'); }
  if (it.n === 4) sfx(a + 1.95, 'pop');
  if (it.n === 5) { sfx(a + .9, 'tap'); sfx(a + 1.5, 'paper'); }
});

ctaScene(ST + 5 * LEN, 25, { title: 'Experimente\n*grátis* hoje.', comment: '💬 Qual dessas você mais precisa? Comenta aí!' });
