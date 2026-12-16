// VÍDEO 1 — "Apresentação" (≈32 s): gancho → logo → tour pelas funções → CTA
window.DURATION = 32;
window.MUSIC = { drop: 4.4, bpm: 120 };

// 1) Gancho
scene(0, 2.6, (root) => {
  css(root, { background: C.forest9 });
  const bl = blobs(root, ['rgba(63,107,76,.5)', 'rgba(111,141,99,.3)', 'rgba(35,66,49,.6)']);
  const t1 = words(root, 'Qual foi a sua\npressão na\n*terça passada?*', 'abs disp dark', { left: '80px', right: '80px', top: '640px', fontSize: '132px', color: C.cream, fontWeight: 500 });
  return (t) => { bl(t); reveal(t1, t, .1, 2.25, .07); tf(t1, 0, 0, 1 + t * .02); };
});
sfx(0.1, 'whoosh');

// 2) "Não lembra?" com anotações soltas
scene(2.6, 4.6, (root) => {
  css(root, { background: C.paper });
  const notes = [
    ['12 por 8?', 140, 330, -8, '#fbf1df'], ['glicemia… 110? 140?', 520, 470, 6, '#e2ebdd'], ['tomei o remédio hoje?', 90, 1320, 5, '#fbe9e4'],
    ['exame de quando?', 600, 1450, -7, '#efe9f7'], ['peso: ??', 680, 260, 9, '#e2ebdd'], ['consulta dia…?', 160, 1560, -4, '#fbf1df'],
  ].map(([txt, x, y, r, bg]) => {
    const n = css(el('div', 'abs', root, txt), { left: x + 'px', top: y + 'px', background: bg, padding: '26px 34px', borderRadius: '10px', font: 'italic 500 44px Fraunces', color: '#4d564f', boxShadow: '0 16px 30px -12px rgba(31,42,36,.3)', whiteSpace: 'nowrap' });
    n.r = r; return n;
  });
  const big = words(root, 'Não lembra?', 'abs disp', { left: 0, right: 0, top: '820px', textAlign: 'center', fontSize: '170px', color: C.forest8, fontWeight: 600 });
  const sm = words(root, 'Ninguém lembra de tudo.', 'abs', { left: 0, right: 0, top: '1040px', textAlign: 'center', fontSize: '56px', color: C.ink2, fontWeight: 600 });
  return (t, d) => {
    reveal(big, t, 0, 1.75, .08); reveal(sm, t, .55, 1.75);
    notes.forEach((n, i) => {
      const p = P(t, .1 + i * .09, .5 + i * .09);
      const suck = E.in(P(t, 1.55, 2));
      const x0 = parseFloat(n.style.left), y0 = parseFloat(n.style.top);
      const dx = (540 - x0 - 150) * suck, dy = (960 - y0) * suck;
      tf(n, dx, dy + Math.sin(t * 3 + i) * 8, (p ? E.back(p) : 0) * (1 - suck * .9), n.r + Math.sin(t * 2 + i) * 3 + suck * 180);
      op(n, p > 0 ? 1 - suck : 0);
    });
  };
});
sfx(2.6, 'pop'); [0.1, .19, .28, .37, .46, .55].forEach(o => sfx(2.6 + o, 'tick'));

// 3) Revelação da marca
scene(4.6, 6.6, (root) => {
  css(root, { background: C.forest9 });
  const circ = css(el('div', 'abs', root), { left: '540px', top: '960px', width: '10px', height: '10px', borderRadius: '50%', background: C.paper });
  const lg = css(el('div', 'abs', root, logoSVG(300, 'ndl-1')), { left: '390px', top: '560px' });
  const name = words(root, 'Meu Compasso', 'abs disp', { left: 0, right: 0, top: '920px', textAlign: 'center', fontSize: '128px', color: C.forest8, fontWeight: 500 });
  const tl = words(root, 'Sua saúde, *no seu ritmo.*', 'abs disp', { left: 0, right: 0, top: '1080px', textAlign: 'center', fontSize: '72px', color: C.ink2, fontWeight: 400 });
  return (t) => {
    const c = E.io(P(t, 0, .45)); tf(circ, 0, 0, c * 450);
    const pl = P(t, .15, .7); tf(lg, 0, 0, pl ? E.back(pl) : 0, (1 - E.out(pl)) * -30);
    const n = document.getElementById('ndl-1'); if (n) n.style.transform = `rotate(${(1 - E.el(P(t, .2, 1.5))) * 720}deg)`;
    reveal(name, t, .45, 1.75, .08); reveal(tl, t, .75, 1.75);
  };
});
sfx(4.6, 'boom');

