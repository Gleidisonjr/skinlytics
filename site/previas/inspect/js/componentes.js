'use strict';
/* Skinlytics · Inspect · componentes genéricos de figura.
   Cada tipo é uma função SK.tipos.<nome>(el, spec, linhas, analise) que desenha em `el` na largura atual.
   `linhas` é uma lista de registros (objetos) e `spec` diz que campo vai em cada canal. Ver COMPONENTES.md. */
(SK => {
const {K, f1, esc, nf, fmt, cor, afasta, marcas, marcasLog} = SK;
const T = SK.tipos = {};
const cel = W => W < 560;
const alt = (s, c, d, m) => Array.isArray(s.alt) ? s.alt[c ? 1 : 0] : s.alt || (c ? m : d);
const abre = (W, H) => `<svg viewBox="0 0 ${W} ${f1(H)}" height="${f1(H)}" aria-hidden="true">`;
/* valor de x em número: "mes" (AAAA-MM), "dia" (AAAA-MM-DD) ou número */
const tx = (v, tipo) => tipo === 'mes' ? +String(v).slice(0, 4) * 12 + +String(v).slice(5, 7) - 1 : tipo === 'dia' ? Date.parse(v) / 864e5 : +v;
const escala = (log, d0, d1, r0, r1) => { const f = log ? Math.log : v => v, a = f(d0), b = f(d1) - a || 1; return v => r0 + (f(v) - a) / b * (r1 - r0); };
const agrupa = (R, campo) => { const m = new Map(); R.forEach(r => { const k = campo ? r[campo] : ''; (m.get(k) || m.set(k, []).get(k)).push(r); }); return m; };
const ext = (R, campos) => { let lo = Infinity, hi = -Infinity; R.forEach(r => campos.forEach(c => { const v = c && r[c]; if (v != null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } })); return [lo, hi]; };
const corte = (t, n) => { t = String(t); return t.length > n ? t.slice(0, Math.max(1, n - 1)).trimEnd() + '…' : t; };

/* camada de anotação: [{x, y, t, b, anc, dx, dy}] em coordenadas dos dados; `b` sai em negrito antes de `t` */
function notas(s, X, Y, xtipo, W) {
  return (s.notas || []).map(n => { const px = X(tx(n.x, xtipo)), py = Y(n.y); let dx = n.dx ?? 10, dy = n.dy ?? -12, anc = n.anc || (dx < 0 ? 'end' : 'start'), t = n.t || '';
    /* não deixa a anotação sair da figura: encurta, vira de lado ou encosta na borda */
    if (W) { const lg = q => ((n.b ? n.b.length + 1 : 0) + q.length) * 6.7, cabe = q => anc === 'start' ? px + dx + lg(q) <= W - 2 : anc === 'end' ? px + dx - lg(q) >= 2 : true;
      if (!cabe(t) && n.tc != null) t = n.tc;
      if (!cabe(t) && !n.anc) { const a2 = anc === 'start' ? 'end' : 'start', d2 = -dx; if (a2 === 'start' ? px + d2 + lg(t) <= W - 2 : px + d2 - lg(t) >= 2) { anc = a2; dx = d2; } } }
    n = {...n, t};
    return `<path d="M${f1(px)} ${f1(py)}L${f1(px + dx * .7)} ${f1(py + dy * .7)}" stroke="${K.MUDO}" fill="none"/><circle cx="${f1(px)}" cy="${f1(py)}" r="3.5" fill="${K.BG}" stroke="${K.OSSO}" stroke-width="1.5"/>` +
      `<text class="an halo" x="${f1(px + dx)}" y="${f1(py + dy)}" text-anchor="${anc}">${n.b ? `<tspan class="anb tn">${esc(n.b)}</tspan> ` : ''}${esc(n.t || '')}</text>`; }).join('');
}
/* número-herói dentro da área: {v, t, pos: "ne" | "nw" | "se" | "sw"} */
function numero(s, x0, x1, y0, y1, c) {
  const n = s.num; if (!n) return ''; const p = n.pos || 'se', e = p[1] === 'w', tp = p[0] === 'n', g = c ? 38 : 52;
  const x = e ? x0 + 8 : x1 - 8, y = tp ? y0 + g : y1 - 34;
  return `<text class="gn halo" x="${x}" y="${y}" text-anchor="${e ? 'start' : 'end'}" font-size="${g}" fill="${cor(n.cor || 'ambar').c}">${esc(n.v)}</text><text class="an halo" x="${x}" y="${y + 20}" text-anchor="${e ? 'start' : 'end'}">${esc(n.t || '')}</text>`;
}
/* linhas de referência: [{y | x, t, cor}] */
function refs(s, X, Y, x0, x1, y0, y1, xtipo) {
  return (s.ref || []).map(r => { const c = cor(r.cor || 'ambar').c;
    return r.y != null ? `<line x1="${x0}" x2="${x1}" y1="${f1(Y(r.y))}" y2="${f1(Y(r.y))}" stroke="${c}" stroke-width="${r.cor ? 1 : 2}" ${r.traco ? 'stroke-dasharray="5 4"' : ''}/>` + (r.t ? `<text class="r halo" x="${r.dir ? x1 : x0 + 4}" y="${f1(Y(r.y) - 7)}" ${r.dir ? 'text-anchor="end"' : ''} fill="${c}">${esc(r.t)}</text>` : '')
      : `<line x1="${f1(X(tx(r.x, xtipo)))}" x2="${f1(X(tx(r.x, xtipo)))}" y1="${y0}" y2="${y1}" stroke="${c}" ${r.traco ? 'stroke-dasharray="5 4"' : ''}/>` + (r.t ? `<text class="r halo" x="${f1(X(tx(r.x, xtipo)) + 6)}" y="${y0 + 11}" fill="${c}">${esc(r.t)}</text>` : ''); }).join('');
}
/* eixo x: marcas e rótulos conforme o tipo */
function eixoX(xtipo, d0, d1, X, y, W, fx, c) {
  let s = '', ts;
  if (xtipo === 'mes') { const a0 = Math.ceil(d0 / 12), a1 = Math.floor(d1 / 12), passo = Math.max(1, Math.ceil((a1 - a0 + 1) / Math.max(2, Math.floor(W / 64)))); ts = []; for (let a = a0; a <= a1; a += passo) ts.push([a * 12, String(a)]); }
  else if (xtipo === 'dia' && d1 - d0 > 1100) { const a0 = new Date(d0 * 864e5).getUTCFullYear() + 1, a1 = new Date(d1 * 864e5).getUTCFullYear(), passo = Math.max(1, Math.ceil((a1 - a0 + 1) / Math.max(2, Math.floor(W / 64)))); ts = []; for (let a = a0; a <= a1; a += passo) ts.push([Date.UTC(a, 0, 1) / 864e5, String(a)]); }
  else if (xtipo === 'dia') { const n = Math.max(2, Math.floor(W / 110)); ts = []; for (let k = 0; k <= n; k++) { const v = d0 + (d1 - d0) * k / n; ts.push([v, fmt('dia')(new Date(v * 864e5).toISOString().slice(0, 10))]); } }
  else ts = marcas(d0, d1, Math.max(2, Math.min(8, Math.floor(W / 80)))).map(v => [v, fx(v)]);
  ts.forEach(([v, t]) => { const px = X(v); s += `<line x1="${f1(px)}" x2="${f1(px)}" y1="${y}" y2="${y + 5}" stroke="${K.FIO2}"/><text class="e" x="${f1(px)}" y="${y + 19}" text-anchor="middle">${t}</text>`; });
  return s;
}
/* sonda por x: guia vertical + dica com o valor de cada série no ponto mais próximo; setas ← → no teclado */
function sondaX(el, pxs, html, y0, y1) {
  const svg = el.querySelector('svg'); if (!svg || !pxs.length) return;
  svg.insertAdjacentHTML('beforeend', `<line class="sonda-g" y1="${y0}" y2="${y1}" stroke="${K.OSSO}" stroke-opacity=".5" visibility="hidden"/>`);
  const g = svg.querySelector(".sonda-g"); let i = -1;
  const vai = (k, e) => { i = Math.max(0, Math.min(pxs.length - 1, k)); g.setAttribute('x1', pxs[i]); g.setAttribute('x2', pxs[i]); g.setAttribute('visibility', 'visible');
    const r = svg.getBoundingClientRect(); SK.dica(html(i), e?.clientX ?? r.left + pxs[i], e?.clientY ?? r.top + y0 + 20); };
  const perto = e => { const r = svg.getBoundingClientRect(), x = e.clientX - r.left; let b = 0; for (let k = 1; k < pxs.length; k++) if (Math.abs(pxs[k] - x) < Math.abs(pxs[b] - x)) b = k; return b; };
  const some = () => { g.setAttribute('visibility', 'hidden'); SK.dica(null); };
  el.onpointermove = e => { if (e.pointerType === 'mouse') vai(perto(e), e); };
  el.onpointerdown = e => { if (e.pointerType !== 'mouse') { vai(perto(e), e); SK.prende(el); } };
  el.onpointerleave = e => { if (e.pointerType === 'mouse') some(); };
  el.onkeydown = e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { e.preventDefault(); vai(i < 0 ? (d > 0 ? 0 : pxs.length - 1) : i + d); } else if (e.key === 'Escape') some(); };
  el.onblur = some; el.tabIndex = 0;
}

/* núcleo de linha com faixa, usado por "linha" e por cada painel de "multiplos" */
function linhaNucleo(el, s, G, o) {
  const {W, H, mL, mR, mT, mB, c} = o, xt = s.xtipo || 'num', fy = fmt(s.fmt?.y), fe = fmt(s.fmt?.eixo || s.fmt?.y), fx = fmt(s.fmt?.x || (xt === 'mes' ? 'mes' : xt === 'dia' ? 'dia' : 'num'));
  const todas = [...G.values()].flat();
  const fixo = o.ydom || s.ydom;
  let [x0, x1] = o.xdom || ext(todas.map(r => ({v: tx(r[s.x], xt)})), ['v']), [lo, hi] = fixo || ext(todas, [s.y, s.lo, s.hi]);
  if (!fixo) { if (s.ylog) { lo *= .94; hi *= 1.06; } else { const p = (hi - lo) * .06 || 1; lo = s.zero ? Math.min(0, lo) : lo - p; hi += p; } }
  const X = escala(false, x0, x1, mL, W - mR), Y = escala(s.ylog, lo, hi, H - mB, mT);
  let v = abre(W, H);
  (s.ylog ? marcasLog(lo, hi).filter(t => hi / lo < 500 || String(t)[0] === '1') : marcas(lo, hi, c || o.mini ? 3 : 4)).forEach(t => { v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" stroke-dasharray="1 5"/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fe(t)}</text>`; });
  v += eixoX(xt, x0, x1, X, H - mB, W - mL - mR, fx, c);
  v += refs(s, X, Y, mL, W - mR, mT, H - mB, xt);
  const fim = [], nomes = [...G.keys()], dest = s.destaque ?? (nomes.length === 1 ? nomes[0] : null);
  const tr = new Set(s.tracejada || []), cabe = y => y != null && isFinite(y) && (!s.ylog || y > 0) && y >= lo * (s.ylog ? .999 : 1) - (s.ylog ? 0 : 1e-9);
  nomes.forEach(k => { const R = G.get(k).filter(r => cabe(r[s.y])).sort((a, b) => tx(a[s.x], xt) - tx(b[s.x], xt)), cc = cor(s.cores?.[k] ?? (s.serie ? k : s.cor || 'osso')), forte = k === dest || o.mini || !!s.fortes;
    const pt = R.map(r => [f1(X(tx(r[s.x], xt))), r]);
    if (s.lo && s.hi && (forte || nomes.length <= 2) && R.some(r => r[s.lo] != null)) v += `<path d="${pt.filter(([, r]) => r[s.lo] != null).map(([px, r], i) => (i ? 'L' : 'M') + px + ' ' + f1(Y(r[s.hi]))).join('')}${pt.filter(([, r]) => r[s.lo] != null).reverse().map(([px, r]) => 'L' + px + ' ' + f1(Y(r[s.lo]))).join('')}Z" fill="${cc.c}" fill-opacity="${forte ? .16 : .08}"/>`;
    const d = pt.map(([px, r], i) => (i ? 'L' : 'M') + px + ' ' + f1(Y(r[s.y]))).join('');
    if (!R.length) return;
    if (s.area === k) v += `<path d="${d}L${pt[pt.length - 1][0]} ${f1(Y(s.base ?? 0))}L${pt[0][0]} ${f1(Y(s.base ?? 0))}Z" fill="${cc.c}" fill-opacity=".22"/>`;
    v += (forte ? `<path d="${d}" fill="none" stroke="${K.BG}" stroke-width="5.5" stroke-linejoin="round"/>` : '') + `<path d="${d}" fill="none" stroke="${cc.c}" stroke-width="${forte ? 2.6 : 1.4}" stroke-linejoin="round" stroke-opacity="${forte ? 1 : .9}" ${tr.has(k) ? 'stroke-dasharray="5 4"' : ''}/>`;
    const u = R[R.length - 1]; if (!s.semPonta) v += `<circle cx="${f1(X(tx(u[s.x], xt)))}" cy="${f1(Y(u[s.y]))}" r="${forte ? 4 : 3}" fill="${cc.c}" stroke="${K.BG}" stroke-width="1.5"/>`;
    fim.push({t: k, v: u[s.y], cc, forte}); });
  if (!o.mini && mR > 30) { const ys = afasta(fim.map(f => Y(f.v)), 16, mT + 6, H - mB - 4);
    fim.forEach((f, i) => { v += `<path d="M${W - mR + 5} ${f1(Y(f.v))}L${W - mR + 12} ${f1(ys[i])}" stroke="${f.cc.t}" stroke-opacity=".6" fill="none"/><text x="${W - mR + 15}" y="${f1(ys[i] + 4)}" font-size="12.5" font-weight="${f.forte ? 700 : 600}" fill="${f.cc.t}" font-stretch="86%">${esc(corte(f.t || '', c ? 9 : 14))}${s.semValor ? '' : ` <tspan class="tn" font-weight="400">${fy(f.v)}</tspan>`}</text>`; }); }
  v += notas(s, X, Y, xt, W) + numero(s, mL, W - mR, mT, H - mB, c);
  el.innerHTML = v + '</svg>' + (s.eixo && !o.mini ? `<p class="eixo-t" style="padding-left:${mL}px">${esc(s.eixo)}</p>` : '');
  // sonda: um ponto por valor distinto de x
  const xs = [...new Set(todas.map(r => tx(r[s.x], xt)))].sort((a, b) => a - b), por = new Map(xs.map(x => [x, []]));
  G.forEach((R, k) => R.forEach(r => { if (r[s.y] != null) por.get(tx(r[s.x], xt)).push([k, r]); }));
  sondaX(el, xs.map(x => f1(X(x))), i => { const L = por.get(xs[i]); if (!L.length) return ''; return `<small>${esc(fx(L[0][1][s.x]))}</small>` + L.map(([k, r]) => `<span class="lin"><i style="background:${cor(s.cores?.[k] ?? (s.serie ? k : s.cor || 'osso')).c}"></i>${k ? esc(k) + ' ' : ''}<b class="mono">${fy(r[s.y])}</b>${s.lo && r[s.lo] != null ? ` <small>(${fy(r[s.lo])} a ${fy(r[s.hi])})</small>` : ''}</span>`).join(''); }, mT, H - mB);
}

/* 1 · linha com faixa de incerteza --------------------------------------------------------------------------- */
T.linha = (el, s, R) => { const W = el.clientWidth, c = cel(W), G = agrupa(R, s.serie), varias = G.size > 1 || s.rotulo;
  linhaNucleo(el, s, G, {W, H: alt(s, c, 380, 300), mL: 46, mR: varias ? (c ? 84 : 118) : 14, mT: 18, mB: 30, c}); };

/* 2 · pequenos múltiplos: um painel por valor de `painel`, mesma escala --------------------------------------- */
T.multiplos = (el, s, R) => { const W = el.clientWidth, c = cel(W), G = agrupa(R, s.painel), n = G.size, cols = s.colunas?.[c ? 1 : 0] || (c ? 2 : Math.min(4, n)), xt = s.xtipo || 'num', fy = fmt(s.fmt?.y);
  let [lo, hi] = ext(R, [s.y, s.lo, s.hi]); if (s.ylog) { lo *= .94; hi *= 1.06; } else { const p = (hi - lo) * .06; lo -= p; hi += p; }
  const xdom = ext(R.map(r => ({v: tx(r[s.x], xt)})), ['v']);
  el.innerHTML = `<div class="mm" style="--cols:${cols}">${[...G.keys()].map((k, i) => { const u = G.get(k).slice().sort((a, b) => tx(a[s.x], xt) - tx(b[s.x], xt)).pop(), cc = cor(s.cores?.[k] ?? k);
    return `<div class="mm-p"><p class="mm-t"><b style="color:${cc.t}">${esc(k)}</b><span class="mono">${fy(u[s.y])}</span></p><div class="plot" data-k="${i}"></div></div>`; }).join('')}</div>`;
  [...G.keys()].forEach((k, i) => { const p = el.querySelector(`[data-k="${i}"]`), w = p.clientWidth;
    linhaNucleo(p, {...s, serie: null, cor: s.cores?.[k] ?? k, notas: null, num: null}, new Map([[k, G.get(k)]]), {W: w, H: alt(s, c, 190, 160), mL: i % cols === 0 || c ? 34 : 34, mR: 8, mT: 8, mB: 26, c: true, mini: true, ydom: [lo, hi], xdom}); }); };

/* 3 · escada de pontos com intervalo (e 8 · coeficientes, que é a escada agrupada em escala log) --------------- */
T.escada = (el, s, R) => { const W = el.clientWidth, c = cel(W), fv = fmt(s.fmt?.x), fe = fmt(s.fmt?.eixo || s.fmt?.x), aberto = el._tudo || !s.limite || R.length <= s.limite, L = aberto ? R : R.slice(0, s.limite);
  const rh = c ? 24 : 26, mL = Math.min(c ? 132 : 210, W * .4), mR = c ? 52 : 64, mT = 30, mB = 24, dest = new Set(s.dest || []);
  const grupos = s.grupo ? [...agrupa(L, s.grupo)] : [['', L]], nl = L.length + (s.grupo ? grupos.length : 0), H = mT + nl * rh + mB;
  let [lo, hi] = ext(R, [s.x, s.lo, s.hi]); (s.ref || []).forEach(r => { lo = Math.min(lo, r.x); hi = Math.max(hi, r.x); });
  if (s.xlog) { lo *= .9; hi *= 1.1; } else { const p = (hi - lo) * .05; lo = s.zero ? Math.min(0, lo) : lo - p; hi += p; }
  const X = escala(s.xlog, lo, hi, mL, W - mR);
  let v = abre(W, H), y = mT;
  (s.xlog ? marcasLog(lo, hi).filter((t, i, a) => a.length < 7 || String(t)[0] !== '2' || W > 700) : marcas(lo, hi, Math.max(2, Math.min(6, Math.floor((W - mL - mR) / 64))))).forEach(t => { v += `<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${mT - 6}" y2="${H - mB}" stroke="${K.FIO}" stroke-dasharray="1 5"/><text class="e" x="${f1(X(t))}" y="${H - mB + 17}" text-anchor="middle">${fe(t)}</text>`; });
  (s.ref || []).forEach(r => { const cc = cor(r.cor || 'ambar').c; v += `<line x1="${f1(X(r.x))}" x2="${f1(X(r.x))}" y1="${mT - 10}" y2="${H - mB}" stroke="${cc}" stroke-width="${r.cor ? 1 : 2}"/><text class="r" x="${f1(X(r.x) + (r.esq ? -6 : 6))}" y="${mT - 14}" ${r.esq ? 'text-anchor="end"' : ''} fill="${cc}">${esc(r.t || '')}</text>`; });
  grupos.forEach(([g, rows]) => {
    if (s.grupo) { v += `<line x1="0" x2="${W}" y1="${y + 3}" y2="${y + 3}" stroke="${K.FIO}"/><text class="r" x="0" y="${y + rh - 6}">${esc(g)}</text>`; y += rh; }
    rows.forEach(r => { const cy = y + rh / 2, cc = cor(s.corCampo ? r[s.corCampo] : s.cor || 'osso'), fraco = s.sig && r[s.sig] === false, d = dest.has(r[s.rotulo]), px = X(r[s.x]);
      const tip = `<small>${esc(s.grupo ? r[s.grupo] : s.dicaT || '')}</small><b>${esc(r[s.rotulo])}</b><span class="mono">${fv(r[s.x])}</span>${s.lo && r[s.lo] != null ? ` <small>${esc(s.dicaI || 'intervalo')}: ${fv(r[s.lo])} a ${fv(r[s.hi])}</small>` : ''}${(s.dicaMais || []).map(([cp, t, f]) => `<small>${esc(t)}: ${fmt(f)(r[cp])}</small>`).join('')}`;
      v += `<g class="lin-e" tabindex="0" data-dica="${esc(tip)}" data-cor="${cc.c}"><rect x="0" y="${y}" width="${W}" height="${rh}" fill="transparent"/>`;
      v += `<text x="${mL - 12}" y="${f1(cy + 4)}" text-anchor="end" font-size="13" font-weight="${d ? 700 : 500}" font-stretch="88%" fill="${d ? K.AMBAR : fraco ? K.MUDO : K.OSSO}">${esc(corte(r[s.rotulo], Math.floor((mL - 14) / 6.6)))}</text>`;
      if (s.lo && r[s.lo] != null) v += `<line x1="${f1(X(r[s.lo]))}" x2="${f1(X(r[s.hi]))}" y1="${cy}" y2="${cy}" stroke="${cc.c}" stroke-opacity="${fraco ? .35 : .55}" stroke-width="${s.lo2 ? 1.5 : 3}" stroke-linecap="round"/>`;
      if (s.lo2) v += `<line x1="${f1(X(r[s.lo2]))}" x2="${f1(X(r[s.hi2]))}" y1="${cy}" y2="${cy}" stroke="${cc.c}" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/>`;
      v += `<circle cx="${f1(px)}" cy="${cy}" r="5.5" fill="${fraco ? K.BG : d ? K.AMBAR : cc.c}" stroke="${fraco ? cc.c : K.BG}" stroke-width="${fraco ? 1.5 : 2}"/>`;
      v += `<text class="tn" x="${W}" y="${f1(cy + 4)}" text-anchor="end" font-size="12.5" fill="${d ? K.AMBAR : fraco ? K.MUDO : K.OSSO}">${fv(r[s.x])}</text></g>`; y += rh; }); });
  el.innerHTML = v + '</svg>' + (s.eixo ? `<p class="eixo-t" style="padding-left:${c ? 0 : f1(mL)}px">${esc(s.eixo)}</p>` : '') + (s.limite && R.length > s.limite ? `<button type="button" class="mais">${aberto ? 'Mostrar só as ' + s.limite + ' primeiras' : 'Ver todas as ' + R.length}</button>` : '');
  SK.roda(el, '.lin-e');
  const b = el.querySelector('.mais'); if (b) b.onclick = () => { el._tudo = !el._tudo; T.escada(el, s, R); el.querySelector('.mais').focus(); }; };
T.coeficientes = (el, s, R) => T.escada(el, {xlog: true, sig: 'sig', ref: [{x: 1, t: '1× = item-base', cor: 'osso'}], fmt: {x: 'vezes'}, dicaI: 'intervalo de 95%', ...s}, R);

/* 4 · distribuição: histograma (ou cumes empilhados quando há `serie`) ----------------------------------------- */
T.distribuicao = (el, s, R) => { const W = el.clientWidth, c = cel(W), fx = fmt(s.fmt?.x), fy = fmt(s.fmt?.y), G = s.serie ? agrupa(R, s.serie) : null;
  if (G && s.empilha) { // histograma empilhado: cada faixa de x soma as séries, uma cor por série
    const ser = s.ordem || [...G.keys()], xs = [...new Set(R.map(r => r[s.x]))].sort((a, b) => a - b), passo = s.passo || xs[1] - xs[0], H = alt(s, c, 330, 260), mL = 52, mR = 6, mT = 22, mB = 30;
    const m = new Map(R.map(r => [r[s.x] + '|' + r[s.serie], r])), tot = xs.map(x => ser.reduce((a, k) => a + (m.get(x + '|' + k)?.[s.y] || 0), 0)), ymax = Math.max(...tot) * 1.1;
    const X = escala(false, xs[0], xs[xs.length - 1] + passo, mL, W - mR), Y = escala(false, 0, ymax, H - mB, mT), bw = (W - mL - mR) / xs.length;
    let v = abre(W, H);
    marcas(0, ymax, 3).forEach(t => { v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fy(t)}</text>`; });
    xs.forEach(x => { let acc = 0; ser.forEach(k => { const r = m.get(x + '|' + k); if (!r || !r[s.y]) return; const y1 = Y(acc + r[s.y]), y0 = Y(acc); acc += r[s.y];
      v += `<rect x="${f1(X(x) + .5)}" y="${f1(y1)}" width="${f1(Math.max(1, bw - 1))}" height="${f1(Math.max(.6, y0 - y1))}" fill="${cor(s.cores?.[k] ?? k).c}" data-cor="${cor(s.cores?.[k] ?? k).c}" data-dica="${esc(`<small>${fx(x)} a ${fx(x + passo)}</small><b>${esc(s.nomes?.[k] ?? k)}</b><span class="mono">${fy(r[s.y])}</span>`)}"/>`; }); });
    (s.marcasX || marcas(xs[0], xs[xs.length - 1] + passo, c ? 3 : 6)).forEach(t => { v += `<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${H - mB}" y2="${H - mB + 5}" stroke="${K.FIO2}"/><text class="e" x="${f1(X(t))}" y="${H - mB + 19}" text-anchor="middle">${fx(t)}</text>`; });
    (s.ref || []).forEach(r => { v += `<line x1="${f1(X(r.x))}" x2="${f1(X(r.x))}" y1="${mT - 8}" y2="${H - mB}" stroke="${cor(r.cor || 'ambar').c}" stroke-width="2" ${r.traco ? 'stroke-dasharray="5 4"' : ''}/><text class="an halo" x="${f1(X(r.x) + (r.esq ? -7 : 7))}" y="${mT + (r.dy || 4)}" ${r.esq ? 'text-anchor="end"' : ''}>${r.b ? `<tspan class="anb tn" fill="${cor(r.cor || 'ambar').c}">${esc(r.b)}</tspan> ` : ''}${esc(r.t || '')}</text>`; });
    v += notas(s, X, Y, null, W) + numero(s, mL, W - mR, mT, H - mB, c);
    el.innerHTML = v + '</svg>' + `<p class="leg-s">${ser.map(k => `<span><i style="background:${cor(s.cores?.[k] ?? k).c}"></i>${esc(s.nomes?.[k] ?? k)}</span>`).join('')}</p>` + (s.eixo ? `<p class="eixo-t">${esc(s.eixo)}</p>` : ''); return; }
  if (G) { // cumes: uma linha por grupo, cada uma normalizada pelo próprio máximo
    const rh = c ? 34 : 40, mL = c ? 96 : 150, mR = 10, mT = 26, mB = 28, H = mT + G.size * rh + mB, [x0, x1] = ext(R, [s.x]), X = escala(s.xlog, x0, x1, mL, W - mR);
    let v = abre(W, H); marcas(x0, x1, c ? 3 : 6).forEach(t => { v += `<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${mT - 8}" y2="${H - mB}" stroke="${K.FIO}" stroke-dasharray="1 5"/><text class="e" x="${f1(X(t))}" y="${H - mB + 17}" text-anchor="middle">${fx(t)}</text>`; });
    (s.ref || []).forEach(r => { v += `<line x1="${f1(X(r.x))}" x2="${f1(X(r.x))}" y1="${mT - 12}" y2="${H - mB}" stroke="${K.AMBAR}" stroke-width="2"/><text class="r" x="${f1(X(r.x) + 6)}" y="${mT - 14}" fill="${K.AMBAR}">${esc(r.t || '')}</text>`; });
    [...G.keys()].forEach((k, i) => { const L = G.get(k).slice().sort((a, b) => a[s.x] - b[s.x]), mx = Math.max(...L.map(r => r[s.y])) || 1, base = mT + (i + 1) * rh, cc = cor(s.cores?.[k] ?? k), yy = r => base - r[s.y] / mx * rh * 1.5;
      v += `<path d="M${f1(X(L[0][s.x]))} ${base}${L.map(r => 'L' + f1(X(r[s.x])) + ' ' + f1(yy(r))).join('')}L${f1(X(L[L.length - 1][s.x]))} ${base}Z" fill="${cc.c}" fill-opacity=".22" stroke="${cc.c}" stroke-width="1.5" stroke-linejoin="round"/><line x1="${mL}" x2="${W - mR}" y1="${base}" y2="${base}" stroke="${K.FIO2}"/>`;
      v += `<text x="${mL - 10}" y="${base - 5}" text-anchor="end" font-size="13" font-weight="600" font-stretch="88%" fill="${cc.t}">${esc(corte(k, c ? 13 : 20))}</text>`; });
    el.innerHTML = v + '</svg>'; return; }
  const H = alt(s, c, 300, 240), mL = 52, mR = 6, mT = 18, mB = s.faixas ? 62 : 30, passo = s.passo || (R.length > 1 ? R[1][s.x] - R[0][s.x] : 1);
  const x0 = R[0][s.x], x1 = R[R.length - 1][s.x] + passo, X = escala(false, x0, x1, mL, W - mR), ymax = Math.max(...R.map(r => r[s.y])) * 1.08, Y = escala(false, 0, ymax, H - mB, mT), bw = (W - mL - mR) / R.length, d = s.dest;
  let v = abre(W, H);
  marcas(0, ymax, 3).forEach(t => { v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fy(t)}</text>`; });
  const fxs = s.faixas === 'float' ? SK.LIM.slice(1).map((l, i) => ({de: SK.LIM[i], ate: l, t: SK.DESG[i + 1], tc: SK.ABR[i + 1], o: [1, .8, .6, .46, .36][i]})) : s.faixas || [];
  R.forEach(r => { const em = d && r[s.x] >= d[0] - 1e-9 && r[s.x] < d[1] - 1e-9, fi = fxs.findIndex(f => r[s.x] >= f.de - 1e-9 && r[s.x] < f.ate - 1e-9), o = fi >= 0 && fxs[fi].o ? fxs[fi].o : .85;
    v += `<rect x="${f1(X(r[s.x]) + (bw > 4 ? .75 : 0))}" y="${f1(Y(r[s.y]))}" width="${f1(Math.max(1, bw - (bw > 4 ? 1.5 : 0)))}" height="${f1(Math.max(.5, H - mB - Y(r[s.y])))}" fill="${em ? K.AMBAR : K.OSSO}" fill-opacity="${em ? 1 : o}" data-dica="${esc(`<small>${esc(s.dicaT || '')} ${fx(r[s.x])} a ${fx(r[s.x] + passo)}</small><b class="mono">${fy(r[s.y])}</b>${(s.dicaMais || []).map(([cp, t, f]) => `<small>${esc(t)}: ${fmt(f)(r[cp])}</small>`).join('')}`)}"/>`; });
  if (fxs.length) { const by = H - mB + 8; fxs.forEach((f, i) => { const a = X(f.de) + 1, b = X(f.ate) - 1; v += `<line x1="${f1(X(f.ate))}" x2="${f1(X(f.ate))}" y1="${mT}" y2="${by}" stroke="${K.FIO2}" stroke-dasharray="2 3" ${i === fxs.length - 1 ? 'display="none"' : ''}/><rect x="${f1(a)}" y="${by}" width="${f1(b - a)}" height="8" fill="${K.OSSO}" fill-opacity="${f.o || .5}"/><text x="${f1((a + b) / 2)}" y="${by + 24}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${K.OSSO}" font-stretch="88%">${esc(f.tc && b - a < String(f.t).length * 7.4 ? f.tc : f.t)}</text>`; });
    [x0, ...fxs.map(f => f.ate)].forEach((t, i, a) => { if (!c || i === 0 || i === a.length - 1 || i === 2) v += `<text class="e" x="${f1(X(t))}" y="${H - 5}" text-anchor="${i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'}">${fx(t)}</text>`; }); }
  else v += eixoX('num', x0, x1, X, H - mB, W - mL - mR, fx, c);
  v += notas(s, X, Y, null, W) + numero(s, mL, W - mR, mT, H - mB, c);
  el.innerHTML = v + '</svg>'; };

/* 5 · mapa de calor: colunas `x`, linhas `y`, valor `v`; divergente em torno de zero ou sequencial -------------- */
T.calor = (el, s, R, A) => { const W = el.clientWidth, c = cel(W), fv = fmt(s.fmt?.v), xs = s.xordem || [...new Set(R.map(r => r[s.x]))], ys = [...new Set(R.map(r => r[s.y]))];
  const res = s.resumo ? SK.pega(A, s.resumo.dados) : null, mL = Array.isArray(s.mL) ? s.mL[c ? 1 : 0] : s.mL || 44, mT = 24, cw = (W - mL) / xs.length, ch = Math.max(c ? 20 : 24, Math.min(34, cw * .56)), H = mT + ys.length * ch + (res ? ch + 22 : 0) + 4;
  const vmax = s.max || Math.max(...R.map(r => Math.abs(r[s.v]))), div = s.divergente !== false, txt = cw >= 54, m = new Map(R.map(r => [r[s.x] + '|' + r[s.y], r]));
  const vmin = s.min || 0, topo = s.destMax ? new Map(xs.map(x => [x, Math.max(...R.filter(r => r[s.x] === x).map(r => r[s.v]))])) : null;
  const tinta = (v, x) => div ? {f: v >= 0 ? K.ALTA : K.QUEDA, o: .1 + .85 * Math.pow(Math.min(1, Math.abs(v) / vmax), .7)} : topo && topo.get(x) === v ? {f: K.AMBAR, o: 1} : {f: cor(s.cor || 'osso').c, o: .08 + .87 * Math.max(0, Math.min(1, (v - vmin) / (vmax - vmin)))};
  let v = abre(W, H);
  xs.forEach((x, i) => { v += `<text class="e" x="${f1(mL + cw * (i + .5))}" y="${mT - 9}" text-anchor="middle">${esc(c ? s.xcurto?.[x] ?? String(x).slice(0, 1) : cw < String(x).length * 7.4 ? s.xcurto?.[x] ?? x : x)}</text>`; });
  const celula = (r, i, j, yy, rot) => { const t = tinta(r[s.v], xs[i]), escuro = t.o > .55;
    return `<rect x="${f1(mL + cw * i + 1)}" y="${f1(yy + 1)}" width="${f1(cw - 2)}" height="${f1(ch - 2)}" fill="${t.f}" fill-opacity="${t.o.toFixed(2)}" data-dica="${esc(`<small>${esc(rot)}</small><b class="mono">${fv(r[s.v])}</b>`)}" data-cor="${t.f}"/>` + (txt ? `<text class="tn" x="${f1(mL + cw * (i + .5))}" y="${f1(yy + ch / 2 + 4)}" text-anchor="middle" font-size="12" pointer-events="none" fill="${escuro ? '#0D0F13' : K.OSSO}" font-weight="${escuro ? 600 : 400}">${fv(r[s.v])}</text>` : ''); };
  ys.forEach((y, j) => { const yy = mT + j * ch; v += mL > 60 ? `<text x="${mL - 10}" y="${f1(yy + ch / 2 + 4)}" text-anchor="end" font-size="12.5" font-weight="500" font-stretch="84%" fill="${K.OSSO}">${esc(corte(y, Math.floor((mL - 12) / 6.3)))}</text>` : `<text class="e" x="${mL - 8}" y="${f1(yy + ch / 2 + 4)}" text-anchor="end">${esc(y)}</text>`;
    xs.forEach((x, i) => { const r = m.get(x + '|' + y); v += r ? celula(r, i, j, yy, s.dicaR ? y + ' · ' + x : x + ' de ' + y) : `<rect x="${f1(mL + cw * i + 1)}" y="${f1(yy + 1)}" width="${f1(cw - 2)}" height="${f1(ch - 2)}" fill="url(#hach)"/>`; }); });
  if (res) { const yy = mT + ys.length * ch + 10, mr = new Map(res.map(r => [r[s.x], r])); v += `<text class="e" x="${mL - 8}" y="${f1(yy + ch / 2 + 4)}" text-anchor="end" fill="${K.OSSO}">${esc(s.resumo.t || 'med.')}</text>`;
    xs.forEach((x, i) => { const r = mr.get(x); if (r) v += celula({[s.v]: r[s.resumo.v]}, i, 0, yy, (s.resumo.t || 'mediana') + ' de ' + x) + `<rect x="${f1(mL + cw * i + 1)}" y="${f1(yy + 1)}" width="${f1(cw - 2)}" height="${f1(ch - 2)}" fill="none" stroke="${K.OSSO}" stroke-opacity=".5" pointer-events="none"/>`; }); }
  el.innerHTML = v + '</svg>' + (div ? `<p class="leg-c" aria-hidden="true"><span>${fv(-vmax)}</span><i style="background:linear-gradient(90deg,${K.QUEDA},rgba(255,131,112,.1) 49%,rgba(123,224,166,.1) 51%,${K.ALTA})"></i><span>${fv(vmax)}</span>${txt ? '' : '<em>toque numa célula para ver o valor</em>'}</p>` : ''); };

/* 6 · dispersão com tendência ---------------------------------------------------------------------------------- */
T.dispersao = (el, s, R) => { const W = el.clientWidth, c = cel(W), H = alt(s, c, 360, 300), fe0 = fmt(s.fmt?.eixo || s.fmt?.y), mL = Math.max(46, ...R.map(r => fe0(r[s.y]).length * 7 + 8).slice(0, 60)), mR = 14, mT = s.eixos ? 30 : 16, mB = 44, fx = fmt(s.fmt?.x), fy = fmt(s.fmt?.y);
  let [x0, x1] = ext(R, [s.x]), [y0, y1] = ext(R, [s.y]); const px = s.xlog ? 0 : (x1 - x0) * .05, py = (y1 - y0) * .08; if (s.xlog) { x0 *= .9; x1 *= 1.1; } else { x0 -= px; x1 += px; } y0 = s.zero ? Math.min(0, y0) : y0 - py; y1 += py;
  (s.ref || []).forEach(r => { if (r.y != null) { y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y * 1.02); } });
  if (s.ylog) { [y0, y1] = ext(R, [s.y]); (s.ref || []).forEach(r => { if (r.y != null) { y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y); } }); y0 *= .7; y1 *= 1.5; }
  const X = escala(s.xlog, x0, x1, mL, W - mR), Y = escala(s.ylog, y0, y1, H - mB, mT), rot = new Set(s.rotulos || []);
  let v = abre(W, H);
  (s.ylog ? marcasLog(y0, y1).filter(t => String(t)[0] === '1' || H > 320 && String(t)[0] !== '2') : marcas(y0, y1, 4)).forEach(t => { v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" stroke-dasharray="1 5"/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fy(t)}</text>`; });
  (s.xlog ? marcasLog(x0, x1) : marcas(x0, x1, c ? 3 : 6)).forEach(t => { v += `<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${H - mB}" y2="${H - mB + 5}" stroke="${K.FIO2}"/><text class="e" x="${f1(X(t))}" y="${H - mB + 19}" text-anchor="middle">${fx(t)}</text>`; });
  if (s.eixos) v += `<text class="r" x="${W - mR}" y="${H - 4}" text-anchor="end">${esc(s.eixos[0])} →</text><text class="r" x="0" y="11">↑ ${esc(s.eixos[1])}</text>`;
  v += refs(s, X, Y, mL, W - mR, mT, H - mB);
  if (s.tendencia !== false && R.length > 2) { const f = s.xlog ? Math.log : a => a, g = s.ylog ? Math.log : a => a, gi = s.ylog ? Math.exp : a => a, n = R.length, mx = R.reduce((a, r) => a + f(r[s.x]), 0) / n, my = R.reduce((a, r) => a + g(r[s.y]), 0) / n;
    const b = R.reduce((a, r) => a + (f(r[s.x]) - mx) * (g(r[s.y]) - my), 0) / R.reduce((a, r) => a + (f(r[s.x]) - mx) ** 2, 0), a0 = my - b * mx, ya = gi(a0 + b * f(x0)), yb = gi(a0 + b * f(x1));
    v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(ya))}" y2="${f1(Y(yb))}" stroke="${K.AMBAR}" stroke-width="2" stroke-dasharray="6 4"/>`; }
  const jit = i => s.jitter ? ((i * 7919) % 11 - 5) / 5 * s.jitter : 0;
  R.forEach((r, i) => { const cc = cor(s.corCampo ? r[s.corCampo] : s.cor || 'osso'), d = rot.has(r[s.rotulo]);
    v += `<circle tabindex="0" cx="${f1(X(r[s.x] + jit(i)))}" cy="${f1(Y(r[s.y]))}" r="${d ? 6 : 5}" fill="${d ? K.AMBAR : cc.c}" fill-opacity="${d ? 1 : .8}" stroke="${K.BG}" stroke-width="1.5" data-dica="${esc(`<b>${esc(r[s.rotulo] ?? '')}</b><small>${esc(s.eixos?.[0] || s.x)}: ${fx(r[s.x])}</small><small>${esc(s.eixos?.[1] || s.y)}: ${fy(r[s.y])}</small>`)}"/>`; });
  const L = R.map((r, i) => ({r, i})).filter(o => rot.has(o.r[s.rotulo])), ys = afasta(L.map(o => Y(o.r[s.y]) - 10), 15, mT + 8, H - mB - 6);
  L.forEach((o, k) => { const xx = X(o.r[s.x] + jit(o.i)), dir = xx > W * .6; v += `<text class="an halo" x="${f1(xx + (dir ? -9 : 9))}" y="${f1(ys[k] + 4)}" text-anchor="${dir ? 'end' : 'start'}"><tspan class="anb">${esc(o.r[s.rotulo])}</tspan> <tspan class="tn">${fy(o.r[s.y])}</tspan></text>`; });
  v += notas(s, X, Y, null, W) + numero(s, mL, W - mR, mT, H - mB, c);
  el.innerHTML = v + '</svg>'; SK.roda(el, 'circle[data-dica]'); };

/* 7 · concentração: curva de Lorenz com par de waffles -------------------------------------------------------- */
T.lorenz = (el, s, R) => { const W = el.clientWidth, c = cel(W), wf = s.waffle, lado = wf && !c, pw = lado ? Math.min(W * .56, 520) : W, H = Math.min(pw * .82, 420), mL = 44, mR = 12, mT = 30, mB = 40, fp = fmt('pct');
  const X = escala(false, 0, 1, mL, pw - mR), Y = escala(false, 0, 1, H - mB, mT), L = R.slice().sort((a, b) => a[s.x] - b[s.x]);
  let v = abre(pw, H);
  [0, .25, .5, .75, 1].forEach(t => { v += `<line x1="${mL}" x2="${pw - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fp(t)}</text><text class="e" x="${f1(X(t))}" y="${H - mB + 17}" text-anchor="${t === 1 ? 'end' : t === 0 ? 'start' : 'middle'}">${fp(t)}</text>`; });
  v += `<text class="r" x="${pw - mR}" y="${H - 4}" text-anchor="end">${esc(s.eixos?.[0] || 'parte dos itens')} →</text><text class="r" x="0" y="11">↑ ${esc(s.eixos?.[1] || 'parte do total')}</text>`;
  const d = L.map((r, i) => (i ? 'L' : 'M') + f1(X(r[s.x])) + ' ' + f1(Y(r[s.y]))).join('');
  v += `<path d="${d}L${f1(X(1))} ${f1(Y(1))}L${f1(X(0))} ${f1(Y(0))}Z" fill="url(#hach2)"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="${K.MUDO}" stroke-dasharray="5 4"/><text class="an" fill="${K.MUDO}" transform="translate(${f1(X(.74))} ${f1(Y(.68))}) rotate(${f1(-Math.atan2(Y(0) - Y(1), X(1) - X(0)) * 180 / Math.PI)})" text-anchor="middle" dy="16">${esc(s.igual || 'se todos girassem igual')}</text>`;
  v += `<path d="${d}" fill="none" stroke="${K.BG}" stroke-width="6"/><path d="${d}" fill="none" stroke="${K.AMBAR}" stroke-width="3" stroke-linejoin="round"/>`;
  (s.marcas || []).forEach((mx, i) => { const r = L.find(q => Math.abs(q[s.x] - mx) < 1e-9); if (!r) return; const px = X(r[s.x]), py = Y(r[s.y]);
    v += `<circle cx="${f1(px)}" cy="${f1(py)}" r="5" fill="${K.AMBAR}" stroke="${K.BG}" stroke-width="2" data-dica="${esc(`<b>${fp(r[s.x])} dos itens</b><span class="mono">${fmt('pct1')(r[s.y])}</span> do total`)}"/><text class="an halo" x="${f1(px + 10)}" y="${f1(py + (i ? 18 : 22))}"><tspan class="tn anb">${fp(r[s.x])}</tspan> dos itens → <tspan class="tn anb" fill="${K.AMBAR}">${fp(r[s.y])}</tspan></text>`; });
  let h = v + '</svg>';
  if (wf) h = `<div class="lz${lado ? ' lado' : ''}"><div class="plot" style="width:${lado ? pw + 'px' : '100%'}">${h}</div><div class="wf">${wf.map(w => { const n = Math.round(w.v * 100); return `<div class="wf-b"><p><b>${n}</b> de 100 <span>${esc(w.t)}</span></p><div class="wf-g" aria-hidden="true">${Array.from({length: 100}, (_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</div></div>`; }).join('')}</div></div>`;
  el.innerHTML = h; };

/* 9 · tabela com barras e minigráficos na célula ---------------------------------------------------------------
   colunas: [{c: campo, t: cabeçalho, fmt, tipo: "texto" | "num" | "barra" | "saldo" | "spark" | "chip", max, sec: true (some no celular)}] */
T.tabela = (el, s, R) => { const cols = s.colunas, st = el._ord || (el._ord = {c: s.ordem?.[0] ?? null, d: s.ordem?.[1] ?? -1});
  const L = st.c ? R.slice().sort((a, b) => (a[st.c] > b[st.c] ? 1 : a[st.c] < b[st.c] ? -1 : 0) * st.d) : R, dest = new Set(s.dest || []);
  const mx = Object.fromEntries(cols.filter(k => k.tipo === 'barra' || k.tipo === 'saldo').map(k => [k.c, k.max || Math.max(...R.map(r => Math.abs(r[k.c] ?? 0))) || 1]));
  const spark = a => { if (!a || a.length < 2) return ''; const lo = Math.min(...a), hi = Math.max(...a), w = 92, h = 22, p = a.map((v, i) => f1(1 + i / (a.length - 1) * (w - 6)) + ' ' + f1(2 + (hi - v) / (hi - lo || 1) * (h - 4)));
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="M${p.join('L')}" fill="none" stroke="${K.OSSO}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="${p[p.length - 1].split(' ')[0]}" cy="${p[p.length - 1].split(' ')[1]}" r="2.5" fill="${a[a.length - 1] >= a[0] ? K.ALTA : K.QUEDA}"/></svg>`; };
  const celula = (k, r) => { const v = r[k.c], f = fmt(k.fmt || (k.tipo === 'texto' || k.tipo === 'chip' ? 'txt' : 'num'));
    if (v == null) return '<td class="vz">·</td>';
    if (k.tipo === 'chip') { const cc = SK.rar(v); return `<td class="tx">${cc ? `<i class="sw" style="background:${cc.c}"></i>` : ''}${esc(v)}</td>`; }
    if (k.tipo === 'spark') return `<td class="sp">${spark(v)}</td>`;
    if (k.tipo === 'barra') return `<td class="nb"><span class="mono">${f(v)}</span><i class="bar"><b style="width:${f1(Math.min(100, Math.abs(v) / mx[k.c] * 100))}%"></b></i></td>`;
    if (k.tipo === 'saldo') { const p = Math.min(50, Math.abs(v) / mx[k.c] * 50); return `<td class="nb"><span class="mono ${v < 0 ? 'neg' : 'pos'}">${f(v)}</span><i class="bar sal"><b class="${v < 0 ? 'neg' : 'pos'}" style="width:${f1(p)}%;${v < 0 ? 'right:50%' : 'left:50%'}"></b></i></td>`; }
    return k.tipo === 'texto' || !k.tipo && typeof v === 'string' ? `<td class="tx">${esc(f(v))}</td>` : `<td class="nu mono">${f(v)}</td>`; };
  el.innerHTML = `<div class="tb-r"><table class="tb"><thead><tr>${cols.map(k => `<th scope="col" class="${k.tipo === 'texto' || k.tipo === 'chip' || k.tipo === 'spark' ? 'tx' : 'nu'}${k.sec ? ' sec' : ''}" ${st.c === k.c ? `aria-sort="${st.d > 0 ? 'ascending' : 'descending'}"` : ''}>${k.tipo === 'spark' ? esc(k.t) : `<button type="button" data-c="${k.c}">${esc(k.t)}<span aria-hidden="true">${st.c === k.c ? (st.d > 0 ? ' ↑' : ' ↓') : ''}</span></button>`}</th>`).join('')}</tr></thead><tbody>${L.map(r => `<tr${dest.has(r[cols[0].c]) ? ' class="d"' : ''}>${cols.map(k => celula(k, r).replace('<td class="', `<td class="${k.sec ? 'sec ' : ''}`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  el.querySelectorAll('th button').forEach(b => b.onclick = () => { const k = b.dataset.c; st.d = st.c === k ? -st.d : (typeof R[0][k] === 'string' ? 1 : -1); st.c = k; T.tabela(el, s, R); el.querySelector(`th button[data-c="${k}"]`)?.focus(); }); };

/* 10 · colunas por categoria (ano, mês, faixa, defasagem). Aceita valores negativos, intervalo (`lo`, `hi`),
   séries lado a lado (`serie`) ou empilhadas (`serie` + `empilha`), destaque (`dest`) e "não significativo" (`sig`) --- */
T.barras = (el, s, R) => { let mB = 28; const W = el.clientWidth, c = cel(W), H = alt(s, c, 300, 240), mR = 4, mT = 24, fy = fmt(s.fmt?.y), fe = fmt(s.fmt?.eixo || s.fmt?.y), fx = fmt(s.fmt?.x || 'txt');
  const xs = [...new Set(R.map(r => r[s.x]))], ser = s.serie ? (s.ordem || [...new Set(R.map(r => r[s.serie]))]) : [null], pilha = !!(s.empilha && s.serie), dest = new Set(s.dest == null ? [] : [].concat(s.dest));
  const curtos = xs.map(x => String(s.xcurto?.[x] ?? fx(x))), lmax = Math.max(...curtos.map(t => t.length)) * 6.8, bandP = (W - 50) / xs.length, degrau = !/^\d{4}$/.test(curtos[0]) && lmax > bandP && lmax <= bandP * 2; if (degrau) mB = 42;
  let lo = 0, hi = 0;
  if (pilha) xs.forEach(x => { hi = Math.max(hi, R.filter(r => r[s.x] === x).reduce((a, r) => a + r[s.y], 0)); });
  else R.forEach(r => { lo = Math.min(lo, r[s.y], s.lo && r[s.lo] != null ? r[s.lo] : 0); hi = Math.max(hi, r[s.y], s.hi && r[s.hi] != null ? r[s.hi] : 0); });
  (s.ref || []).forEach(r => { lo = Math.min(lo, r.y); hi = Math.max(hi, r.y); }); if (s.faixa) { lo = Math.min(lo, s.faixa[0]); hi = Math.max(hi, s.faixa[1]); }
  if (!pilha) { const p = (hi - lo) * .12; hi += hi > 0 ? p : 0; lo -= lo < 0 ? p : 0; }
  const mk = marcas(lo, hi, 3), mL = Math.max(34, Math.max(...mk.map(t => fe(t).length)) * 7.4 + 12);
  const Y = escala(false, lo, hi, H - mB, mT), band = (W - mL - mR) / xs.length, ng = pilha ? 1 : ser.length, bw = Math.min(band * .8, 54 * ng) / ng, pula = degrau ? 1 : Math.ceil((c ? 30 : 34) / band);
  const rot = s.rotulos || (band >= 46 && ng === 1 && !pilha ? 'todos' : 'dest'), corDe = (k, r) => cor(s.cores?.[k] ?? k ?? (s.corCampo ? r[s.corCampo] : s.cor || 'osso'));
  let v = abre(W, H);
  mk.forEach(t => { v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${K.FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 7}" y="${f1(Y(t) + 4)}" text-anchor="end">${fe(t)}</text>`; });
  if (s.faixa) v += `<rect x="${mL}" y="${f1(Y(s.faixa[1]))}" width="${W - mL - mR}" height="${f1(Y(s.faixa[0]) - Y(s.faixa[1]))}" fill="url(#hach2)" opacity=".7"/>`;
  xs.forEach((x, xi) => { const cx = mL + band * (xi + .5), L = R.filter(r => r[s.x] === x), d = dest.has(x); let acc = 0;
    ser.forEach((k, gi) => { const r = k == null ? L[0] : L.find(q => q[s.serie] === k); if (!r || r[s.y] == null) return;
      const cc = corDe(k, r), fraco = s.sig && r[s.sig] === false, parc = s.parcial && r[s.parcial], val = r[s.y], bx = pilha ? cx - bw / 2 : cx - ng * bw / 2 + gi * bw;
      const ya = Y(pilha ? acc + val : Math.max(0, val)), yb = Y(pilha ? acc : Math.min(0, val)); if (pilha) acc += val;
      const enche = parc ? 'url(#hach2)' : d && ng === 1 && !pilha ? K.AMBAR : cc.c, op = parc ? 1 : fraco ? .32 : pilha ? (s.rotSerie && k !== s.rotSerie ? .5 : 1) : d || ng > 1 ? 1 : .8;
      const tip = `<small>${esc(fx(x))}${parc ? ' · ano incompleto' : ''}${fraco ? ' · não se distingue do acaso' : ''}</small>${k != null ? `<b>${esc(s.nomes?.[k] ?? k)}</b>` : ''}<b class="mono">${fy(val)}</b>${s.lo && r[s.lo] != null ? `<small>intervalo de 95%: ${fy(r[s.lo])} a ${fy(r[s.hi])}</small>` : ''}${(s.dicaMais || []).map(([cp, t, f]) => r[cp] == null ? '' : `<small>${esc(t)}: ${fmt(f)(r[cp])}</small>`).join('')}`;
      v += `<rect x="${f1(bx + (pilha || ng === 1 ? 0 : .5))}" y="${f1(ya)}" width="${f1(Math.max(1, bw - (ng > 1 ? 1 : 0)))}" height="${f1(Math.max(1, yb - ya - (pilha ? 1 : 0)))}" fill="${enche}" fill-opacity="${op}" ${parc ? `stroke="${K.FIO2}"` : ''} data-cor="${cc.c}" data-dica="${esc(tip)}"/>`;
      if (s.lo && r[s.lo] != null) v += `<line x1="${f1(bx + bw / 2)}" x2="${f1(bx + bw / 2)}" y1="${f1(Y(r[s.hi]))}" y2="${f1(Y(r[s.lo]))}" stroke="${K.BG}" stroke-width="4"/><line x1="${f1(bx + bw / 2)}" x2="${f1(bx + bw / 2)}" y1="${f1(Y(r[s.hi]))}" y2="${f1(Y(r[s.lo]))}" stroke="${K.OSSO}" stroke-width="1.5" stroke-opacity="${fraco ? .5 : 1}"/>`;
      if (pilha) { if (s.rotSerie === k && (d || !dest.size && band >= 40) && yb - ya > 16) v += `<text class="tn" x="${f1(cx)}" y="${f1(ya + 15)}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14100A" pointer-events="none">${fy(val)}</text>`; }
      else if (rot === 'todos' || rot === 'dest' && d) { const topo = Math.min(ya, s.hi && r[s.hi] != null ? Y(r[s.hi]) : ya), base = Math.max(yb, s.lo && r[s.lo] != null ? Y(r[s.lo]) : yb);
        v += `<text class="tn halo" x="${f1(bx + bw / 2)}" y="${f1(val >= 0 ? topo - 6 : base + 15)}" text-anchor="middle" font-size="12" fill="${d && ng === 1 ? K.AMBAR : fraco ? K.MUDO : K.OSSO}" font-weight="${d ? 700 : 400}">${fy(val)}</text>`; } });
    if (xi % pula === 0 || d) v += `<text class="e" x="${f1(cx)}" y="${H - 8 - (degrau && xi % 2 === 0 ? 14 : 0)}" text-anchor="middle" ${d ? `fill="${K.AMBAR}"` : ''}>${c && /^\d{4}$/.test(fx(x)) ? "'" + fx(x).slice(2) : esc(s.xcurto && (degrau || band < String(fx(x)).length * 7) ? s.xcurto[x] ?? fx(x) : fx(x))}</text>`; });
  if (lo < 0) v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(0))}" y2="${f1(Y(0))}" stroke="${K.MUDO}"/>`;
  (s.ref || []).forEach(r => { const cc = cor(r.cor || 'ambar').c; v += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(r.y))}" y2="${f1(Y(r.y))}" stroke="${cc}" stroke-width="1.5" ${r.traco === false ? '' : 'stroke-dasharray="5 4"'}/><text class="r halo" x="${W - mR}" y="${f1(Y(r.y) + (r.abaixo ? 15 : -7))}" text-anchor="end" fill="${cc}">${esc(r.t || '')}</text>`; });
  v += numero(s, mL, W - mR, mT, H - mB, c);
  el.innerHTML = v + '</svg>' + (s.serie && s.legenda !== false ? `<p class="leg-s">${ser.map(k => `<span><i style="background:${corDe(k, {}).c}"></i>${esc(s.nomes?.[k] ?? k)}</span>`).join('')}</p>` : '') + (s.eixo ? `<p class="eixo-t" style="padding-left:${mL}px">${esc(s.eixo)}</p>` : ''); };

/* 12 · partes de um todo: uma barra de 100% por medida (`linha`), fatiada por `seg`. Para "13% das vendas, 61% do dinheiro" --- */
T.partes = (el, s, R) => { const W = el.clientWidth, c = cel(W), fv = fmt(s.fmt?.v || 'pct'), linhas = [...new Set(R.map(r => r[s.linha]))], segs = s.ordem || [...new Set(R.map(r => r[s.seg]))], dest = new Set(s.dest || [segs[0]]);
  const bh = c ? 30 : 36, vao = c && !s.semRotulo ? 34 : 18, mL = c || s.semRotulo ? 0 : Math.min(190, W * .26), mT = 4, H = mT + linhas.length * (bh + vao), w = W - mL, ops = [1, .62, .46, .34, .24, .16];
  let v = abre(W, H), k2 = 0; const op = {}; segs.forEach(k => { op[k] = dest.has(k) ? 1 : ops[Math.min(ops.length - 1, ++k2)]; });
  linhas.forEach((l, i) => { const y = mT + i * (bh + vao) + (c && !s.semRotulo ? 18 : 0); let acc = 0;
    v += s.semRotulo ? '' : c ? `<text x="0" y="${y - 6}" font-size="13" font-weight="600" font-stretch="88%" fill="${K.OSSO}">${esc(l)}</text>` : `<text x="${mL - 14}" y="${y + bh / 2 + 5}" text-anchor="end" font-size="14" font-weight="600" font-stretch="88%" fill="${K.OSSO}">${esc(l)}</text>`;
    segs.forEach(k => { const r = R.find(q => q[s.linha] === l && q[s.seg] === k); if (!r) return; const x = mL + acc * w, sw = r[s.v] * w, d = dest.has(k), cc = d ? cor(s.cores?.[k] ?? 'ambar') : cor(s.cores?.[k] ?? 'osso'); acc += r[s.v];
      v += `<rect x="${f1(x)}" y="${y}" width="${f1(Math.max(1, sw - 2))}" height="${bh}" fill="${cc.c}" fill-opacity="${op[k]}" data-cor="${cc.c}" data-dica="${esc(`<small>${esc(l)}</small><b>${esc(k)}</b><span class="mono">${fmt('pct1')(r[s.v])}</span>`)}"/>`;
      if (d && sw > 44) v += `<text class="gn" x="${f1(x + 9)}" y="${y + bh / 2 + (c ? 7 : 9)}" font-size="${c ? 20 : 25}" fill="#14100A" pointer-events="none">${fv(r[s.v])}</text>`;
      else if (!d && sw > 64) v += `<text x="${f1(x + 8)}" y="${y + bh / 2 + 4}" font-size="12.5" font-weight="600" font-stretch="86%" fill="${op[k] > .5 ? '#14100A' : K.OSSO}" pointer-events="none">${esc(corte(k, Math.floor((sw - 50) / 6.4)))} <tspan class="tn" font-weight="400">${fv(r[s.v])}</tspan></text>`; }); });
  el.innerHTML = v + '</svg>' + `<p class="leg-s">${segs.map(k => `<span><i style="background:${(dest.has(k) ? cor(s.cores?.[k] ?? 'ambar') : cor(s.cores?.[k] ?? 'osso')).c};opacity:${op[k]}"></i>${esc(k)}</span>`).join('')}</p>`; };

/* 13 · descontinuidade: um painel por fronteira (`painel`), pontos de cada lado (`lado` 0 ou 1) e a reta ajustada de cada lado (`retas`).
   O salto escrito em cada painel vem de `resumo` (campos salto e salto_corrigido), nunca é calculado aqui ---------------------- */
T.descontinuidade = (el, s, R, A) => { const W = el.clientWidth, c = cel(W), G = agrupa(R, s.painel), Rt = agrupa(SK.pega(A, s.retas) || [], s.painel), Rs = new Map((SK.pega(A, s.resumo) || []).map(r => [r[s.painel], r])), fy = fmt(s.fmt?.y || 'sinal');
  const cols = c ? 1 : W < 900 ? 2 : Math.min(4, G.size), [lo, hi] = ext(R, [s.y]), pad = (hi - lo) * .12, pmax = Math.max(...R.map(r => r[s.peso] || 1)), ex = v => Math.exp(v) - 1;
  el.innerHTML = `<div class="mm" style="--cols:${cols}">${[...G.keys()].map((k, i) => { const r = Rs.get(k);
    return `<div class="mm-p"><p class="mm-t"><b>${esc(k)}</b></p><div class="plot" data-k="${i}"></div>${r ? `<p class="rd-n"><b class="mono ${r.salto < 0 ? 'neg' : 'pos'}">${fy(r.salto)}</b> na fronteira${r.salto_corrigido != null ? ` (corrigido: ${fy(r.salto_corrigido)})` : ''}<br><span>${fy(r.entre_desgastes)} entre os dois desgastes inteiros · ${fy(r.densidade)} de anúncios logo depois</span></p>` : ''}</div>`; }).join('')}</div>` + (s.eixo ? `<p class="eixo-t">${esc(s.eixo)}</p>` : '');
  [...G.keys()].forEach((k, i) => { const p = el.querySelector(`[data-k="${i}"]`), w = p.clientWidth, H = c ? 200 : 220, mL = 40, mR = 6, mT = 10, mB = 24, P = G.get(k), [x0, x1] = ext(P, [s.x]);
    const X = escala(false, x0 - .5, x1 + .5, mL, w - mR), Y = escala(false, lo - pad, hi + pad, H - mB, mT); let v = abre(w, H);
    [-.5, -.25, 0, .5, 1, 2].map(p => [p, Math.log(1 + p)]).filter(([, t]) => t > lo - pad && t < hi + pad).forEach(([p, t]) => { v += `<line x1="${mL}" x2="${w - mR}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${p === 0 ? K.FIO2 : K.FIO}" ${p ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 6}" y="${f1(Y(t) + 4)}" text-anchor="end">${fy(p)}</text>`; });
    v += `<line x1="${f1(X(0))}" x2="${f1(X(0))}" y1="${mT}" y2="${H - mB}" stroke="${K.AMBAR}" stroke-width="2"/>`;
    [-4, -2, 2, 4].forEach(t => { if (t > x0 && t < x1) v += `<text class="e" x="${f1(X(t))}" y="${H - 7}" text-anchor="middle">${SK.FMT.defas(t)}</text>`; });
    (Rt.get(k) || []).reduce((m, r) => (m[r[s.lado]] = (m[r[s.lado]] || []).concat([r]), m), []).forEach(L => { L.sort((a, b) => a[s.x] - b[s.x]); v += `<path d="${L.map((r, j) => (j ? 'L' : 'M') + f1(X(r[s.x])) + ' ' + f1(Y(r[s.y]))).join('')}" fill="none" stroke="${K.OSSO}" stroke-width="2"/>`; });
    P.forEach(r => { v += `<circle cx="${f1(X(r[s.x]))}" cy="${f1(Y(r[s.y]))}" r="${f1(2.5 + 4 * Math.sqrt((r[s.peso] || 1) / pmax))}" fill="${K.OSSO}" fill-opacity=".55" stroke="${K.BG}" data-dica="${esc(`<small>${SK.FMT.defas(r[s.x])} centésimo${Math.abs(r[s.x]) >= 2 ? 's' : ''} da fronteira</small><b class="mono">${fy(ex(r[s.y]))}</b><small>${nf(r.anuncios || 0)} anúncios · ${nf(r.familias || 0)} skins</small>`)}"/>`; });
    p.innerHTML = v + '</svg>'; }); };

/* 11 · imagem pronta (PNG ou SVG exportado pela análise), para integrar uma figura antes de redesenhá-la --------- */
T.imagem = (el, s, R, A) => { el.innerHTML = `<img class="fig-img" decoding="async" src="${esc(s.img || A?.figura || '')}" alt="${esc(s.alt_texto || A?.conclusao || '')}" onerror="this.outerHTML='<p class=&quot;aviso&quot;>Imagem da figura não encontrada.</p>'">`; };
})(window.SK);
