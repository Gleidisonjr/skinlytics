/* O palco: um canvas que sabe desenhar bolhas, corrida de barras, linhas, áreas e colunas */
(function () {
  const K = window.K, S = K.S;
  const TINTA = '#14181F', TINTA2 = '#5A6472', GRADE = '#E9ECF1', FRACO = '#EEF0F4';
  const FD = '"Saira Condensed", "Arial Narrow", sans-serif', FT = '"IBM Plex Sans", system-ui, sans-serif';
  let cv, ctx, W = 0, H = 0, DPR = 1, pl, pr, pt, pb, pw, ph, estreito = false;
  let cap = 0, tx, ty, tr, ta, sx, sy, sr, sa, ox, oy, or_, oa, cor, passa;
  let nAtual = 0, blend0 = -1, sujo = true, animando = false, rotulos = [], rotT = 0, hits = [], reduz = false;
  const R = { itens: new Map(), max: 0 };
  const P = K.palco = { hover: -1, hoverM: -1 };

  function aloca(n) { if (n <= cap) return; cap = n; const f = () => new Float32Array(n);
    [tx, ty, tr, ta, sx, sy, sr, sa, ox, oy, or_, oa] = [f(), f(), f(), f(), f(), f(), f(), f(), f(), f(), f(), f()]; cor = new Uint8Array(n); passa = new Uint8Array(n).fill(1); }

  P.init = function (canvas) { cv = canvas; ctx = cv.getContext('2d'); aloca(K.N); reduz = matchMedia('(prefers-reduced-motion: reduce)').matches; P.reduz = reduz; P.resize(); requestAnimationFrame(quadro); };
  P.resize = function () { const r = cv.parentElement.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(160, r.height); DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px'; estreito = W < 620;
    pl = estreito ? 44 : 64; pr = estreito ? 12 : 26; pt = estreito ? 30 : 40; pb = estreito ? 34 : 46; pw = W - pl - pr; ph = H - pt - pb; sujo = true; };
  P.suja = () => { sujo = true; };
  P.estreito = () => estreito;
  P.trocaLente = function (ant, nova) {
    if (nova.hoje) aloca(K.HN);
    const mesmo = ant && ant.modo === 'bolhas' && nova.modo === 'bolhas' && !!ant.hoje === !!nova.hoje;
    if (mesmo && !reduz) { ox.set(sx); oy.set(sy); or_.set(sr); oa.set(sa); blend0 = performance.now(); } else { blend0 = -2; }
    R.itens.clear(); R.max = 0; P.hover = -1; rotT = 0; sujo = true;
  };

  /* escalas */
  const norma = (tipo, d) => { if (tipo === 'log') { const a = Math.log(d[0]), k = 1 / (Math.log(d[1]) - a); return v => v > 0 ? (Math.log(v) - a) * k : -1; } const k = 1 / (d[1] - d[0]); return v => (v - d[0]) * k; };
  const prende = v => v < -0.015 ? -0.015 : v > 1.015 ? 1.015 : v;
  function ticksLog(d, px) { const out = []; const a = Math.floor(Math.log10(d[0])), b = Math.ceil(Math.log10(d[1])); const dec = px / (Math.log10(d[1]) - Math.log10(d[0]));
    const subs = dec > 150 ? [1, 2, 5] : dec > 70 ? [1, 3] : [1];
    for (let e = a; e <= b; e++) for (const s of subs) { const v = s * Math.pow(10, e); if (v >= d[0] * 0.999 && v <= d[1] * 1.001) out.push(+v.toPrecision(3)); } return out; }
  function ticksLin(a, b, n) { const bruto = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(bruto))), q = bruto / p, passo = (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; const out = []; for (let v = Math.ceil(a / passo) * passo; v <= b + passo * 1e-6; v += passo) out.push(+v.toPrecision(10)); return out; }
  const raio = g => { const k = Math.min(pw, ph) * (estreito ? 0.06 : 0.05); const r = Math.sqrt(Math.max(g, 0) / 6e5) * k; return r < 1.25 ? 1.25 : r > k * 1.8 ? k * 1.8 : r; };
  const paleta = L => L.cor === 'sobe' || L.cor === 'doze' ? K.SOBE : L.cor === 'loja' ? K.LOJAS : K.RAR;
  P.paleta = paleta;

  /* ---------- bolhas ---------- */
  function calcBolhas(L) {
    const hoje = !!L.hoje, n = hoje ? K.HN : K.N; nAtual = n;
    const t = S.t, m0 = Math.floor(t), m1 = Math.min(m0 + 1, K.ULT), f = hoje ? 0 : t - m0;
    const nx = norma(L.x.tipo, L.x.dom()), ny = norma(L.y.tipo, L.y.dom());
    const fx = L.x.f, fy = L.y.f, fr = L.r || ((i, m) => K.P[i * K.M + m] * K.V[i * K.M + m]);
    const modoCor = L.cor, rar = hoje ? K.H.rar : K.RARI;
    for (let i = 0; i < n; i++) {
      if (L.so && !L.so(i)) { ta[i] = 0; continue; }
      const x0 = fx(i, m0), y0 = fy(i, m0), ok0 = x0 === x0 && y0 === y0;
      let X, Y, g, cres = 1, xv = x0, yv = y0;
      if (f > 0) {
        const x1 = fx(i, m1), y1 = fy(i, m1), ok1 = x1 === x1 && y1 === y1;
        if (ok0 && ok1) { const a = nx(x0), b = ny(y0); X = a + (nx(x1) - a) * f; Y = prende(b) + (prende(ny(y1)) - prende(b)) * f; const g0 = fr(i, m0); g = g0 + (fr(i, m1) - g0) * f; if (f > .5) { xv = x1; yv = y1; } }
        else if (ok0) { X = nx(x0); Y = ny(y0); g = fr(i, m0); cres = 1 - f; }
        else if (ok1) { X = nx(x1); Y = ny(y1); g = fr(i, m1); cres = f; xv = x1; yv = y1; }
        else { ta[i] = 0; continue; }
      } else { if (!ok0) { ta[i] = 0; continue; } X = nx(x0); Y = ny(y0); g = fr(i, m0); }
      tx[i] = pl + prende(X) * pw; ty[i] = pt + (1 - prende(Y)) * ph; tr[i] = raio(g) * Math.sqrt(cres); ta[i] = cres < 1 ? Math.max(.15, cres) : 1;
      cor[i] = modoCor === 'raridade' ? rar[i] : modoCor === 'sobe' ? K.corSobe(i, yv) : modoCor === 'doze' ? K.corDoze(i, yv, xv) : K.H.bar[i];
    }
    // filtros
    const fl = S.filtro, temF = K.temFiltro();
    if (temF) { const arma = hoje ? K.H.arma : K.ARMA; const mm = Math.round(t);
      for (let i = 0; i < n; i++) { let ok = 1;
        if (fl.arma >= 0 && arma[i] !== fl.arma) ok = 0; else if (fl.rar.size && !fl.rar.has(rar[i])) ok = 0;
        else if (fl.versao >= 0 && (hoje ? K.H.v[i] : K.ST[i]) !== fl.versao) ok = 0;
        else if (fl.preco) { const p = hoje ? K.H.menor[i] / 100 : K.P[i * K.M + mm]; if (!(p >= fl.preco[0] && p < fl.preco[1])) ok = 0; }
        passa[i] = ok; } } else passa.fill(1, 0, n);
    P.temF = temF;
  }
  function mistura(agora) {
    const n = nAtual; let e = 1;
    if (blend0 === -2) { blend0 = agora; ox.set(tx); oy.set(ty); or_.set(tr); oa.fill(0); }
    if (blend0 >= 0) { const k = (agora - blend0) / 750; if (k >= 1) blend0 = -1; else { e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; animando = true; } }
    if (e >= 1) { sx.set(tx); sy.set(ty); sr.set(tr); sa.set(ta); return; }
    for (let i = 0; i < n; i++) { const a0 = oa[i], a1 = ta[i];
      if (a0 > 0 && a1 > 0) { sx[i] = ox[i] + (tx[i] - ox[i]) * e; sy[i] = oy[i] + (ty[i] - oy[i]) * e; sr[i] = or_[i] + (tr[i] - or_[i]) * e; sa[i] = a0 + (a1 - a0) * e; }
      else if (a1 > 0) { sx[i] = tx[i]; sy[i] = ty[i]; sr[i] = tr[i]; sa[i] = a1 * e; }
      else if (a0 > 0) { sx[i] = ox[i]; sy[i] = oy[i]; sr[i] = or_[i]; sa[i] = a0 * (1 - e); } else sa[i] = 0; }
  }
  function eixos(L) {
    ctx.font = (estreito ? '11px ' : '12px ') + FT; ctx.lineWidth = 1;
    const xd = L.x.dom(), yd = L.y.dom(), nx = norma(L.x.tipo, xd), ny = norma(L.y.tipo, yd);
    const xt = L.x.ticks || (L.x.tipo === 'log' ? ticksLog(xd, pw) : ticksLin(xd[0], xd[1], 6)), yt = L.y.ticks || (L.y.tipo === 'log' ? ticksLog(yd, ph) : ticksLin(yd[0], yd[1], 5));
    ctx.strokeStyle = GRADE; ctx.fillStyle = TINTA2; ctx.beginPath();
    for (const v of xt) { const x = Math.round(pl + nx(v) * pw) + .5; ctx.moveTo(x, pt); ctx.lineTo(x, pt + ph); }
    for (const v of yt) { const y = Math.round(pt + (1 - ny(v)) * ph) + .5; ctx.moveTo(pl, y); ctx.lineTo(pl + pw, y); }
    ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; let ult = -99;
    for (const v of xt) { const x = pl + nx(v) * pw, s = L.x.fmtT(v), w = ctx.measureText(s).width; const xx = Math.min(x, W - w / 2 - 2); if (xx - w / 2 < ult + 8) continue; ctx.fillText(s, xx, pt + ph + 7); ult = xx + w / 2; }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const v of yt) ctx.fillText(L.y.fmtT(v), pl - 7, pt + (1 - ny(v)) * ph);
    // títulos dos eixos
    ctx.fillStyle = TINTA; ctx.font = '500 ' + (estreito ? '11px ' : '12.5px ') + FT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('↑ ' + L.y.rot(), estreito ? 6 : pl, pt - (estreito ? 12 : 16));
    ctx.textAlign = 'right'; ctx.fillText(L.x.rot() + ' →', pl + pw, H - (estreito ? 4 : 8));
    // linhas de referência
    ctx.strokeStyle = TINTA; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; ctx.fillStyle = TINTA; ctx.font = '500 11.5px ' + FT;
    if (L.ref != null) { const y = Math.round(pt + (1 - ny(L.ref)) * ph) + .5; ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + pw, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(L.refRot || '', pl + pw - 4, y - 5); }
    if (L.diag) { const a = Math.max(xd[0], yd[0]), b = Math.min(xd[1], yd[1]); ctx.beginPath(); ctx.moveTo(pl + nx(a) * pw, pt + (1 - ny(a)) * ph); ctx.lineTo(pl + nx(b) * pw, pt + (1 - ny(b)) * ph); ctx.stroke();
      const q = a * Math.pow(b / a, .04); ctx.save(); ctx.translate(pl + nx(q) * pw, pt + (1 - ny(q)) * ph); ctx.rotate(-Math.atan2(ph * (ny(b) - ny(a)), pw * (nx(b) - nx(a)))); ctx.textAlign = 'left'; ctx.fillText('mesmo preço de um ano antes', 8, 16); ctx.restore(); }
    ctx.setLineDash([]);
  }
  function marcaDagua(hoje) {
    ctx.save(); ctx.fillStyle = FRACO; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    const m = Math.min(K.ULT, Math.floor(S.t + 1e-6)), [ano, mes] = K.base.meses[m].split('-');
    const tam = Math.min(ph * 0.46, pw * 0.3);
    ctx.font = '700 ' + tam + 'px ' + FD; const x = pl + pw - 10, y = pt + ph - 8;
    if (hoje) { ctx.fillText('2026', x, y); ctx.font = '600 ' + tam * 0.22 + 'px ' + FD; ctx.fillStyle = '#DDE1E7'; ctx.fillText('22 DE DEZEMBRO', x - 4, y - tam * 0.9); }
    else { ctx.fillText(ano, x, y); ctx.font = '600 ' + tam * 0.22 + 'px ' + FD; ctx.fillStyle = '#DDE1E7'; ctx.fillText(K.MESES[+mes - 1].toUpperCase(), x - 4, y - tam * 0.9); }
    ctx.restore();
  }
  function ponto(L, i, m) { const x = L.x.f(i, m), y = L.y.f(i, m); if (!(x === x && y === y)) return null; const nx = norma(L.x.tipo, L.x.dom()), ny = norma(L.y.tipo, L.y.dom()); return [pl + prende(nx(x)) * pw, pt + (1 - prende(ny(y))) * ph]; }
  function rastro(L, i, pal) {
    if (L.hoje || sa[i] <= 0) return; const m1 = Math.floor(S.t); const nx = norma(L.x.tipo, L.x.dom()), ny = norma(L.y.tipo, L.y.dom());
    ctx.strokeStyle = pal[cor[i]].esc; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.globalAlpha = .85; ctx.beginPath(); let ini = false; const anos = [];
    for (let m = K.NAS[i]; m <= m1; m++) { const x = L.x.f(i, m), y = L.y.f(i, m); if (!(x === x && y === y)) continue; const X = pl + prende(nx(x)) * pw, Y = pt + (1 - prende(ny(y))) * ph; if (!ini) { ctx.moveTo(X, Y); ini = true; } else ctx.lineTo(X, Y); if (m % 12 === 5) anos.push([X, Y, m]); }
    if (ini) ctx.lineTo(sx[i], sy[i]); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = pal[cor[i]].esc; ctx.font = '600 11px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; let ux = -99, uy = -99;
    for (const [X, Y, m] of anos) { ctx.beginPath(); ctx.arc(X, Y, 2.4, 0, 6.3); ctx.fill(); if (Math.hypot(X - ux, Y - uy) > 30 && Math.hypot(X - sx[i], Y - sy[i]) > 26) { haloTxt("'" + K.base.meses[m].slice(2, 4), X, Y - 4); ux = X; uy = Y; } }
  }
  function haloTxt(s, x, y) { ctx.save(); ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.restore(); ctx.fillText(s, x, y); }
  function desenhaBolhas(L, agora) {
    calcBolhas(L); mistura(agora);
    const n = nAtual, pal = paleta(L), hoje = !!L.hoje;
    marcaDagua(hoje); eixos(L);
    ctx.save(); ctx.beginPath(); ctx.rect(pl - 14, pt - 14, pw + 28, ph + 28); ctx.clip();
    if (P.temF) { ctx.fillStyle = '#C4CAD3'; ctx.globalAlpha = .35; for (let i = 0; i < n; i++) if (sa[i] > 0 && !passa[i]) ctx.fillRect(sx[i] - 1, sy[i] - 1, 2, 2); }
    const ordem = L.cor === 'raridade' ? [0, 1, 2, 3, 4, 5, 6] : L.cor === 'loja' ? [0, 1, 4, 2, 3] : [1, 2, 0];
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = .8;
    const base = hoje ? .5 : .55;
    for (const c of ordem) { if (!pal[c]) continue; ctx.fillStyle = pal[c].cor;
      for (let i = 0; i < n; i++) { if (cor[i] !== c || sa[i] <= 0 || !passa[i]) continue; const r = sr[i]; ctx.globalAlpha = base * sa[i];
        if (r < 2.1) { ctx.fillRect(sx[i] - r, sy[i] - r, r * 2, r * 2); continue; }
        ctx.beginPath(); ctx.arc(sx[i], sy[i], r, 0, 6.2832); ctx.fill(); if (r > 4.5) { ctx.globalAlpha = sa[i] * .9; ctx.stroke(); } } }
    ctx.globalAlpha = 1;
    // nascimentos: um anel que se abre
    if (!hoje && !reduz && S.tocando) { ctx.lineWidth = 1.5; for (let i = 0; i < n; i++) { if (ta[i] > 0 && ta[i] < 1 && passa[i] && K.NAS[i] === Math.floor(S.t) + 1) { ctx.strokeStyle = pal[cor[i]].cor; ctx.globalAlpha = 1 - ta[i]; ctx.beginPath(); ctx.arc(sx[i], sy[i], sr[i] + 3 + ta[i] * 10, 0, 6.3); ctx.stroke(); } } ctx.globalAlpha = 1; }
    // rastros e destaques
    const fix = hoje ? S.fixH : S.fix;
    for (const i of fix) rastro(L, i, pal);
    for (const i of fix) { if (sa[i] <= 0) continue; ctx.globalAlpha = 1; ctx.fillStyle = pal[cor[i]].cor; ctx.beginPath(); ctx.arc(sx[i], sy[i], Math.max(sr[i], 4), 0, 6.3); ctx.fill(); ctx.strokeStyle = TINTA; ctx.lineWidth = 2; ctx.stroke(); }
    if (P.hover >= 0 && sa[P.hover] > 0) { const i = P.hover; ctx.strokeStyle = TINTA; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx[i], sy[i], Math.max(sr[i], 3) + 2.5, 0, 6.3); ctx.stroke(); }
    ctx.restore();
    // rótulos diretos: fixadas + as maiores bolhas
    if (agora - rotT > 450 || !S.tocando) { rotT = agora; const top = []; const vistos = new Set(); const lim = estreito ? 4 : 7;
      for (let i = 0; i < n; i++) { if (sa[i] < .9 || !passa[i]) continue; const r = sr[i]; if (top.length < lim || r > top[top.length - 1][0]) { const sk = hoje ? K.H.s[i] : K.SK[i]; if (vistos.has(sk)) continue; top.push([r, i]); top.sort((a, b) => b[0] - a[0]); if (top.length > lim) { top.pop(); } vistos.clear(); top.forEach(z => vistos.add(hoje ? K.H.s[z[1]] : K.SK[z[1]])); } }
      rotulos = top.map(z => z[1]); }
    const caixas = []; ctx.textBaseline = 'middle';
    const poe = (i, forte) => { if (sa[i] <= 0.3) return; const s = hoje ? K.base.skins[K.H.s[i]][1] || K.base.armas[K.H.arma[i]] : K.nomeCurto(i); ctx.font = (forte ? '600 13px ' : '500 12px ') + FT; const w = ctx.measureText(s).width; const r = Math.max(sr[i], 3);
      let x = sx[i] + r + 6, y = sy[i], al = 'left'; if (x + w > W - 4) { x = sx[i] - r - 6; al = 'right'; } const bx = al === 'left' ? x : x - w, cx = [bx - 2, y - 9, bx + w + 2, y + 9];
      if (!forte) for (const c of caixas) if (cx[0] < c[2] && cx[2] > c[0] && cx[1] < c[3] && cx[3] > c[1]) return; caixas.push(cx); ctx.textAlign = al; ctx.fillStyle = forte ? TINTA : '#3A424E'; haloTxt(s, x, y); };
    for (const i of fix) poe(i, true); if (P.hover >= 0 && !fix.includes(P.hover)) poe(P.hover, true);
    if (blend0 < 0) for (const i of rotulos) if (!fix.includes(i) && i !== P.hover) poe(i, false);
  }
  function acertaBolha(x, y) { let melhor = -1, mr = 1e9; const n = nAtual; for (let i = 0; i < n; i++) { if (sa[i] <= 0.3 || !passa[i]) continue; const dx = sx[i] - x; if (dx > 60 || dx < -60) continue; const dy = sy[i] - y, r = sr[i] < 3 ? 3 : sr[i], d = Math.sqrt(dx * dx + dy * dy); if (d <= r + 5) { const nota = r + (d > r ? (d - r) * 3 : 0); if (nota < mr) { mr = nota; melhor = i; } } } return melhor; }

  /* ---------- corrida de barras ---------- */
  function desenhaCorrida(L) {
    const hoje = !!L.hoje, n = hoje ? K.HN : K.N, NB = estreito ? Math.max(6, Math.min(10, Math.floor(ph / 50))) : (ph < 420 ? 10 : 12);
    const t = S.t, m0 = Math.floor(t), m1 = Math.min(m0 + 1, K.ULT), f = hoje ? 0 : t - m0, val = L.val, skOf = hoje ? K.H.s : K.SK;
    // os maiores valores (até 90 candidatos), depois uma versão por skin
    const cand = []; let piso = -Infinity; const fl = S.filtro, temF = K.temFiltro(), arma = hoje ? K.H.arma : K.ARMA, rar = hoje ? K.H.rar : K.RARI;
    for (let i = 0; i < n; i++) { let v = val(i, m0); if (f > 0) { const v1 = val(i, m1); if (v === v && v1 === v1) v = v > 0 && v1 > 0 ? Math.exp(Math.log(v) + (Math.log(v1) - Math.log(v)) * f) : v + (v1 - v) * f; else if (v1 === v1) v = v1 * f; else if (v === v) v = v * (1 - f); }
      if (!(v > piso) || !(v > 0)) continue;
      if (temF) { if (fl.arma >= 0 && arma[i] !== fl.arma) continue; if (fl.rar.size && !fl.rar.has(rar[i])) continue; if (fl.versao >= 0 && (hoje ? K.H.v[i] : K.ST[i]) !== fl.versao) continue; }
      cand.push([v, i]); if (cand.length > 180) { cand.sort((a, b) => b[0] - a[0]); cand.length = 90; piso = cand[89][0]; } }
    cand.sort((a, b) => b[0] - a[0]); const top = [], vistos = new Set();
    for (const c of cand) { if (L.porSkin !== false) { if (vistos.has(skOf[c[1]])) continue; vistos.add(skOf[c[1]]); } top.push(c); if (top.length === NB) break; }
    const mx = top.length ? top[0][0] : 1; R.max = R.max && !reduz ? R.max + (mx - R.max) * .18 : mx;
    const k = reduz || !S.tocando && Math.abs(R.max - mx) < mx * 0.002 && false ? 1 : .2;
    for (const e of R.itens.values()) { e.ty = NB + .6; e.tA = 0; }
    top.forEach((c, r) => { let e = R.itens.get(c[1]); if (!e) { e = { y: R.itens.size ? NB + .6 : r, a: R.itens.size ? 0 : 1 }; R.itens.set(c[1], e); } e.ty = r; e.tA = 1; e.v = c[0]; });
    let mexe = Math.abs(R.max - mx) > mx * 0.003;
    for (const [id, e] of R.itens) { if (reduz) { e.y = e.ty; e.a = e.tA; } else { e.y += (e.ty - e.y) * k; e.a += (e.tA - e.a) * .25; } if (Math.abs(e.ty - e.y) > .01 || Math.abs(e.tA - e.a) > .02) mexe = true; else { e.y = e.ty; e.a = e.tA; } if (e.tA === 0 && e.a < .03) R.itens.delete(id); }
    if (mexe) animando = true;
    marcaDagua(hoje);
    const calha = estreito ? 0 : Math.min(250, pw * .34), x0 = (estreito ? 30 : pl - 30) + calha, larg = W - x0 - (estreito ? 78 : 110), rh = Math.min(estreito ? 52 : 56, (ph + 10) / NB), bh = estreito ? 16 : Math.min(26, rh * .6);
    // grade
    ctx.font = (estreito ? '11px ' : '12px ') + FT; ctx.fillStyle = TINTA2; ctx.strokeStyle = GRADE; ctx.lineWidth = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (const v of ticksLin(0, R.max, estreito ? 3 : 5)) { const x = Math.round(x0 + v / R.max * larg) + .5; ctx.beginPath(); ctx.moveTo(x, pt); ctx.lineTo(x, pt + NB * rh); ctx.stroke(); if (v > 0) ctx.fillText(L.fmt(v).replace(/,00$/, ''), x, pt - 3); }
    ctx.fillStyle = TINTA; ctx.font = '500 ' + (estreito ? '11px ' : '12.5px ') + FT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(L.rot(), estreito ? 6 : x0, H - (estreito ? 6 : 10), W - x0 - 10);
    hits = []; const fix = hoje ? S.fixH : S.fix;
    for (const [id, e] of R.itens) { const y = pt + e.y * rh + (estreito ? 16 : (rh - bh) / 2), w = Math.max(2, e.v / R.max * larg); if (y > pt + NB * rh + 4) continue; ctx.globalAlpha = Math.max(0, Math.min(1, e.a));
      const c = K.RAR[rar[id]]; ctx.fillStyle = c.cor; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y, w, bh, [0, 4, 4, 0]); else ctx.rect(x0, y, w, bh); ctx.fill();
      if (fix.includes(id) || P.hover === id) { ctx.strokeStyle = TINTA; ctx.lineWidth = 2; ctx.stroke(); }
      const im = e.a > .5 && w > 60 ? K.mini(skOf[id]) : null; if (im) { const ih = bh - 4, iw = Math.min(ih * im.naturalWidth / im.naturalHeight, 44); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 + 3, y + 2, iw + 6, ih, 3); else ctx.rect(x0 + 3, y + 2, iw + 6, ih); ctx.fill(); ctx.drawImage(im, x0 + 6, y + 2, iw, ih); }
      const nm = hoje ? K.hNome(id) : K.nome(id), sf = hoje ? K.hSufixo(id) : K.DESG_AB[K.W[id]] + (K.ST[id] ? ', StatTrak' : '');
      ctx.textBaseline = 'middle';
      if (estreito) { ctx.textAlign = 'left'; ctx.fillStyle = TINTA; ctx.font = '600 12px ' + FT; ctx.fillText(nm, x0, y - 8, W - x0 - 60); const nw = Math.min(ctx.measureText(nm).width, W - x0 - 60); ctx.fillStyle = TINTA2; ctx.font = '11px ' + FT; ctx.fillText(sf, x0 + nw + 6, y - 8);
        ctx.fillStyle = TINTA2; ctx.font = '700 15px ' + FD; ctx.textAlign = 'right'; ctx.fillText(Math.round(e.y) + 1, x0 - 8, y + bh / 2 - 4); }
      else { ctx.textAlign = 'right'; ctx.fillStyle = TINTA2; ctx.font = '11.5px ' + FT; const sw = ctx.measureText(sf).width; ctx.fillText(sf, x0 - 10, y + bh / 2 + 1); ctx.fillStyle = TINTA; ctx.font = '600 13.5px ' + FT; ctx.fillText(nm, x0 - 16 - sw, y + bh / 2 + 1, calha - sw - 34);
        ctx.fillStyle = '#A3ABB7'; ctx.font = '700 16px ' + FD; ctx.textAlign = 'left'; ctx.fillText(Math.round(e.y) + 1, x0 - calha - 4, y + bh / 2 + 1); }
      ctx.fillStyle = TINTA; ctx.font = '600 ' + (estreito ? '14px ' : '16px ') + FD; ctx.textAlign = 'left'; ctx.fillText(L.fmt(e.v), x0 + w + 7, y + bh / 2 + 1);
      hits.push([x0 - calha, y - (estreito ? 16 : 4), x0 + w + 90, y + bh + 4, id]); }
    ctx.globalAlpha = 1;
  }

  /* ---------- séries no tempo: linhas, áreas, colunas ---------- */
  const xm = (L, m) => pl + (m - L.de) / (K.ULT - L.de) * pw;
  function gradeTempo(L) { ctx.font = (estreito ? '11px ' : '12px ') + FT; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.strokeStyle = GRADE; ctx.lineWidth = 1; ctx.fillStyle = TINTA2;
    const passo = pw / ((K.ULT - L.de) / 12) < 46 ? 2 : 1;
    for (let a = 2014; a <= 2026; a++) { const m = (a - 2013) * 12 - 7; if (m < L.de) continue; const x = Math.round(xm(L, m)) + .5; ctx.beginPath(); ctx.moveTo(x, pt); ctx.lineTo(x, pt + ph); ctx.stroke(); if ((a - 2014) % passo === 0) ctx.fillText(a, x, pt + ph + 7); } }
  function marcosTempo(L) { ctx.save(); ctx.font = '500 11px ' + FT; ctx.textBaseline = 'top';
    for (const z of K.marcos) { if (z.tipo !== 'marco' || z.m <= L.de + 2) continue; const x = Math.round(xm(L, z.m + (+z.dia.slice(8) - 1) / 30)) + .5; ctx.strokeStyle = '#9AA2AE'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(x, pt + 2); ctx.lineTo(x, pt + ph); ctx.stroke(); ctx.setLineDash([]);
      if (estreito) continue; const dir = z.id === 'cs2' || z.id === 'gratis'; ctx.textAlign = dir ? 'left' : 'right'; ctx.fillStyle = TINTA2; haloTxt(z.curto, x + (dir ? 5 : -5), pt + (z.id === 'facas' ? 20 : 4)); }
    ctx.restore(); }
  function cursorTempo(L, m, forte) { const x = Math.round(xm(L, m)) + .5; ctx.strokeStyle = forte ? TINTA : '#8A93A0'; ctx.lineWidth = forte ? 1.5 : 1; ctx.beginPath(); ctx.moveTo(x, pt); ctx.lineTo(x, pt + ph); ctx.stroke(); return x; }
  function titEixoY(L) { ctx.fillStyle = TINTA; ctx.font = '500 ' + (estreito ? '11px ' : '12.5px ') + FT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('↑ ' + L.rot(), estreito ? 6 : pl, pt - (estreito ? 12 : 16), W - 16); }
  function rotulosFim(lista, x, esq, semPonto) { // lista: [y, texto, cor]
    lista.sort((a, b) => a[0] - b[0]); for (let i = 1; i < lista.length; i++) if (lista[i][0] - lista[i - 1][0] < 16) lista[i][0] = lista[i - 1][0] + 16;
    for (let i = lista.length - 2; i >= 0; i--) if (lista[lista.length - 1][0] > pt + ph - 4) { /* empurra para cima se passou do fim */ const exc = lista[lista.length - 1][0] - (pt + ph - 4); lista.forEach(l => l[0] -= exc); break; }
    ctx.font = '500 12.5px ' + FT; ctx.textBaseline = 'middle';
    for (const [y, s, c] of lista) { if (!semPonto) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + (esq ? -11 : 11), y, 4, 0, 6.3); ctx.fill(); } ctx.fillStyle = TINTA; ctx.textAlign = esq ? 'right' : 'left'; haloTxt(s, x + (esq ? -1 : 1) * (semPonto ? 10 : 19), y); } }
  function desenhaLinhas(L) {
    const se = L.series(), t = Math.max(L.de, S.t); let mn = Infinity, mx = -Infinity;
    for (const s of se) for (let m = L.de; m <= K.ULT; m++) { const v = s.d[m]; if (v == null) continue; if (v < mn) mn = v; if (v > mx) mx = v; }
    const dom = L.tipo === 'log' ? [mn * .88, mx * (estreito ? 1.2 : 1.6)] : [0, mx * 1.14], ny = norma(L.tipo, dom), Y = v => pt + (1 - ny(v)) * ph;
    gradeTempo(L); const yt = L.tipo === 'log' ? ticksLog(dom, ph * 1.6) : ticksLin(0, dom[1], 5);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = TINTA2; ctx.strokeStyle = GRADE;
    for (const v of yt) { const y = Math.round(Y(v)) + .5; ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + pw, y); ctx.stroke(); ctx.fillText(L.fmtT(v), pl - 7, y); }
    if (L.ref != null) { ctx.strokeStyle = TINTA; ctx.setLineDash([5, 4]); const y = Math.round(Y(L.ref)) + .5; ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + pw, y); ctx.stroke(); ctx.setLineDash([]); }
    titEixoY(L); marcosTempo(L);
    const xt = xm(L, t); const traca = s => { ctx.beginPath(); let ini = false; for (let m = L.de; m <= K.ULT; m++) { const v = s.d[m]; if (v == null) { ini = false; continue; } const x = xm(L, m), y = Y(v); if (!ini) { ctx.moveTo(x, y); ini = true; } else ctx.lineTo(x, y); } };
    ctx.lineJoin = 'round';
    for (const s of se) { ctx.strokeStyle = s.cor; ctx.globalAlpha = .25; ctx.lineWidth = 1.5; traca(s); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.save(); ctx.beginPath(); ctx.rect(pl - 2, pt - 4, xt - pl + 2, ph + 8); ctx.clip();
    for (const s of se) { ctx.strokeStyle = s.cor; ctx.lineWidth = s.forte ? 3 : 2; traca(s); ctx.stroke(); } ctx.restore();
    cursorTempo(L, t, true); if (P.hoverM >= L.de && Math.abs(P.hoverM - t) > .6) cursorTempo(L, P.hoverM, false);
    const m0 = Math.floor(t), f = t - m0, lista = [];
    for (const s of se) { const a = s.d[m0], b2 = s.d[Math.min(m0 + 1, K.ULT)]; if (a == null) continue; const v = b2 == null ? a : a + (b2 - a) * f, y = Y(v); ctx.fillStyle = s.cor; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(xt, y, 4.5, 0, 6.3); ctx.fill(); ctx.stroke(); lista.push([y, (se.length > 1 ? s.n + ' ' : '') + L.fmtV(v), s.cor]); }
    rotulosFim(lista, xt, xt > pl + pw * .62, true);
    P._serie = { L, se };
  }
  function desenhaArea(L) {
    const se = L.series(), t = Math.max(L.de, S.t); let mx = 1;
    if (!L.norma) { mx = 0; for (let m = L.de; m <= K.ULT; m++) { let s = 0; for (const z of se) s += z.d[m] || 0; if (s > mx) mx = s; } mx *= 1.06; }
    const Y = v => pt + (1 - v / mx) * ph; gradeTempo(L);
    const yt = L.norma ? [0, .25, .5, .75, 1] : ticksLin(0, mx, 5); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = TINTA2;
    for (const v of yt) ctx.fillText(L.fmtT(v), pl - 7, Y(v));
    titEixoY(L);
    const acum = new Float64Array(K.M); const xt = xm(L, t), m0 = Math.floor(t), f = t - m0, lista = [];
    const faixa = (z, lo) => { ctx.beginPath(); for (let m = L.de; m <= K.ULT; m++) { const x = xm(L, m), y = Y(lo[m] + (z.d[m] || 0)); m === L.de ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } for (let m = K.ULT; m >= L.de; m--) ctx.lineTo(xm(L, m), Y(lo[m])); ctx.closePath(); };
    for (const z of se) { const lo = Float64Array.from(acum); ctx.fillStyle = z.cor; ctx.globalAlpha = .22; faixa(z, lo); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(pl, pt - 2, xt - pl, ph + 4); ctx.clip(); ctx.globalAlpha = .88; faixa(z, lo); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      const m1 = Math.min(m0 + 1, K.ULT), v = (z.d[m0] || 0) + ((z.d[m1] || 0) - (z.d[m0] || 0)) * f, b = lo[m0] + (lo[m1] - lo[m0]) * f; lista.push([Y(b + v / 2), z.n + ' ' + L.fmtV(v), z.cor]);
      for (let m = L.de; m <= K.ULT; m++) acum[m] += z.d[m] || 0; }
    ctx.globalAlpha = 1; marcosTempo(L); cursorTempo(L, t, true); if (P.hoverM >= L.de && Math.abs(P.hoverM - t) > .6) cursorTempo(L, P.hoverM, false);
    rotulosFim(lista, xt, xt > pl + pw * .62);
    P._serie = { L, se };
  }
  function desenhaColunas(L) {
    const an = K.F.ano.anos, mn = -0.6, mx = 0.62, Y = v => pt + (1 - (v - mn) / (mx - mn)) * ph, passo = pw / an.length, bw = Math.min(54, passo * .66);
    const anoT = +K.base.meses[Math.min(K.ULT, Math.floor(S.t))].slice(0, 4);
    ctx.font = (estreito ? '11px ' : '12px ') + FT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.strokeStyle = GRADE; ctx.lineWidth = 1;
    for (const v of [-.5, -.25, 0, .25, .5]) { const y = Math.round(Y(v)) + .5; ctx.strokeStyle = v === 0 ? TINTA : GRADE; ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + pw, y); ctx.stroke(); ctx.fillStyle = TINTA2; ctx.fillText(K.pct(v, true, 0), pl - 7, y); }
    ctx.fillStyle = TINTA; ctx.font = '500 ' + (estreito ? '11px ' : '12.5px ') + FT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText('↑ variação da skin típica no ano, de dezembro a dezembro', estreito ? 6 : pl, pt - (estreito ? 12 : 16), W - 16);
    hits = [];
    an.forEach((a, k) => { const x = pl + passo * k + (passo - bw) / 2, y0 = Y(0), y1 = Y(a.meio), sobe = a.meio >= 0, atual = a.ano === anoT, pouco = a.n < 400;
      ctx.globalAlpha = atual || P.hover === k ? 1 : .55; ctx.fillStyle = sobe ? K.SOBE[0].cor : K.SOBE[2].cor; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, Math.min(y0, y1), bw, Math.abs(y1 - y0), sobe ? [4, 4, 0, 0] : [0, 0, 4, 4]); else ctx.rect(x, Math.min(y0, y1), bw, Math.abs(y1 - y0)); ctx.fill();
      if (pouco || a.parcial) { ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; for (let q = -700; q < 100; q += 7) { ctx.beginPath(); ctx.moveTo(x + q, Math.max(y0, y1)); ctx.lineTo(x + q + 700, Math.max(y0, y1) - 700); ctx.stroke(); } ctx.restore(); }
      if (atual) { ctx.globalAlpha = 1; ctx.strokeStyle = TINTA; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.fillStyle = TINTA; ctx.font = (atual ? '700 ' : '600 ') + (estreito ? '12px ' : '15px ') + FD; ctx.textAlign = 'center'; ctx.textBaseline = sobe ? 'bottom' : 'top'; ctx.fillText(K.pct(a.meio, true, 0), x + bw / 2, y1 + (sobe ? -4 : 4));
      ctx.font = (atual ? '600 ' : '') + (estreito ? '10.5px ' : '12px ') + FT; ctx.fillStyle = atual ? TINTA : TINTA2; ctx.textBaseline = 'top'; ctx.fillText((estreito ? "'" + String(a.ano).slice(2) : a.ano) + (a.parcial ? '*' : ''), x + bw / 2, pt + ph + 7);
      hits.push([x - 4, pt, x + bw + 4, pt + ph + 24, k]); });
    ctx.fillStyle = TINTA2; ctx.font = '11.5px ' + FT; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillText('* 2026 vai só até maio. Hachurado: ano incompleto ou com menos de 400 itens.', pl + pw, H - (estreito ? 2 : 8), pw);
  }

  /* ---------- laço ---------- */
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!sujo && !animando && !S.tocando) return;
    if (K.avanca) K.avanca(agora);
    const L = S.lente; if (!L || (L.hoje && !K.H)) return;
    sujo = false; animando = false;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    if (L.modo === 'bolhas') desenhaBolhas(L, agora); else if (L.modo === 'corrida') desenhaCorrida(L); else if (L.modo === 'linhas') desenhaLinhas(L); else if (L.modo === 'area') desenhaArea(L); else desenhaColunas(L);
    P.quadros = (P.quadros || 0) + 1;
  }

  /* ---------- ponteiro ---------- */
  P.acerta = function (x, y) { const L = S.lente; if (!L) return null;
    if (L.modo === 'bolhas') { const i = acertaBolha(x, y); return i >= 0 ? { tipo: 'item', i, hoje: !!L.hoje, x: sx[i], y: sy[i] - sr[i] } : null; }
    if (L.modo === 'corrida') { for (const h of hits) if (x >= h[0] && x <= h[2] && y >= h[1] && y <= h[3]) return { tipo: 'item', i: h[4], hoje: !!L.hoje, x, y: h[1], barra: true }; return null; }
    if (L.modo === 'colunas') { for (const h of hits) if (x >= h[0] && x <= h[2] && y >= h[1] && y <= h[3]) return { tipo: 'ano', k: h[4], x: (h[0] + h[2]) / 2, y: Math.min(y, pt + ph * .4) }; return null; }
    if (x < pl - 6 || x > pl + pw + 6 || y < pt - 10 || y > pt + ph + 20) return null;
    const m = Math.max(L.de, Math.min(K.ULT, Math.round(L.de + (x - pl) / pw * (K.ULT - L.de)))); return { tipo: 'mes', m, x: xm(L, m), y: Math.max(pt + 10, y - 20) }; };
  P.valores = function (i) { const L = S.lente, m = Math.round(S.t); if (L.modo !== 'bolhas') return null; const x = L.x.f(i, m), y = L.y.f(i, m); return { x, y }; };
  P.posicao = i => sa[i] > 0 ? [sx[i], sy[i], sr[i]] : null;
  P.visiveis = () => { let k = 0; for (let i = 0; i < nAtual; i++) if (sa[i] > 0 && passa[i]) k++; return k; };
})();