// 4) Tudo em um só lugar
scene(6.6, 10.4, (root) => {
  const bl = blobs(root, ['rgba(200,216,192,.9)', 'rgba(226,235,221,.9)', 'rgba(242,237,227,1)']);
  const hd = header(root, 'Tudo da sua saúde\nem *um só lugar*', 120, 96);
  const ph = phone(root);
  const chips = [['❤️', 'Pressão', 40, 640], ['💧', 'Glicemia', 700, 560], ['⚖️', 'Peso', 760, 900], ['🧪', 'Exames', 30, 1000], ['💊', 'Remédios', 690, 1260], ['📅', 'Consultas', 40, 1380], ['📄', 'Relatório PDF', 560, 1620]]
    .map(([e, l, x, y]) => css(el('div', 'chip', root, `<b>${e}</b>${l}`), { left: x + 'px', top: y + 'px' }));
  return (t) => {
    bl(t + 6.6);
    reveal(hd, t, 0, 3.45);
    const pin = E.out5(P(t, 0, .8));
    place(ph, 540, 1180 + (1 - pin) * 900, 1.62, 0, (1 - pin) * 25, (1 - pin) * -8);
    ph.set([{ src: 'inicio-full', y: E.io(P(t, 1.0, 2.6)) * 150, nav: 'inicio' }]);
    chips.forEach((c, i) => {
      const p = P(t, .7 + i * .16, 1.15 + i * .16);
      tf(c, 0, Math.sin(t * 2 + i) * 10, p ? E.back(p) : 0, Math.sin(t * 1.5 + i) * 2);
      const out = P(t, 3.45, 3.75); if (out) tf(c, 0, 0, 1 - E.in(out));
    });
  };
});
sfx(6.6, 'whoosh'); [0, 1, 2, 3, 4, 5, 6].forEach(i => sfx(7.3 + i * .16, 'pop'));

// 5) Registrar em segundos
scene(10.4, 15.4, (root) => {
  const bl = blobs(root, ['rgba(200,216,192,.8)', 'rgba(242,237,227,1)', 'rgba(226,235,221,.9)']);
  const hd = header(root, 'Registre em\n*segundos*', 110, 104);
  const ph = phone(root);
  const ok = css(el('div', 'abs pill', root, '<span style="font-size:44px">✓</span> Pronto!'), { left: '50%', top: '1690px', background: C.forest, color: C.cream, padding: '24px 44px', fontSize: '46px' });
  const clock = css(el('div', 'abs pill', root, ''), { left: '50%', top: '1690px', background: '#fff', color: C.forest8, padding: '22px 38px', fontSize: '40px', boxShadow: '0 20px 40px -16px rgba(31,42,36,.35)' });
  // tempos locais
  const T = { tapPlus: .5, sheet: .75, tapP: 1.45, form: 1.7, k1: 2.0, k2: 2.25, tapD: 2.55, k3: 2.75, k4: 3.05, tapS: 3.3, saved: 3.55 };
  return (t, d) => {
    bl(t + 10.4);
    reveal(hd, t, 0, 4.7);
    place(ph, 540, 1080, 1.72 + t * .02, 0, 0, 0);
    const L = [];
    // tela inicial → painel "registrar" → formulário → salvo
    const sheetIn = E.out(P(t, T.sheet, T.sheet + .3));
    if (t < T.form) {
      L.push({ src: 'inicio-top' });
      L.push({ src: 'sheet-top', o: sheetIn, dy: (1 - sheetIn) * 120 });
    } else {
      let fs = 'pnovo-0-top';
      if (t >= T.k1) fs = 'pnovo-1-top'; if (t >= T.k2) fs = 'pnovo-2-top'; if (t >= T.k3) fs = 'pnovo-3-top'; if (t >= T.k4) fs = 'pnovo-4-top';
      const fin = E.out(P(t, T.form, T.form + .25));
      L.push({ src: 'sheet-top', o: 1 - fin });
      L.push({ src: fs, o: fin, x: (1 - fin) * 60 });
      const sv = E.out(P(t, T.saved, T.saved + .3));
      if (sv > 0) L.push({ src: 'pnovo-salvo-top', o: sv, s: .96 + .04 * sv, nav: 'pnovo-salvo' });
    }
    ph.set(L);
    ph.tap(0, 195, 606, P(t, T.tapPlus, T.tapPlus + .4));
    ph.tap(1, 105, 263, P(t, T.tapP, T.tapP + .4));
    if (t > 1.9) ph.tap(0, 270, 224, P(t, T.tapD, T.tapD + .4));
    if (t > 2.8) ph.tap(1, 195, 602, P(t, T.tapS, T.tapS + .4));
    // cronômetro
    const secs = clamp((t - T.tapPlus) / (T.saved - T.tapPlus) * 3, 0, 3);
    clock.innerHTML = `⏱ ${secs.toFixed(1).replace('.', ',')} s`;
    op(clock, P(t, .4, .6) * (1 - P(t, T.saved, T.saved + .15)));
    clock.style.transform = 'translate(-50%,0)';
    popIn(ok, t, T.saved + .1, .45, 'translate(-50%,0)');
  };
});
sfx(10.4, 'whoosh');
[.5, 1.45, 2.55, 3.3].forEach(o => sfx(10.4 + o, 'tap')); [2.0, 2.25, 2.75, 3.05].forEach(o => sfx(10.4 + o, 'key')); sfx(10.4 + 3.6, 'success');

