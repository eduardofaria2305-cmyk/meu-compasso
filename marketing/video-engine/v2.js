// VÍDEO 2 — "Dia de consulta" (≈24 s): conversa com o médico → antes/depois → relatório → CTA
window.DURATION = 24;
window.MUSIC = { drop: 6.0, bpm: 120 };

function bubble(parent, html, side, top) {
  const b = css(el('div', 'abs', parent, html), {
    top: top + 'px', maxWidth: '760px', padding: '34px 42px', borderRadius: side === 'l' ? '14px 48px 48px 48px' : '48px 14px 48px 48px',
    fontSize: '50px', fontWeight: 600, lineHeight: 1.25,
    background: side === 'l' ? '#fff' : C.forest, color: side === 'l' ? C.ink : C.cream,
    boxShadow: '0 24px 50px -24px rgba(31,42,36,.4)', [side === 'l' ? 'left' : 'right']: (side === 'l' ? 150 : 70) + 'px',
    transformOrigin: side === 'l' ? '0 0' : '100% 0',
  });
  return b;
}
function avatar(parent, emoji, top, left) {
  return css(el('div', 'abs', parent, emoji), { top: top + 'px', left: left + 'px', width: '100px', height: '100px', borderRadius: '50%', background: C.sage1, fontSize: '58px', display: 'grid', placeItems: 'center' });
}
function typing(parent, top) {
  return css(el('div', 'abs', parent, '<i></i><i></i><i></i>'), { top: top + 'px', left: '150px', padding: '34px 40px', borderRadius: '14px 48px 48px 48px', background: '#fff', display: 'flex', gap: '12px', boxShadow: '0 24px 50px -24px rgba(31,42,36,.4)' });
}
function dots(tp, t) { [...tp.children].forEach((d, i) => css(d, { display: 'block', width: '20px', height: '20px', borderRadius: '50%', background: '#a9c09e', transform: `translateY(${Math.sin(t * 10 - i * .9) * 8}px)` })); }
function grow(e, t, a, d = .4) { const p = P(t, a, a + d); e.style.transform = `scale(${p ? E.back(p) : 0})`; op(e, p > 0 ? 1 : 0); }

// 1) Conversa no consultório
scene(0, 6, (root) => {
  css(root, { background: C.sand });
  const top = css(el('div', 'abs', root, '🩺 &nbsp;Dia de consulta'), { left: 0, right: 0, top: '150px', textAlign: 'center', font: '700 40px Figtree', color: C.ink2, letterSpacing: '.04em' });
  const tp = typing(root, 420);
  const av = avatar(root, '👩‍⚕️', 420, 30);
  const b1 = bubble(root, 'E a sua pressão, como ficou nesses <b>3 meses</b>?', 'l', 420);
  const b2 = bubble(root, 'Hmm… acho que normal? 😅', 'r', 760);
  const b3 = bubble(root, 'Anotei num papel… mas perdi 🫠', 'r', 960);
  const b4 = bubble(root, 'E a glicemia? Tomou o remédio certinho?', 'l', 1180);
  const av2 = avatar(root, '👩‍⚕️', 1180, 30);
  const q = css(el('div', 'abs disp', root, 'Conhece essa cena?'), { left: 0, right: 0, top: '1560px', textAlign: 'center', fontSize: '84px', color: C.forest8, fontWeight: 600 });
  return (t) => {
    op(top, E.out(P(t, 0, .4)));
    op(tp, t < .9 ? E.out(P(t, .1, .3)) : 0); dots(tp, t);
    grow(av, t, .1, .3);
    grow(b1, t, .9); grow(b2, t, 1.9); grow(b3, t, 2.7); grow(av2, t, 3.5, .3); grow(b4, t, 3.6);
    const p = P(t, 4.4, 4.9); q.style.transform = `scale(${p ? E.back(p) : 0}) rotate(-2deg)`; op(q, p > 0 ? 1 : 0);
    // tremida no final
    const sh = t > 5.4 ? Math.sin(t * 60) * 6 * (1 - P(t, 5.4, 6)) : 0;
    root.style.transform = `translateX(${sh}px)`;
  };
});
sfx(.9, 'pop'); sfx(1.9, 'pop'); sfx(2.7, 'pop'); sfx(3.6, 'pop'); sfx(4.4, 'boom');

// 2) Virada
scene(6, 8.2, (root) => {
  css(root, { background: C.forest9 });
  const bl = blobs(root, ['rgba(63,107,76,.6)', 'rgba(111,141,99,.35)', 'rgba(35,66,49,.6)']);
  const t1 = words(root, 'Agora imagine\nchegar *assim:*', 'abs disp dark', { left: 0, right: 0, top: '720px', textAlign: 'center', fontSize: '130px', color: C.cream, fontWeight: 500 });
  return (t) => { bl(t); reveal(t1, t, .05, 1.85, .08); tf(t1, 0, 0, 1 + t * .03); };
});
sfx(6, 'whoosh');

