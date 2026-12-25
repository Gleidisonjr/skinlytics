'use strict';
/* Têmpera · cena: o tecido (skin × mês), a lupa de fio, a onda de reordenação */
(() => {
  const C = T.cena = { on: {}, custo: 0 };
  const TOPO = 78;                       // faixa do eixo do tempo e da régua (tela larga)
  const ND = [243, 244, 246];            // existe, mas sem dado
  let cv, g, W = 0, H = 0, dpr = 1, vert = false, reduz = false;
  const geo = { t0: 0, t1: 0, s0: 0, s1: 0 };
  let t0De = 0, t0Al = 0, modo = 'esq', folha = 0, topoVert = 0;
  let mat = null, cols = 1, fio = 'cal';
  let N = 0, y, h, yDe, hDe, yAl, hAl, desl, deslDe, deslAl, ord, posto, grupos = [];
  let topo, alt, fy, fh;
  let oc, octx, img, sv, sw, sa, ocPrev = null, prevCols = 0;
  let regua = null, colSel = -1, colHover = -1, marcoSel = -1, filtro = null, rotulosDiag = true;
  const lens = { ult: 0, on: false, c: 0, col: -1, pin: -1, r: -1, x: 0, yy: 0, tec: false };
  let lensS = 0, demo = false;
  const tw = {};                         // animações em curso
  const jan = [-1, -1], janAnt = [-1, -1], faixa = [0, 0]; let assin = '', cheio = true, gt, cvS;
  let raf = 0, sujo = true, ultimo = 0, quadros = 0;
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;

  C.init = canvas => {
    cv = canvas; gt = cv.getContext('2d'); cvS = document.getElementById('sobre'); g = cvS.getContext('2d'); N = T.N;
    reduz = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]parado/.test(location.search);
    const F32 = () => new Float32Array(N); y = F32(); h = F32(); yDe = F32(); hDe = F32(); yAl = F32(); hAl = F32(); desl = F32(); deslDe = F32(); deslAl = F32(); topo = F32(); alt = F32(); fy = F32(); fh = F32();
    ord = new Int32Array(N); posto = new Int32Array(N);
    oc = document.createElement('canvas'); octx = oc.getContext('2d');
    C.mede(); eventos();
  };
  C.reduz = () => reduz;
  C.vert = () => vert;
  C.geo = () => geo;
  C.topo = TOPO;
  C.mede = () => {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); vert = W < 700;
    for (const c of [cv, cvS]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; }
    geometria(true); sujo = true; cheio = true; pede();
  };
  C.folha = px => { folha = px; geometria(true); pede(); };
  C.apertoVert = px => { if (Math.abs(px - topoVert) > 1) { topoVert = px; if (vert && modo !== 'esq') { geometria(true); pede(); } } };
  C.aperto = () => vert ? (topoVert || Math.min(250, Math.round(H * .3))) : cl(Math.round(W * .31), 380, 540);
  function geometria(ja) { cheio = true;
    if (vert) { geo.s0 = 0; geo.s1 = W; geo.t1 = H - folha; t0Al = modo === 'esq' ? 0 : C.aperto(); }
    else { geo.s0 = TOPO; geo.s1 = H; geo.t1 = W; t0Al = modo === 'aperta' ? C.aperto() : 0; }
    if (ja) { geo.t0 = t0Al; delete tw.t0; }
  }

  /* ---------- aplicar um estado visual ---------- */
  C.aplica = (v, op = {}) => {
    const anim = !reduz && op.animar !== false && mat;
    const mudouMat = v.mat !== mat, mudouOrd = !ord || v.chave !== C._chave, mudouFio = v.fio !== fio, mudouModo = v.modo !== modo;
    if (anim && (mudouMat || (mudouFio && (v.mat.cols !== cols)))) foto();
    const colsAntes = cols;
    mat = v.mat; cols = mat.cols; fio = v.fio; modo = v.modo; regua = v.regua || null; colSel = v.colSel == null ? -1 : v.colSel; marcoSel = v.marco == null ? -1 : v.marco; rotulosDiag = v.rotulosDiag !== false;
    C._chave = v.chave;
    // alvo das linhas
    yDe.set(y); hDe.set(h); deslDe.set(desl);
    yAl.set(v.y); hAl.set(v.h); for (let i = 0; i < N; i++) deslAl[i] = v.fio === 'idade' && mat.mensal ? T.ini[i] : 0;
    ord.set(v.ord); for (let r = 0; r < N; r++) posto[ord[r]] = r; grupos = v.grupos || [];
    geometria(false);
    if (!anim) { y.set(yAl); h.set(hAl); desl.set(deslAl); geo.t0 = t0Al; delete tw.onda; delete tw.t0; delete tw.varre; delete tw.some; ocPrev = null; }
    else {
      if (mudouOrd || mudouFio) { vai('onda', op.dur || 1150, p => {
        const ST = .55; for (let i = 0; i < N; i++) { const q = ease(cl(p * (1 + ST) - ST * yDe[i], 0, 1)); y[i] = yDe[i] + (yAl[i] - yDe[i]) * q; h[i] = hDe[i] + (hAl[i] - hDe[i]) * q; desl[i] = deslDe[i] + (deslAl[i] - deslDe[i]) * q; } }); }
      else { y.set(yAl); h.set(hAl); desl.set(deslAl); }
      if (mudouModo || Math.abs(geo.t0 - t0Al) > .5) { t0De = geo.t0; vai('t0', 900, p => { geo.t0 = t0De + (t0Al - t0De) * ease(p); }); }
      if (mudouMat && ocPrev) { if (mudouOrd || mudouFio || colsAntes !== cols) vai('some', 420, () => {}, () => { ocPrev = null; }); else vai('varre', op.durTinta || 900, () => {}, () => { ocPrev = null; }); }
    }
    sujo = true; pede();
  };
  function foto() { if (!oc.width) return; if (!ocPrev) ocPrev = document.createElement('canvas'); ocPrev.width = oc.width; ocPrev.height = oc.height; ocPrev.getContext('2d').drawImage(oc, 0, 0); prevCols = cols; }
  function vai(nome, dur, fn, fim) { tw[nome] = { t: performance.now(), dur, fn, fim, p: 0 }; pede(); }
  C.abre = dur => { if (reduz) return; ocPrev = null; vai('abre', dur, () => {}); };
  C.animando = () => !!(tw.onda || tw.varre || tw.some || tw.abre || tw.t0);
  let palco = [];
  C.palco = p => { palco = p; pede(); };
  C.filtra = f => { filtro = f; sujo = true; pede(); };
  C.quadros = () => quadros;

  /* ---------- lupa ---------- */
  C.foca = (i, col, demoFlag) => { lens.pin = i; if (col != null) lens.col = col; demo = !!demoFlag; pede(); };
  C.solta = () => { lens.pin = -1; demo = false; pede(); };
  C.focoAtual = () => (lens.r >= 0 && (lens.on || lens.pin >= 0) ? ord[lens.r] : -1);
  C.lente = () => ({ mouse: lens.on, ativa: lens.on || lens.pin >= 0, skin: C.focoAtual(), col: lens.col });
  const LD = () => vert ? 150 : 236, LB = () => vert ? 30 : 22, LN = () => vert ? 2.5 : 4.5, LT = 1.9;

  function centroBase(i) { return (y[i] + h[i] / 2) * (geo.s1 - geo.s0); }
  function rankBase(pxS, SS) { let a = 0, b = N - 1; while (a < b) { const m = (a + b + 1) >> 1; if (y[ord[m]] * SS <= pxS) a = m; else b = m - 1; } return a; }
  function rankFinal(pxS) { let a = 0, b = N - 1; while (a < b) { const m = (a + b + 1) >> 1; if (fy[m] <= pxS) a = m; else b = m - 1; } return a; }

  function disposicao(SS) {
    for (let i = 0; i < N; i++) { topo[i] = y[i] * SS; alt[i] = h[i] * SS; }
    lens.r = -1; jan[0] = jan[1] = -1;
    const ativa = (lens.on || lens.pin >= 0) && !tw.onda;
    if (lensS > .002 && !tw.onda) {
      let c = lens.on ? lens.c * dpr : lens.pin >= 0 ? centroBase(lens.pin) * dpr : lens.ult;
      c = cl(c, 0, SS - 1); lens.ult = c;
      let r0 = lens.on || lens.pin < 0 ? rankBase(c, SS) : posto[lens.pin];
      const i0 = ord[r0], bt = y[i0] * SS, bh = h[i0] * SS;
      let frac = bh > 0 ? cl((c - bt) / bh, 0, 1) : .5;
      const D = LD() * dpr, big = LB() * dpr * lensS, nb = LN(), foc = r0 + frac;
      let ra = rankBase(Math.max(0, c - D), SS); if (y[ord[ra]] * SS < c - D && ra < r0) ra++;
      let rb = rankBase(Math.min(SS - 1, c + D), SS); if ((y[ord[rb]] + h[ord[rb]]) * SS > c + D && rb > r0) rb--;
      const A = y[ord[ra]] * SS, B = (y[ord[rb]] + h[ord[rb]]) * SS;
      const hd = r => { const d = Math.abs(r + .5 - foc); return big * (d <= nb ? 1 : Math.exp(-(d - nb) / LT)); };
      const vao = r => r > 0 ? Math.max(0, (y[ord[r]] - y[ord[r - 1]] - h[ord[r - 1]]) * SS) : 0;
      let Ba = hd(r0) * frac, Ga = 0, Bb = hd(r0) * (1 - frac), Gb = 0;
      for (let r = ra; r < r0; r++) { Ba += hd(r); Ga += vao(r + 1); }
      for (let r = r0 + 1; r <= rb; r++) { Bb += hd(r); Gb += vao(r); }
      const ca = (r0 - ra) + frac, cb = (rb - r0) + (1 - frac), da = c - A - Ga, db = B - c - Gb;
      let ka = 1, ha = 0, kb = 1, hb = 0;
      if (ca > 0) { ha = (da - Ba) / ca; if (ha < 0) { ha = 0; ka = Ba > 0 ? Math.max(0, da) / Ba : 0; } }
      if (cb > 0) { hb = (db - Bb) / cb; if (hb < 0) { hb = 0; kb = Bb > 0 ? Math.max(0, db) / Bb : 0; } }
      jan[0] = Math.floor(A) - 2; jan[1] = Math.ceil(B) + 2;
      let t = A;
      for (let r = ra; r <= rb; r++) { const d = hd(r), a = r < r0 ? ka * d + ha : r > r0 ? kb * d + hb : frac * (ka * d + ha) + (1 - frac) * (kb * d + hb);
        if (r > ra) t += vao(r); topo[ord[r]] = t; alt[ord[r]] = a; t += a; }
      if (ativa) lens.r = r0;
    }
    for (let r = 0; r < N; r++) { fy[r] = topo[ord[r]]; fh[r] = alt[ord[r]]; }
  }

  /* ---------- tecer: cada skin deposita sua linha nos pixels que cobre (média por cobertura) ---------- */
  function tece(SS) {
    const Cc = cols, n = SS * Cc; let tudo = false;
    if (oc.width !== Cc || oc.height !== SS) { oc.width = Cc; oc.height = SS; img = octx.createImageData(Cc, SS); sv = new Float32Array(n); sw = new Float32Array(n); sa = new Float32Array(n); tudo = true; }
    // só refaz as linhas de pixel que a lupa mexeu; o resto do tecido fica como está
    const as = mat.tinta + mat.brl + '|' + C._chave + '|' + fio + '|' + (filtro ? filtro.join() : '') + '|' + SS;
    if (as !== assin || tw.onda || sujo || tw.t0) tudo = true; assin = as; sujo = false;
    let pa = 0, pb = SS;
    if (!tudo) { pa = Math.min(jan[0] < 0 ? SS : jan[0], janAnt[0] < 0 ? SS : janAnt[0]); pb = Math.max(jan[1], janAnt[1]); pa = Math.max(0, pa); pb = Math.min(SS, pb); }
    janAnt[0] = jan[0]; janAnt[1] = jan[1];
    faixa[0] = faixa[1] = 0; if (pb <= pa) return;
    sv.fill(0, pa * Cc, pb * Cc); sw.fill(0, pa * Cc, pb * Cc); sa.fill(0, pa * Cc, pb * Cc);
    const t = mat.t, mensal = mat.mensal, ini = T.ini, vao = dpr;
    for (let i = 0; i < N; i++) {
      let a = topo[i], b = a + alt[i]; if (alt[i] >= 7 * dpr) b -= vao; if (b <= pa || a >= pb || b <= a) continue;
      const ya = Math.max(pa, Math.floor(a)), yb = Math.min(pb - 1, Math.ceil(b) - 1), m0 = mensal ? ini[i] : 0, sh = mensal ? Math.round(desl[i]) : 0, base = i * Cc;
      for (let yy = ya; yy <= yb; yy++) { const w = Math.min(yy + 1, b) - Math.max(yy, a); if (w <= 0) continue; let k = yy * Cc + m0 - sh;
        for (let m = m0; m < Cc; m++, k++) { sa[k] += w; const v = t[base + m]; if (v >= 0) { sv[k] += w * v; sw[k] += w; } } }
    }
    const L = T.LUT[mat.lut], px = img.data, f0 = filtro ? filtro[0] : 0, f1 = filtro ? filtro[1] : 1;
    for (let k = pa * Cc, o = k * 4, fim = pb * Cc; k < fim; k++, o += 4) {
      const a = sa[k]; if (a < .004) { px[o + 3] = 0; continue; }
      const w = sw[k]; let r, gg, bb;
      if (w > 0) { const v = sv[k] / w, q = ((v * 255 + .5) | 0) * 3; r = L[q]; gg = L[q + 1]; bb = L[q + 2];
        if (filtro && (v < f0 || v > f1)) { r = 238 + r * .06; gg = 239 + gg * .06; bb = 241 + bb * .06; }
        if (w < a - .001) { const f = w / a; r = r * f + ND[0] * (1 - f); gg = gg * f + ND[1] * (1 - f); bb = bb * f + ND[2] * (1 - f); } }
      else { r = ND[0]; gg = ND[1]; bb = ND[2]; }
      px[o] = r; px[o + 1] = gg; px[o + 2] = bb; px[o + 3] = a >= 1 ? 255 : a * 255;
    }
    octx.putImageData(img, 0, 0, 0, pa, Cc, pb - pa); faixa[0] = pa; faixa[1] = pb; if (tudo) cheio = true;
  }

  /* ---------- quadro ---------- */
  function pede() { if (!raf) raf = requestAnimationFrame(quadro); }
  C.pede = () => { sujo = true; pede(); };
  function quadro(agora) {
    raf = 0; quadros++; let vivo = false; const dt = Math.min(60, agora - ultimo || 16); ultimo = agora;
    for (const n in tw) { cheio = true; const a = tw[n]; a.p = cl((agora - a.t) / a.dur, 0, 1); a.fn(a.p); if (a.p >= 1) { delete tw[n]; a.fim && a.fim(); if (n === 't0' || n === 'onda') C.on.assenta && C.on.assenta(); } else vivo = true; }
    const alvo = (lens.on || lens.pin >= 0) && !tw.onda ? 1 : 0;
    if (lensS !== alvo) { lensS = reduz ? alvo : lensS + (alvo - lensS) * Math.min(1, dt / 70); if (Math.abs(lensS - alvo) < .01) lensS = alvo; else vivo = true; }
    if (mat) { const t0 = performance.now(); desenha(); C.custo = C.custo * .9 + (performance.now() - t0) * .1; }
    if (vivo) pede();
  }
  const fT = c => geo.t0 + c * (geo.t1 - geo.t0) / cols;
  const P = (t, s) => vert ? [s, t] : [t, s];       // (tempo, skin) → tela
  function desenha() {
    const SS = Math.round((geo.s1 - geo.s0) * dpr), TT = geo.t1 - geo.t0, Sl = SS / dpr;
    disposicao(SS); tece(SS);
    const front = tw.abre ? ease(tw.abre.p) : tw.varre ? ease(tw.varre.p) : 1;
    // camada do tecido: inteira só quando algo se move; com a lupa, apenas a faixa mexida
    if (cheio) {
      gt.setTransform(dpr, 0, 0, dpr, 0, 0); gt.clearRect(0, 0, W, H); if (vert) gt.setTransform(0, dpr, dpr, 0, 0, 0); gt.imageSmoothingEnabled = false;
      if (ocPrev && tw.varre) gt.drawImage(ocPrev, 0, 0, prevCols, ocPrev.height, geo.t0, geo.s0, TT, Sl);
      if (front >= 1) gt.drawImage(oc, 0, 0, cols, SS, geo.t0, geo.s0, TT, Sl);
      else { gt.save(); gt.beginPath(); gt.rect(geo.t0, geo.s0, TT * front, Sl); gt.clip(); if (tw.varre) gt.clearRect(geo.t0, geo.s0, TT * front, Sl); gt.drawImage(oc, 0, 0, cols, SS, geo.t0, geo.s0, TT, Sl); gt.restore();
        gt.fillStyle = '#10131A'; gt.fillRect(geo.t0 + TT * front - 1, geo.s0, 1.5, Sl); }
      if (ocPrev && tw.some) { gt.globalAlpha = 1 - ease(tw.some.p); gt.drawImage(ocPrev, 0, 0, prevCols, ocPrev.height, geo.t0, geo.s0, TT, Sl); gt.globalAlpha = 1; }
      cheio = false;
    } else if (faixa[1] > faixa[0]) {
      const a = faixa[0], n = faixa[1] - faixa[0]; if (vert) gt.setTransform(0, dpr, dpr, 0, 0, 0); else gt.setTransform(dpr, 0, 0, dpr, 0, 0); gt.imageSmoothingEnabled = false;
      gt.clearRect(geo.t0, geo.s0 + a / dpr, TT, n / dpr); gt.drawImage(oc, 0, a, cols, n, geo.t0, geo.s0 + a / dpr, TT, n / dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (vert) g.setTransform(0, dpr, dpr, 0, 0, 0);
    // fio branco a cada janeiro
    if (mat.mensal && fio === 'cal' && !tw.onda) { g.fillStyle = 'rgba(255,255,255,.5)'; for (let m = 5; m < cols; m += 12) if (m / cols < front) g.fillRect(fT(m) - .5, geo.s0, 1, Sl); }
    if (mat.mensal && fio === 'idade' && !tw.onda) { g.fillStyle = 'rgba(255,255,255,.5)'; for (let m = 12; m < cols; m += 12) g.fillRect(fT(m) - .5, geo.s0, 1, Sl); }
    if (!mat.mensal) { g.fillStyle = '#fff'; for (let m = 1; m < cols; m++) g.fillRect(fT(m) - 1, geo.s0, 2, Sl); }
    // coluna escolhida ou sob o cursor
    for (const [c, forte] of [[colSel, 1], [colHover, 0]]) if (c >= 0 && c < cols) { g.fillStyle = forte ? 'rgba(16,19,26,.9)' : 'rgba(16,19,26,.55)'; const a = fT(c), b = fT(c + 1); g.fillRect(a - 1, geo.s0, 1, Sl); g.fillRect(b, geo.s0, 1, Sl); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (vert) eixoVert(front); else { eixo(front); rotulosLinha(); }
    ligacoes(); lupa();
    C.on.quadro && C.on.quadro();
  }

  /* ---------- eixo do tempo, régua e marcos (tela larga) ---------- */
  const F = (peso, px) => `${peso} ${px}px "Golos Text", sans-serif`;
  function texto(s, x, yy, o = {}) { g.font = o.f || F(600, 12.5); g.textAlign = o.a || 'left'; g.textBaseline = o.b || 'alphabetic';
    if (o.halo) { g.lineJoin = 'round'; g.lineWidth = o.halo; g.strokeStyle = 'rgba(255,255,255,.94)'; g.strokeText(s, x, yy); } g.fillStyle = o.c || '#3B4252'; g.fillText(s, x, yy); }
  function pilula(s, x, yy, o = {}) { g.font = o.f || F(600, 12.5); const w = g.measureText(s).width, px = o.px == null ? 6 : o.px, ax = o.a === 'right' ? x - w - px : o.a === 'center' ? x - w / 2 - px : x - px, alt = o.h || 18;
    g.fillStyle = o.fundo || 'rgba(255,255,255,.96)'; g.beginPath(); g.roundRect(ax, yy - alt / 2, w + 2 * px, alt, 3); g.fill();
    if (o.borda) { g.strokeStyle = o.borda; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = o.c || '#10131A'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, ax + px, yy + .5); g.textBaseline = 'alphabetic'; return [ax, yy - alt / 2, w + 2 * px, alt]; }
  const rotMes = m => T.MES3[+T.meses[m].slice(5, 7) - 1] + ' ' + T.meses[m].slice(0, 4);
  C.rotCol = c => !mat ? '' : mat.mensal ? (fio === 'idade' ? (c === 0 ? 'mês de estreia' : c + (c === 1 ? ' mês' : ' meses') + ' depois') : rotMes(c)) : mat.cols === 12 ? T.MESL[c] : (T.lojasNomes || [])[c] || '';
  function eixo(front) {
    const cw = (geo.t1 - geo.t0) / cols, base = TOPO - 6, alto = 26;
    // rótulos das colunas
    if (mat.mensal && fio === 'cal') { for (let m = 5; m < cols; m += 12) { if (m / cols > front + .001) break; const yr = T.meses[m].slice(0, 4), x = fT(m) + 4; if (cw * 12 > 34 || (+yr % 2 === 0)) texto(yr, x, 16, { f: F(650, 12.5), c: '#10131A' }); } }
    else if (mat.mensal) { texto('estreia', fT(0) + 4, 16, { f: F(650, 12.5), c: '#10131A' }); for (let m = 12; m < cols - 6; m += 12) if (cw * 12 > 44 || (m / 12) % 2 === 0) texto(m / 12 + (m === 12 ? ' ano' : ' anos'), fT(m) + 4, 16, { f: F(650, 12.5), c: '#10131A' }); }
    else for (let c = 0; c < cols; c++) texto(cols === 12 ? T.MES3[c] : T.lojasNomes[c], fT(c + .5), 16, { f: F(650, 12.5), c: '#10131A', a: 'center' });
    if (tw.abre) { const m = Math.min(cols - 1, Math.floor(cols * front)); texto(T.meses[m].slice(0, 4), cl(fT(m) - 8, 60, W - 8), 62, { f: `700 34px Geologica, sans-serif`, c: '#10131A', a: 'right' }); return; }
    // régua
    const R = regua; let anot = [];
    if (R && R.v) {
      const n = R.v.length, larg = R.tipo === 'ano' ? 12 : 1, col0 = i => R.tipo === 'ano' ? R.col0 + i * 12 : (R.col0 || 0) + i;
      let mx = -Infinity, mn = Infinity; for (const v of R.v) if (v != null) { const d = v - (R.base || 0); if (d > mx) mx = d; if (d < mn) mn = d; } if (R.v2) for (const v of R.v2) if (v != null) { const d = v - (R.base || 0); if (d > mx) mx = d; if (d < mn) mn = d; }
      const div = R.base != null && mn < 0; if (!div) mn = Math.min(0, mn); if (mx <= 0) mx = 1e-9;
      const y0 = base - (div ? alto * (-mn) / (mx - mn) : 0), esc = alto / (mx - (div ? mn : 0));
      for (let i = 0; i < n; i++) { const v = R.v[i]; if (v == null) continue; const d = v - (R.base || 0), c0 = col0(i); if (c0 + larg <= 0 || c0 >= cols) continue; const xa = fT(Math.max(0, c0)), xb = fT(Math.min(cols, c0 + larg)), hh = d * esc;
        const marcado = R.tipo === 'marcos' ? i === marcoSel : false;
        g.fillStyle = R.base != null ? (d >= 0 ? '#E09A0C' : '#1F55C4') : '#3B4252'; if (R.parcial && i === n - 1) g.globalAlpha = .35;
        const fol = larg > 1 ? 1.5 : cw > 4 ? .75 : 0; g.fillRect(xa + fol, hh >= 0 ? y0 - hh : y0, Math.max(1, xb - xa - 2 * fol), Math.max(1, Math.abs(hh))); g.globalAlpha = 1;
        if (R.tipo === 'ano' && xb - xa > 52) anot.push([R.fmt(v), (xa + xb) / 2, hh >= 0 ? y0 - hh - 4 : y0 - 4, 'center', i]);
      }
      if (R.v2) { g.strokeStyle = '#10131A'; g.lineWidth = 1.5; g.beginPath(); let pen = false; for (let i = 0; i < n; i++) { const v = R.v2[i]; if (v == null) { pen = false; continue; } const x = fT(col0(i) + .5), yy = y0 - (v - (R.base || 0)) * esc; pen ? g.lineTo(x, yy) : g.moveTo(x, yy); pen = true; } g.stroke(); }
      if (div || R.base != null) { g.fillStyle = 'rgba(16,19,26,.5)'; g.fillRect(fT(Math.max(0, col0(0))), y0 - .5, fT(Math.min(cols, col0(n - 1) + larg)) - fT(Math.max(0, col0(0))), 1); }
      if (R.tipo !== 'ano') { // anota os extremos (e o último mês cheio)
        let iM = -1, im = -1; for (let i = 0; i < n; i++) { const v = R.v[i]; if (v == null) continue; if (iM < 0 || v > R.v[iM]) iM = i; if (im < 0 || v < R.v[im]) im = i; }
        const marca = new Set(R.anota === 'marca' ? [] : [iM]); if (div && R.anota !== 'marca') marca.add(im); if (R.ult != null) marca.add(R.ult); if (R.marca) R.marca.forEach(i => marca.add(i)); if (R.anota === 'todos') for (let i = 0; i < n; i++) marca.add(i);
        for (const i of marca) { if (i < 0) continue; const v = R.v[i], d = v - (R.base || 0), x = fT(col0(i) + .5); anot.push([R.fmt(v, i), x, d >= 0 ? y0 - d * esc - 4 : y0 - 4, x > geo.t1 - 60 ? 'right' : x < geo.t0 + 60 ? 'left' : 'center', i]); } }
      for (const [s, x, yy, a] of anot) texto(s, a === 'right' ? Math.min(x + 4, geo.t1 - 3) : a === 'left' ? Math.max(x - 4, geo.t0 + 3) : x, Math.max(30, yy), { f: F(700, 11.5), c: '#10131A', a, halo: 3 });
    }
    // marcos: entalhes
    if (mat.mensal && fio === 'cal') { const it = T.ana['24'].dados.itens; g.fillStyle = '#10131A';
      it.forEach((m, k) => { const c = T.meses.indexOf(m.dia.slice(0, 7)); if (c < 0 || (k > 0 && it[k - 1].dia === m.dia)) return; const x = fT(c + .5); g.beginPath(); g.moveTo(x - 3.5, TOPO - 5); g.lineTo(x + 3.5, TOPO - 5); g.lineTo(x, TOPO); g.closePath(); g.fill(); });
      if (regua && regua.tipo === 'marcos' && marcoSel >= 0) { const m = it[marcoSel], a = fT(T.meses.indexOf(m.de)), b = fT(T.meses.indexOf(m.ate) + 1); g.fillStyle = '#10131A'; g.fillRect(a, TOPO - 3, b - a, 3); } }
    // coluna sob o cursor: nome e valor da régua
    const c = colHover >= 0 ? colHover : (lens.on || lens.pin >= 0) && !demo ? lens.col : -1;
    if (c >= 0 && c < cols) { let s = C.rotCol(c); if (R && R.v) { const i = R.tipo === 'ano' ? Math.floor((c - R.col0) / 12) : c - (R.col0 || 0); if (i >= 0 && i < R.v.length && R.v[i] != null) s += ' · ' + R.fmt(R.v[i], i) + (R.curto ? ' ' + R.curto : ''); }
      if (colHover >= 0) s = 'ordenar por ' + s;
      const x = fT(c + .5); pilula(s, cl(x, geo.t0 + 4, geo.t1 - 4), 12, { a: x > geo.t1 - 170 ? 'right' : x < geo.t0 + 170 ? 'left' : 'center', f: F(700, 12), fundo: '#10131A', c: '#fff', h: 20, px: 7 }); }
    if (colSel >= 0 && colSel < cols && colHover < 0 && !(lens.on && lens.col >= 0)) { const x = fT(colSel + .5); pilula('ordenado por ' + C.rotCol(colSel), x, 12, { a: x > geo.t1 - 170 ? 'right' : x < geo.t0 + 170 ? 'left' : 'center', f: F(700, 12), fundo: '#10131A', c: '#fff', h: 20, px: 7 }); }
  }
  function eixoVert(front) {
    const cw = (geo.t1 - geo.t0) / cols;
    if (mat.mensal && fio === 'cal') { for (let m = 5; m < cols; m += 12) { if (m / cols > front) break; const yr = T.meses[m].slice(0, 4); if (cw * 12 > 30 || +yr % 2 === 0) texto(yr, W - 5, fT(m) + 13, { f: F(700, 11.5), c: '#10131A', a: 'right', halo: 3.5 }); } }
    else if (mat.mensal) { for (let m = 12; m < cols; m += 24) texto(m / 12 + (m === 12 ? ' ano' : ' anos'), W - 5, fT(m) + 13, { f: F(700, 11.5), c: '#10131A', a: 'right', halo: 3.5 }); }
    else for (let c = 0; c < cols; c++) texto(cols === 12 ? T.MES3[c] : T.lojasNomes[c], W - 5, fT(c) + 14, { f: F(700, 11.5), c: '#10131A', a: 'right', halo: 3.5 });
    if (tw.abre) { const m = Math.min(cols - 1, Math.floor(cols * front)); texto(T.meses[m].slice(0, 4), W - 12, cl(fT(m) - 6, 40, geo.t1 - 4), { f: `700 30px Geologica, sans-serif`, c: '#10131A', a: 'right', halo: 5 }); return; }
    let fimRot = -9; for (const G of grupos) { const a = G.y0 * W, b = G.y1 * W; g.font = F(650, 10.5); const wr = g.measureText(G.curto || G.nome).width; if (geo.t0 < 20 || (a + b) / 2 - wr / 2 < fimRot + 5 || (a + b) / 2 - wr / 2 < 2) continue; fimRot = (a + b) / 2 + wr / 2; texto(G.curto || G.nome, (a + b) / 2, geo.t0 - 5, { f: F(650, 10.5), a: 'center', c: '#10131A' }); }
    if (colSel >= 0 && colSel < cols) pilula(C.rotCol(colSel), 6, fT(colSel + .5), { a: 'left', f: F(700, 11), fundo: '#10131A', c: '#fff', h: 18 });
  }
  /* anos de estreia na diagonal; nomes dos grupos na margem */
  function rotulosLinha() {
    if (tw.onda || tw.abre) return; const Sl = geo.s1 - geo.s0, cw = (geo.t1 - geo.t0) / cols;
    if (grupos.length) { for (const G of grupos) { const a = geo.s0 + G.y0 * Sl, b = geo.s0 + G.y1 * Sl; if (b - a < 15 || lensS > .3) continue;
      g.font = F(700, 12.5); const wv = G.valor ? g.measureText(G.valor).width + 6 : 0; g.font = F(600, 12.5); const wn = g.measureText(G.nome).width;
      g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect(geo.t0 + 4, b - 20, wn + wv + 12, 17, 3); g.fill();
      texto(G.nome, geo.t0 + 10, b - 7.5, { f: F(600, 12.5), c: '#10131A' }); if (G.valor) texto(G.valor, geo.t0 + 16 + wn, b - 7.5, { f: F(700, 12.5), c: '#10131A' }); } return; }
    if (!rotulosDiag || !mat.mensal || lensS > .3) return;
    let ant = '', primeiro = true;
    for (let r = 0; r < N; r++) { const i = ord[r], a = T.meses[T.ini[i]].slice(0, 4); if (a === ant) continue; ant = a; const yy = geo.s0 + y[i] * Sl + 12;
      if (yy > H - 4) break;
      if (fio === 'cal') { const x = fT(T.ini[i] - desl[i]) - 8, s = primeiro && x > 130 ? 'estreou em ' + a : a; g.font = F(600, 12); if (x - g.measureText(s).width < 6) continue; if (s !== a) primeiro = false; texto(s, x, yy, { f: F(600, 12), a: 'right' }); }
      else { const x = fT(cols - T.ini[i]) + 8; if (x > W - 100) continue; texto((primeiro ? 'estreou em ' : '') + a, x, yy, { f: F(600, 12) }); primeiro = false; } }
  }

  /* do retrato ao fio: uma linha fina liga cada destaque ao lugar dele no tecido */
  function ligacoes() {
    if (vert || !palco.length || tw.onda || tw.t0 || tw.abre) return; const Sl = geo.s1 - geo.s0;
    g.strokeStyle = '#10131A'; g.fillStyle = '#10131A'; g.lineWidth = 1;
    for (const [i, x, yy] of palco) { const r = posto[i], ys = geo.s0 + (fy[r] + fh[r] / 2) / dpr, xs = geo.t0 + 3, xm = (x + geo.t0) / 2;
      g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(xm, yy, xm, ys, geo.t0 - 2, ys); g.stroke(); g.beginPath(); g.arc(xs - 4, ys, 2.5, 0, 7); g.fill(); }
  }

  /* ---------- a lupa por cima: nomes, perfil de preço, ficha de bolso ---------- */
  let caixasRot = [];
  C.caixas = () => caixasRot;
  function lupa() {
    caixasRot = [];
    if (lens.r < 0 || lensS < .5) { C.on.foco && C.on.foco(-1); return; }
    const r0 = lens.r, i0 = ord[r0], M = T.M, cw = (geo.t1 - geo.t0) / cols, a = lensS;
    const sT = r => geo.s0 + fy[r] / dpr, sH = r => fh[r] / dpr;
    // nomes dos fios abertos
    if (!vert) {
      g.globalAlpha = cl((a - .5) * 2, 0, 1);
      for (let r = Math.max(0, r0 - 9); r <= Math.min(N - 1, r0 + 9); r++) { const hh = sH(r); if (hh < 12.5) continue; const i = ord[r], s = T.skins[i], foco = r === r0, yy = sT(r) + hh / 2;
        const ini = mat.mensal ? fT(T.ini[i] - Math.round(desl[i])) : geo.t0; g.font = F(foco ? 700 : 500, foco ? 13.5 : 12.5); let nome = s.titulo; const maxw = 230; if (g.measureText(nome).width > maxw) { while (nome.length > 4 && g.measureText(nome + '…').width > maxw) nome = nome.slice(0, -1); nome += '…'; }
        const w = g.measureText(nome).width; let cx;
        if (ini - 12 - w >= geo.t0 + 8) cx = pilula(nome, ini - 10, yy, { a: 'right', f: g.font, fundo: 'rgba(255,255,255,0)', c: foco ? '#10131A' : '#3B4252', px: 0 });
        else cx = pilula(nome, geo.t0 + 6 + 6, yy, { f: g.font, c: foco ? '#10131A' : '#3B4252', h: Math.min(18, hh - 2) });
        caixasRot.push(cx); }
      g.globalAlpha = 1;
    }
    // perfil de preço do fio em foco, na faixa aberta
    let ra = r0, rb = r0; while (ra > 0 && sH(ra - 1) > 10) ra--; while (rb < N - 1 && sH(rb + 1) > 10) rb++;
    const sA = sT(ra) + 5, sB = sT(rb) + sH(rb) - 5;
    if (mat.mensal && sB - sA > 40) {
      const sh = Math.round(desl[i0]); let lo = Infinity, hi = 0; for (let m = T.ini[i0]; m < M; m++) { const p = T.P[i0 * M + m]; if (p > 0) { if (p < lo) lo = p; if (p > hi) hi = p; } }
      if (hi > 0) { if (hi / lo < 1.5) { const md = Math.sqrt(hi * lo); lo = md / 1.25; hi = md * 1.25; } const ll = Math.log(lo), lh = Math.log(hi), pos = p => sB - (Math.log(p) - ll) / (lh - ll) * (sB - sA);
        const traca = () => { g.beginPath(); let pen = false; for (let m = T.ini[i0]; m < M; m++) { const p = T.P[i0 * M + m]; if (!(p > 0)) { pen = false; continue; } const [x, yy] = P(fT(m - sh + .5), pos(p)); pen ? g.lineTo(x, yy) : g.moveTo(x, yy); pen = true; } g.stroke(); };
        g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 5; traca(); g.strokeStyle = '#10131A'; g.lineWidth = 1.9; traca();
        const m = lens.col >= 0 ? lens.col + sh : -1;
        if (m >= T.ini[i0] && m < M && T.P[i0 * M + m] > 0) { const [x, yy] = P(fT(m - sh + .5), pos(T.P[i0 * M + m])); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, yy, 5.5, 0, 7); g.fill(); g.fillStyle = '#10131A'; g.beginPath(); g.arc(x, yy, 3.5, 0, 7); g.fill(); }
        if (!vert) { const fm = T.fmt ? T.fmt.din : v => v.toFixed(2); pilula(fm(hi, M - 1), geo.t1 - 6, sA + 4, { a: 'right', f: F(600, 11.5), h: 16 }); pilula(fm(lo, M - 1) + ' · escala log', geo.t1 - 6, sB - 4, { a: 'right', f: F(600, 11.5), h: 16 }); }
        g.globalAlpha = 1; }
    }
    // moldura fina do fio em foco
    { const [x, yy] = P(geo.t0, sT(r0)), tam = P(geo.t1 - geo.t0, sH(r0)); g.strokeStyle = '#10131A'; g.lineWidth = 1.25; const ini = mat.mensal ? fT(T.ini[i0] - Math.round(desl[i0])) : geo.t0; const q = P(ini, sT(r0)); g.strokeRect(q[0] - .5, q[1] - .5, vert ? tam[0] : geo.t1 - ini + 1, vert ? geo.t1 - ini + 1 : tam[1]); }
    // valores nas células quando o tecido tem poucas colunas (lojas)
    if (!mat.mensal && mat.bruto && !vert && sH(r0) > 14) for (let c = 0; c < cols; c++) { const v = mat.bruto[i0 * cols + c]; if (v > 0) pilula(T.fmt.din(v, M - 1), fT(c + .5), sT(r0) + sH(r0) / 2, { a: 'center', f: F(700, 12), h: 17 }); }
    const foc = P(lens.col >= 0 ? fT(lens.col + .5) : geo.t0, sT(r0) + sH(r0) / 2);
    C.on.foco && C.on.foco(i0, lens.col, foc[0], foc[1], sA, sB, demo);
  }

  /* ---------- quem está onde ---------- */
  C.inicioEm = (yTela, alvo) => { // x onde o tecido começa nessa altura (modo triângulo)
    const Sl = geo.s1 - geo.s0, f = (yTela - geo.s0) / Sl; if (f < 0) return alvo === 'dir' ? W : 0; const r = cl(Math.floor(f * N), 0, N - 1), i = ord[r], cwA = (geo.t1 - (modo === 'aperta' ? C.aperto() : 0)) / T.M;
    return alvo === 'dir' ? (T.M - T.ini[i]) * cwA : T.ini[i] * cwA; };
  C.livreVert = yTela => { // tela estreita: fração da largura já ocupada por skins nesse mês
    const c = cl(Math.floor((yTela - 0) / ((geo.t1 - 0) / T.M)), 0, T.M - 1); let n = 0; for (let i = 0; i < N; i++) if (T.ini[i] <= c) n++; return n / N * W; };
  C.posSkin = i => { const Sl = geo.s1 - geo.s0; return P(mat && mat.mensal ? fT(T.ini[i] - desl[i]) : geo.t0, geo.s0 + (y[i] + h[i] / 2) * Sl); };

  /* ---------- gestos ---------- */
  function eventos() {
    const emTecido = (x, yy) => vert ? yy >= geo.t0 && yy < geo.t1 : yy >= geo.s0 && x >= geo.t0;
    const col = (x, yy) => cl(Math.floor(((vert ? yy : x) - geo.t0) / ((geo.t1 - geo.t0) / cols)), 0, cols - 1);
    const move = e => {
      const x = e.clientX, yy = e.clientY; lens.tec = false;
      if (tw.abre) return;
      if (!vert && yy < geo.s0) { lens.on = false; const c = x >= geo.t0 ? col(x, yy) : -1; if (c !== colHover) { colHover = c; } cv.style.cursor = c >= 0 ? 'pointer' : 'default'; pede(); return; }
      colHover = -1;
      if (emTecido(x, yy)) { lens.on = true; demo = false; lens.c = (vert ? x : yy) - geo.s0; lens.col = col(x, yy); lens.x = x; lens.yy = yy; cv.style.cursor = 'crosshair'; C.on.gesto && C.on.gesto(); }
      else { lens.on = false; cv.style.cursor = 'default'; }
      pede();
    };
    let toque = null;
    cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { toque = { x: e.clientX, y: e.clientY, t: performance.now(), jaFoco: C.focoAtual() }; cv.setPointerCapture(e.pointerId); move(e); } });
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || toque) move(e); });
    cv.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; const f = lens.on ? ord[rankFinal(lens.c * dpr)] : -1; toque = null; if (f >= 0) { lens.pin = f; lens.on = false; C.on.toque && C.on.toque(f, lens.col); } pede(); });
    cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; lens.on = false; colHover = -1; pede(); });
    cv.addEventListener('click', e => {
      if (tw.abre) { delete tw.abre; cheio = true; C.on.assenta && C.on.assenta(); pede(); return; }
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const x = e.clientX, yy = e.clientY;
      if (!vert && yy < geo.s0) { if (x >= geo.t0) C.on.coluna && C.on.coluna(col(x, yy)); return; }
      if (emTecido(x, yy) && !tw.onda) C.on.skin && C.on.skin(ord[lens.r >= 0 ? lens.r : rankFinal(((vert ? x : yy) - geo.s0) * dpr)]);
    });
    cv.addEventListener('keydown', e => {
      const k = e.key; if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Home', 'End', 'PageUp', 'PageDown'].includes(k)) return; e.preventDefault();
      if (tw.abre) { delete tw.abre; cheio = true; C.on.assenta && C.on.assenta(); }
      let r = lens.r >= 0 ? lens.r : lens.pin >= 0 ? posto[lens.pin] : 0; if (lens.col < 0) lens.col = cols - 1;
      const dS = vert ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 }, dT = vert ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
      if (k in dS) r += dS[k] * (e.shiftKey ? 10 : 1); else if (k in dT) lens.col = cl(lens.col + dT[k] * (e.shiftKey ? 12 : 1), 0, cols - 1);
      else if (k === 'PageUp') r -= 50; else if (k === 'PageDown') r += 50; else if (k === 'Home') r = 0; else if (k === 'End') r = N - 1;
      else if (k === 'Enter') { C.on.skin && C.on.skin(ord[cl(r, 0, N - 1)]); return; } else if (k === ' ') { C.on.coluna && C.on.coluna(lens.col); return; }
      r = cl(r, 0, N - 1); lens.on = false; lens.pin = ord[r]; lens.tec = true; demo = false; C.on.gesto && C.on.gesto(); pede();
    });
    cv.addEventListener('blur', () => { if (lens.tec) { lens.tec = false; if (!C.on.fixo || !C.on.fixo()) lens.pin = -1; pede(); } });
  }
  C.pulaAbertura = () => { if (tw.abre) { delete tw.abre; cheio = true; pede(); } };
})();