// 6) Evolução em gráficos
scene(15.4, 19.4, (root) => {
  css(root, { background: C.sand });
  const bl = blobs(root, ['rgba(200,216,192,.9)', 'rgba(250,248,243,1)', 'rgba(169,192,158,.5)']);
  const hd = header(root, 'Veja a sua\n*evolução*', 110, 110);
  const ph = phone(root);
  const st = [['Média 30 dias', '128/81', 'mmHg'], ['Medições', '32', 'no mês'], ['Batimentos', '73', 'bpm']]
    .map(([l, v, u], i) => css(el('div', 'abs card', root, `<div style="font:700 24px Figtree;color:#737a73;text-transform:uppercase;letter-spacing:.06em">${l}</div><div class="disp" style="font-size:72px;color:#234231;margin-top:6px">${v} <span style="font:600 26px Figtree;color:#737a73">${u}</span></div>`), { padding: '26px 34px', left: [30, 640, 60][i] + 'px', top: [700, 1060, 1480][i] + 'px' }));
  return (t) => {
    bl(t + 15.4);
    reveal(hd, t, 0, 3.7);
    const zin = E.io(P(t, 0, .6));
    place(ph, 540 + (1 - zin) * 600, 1130, 1.65, 0, (1 - zin) * -40, 0);
    const y = E.io(P(t, .5, 1.8)) * 420 + E.io(P(t, 2.4, 3.6)) * 560;
    ph.set([{ src: 'pressao-full', y, nav: 'pressao' }]);
    st.forEach((c, i) => { const p = P(t, 1.2 + i * .35, 1.7 + i * .35); tf(c, 0, Math.sin(t * 2 + i) * 8, p ? E.back(p) : 0, [-3, 3, -2][i]); });
  };
});
sfx(15.4, 'whoosh'); [1.2, 1.55, 1.9].forEach(o => sfx(15.4 + o, 'pop'));

// 7) Remédios e lembretes
scene(19.4, 22.6, (root) => {
  const bl = blobs(root, ['rgba(226,235,221,.9)', 'rgba(251,241,223,.9)', 'rgba(200,216,192,.7)']);
  const hd = header(root, 'Nunca mais\nesqueça um *remédio*', 110, 96);
  const ph = phone(root);
  const notif = css(el('div', 'abs', root, `<div style="display:flex;gap:22px;align-items:center">${logoSVG(80)}<div style="flex:1"><div style="display:flex;justify-content:space-between;font:700 26px Figtree;color:#737a73"><span>MEU COMPASSO</span><span>agora</span></div><div style="font:700 34px Figtree;color:#1f2a24;margin-top:4px">💊 Hora da Losartana</div><div style="font:500 30px Figtree;color:#4d564f">50 mg · 08:00 — toque para marcar</div></div></div>`),
    { left: '60px', right: '60px', top: '520px', background: 'rgba(255,255,255,.92)', borderRadius: '40px', padding: '28px 32px', boxShadow: '0 30px 60px -20px rgba(31,42,36,.45)', backdropFilter: 'blur(20px)', zIndex: 20 });
  const check = css(el('div', 'abs', root, '✓'), { left: '50%', top: '1720px', width: '130px', height: '130px', marginLeft: '-65px', borderRadius: '50%', background: C.forest, color: '#fff', font: '700 76px Figtree', display: 'grid', placeItems: 'center' });
  return (t) => {
    bl(t + 19.4);
    reveal(hd, t, 0, 2.95);
    place(ph, 540, 1150, 1.62);
    const after = t > 1.75;
    ph.set([{ src: 'med-antes-top', o: after ? 1 - E.out(P(t, 1.75, 1.95)) : 1, nav: 'med-antes' }, { src: 'med-depois-top', o: E.out(P(t, 1.75, 1.95)), nav: 'med-depois' }]);
    const ni = E.out5(P(t, .35, .75)), no = E.in(P(t, 1.25, 1.5));
    tf(notif, 0, (1 - ni) * -300 - no * 300, 1); op(notif, ni * (1 - no));
    ph.tap(0, 306, 537, P(t, 1.5, 1.9));
    popIn(check, t, 1.85, .45, 'translate(0,0)');
  };
});
sfx(19.4, 'whoosh'); sfx(19.75, 'notify'); sfx(20.9, 'tap'); sfx(21.25, 'success');