// 3) Acompanhamento no celular
scene(8.2, 13, (root) => {
  const bl = blobs(root, ['rgba(200,216,192,.9)', 'rgba(242,237,227,1)', 'rgba(226,235,221,.9)']);
  const hd = header(root, 'Pressão, glicemia, peso\ne remédios *lado a lado*', 110, 80);
  const ph = phone(root);
  const lbl = [['📈', 'Gráficos por período'], ['🎯', 'Metas combinadas com o médico'], ['🗓️', '90 dias de registros']]
    .map(([e, l], i) => css(el('div', 'chip', root, `<b>${e}</b>${l}`), { left: '50%', top: (1560 + i * 104) + 'px', fontSize: '30px', padding: '14px 24px' }));
  return (t) => {
    bl(t + 8.2);
    reveal(hd, t, 0, 4.5);
    const pin = E.out5(P(t, 0, .7));
    place(ph, 540, 1040 + (1 - pin) * 900, 1.38, (1 - pin) * 20, 0, 0);
    const y = 400 + E.io(P(t, .7, 2.2)) * 300 + E.io(P(t, 2.6, 4.2)) * 620;
    ph.set([{ src: 'acompanhamento-full', y: y, nav: 'acompanhamento' }]);
    lbl.forEach((c, i) => { const p = P(t, 1.4 + i * .45, 1.85 + i * .45); c.style.transform = `translate(-50%,0) scale(${p ? E.back(p) : 0})`; op(c, p > 0 ? 1 : 0); });
  };
});
sfx(8.2, 'whoosh'); [1.4, 1.85, 2.3].forEach(o => sfx(8.2 + o, 'pop'));

// 4) Relatório em PDF
scene(13, 19, (root) => {
  css(root, { background: C.paper });
  const bl = blobs(root, ['rgba(200,216,192,.8)', 'rgba(242,237,227,1)', 'rgba(226,235,221,.8)']);
  const hd = header(root, 'Tudo num *PDF*\nem um toque', 110, 104);
  const ph = phone(root);
  const pg = [1, 2, 3, 4].map(n => { const i = css(el('img', 'abs', root), { width: '700px', left: '190px', top: '560px', borderRadius: '10px', boxShadow: '0 40px 90px -30px rgba(31,42,36,.5)' }); i.src = `shots/pdf-${n}.png`; return i; });
  const hl = [['Medicamentos e adesão', 830], ['Gráfico de pressão', 1045], ['Tabelas com data e hora', 1270]]
    .map(([l, y]) => css(el('div', 'abs pill', root, `✓ ${l}`), { right: '40px', top: y + 'px', background: C.forest, color: C.cream, padding: '16px 28px', fontSize: '32px', zIndex: 30 }));
  return (t) => {
    bl(t + 13);
    reveal(hd, t, 0, 5.7);
    const gone = E.io(P(t, 1.1, 1.6));
    place(ph, 540, 1130 + gone * 200, 1.6 - gone * .4, 0, 0, 0, 1 - gone);
    ph.set([{ src: 'relatorio-full', y: E.io(P(t, .2, .7)) * 380, nav: 'relatorio' }]);
    ph.tap(0, 195, 560, P(t, .75, 1.15));
    // páginas: 1 aparece grande, depois as outras deslizam em leque
    pg.forEach((p, i) => {
      const a = 1.25 + i * .5;
      const pin = E.out5(P(t, a, a + .6));
      const settle = E.io(P(t, a + .9, a + 1.4));
      const isLast = i === 3;
      const back = i < 3 ? E.io(P(t, 1.25 + (i + 1) * .5, 1.25 + (i + 1) * .5 + .6)) : 0;
      const x = (1 - pin) * 900 - back * (60 + (2 - i) * 0) - back * 40 * (3 - i);
      const y = back * -30 * (3 - i);
      const r = (1 - pin) * 25 - back * (4 + (3 - i) * 2);
      tf(p, x, y + 0, 1 - back * .05 * (3 - i) * 0.4, r);
      op(p, pin > 0 ? 1 : 0); p.style.zIndex = 10 + i;
    });
    hl.forEach((h, i) => { const p = P(t, 3.6 + i * .35, 4.0 + i * .35); h.style.transform = `scale(${p ? E.back(p) : 0})`; op(h, p > 0 ? 1 : 0); });
  };
});
sfx(13, 'whoosh'); sfx(13.75, 'tap'); [1.25, 1.75, 2.25, 2.75].forEach(o => sfx(13 + o, 'paper')); [3.6, 3.95, 4.3].forEach(o => sfx(13 + o, 'pop'));

// 5) Reação do médico
scene(19, 21.2, (root) => {
  css(root, { background: C.sand });
  const av = avatar(root, '👩‍⚕️', 700, 30);
  const b1 = bubble(root, 'Que organizado! Assim fica <b>muito</b> mais fácil acompanhar. 👏', 'l', 700);
  const b2 = bubble(root, 'Fiz tudo pelo celular 💚', 'r', 1080);
  return (t) => { grow(av, t, 0, .3); grow(b1, t, .1); grow(b2, t, .9); };
});
sfx(19.1, 'success'); sfx(19.9, 'pop');

ctaScene(21.2, 24, { title: 'Leve seus dados\npara a *consulta.*' });