// 8) Relatório para o médico
scene(22.6, 26.6, (root) => {
  css(root, { background: C.paper });
  const bl = blobs(root, ['rgba(200,216,192,.8)', 'rgba(242,237,227,1)', 'rgba(226,235,221,.8)']);
  const hd = header(root, 'Um *relatório em PDF*\npara o seu médico', 110, 88);
  const ph = phone(root);
  const pages = [3, 2, 1].map((n) => css(el('img', 'abs', root), { width: '640px', borderRadius: '10px', boxShadow: '0 40px 80px -30px rgba(31,42,36,.5)', left: '220px', top: '560px', transformOrigin: '50% 50%' }));
  pages.forEach((p, i) => p.src = `shots/pdf-${3 - i}.png`);
  const badge = css(el('div', 'abs pill', root, '🩺 Pronto para a consulta'), { left: '50%', top: '1640px', background: C.forest, color: C.cream, padding: '26px 44px', fontSize: '44px' });
  return (t) => {
    bl(t + 22.6);
    reveal(hd, t, 0, 3.7);
    const sh = E.io(P(t, .9, 1.5));
    place(ph, 540 - sh * 160, 1150 + sh * 60, 1.62 - sh * .5, 0, sh * 18, -sh * 6, 1 - P(t, 2.4, 2.8));
    ph.set([{ src: 'relatorio-top', nav: 'relatorio' }]);
    ph.tap(0, 195, 500, P(t, .55, .95));
    pages.forEach((p, i) => {
      const k = 2 - i; // 0 = página 1 (frente)
      const pp = E.out5(P(t, 1.2 + k * .18, 1.9 + k * .18));
      const fan = E.io(P(t, 2.3, 2.9));
      const x = lerp(-180, 0, pp) + fan * (k - 1) * -160 + fan * 0;
      const y = lerp(300, 0, pp) + fan * Math.abs(k - 1) * 40;
      const r = lerp(-20, 0, pp) + fan * (k - 1) * -9;
      const s = lerp(.3, 1, pp) - fan * .06 * Math.abs(k - 1);
      tf(p, x, y, s, r); op(p, pp > 0 ? 1 : 0);
      p.style.zIndex = 10 + (2 - k);
    });
    popIn(badge, t, 2.7, .5, 'translate(-50%,0)');
  };
});
sfx(22.6, 'whoosh'); sfx(23.15, 'tap'); [1.2, 1.38, 1.56].forEach(o => sfx(22.6 + o, 'paper')); sfx(25.3, 'pop');

// 9) E mais — montagem rápida
scene(26.6, 29, (root) => {
  css(root, { background: C.forest9 });
  const hd = words(root, 'E muito *mais…*', 'abs disp dark', { left: 0, right: 0, top: '130px', textAlign: 'center', fontSize: '100px', color: C.cream, fontWeight: 500 });
  const items = [['inicio-dark-top', 'Modo noturno 🌙', 'inicio-dark'], ['semana-top', 'Minha semana ✨', 'semana'], ['agenda-top', 'Consultas e vacinas 📅', 'agenda'], ['acompanhamento-dark-top', 'Metas e acompanhamento 🎯', 'acompanhamento-dark']];
  const ph = phone(root);
  const lab = css(el('div', 'abs pill', root, ''), { left: '50%', top: '1700px', background: C.cream, color: C.forest8, padding: '24px 42px', fontSize: '44px' });
  return (t) => {
    reveal(hd, t, 0);
    const i = Math.min(3, Math.floor(t / .6));
    const lt = t - i * .6;
    const k = E.out5(P(lt, 0, .25));
    place(ph, 540, 1050, 1.55 * (1.08 - .08 * k), 0, (1 - k) * 12 * (i % 2 ? 1 : -1), 0);
    ph.set([{ src: items[i][0], nav: items[i][2] }]);
    lab.innerHTML = items[i][1];
    lab.style.transform = `translate(-50%,0) scale(${.85 + .15 * E.back(P(lt, 0, .3))})`;
  };
});
[0, .6, 1.2, 1.8].forEach(o => sfx(26.6 + o, o ? 'swish' : 'whoosh'));

// 10) Chamada final
ctaScene(29, 32);
