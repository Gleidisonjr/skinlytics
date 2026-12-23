'use strict';
/* Skinlytics · Inspect. Todos os gráficos são SVG/canvas desenhados aqui, a partir de dados/dados.json. */
(async () => {
let D;
try { D = await fetch('dados/dados.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
catch (e) { document.querySelector('#hero-plot').innerHTML = '<p class="aviso">Não foi possível carregar os dados. Abra a página por um servidor web (por exemplo, GitHub Pages).</p>'; return; }
const $ = (s, e = document) => e.querySelector(s);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf = (v, d = 0) => v.toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});
const usd = (c, d) => { const v = c / 100, a = Math.abs(v); return (v < 0 ? '−' : '') + 'US$\u00a0' + nf(a, d ?? (a >= 1000 ? 0 : 2)); };
const mil = c => { const v = c / 100; return 'US$\u00a0' + (v >= 1e6 ? nf(v / 1e6, 1) + ' mi' : nf(v / 1e3, 0) + ' mil'); };
const pct = (v, d) => nf(v * 100, d ?? (v < .001 ? 2 : v < .1 ? 1 : 0)) + '%';
const sinal = (v, d = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v) * 100, d) + '%';
const vezes = (v, d) => nf(v, d ?? (v >= 10 ? 0 : v >= 2 ? 1 : 2)) + '×';
const f1 = v => +v.toFixed(1);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const RAR = [
  {n: 'Nível Consumidor', c: '#B0C3D9', t: '#B0C3D9'}, {n: 'Nível Industrial', c: '#5E98D9', t: '#7FB0E8'},
  {n: 'Nível Militar', c: '#4B69FF', t: '#93A5FF'}, {n: 'Restrito', c: '#8847FF', t: '#B797FF'},
  {n: 'Secreto', c: '#D32CE6', t: '#EC82F8'}, {n: 'Oculto', c: '#EB4B4B', t: '#FF8080'},
  {n: 'Rara especial', c: '#FFE066', t: '#FFE066'}, {n: 'Contrabandeado', c: '#E4AE39', t: '#E4AE39'}];
const DESG = [null, 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const ABR = [null, 'FN', 'MW', 'FT', 'WW', 'BS'];
const LIM = [0, .07, .15, .38, .45, 1];
const OSSO = '#EFECE4', MUDO = '#98A0AE', AMBAR = '#FF9F1C', FIO = '#2A2F3A', FIO2 = '#3A404D', BG = '#0D0F13';

const SILA = {m4s: 'm4', aug: 'm4', usp: 'pistola', deagle: 'pistola', p90: 'smg'};
const foto = (sil0, suf, tam = '256fx192f', extra = '', sil = SILA[sil0] || sil0) => `<span class="foto" ${extra}><svg class="sub" viewBox="${sil === 'caixa' ? '0 0 128 96' : '0 0 128 48'}" aria-hidden="true"><use href="#s-${sil}"/></svg>${suf ? `<img alt="" loading="lazy" decoding="async" src="${D.prefixo}${suf}/${tam}" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : ''}</span>`;
const fbar = p => `<div class="fbar" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i>${p == null ? '' : `<b class="marc" style="--p:${p}"></b>`}</div>`;
const nomeItem = (a, p, rara) => (rara ? '★ ' : '') + a + (p ? ' | ' + p : '');

/* ---------- dica flutuante ---------- */
const dicaEl = $('#dica');
function dica(html, x, y, cor) {
  if (!html) { dicaEl.hidden = true; return; }
  dicaEl.innerHTML = html; dicaEl.style.setProperty('--r', cor || AMBAR); dicaEl.hidden = false;
  const r = dicaEl.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  dicaEl.style.left = Math.max(8, Math.min(vw - r.width - 8, x + 14)) + 'px';
  dicaEl.style.top = (y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18) + 'px';
}
addEventListener('scroll', () => dica(null), {passive: true});

/* rótulos que não podem se sobrepor: empurra na vertical mantendo a ordem */
function afasta(ys, min, lo, hi) {
  const o = ys.map((y, i) => ({y, i})).sort((a, b) => a.y - b.y);
  for (let k = 1; k < o.length; k++) if (o[k].y - o[k - 1].y < min) o[k].y = o[k - 1].y + min;
  if (hi != null && o.length && o[o.length - 1].y > hi) { o[o.length - 1].y = hi; for (let k = o.length - 2; k >= 0; k--) if (o[k + 1].y - o[k].y < min) o[k].y = o[k + 1].y - min; }
  if (lo != null && o.length && o[0].y < lo) { o[0].y = lo; for (let k = 1; k < o.length; k++) if (o[k].y - o[k - 1].y < min) o[k].y = o[k - 1].y + min; }
  const r = []; o.forEach(e => r[e.i] = e.y); return r;
}

/* =====================================================================
   01 · CAIXAS: colunas empilhadas por raridade sob a linha do empate
   ===================================================================== */
const C = D.caixas;
let selC = C.findIndex(c => c.n === 'Kilowatt Case');
const curto = n => n.replace(/ Weapon Case/, '').replace(/ Case$/, '').replace(/^Operation /, 'Op. ').replace('CS:GO Weapon', 'CS:GO');
function fichaCaixa() {
  const c = C[selC], el = $('#hero-ficha');
  el.innerHTML = `${foto('caixa', c.img, '256fx192f')}<div>
    <p class="ficha-t"><b>${esc(c.n)}</b><span>${c.ano}</span></p>
    <p class="ficha-n"><b>${Math.round(c.dev * 100)}¢</b><span>voltam de cada dólar.<i class="ext"><br>Abrir custa ${usd(c.custo)}: ${usd(c.preco)} da caixa + US$&nbsp;2,49 da chave.</i></span></p>
    <div class="volta" aria-hidden="true">${c.parte.map((p, k) => `<i style="--c:${RAR[k + 2].c};width:${f1(p * 100)}%"></i>`).join('')}</div>
    <p class="ficha-l">De quem abre 100 caixas, <b>${pct(c.c100)}</b> sai no lucro. Em <b>${pct(1 - c.c1)}</b> das aberturas o item vale menos que a abertura.</p>
  </div>
  <div class="ficha-nav"><button type="button" data-d="-1">‹ devolve mais</button><button type="button" data-d="1">devolve menos ›</button></div>`;
}
$('#hero-ficha').addEventListener('click', e => { const b = e.target.closest('button'); if (b) seleciona(selC + +b.dataset.d); });
let heroGeo = null;
function seleciona(i) {
  selC = (i + C.length) % C.length; fichaCaixa();
  const el = $('#hero-plot');
  el.querySelectorAll('.col').forEach(g => g.classList.toggle('sel', +g.dataset.i === selC));
  if (heroGeo) heroGeo();
}
function hero() {
  const el = $('#hero-plot'), W = el.clientWidth, n = C.length, med = D.caixas_resumo.mediana;
  const fig = el.parentNode, ficha = $('#hero-ficha');
  if (matchMedia('(max-width: 800px)').matches) { // celular e tablet em pé: 42 linhas, a linha do empate fica na direita
    const rh = W > 560 ? 15 : 12.7, bh = W > 560 ? 10 : 8.4, mT = 24, mB = 20, H = mT + n * rh + mB, xL = W - 1.5, x = v => v * xL;
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
    s += `<text class="r" x="0" y="11">Voltam, por dólar</text><text class="r" x="${xL}" y="11" text-anchor="end" fill="${AMBAR}">US$ 1,00 gasto: o empate ↓</text>`;
    for (const t of [.25, .5, .75]) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${mT - 4}" y2="${H - mB + 2}" stroke="${FIO}" stroke-dasharray="1 4"/><text class="e" x="${x(t)}" y="${H - 5}" text-anchor="middle">${t * 100}¢</text>`;
    s += `<text class="e" x="0" y="${H - 5}">0</text>`;
    C.forEach((c, i) => {
      const y = mT + i * rh; let acc = 0;
      s += `<g class="col${i === selC ? ' sel' : ''}" data-i="${i}"><rect class="alvo" x="0" y="${y - (rh - bh) / 2}" width="${W}" height="${rh}"/><rect x="${x(c.dev)}" y="${y}" width="${xL - x(c.dev)}" height="${bh}" fill="url(#hach)"/>`;
      c.parte.forEach((p, k) => { s += `<rect x="${f1(x(acc))}" y="${y}" width="${f1(Math.max(0, x(p) - .8))}" height="${bh}" fill="${RAR[k + 2].c}"/>`; acc += p; });
      s += `<text class="cel" x="${f1(x(c.dev) + 5)}" y="${f1(y + bh - .2)}"><tspan class="tn">${Math.round(c.dev * 100)}</tspan> ${esc(curto(c.n))}</text></g>`;
    });
    s += `<line x1="${xL}" x2="${xL}" y1="${mT - 6}" y2="${H - mB + 2}" stroke="${AMBAR}" stroke-width="2"/></svg>`;
    el.innerHTML = s; el.style.height = ''; ficha.style.cssText = ''; heroGeo = null;
    return;
  }
  const H = el.clientHeight, mL = 50, mR = 2, mT = 32, mB = 46;
  const y0 = H - mB, yL = mT, y = v => y0 - v * (y0 - yL);
  const band = (W - mL - mR) / n, bw = Math.min(band * .74, 30), cw = Math.min(band * 1.04, 38), ch = cw * .75, cx = i => mL + band * (i + .5);
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  for (const t of [0, .25, .5, .75]) s += `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/><text class="e" x="${mL - 10}" y="${y(t) + 4}" text-anchor="end">${t ? t * 100 + '¢' : '0'}</text>`;
  s += `<text class="e" x="${mL - 10}" y="${yL + 4}" text-anchor="end" fill="${AMBAR}">100¢</text>`;
  // mediana: aparece onde as colunas já ficaram para trás
  const iMed = C.findIndex(c => c.dev < med);
  s += `<line x1="${cx(iMed) - band / 2}" x2="${W - mR}" y1="${y(med)}" y2="${y(med)}" stroke="${OSSO}" stroke-opacity=".55" stroke-dasharray="5 4"/>`;
  s += `<text class="r" x="${W - mR}" y="${y(med) + 17}" text-anchor="end" fill="${OSSO}">Mediana das 42 caixas: <tspan class="tn">${Math.round(med * 100)}¢</tspan></text>`;
  C.forEach((c, i) => {
    const x = cx(i) - bw / 2; let acc = 0;
    s += `<g class="col${i === selC ? ' sel' : ''}" data-i="${i}"><rect class="alvo" x="${f1(cx(i) - band / 2)}" y="${yL}" width="${f1(band)}" height="${y0 - yL + 28}"/><rect x="${f1(x)}" y="${yL + 1}" width="${f1(bw)}" height="${f1(y(c.dev) - yL - 1)}" fill="url(#hach)"/>`;
    c.parte.forEach((p, k) => { const ya = y(acc + p), h = y(acc) - ya; acc += p; s += `<rect x="${f1(x)}" y="${f1(ya)}" width="${f1(bw)}" height="${f1(Math.max(0, h - 1))}" fill="${RAR[k + 2].c}"/>`; });
    s += `<g transform="translate(${f1(cx(i) - cw / 2)} ${f1(y(c.dev) - ch - 2)})"><use href="#s-caixa" width="${f1(cw)}" height="${f1(ch)}" fill="#D6D4CE"/>${c.img ? `<image href="${D.prefixo}${c.img}/256fx192f" width="${f1(cw)}" height="${f1(ch)}" opacity="0" onload="this.style.opacity=1;this.previousElementSibling.style.opacity=0" onerror="this.remove()"/>` : ''}</g>`;
    s += `<text class="tn v" x="${f1(cx(i))}" y="${y0 + 18}" text-anchor="middle">${Math.round(c.dev * 100)}</text></g>`;
  });
  s += `<line x1="${mL}" x2="${W - mR}" y1="${yL}" y2="${yL}" stroke="${AMBAR}" stroke-width="2"/>`;
  s += `<text class="r" x="${mL}" y="${yL - 11}" fill="${AMBAR}">US$ 1,00 gasto em caixa + chave: a linha do empate</text><text class="r" x="${W - mR}" y="${yL - 11}" text-anchor="end" fill="${AMBAR}">nenhuma caixa encosta nela</text>`;
  s += `<text class="r" x="${mL}" y="${H - 6}">Centavos que voltam de cada dólar, da caixa que mais devolve para a que menos devolve</text>`;
  // anotações dentro da área: a melhor caixa e o peso do ouro
  const a1x = cx(0) + band * .7, a1y = yL + 30;
  s += `<path d="M${cx(0)} ${y(C[0].dev) - ch - 6}V${a1y - 4}H${a1x - 6}" fill="none" stroke="${MUDO}"/>`;
  s += `<text class="an" x="${a1x}" y="${a1y}"><tspan class="anb">${esc(C[0].n)}</tspan> é a que mais devolve:</text><text class="an" x="${a1x}" y="${a1y + 18}"><tspan class="tn anb">${Math.round(C[0].dev * 100)}¢</tspan> por dólar. Faltam <tspan class="tn">${Math.round((1 - C[0].dev) * 100)}¢</tspan> para empatar.</text>`;
  const j = 12, cj = C[j], topoJ = y(cj.dev), ouroJ = y(cj.dev - cj.parte[4] / 2), a2x = cx(j) + band * 1.1, a2y = Math.max(a1y + 62, topoJ - ch - 64);
  s += `<path d="M${cx(j) + bw / 2 + 2} ${ouroJ}H${a2x - 12}V${a2y + 12}" fill="none" stroke="${RAR[6].c}"/>`;
  s += `<text class="an" x="${a2x - 4}" y="${a2y}"><tspan fill="${RAR[6].c}" class="anb">★ sai 1 vez a cada 385 aberturas</tspan></text><text class="an" x="${a2x - 4}" y="${a2y + 18}">e responde por <tspan class="tn anb">${pct(D.caixas_resumo.ouro, 0)}</tspan> do que volta</text><text class="an" x="${a2x - 4}" y="${a2y + 36}">na caixa mediana.</text>`;
  s += `<path id="hero-liga" fill="none" stroke="${OSSO}" stroke-opacity=".6"/></svg>`;
  el.innerHTML = s;
  // cartão da caixa selecionada no triângulo vazio da direita
  const fw = Math.min(540, W * .42), folga = y(med) - yL - 30;
  ficha.style.cssText = `right:0;top:${yL + 16}px;width:${fw}px`;
  ficha.classList.toggle('mini', folga < 200);
  heroGeo = () => {
    const fr = ficha.getBoundingClientRect(), pr = el.getBoundingClientRect(), c = C[selC];
    const fx0 = fr.left - pr.left, fy1 = fr.bottom - pr.top, px = cx(selC), topo = y(c.dev) - ch - 5;
    const ax = Math.max(fx0 + 24, Math.min(fx0 + fr.width - 24, px));
    const p = $('#hero-liga'); if (!p) return;
    p.setAttribute('d', px >= fx0 - 4 ? (topo > fy1 + 6 ? `M${px} ${topo}V${fy1 + 1}` : '') : `M${px} ${topo}V${Math.min(topo - 10, fy1 - 30)}H${fx0}`);
  };
  heroGeo();
}
const heroEl = $('#hero-plot');
heroEl.addEventListener('pointerover', e => { const g = e.target.closest('.col'); if (g && e.pointerType === 'mouse' && +g.dataset.i !== selC) seleciona(+g.dataset.i); });
heroEl.addEventListener('click', e => { const g = e.target.closest('.col'); if (g) seleciona(+g.dataset.i); });
heroEl.addEventListener('keydown', e => {
  const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
  if (d) { e.preventDefault(); seleciona(selC + d); } else if (e.key === 'Home') { e.preventDefault(); seleciona(0); } else if (e.key === 'End') { e.preventDefault(); seleciona(C.length - 1); }
});

/* =====================================================================
   Simulador: 1.000 aberturas, saldo acumulado alinhado ao mosaico
   ===================================================================== */
const N = 1000;
const sim = {ci: selC, r: null, ate: N, anim: 0};
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function sorteia(c, n, rnd) {
  if (!c.cum) { let a = 0; c.cum = c.s.map(o => a += o[4]); }
  const tot = c.cum[c.cum.length - 1], out = new Array(n);
  for (let k = 0; k < n; k++) { const u = rnd() * tot; let lo = 0, hi = c.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c.cum[m] > u) hi = m; else lo = m + 1; } out[k] = c.s[lo]; }
  return out;
}
function roda(semente) {
  const c = C[sim.ci], o = sorteia(c, N, mulberry(semente)), bal = new Float64Array(N), volta = new Float64Array(N); let v = 0;
  o.forEach((s, k) => { v += s[3]; volta[k] = v; bal[k] = v - c.custo * (k + 1); });
  const ordem = o.map((s, k) => k).sort((a, b) => o[b][3] - o[a][3]);
  sim.r = {c, o, bal, volta, top: ordem.slice(0, 3)};
}
function simLinha() {
  // mesma régua do herói: centavos de volta por dólar gasto até cada abertura, contra a linha do empate
  const el = $('#sim-linha'), W = el.clientWidth, cel = W < 720, H = cel ? 230 : 270, {c, o, bal, volta, top} = sim.r, ate = sim.ate;
  const mT = 26, mB = 26, teto = 1.12, x = k => k / N * W, y = v => mT + (teto - Math.min(teto, v)) / teto * (H - mT - mB), raz = k => volta[k] / (c.custo * (k + 1));
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  let d = '', a = `M0 ${f1(y(1))}`;
  for (let k = 0; k < ate; k++) { const yy = f1(y(raz(k))), seg = `${k ? 'V' : 'M0 '}${yy}H${f1(x(k + 1))}`; d += seg; a += `V${yy}H${f1(x(k + 1))}`; }
  if (ate) s += `<path d="${a}V${f1(y(1))}Z" fill="url(#hach)"/>`;
  for (const t of [.25, .5, .75]) s += `<line x1="0" x2="${W}" y1="${f1(y(t))}" y2="${f1(y(t))}" stroke="${FIO}" stroke-dasharray="1 5"/>` + (Math.abs(t - c.dev) < .09 ? '' : `<text class="e" x="0" y="${f1(y(t) - 5)}">${t * 100}¢</text>`);
  s += `<line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="${FIO}"/>`;
  s += `<line x1="0" x2="${W}" y1="${y(1)}" y2="${y(1)}" stroke="${AMBAR}" stroke-width="2"/><text class="r" x="0" y="${y(1) - 9}" fill="${AMBAR}">100¢ de volta por dólar: o empate</text>`;
  s += `<line x1="0" x2="${W}" y1="${y(c.dev)}" y2="${y(c.dev)}" stroke="${OSSO}" stroke-opacity=".6" stroke-dasharray="5 4"/>`;
  s += `<text class="an halo" x="0" y="${f1(y(c.dev) - 8)}">média teórica desta caixa: <tspan class="tn anb">${Math.round(c.dev * 100)}¢</tspan></text>`;
  if (ate) s += `<path d="${d}" fill="none" stroke="${OSSO}" stroke-width="1.8" stroke-linejoin="round"/>`;
  top.forEach((k, r) => { if (k < ate) { const sk = D.skins[o[k][0]]; s += `<circle cx="${f1(x(k + 1))}" cy="${f1(y(raz(k)))}" r="${r ? 4 : 5.5}" fill="${RAR[sk[2]].c}" stroke="${BG}" stroke-width="1.5"/>`; } });
  if (ate === N && !cel) { const k = top[0], sk = D.skins[o[k][0]], px = x(k + 1), dir = px > W * .5, py = y(raz(k)) + 24;
    s += `<text class="an halo" x="${f1(px + (dir ? 6 : -6))}" y="${f1(py)}" text-anchor="${dir ? 'end' : 'start'}">${cel ? '' : 'o melhor item: '}<tspan class="anb" fill="${RAR[sk[2]].t}">${esc(nomeItem(sk[0], sk[1], sk[2] === 6))}</tspan>, <tspan class="tn">${usd(o[k][3], 0)}</tspan></text>`; }
  if (ate) { const r = raz(ate - 1), px = x(ate), b = bal[ate - 1]; s += `<circle cx="${f1(px)}" cy="${f1(y(r))}" r="4.5" fill="${OSSO}"/>`;
    if (ate === N) { const yb = y(1) + (cel ? 50 : 62);
      s += `<text class="gn" x="${W}" y="${yb}" text-anchor="end" font-size="${cel ? 40 : 54}" fill="${OSSO}">${Math.round(r * 100)}¢</text><text class="an" x="${W}" y="${yb + 20}" text-anchor="end">por dólar, depois de ${nf(N)} caixas</text><text class="an" x="${W}" y="${yb + 39}" text-anchor="end">saldo: <tspan class="tn anb" fill="${b < 0 ? '#FF8370' : '#7BE0A6'}">${usd(b, 0)}</tspan></text>`; } }
  for (const t of [0, 250, 500, 750, 1000]) s += `<text class="e" x="${Math.min(W, Math.max(0, x(t)))}" y="${H - 6}" text-anchor="${t === 0 ? 'start' : t === N ? 'end' : 'middle'}">${t === 0 ? 'abertura 1' : nf(t)}</text>`;
  el.innerHTML = s + '</svg>';
}
function simMosaico() {
  const el = $('#sim-mosaico'), W = el.clientWidth, cel = W < 720, lin = cel ? 25 : 20, cols = N / lin, p = W / cols, g = cel ? 1 : 2, H = p * lin, {c, o} = sim.r;
  let s = `<svg viewBox="0 0 ${W} ${f1(H)}" height="${f1(H)}" role="img" aria-label="Mosaico das 1.000 aberturas, coloridas pela raridade do item">`;
  for (let k = 0; k < N; k++) { const sk = D.skins[o[k][0]], lucro = o[k][3] > c.custo, xx = Math.floor(k / lin) * p, yy = (k % lin) * p;
    s += `<rect data-k="${k}" x="${f1(xx + (lucro ? .75 : 0))}" y="${f1(yy + (lucro ? .75 : 0))}" width="${f1(p - g - (lucro ? 1.5 : 0))}" height="${f1(p - g - (lucro ? 1.5 : 0))}" data-c="${RAR[sk[2]].c}" fill="${k < sim.ate ? RAR[sk[2]].c : '#1B1F27'}"${lucro ? ` data-l="1" stroke="${k < sim.ate ? OSSO : 'none'}" stroke-width="1.5"` : ''}/>`; }
  el.innerHTML = s + '</svg>';
}
function simTexto(fim) {
  const {c, o, bal, volta, top} = sim.r, ate = sim.ate, gasto = c.custo * ate, v = ate ? volta[ate - 1] : 0, b = v - gasto;
  $('#sim-placar').innerHTML = `<div><dt>Gastou</dt><dd>${usd(gasto, 0)}</dd></div><div><dt>Voltou</dt><dd>${usd(v, 0)}</dd></div><div><dt>Saldo</dt><dd class="${b < 0 ? 'neg' : 'pos'}">${usd(b, 0)}</dd></div>`;
  $('#abrir').classList.toggle('rodando', !fim);
  if (!fim) return;
  $('#t-sim').innerHTML = `1.000 ${esc(c.n)} abertas: ${usd(gasto, 0)} gastos, <em>${usd(v, 0)}</em> de volta`;
  const cont = [0, 0, 0, 0, 0, 0, 0, 0]; let lucro = 0; o.forEach(s => { cont[D.skins[s[0]][2]]++; if (s[3] > c.custo) lucro++; });
  $('#sim-conta').innerHTML = [2, 3, 4, 5, 6].map(g => `<span><i style="--c:${RAR[g].c}"></i><b>${cont[g]}</b>${g === 6 ? '★ faca ou luva' : RAR[g].n}</span>`).join('') + `<span><i style="--c:transparent;outline:1.5px solid ${OSSO};outline-offset:-1.5px"></i><b>${lucro}</b>valeram mais que a abertura</span>`;
  $('#sim-drops').innerHTML = top.map(k => { const s = o[k], sk = D.skins[s[0]];
    return `<figure class="item" style="--r:${RAR[sk[2]].c}">${foto(sk[3], sk[4])}<small>${sk[2] === 6 ? '★ ' : ''}${esc(sk[0])}</small><b>${esc(sk[1] || 'Vanilla')}</b><span class="preco">${usd(s[3])}</span><span class="sub2">${[s[1] ? ABR[s[1]] : '', s[2] ? 'ST' : '', 'nº ' + (k + 1)].filter(Boolean).join(' · ')}</span></figure>`; }).join('');
}
function simTudo() { simLinha(); simMosaico(); simTexto(true); }
function simAnima() {
  cancelAnimationFrame(sim.anim);
  if (calmo) { sim.ate = N; simTudo(); return; }
  sim.ate = 0; simMosaico(); $('#t-sim').innerHTML = `Abrindo 1.000 ${esc(sim.r.c.n)}…`; const rects = $('#sim-mosaico').querySelectorAll('rect'), t0 = performance.now(), dur = 2400; let feito = 0;
  const passo = t => {
    const u = Math.min(1, (t - t0) / dur), ate = Math.round(N * (1 - Math.pow(1 - u, 1.6)));
    for (; feito < ate; feito++) { const r = rects[feito]; r.setAttribute('fill', r.dataset.c); if (r.dataset.l) r.setAttribute('stroke', OSSO); }
    sim.ate = ate; simLinha(); simTexto(u === 1);
    if (u < 1) sim.anim = requestAnimationFrame(passo);
  };
  sim.anim = requestAnimationFrame(passo);
}
const selCx = $('#sim-caixa');
selCx.innerHTML = C.map((c, i) => `<option value="${i}">${esc(c.n)} (${c.ano})</option>`).join(''); selCx.value = sim.ci;
selCx.addEventListener('change', () => { sim.ci = +selCx.value; roda((Math.random() * 2 ** 31) | 0); simAnima(); });
$('#sim-vai').addEventListener('click', () => { roda((Math.random() * 2 ** 31) | 0); simAnima(); });
const mos = $('#sim-mosaico');
mos.addEventListener('pointermove', e => {
  const r = e.target.closest('rect[data-k]'); if (!r || +r.dataset.k >= sim.ate) return dica(null);
  const k = +r.dataset.k, s = sim.r.o[k], sk = D.skins[s[0]], c = sim.r.c;
  dica(`<small>abertura nº ${k + 1} · ${RAR[sk[2]].n}</small><b>${esc(nomeItem(sk[0], sk[1], sk[2] === 6))}</b><small>${[s[1] ? DESG[s[1]] : '', s[2] ? 'StatTrak' : ''].filter(Boolean).join(' · ')}</small><span class="mono">${usd(s[3])}</span> ${s[3] > c.custo ? 'pagou a abertura' : `contra ${usd(c.custo)} da abertura`}`, e.clientX, e.clientY, RAR[sk[2]].c);
});
mos.addEventListener('pointerleave', () => dica(null));

/* =====================================================================
   02 · LANÇAMENTO: curvas de safra alinhadas na estreia
   ===================================================================== */
function safra() {
  const el = $('#safra-plot'), W = el.clientWidth, cel = W < 720, H = cel ? 400 : 540, mL = cel ? 4 : 8, mR = cel ? 62 : 122, mT = 24, mB = 40;
  const x = s => mL + Math.sqrt(s / 52) * (W - mL - mR), y = v => mT + (1.04 - v) / 1.04 * (H - mT - mB);
  const por = {}; D.safra.forEach(([a, sm, r]) => (por[a] = por[a] || []).push([sm, r]));
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  for (const t of [0, .25, .5, .75, 1]) s += `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${FIO}" ${t ? 'stroke-dasharray="1 5"' : ''}/>` ;
  for (const [sm, t] of (cel ? [[4, '4 sem.'], [13, '3 meses'], [26, '6 meses'], [52, '1 ano']] : [[1, '1 semana'], [4, '4 semanas'], [13, '3 meses'], [26, '6 meses'], [52, '1 ano']])) s += `<line x1="${x(sm)}" x2="${x(sm)}" y1="${y(0)}" y2="${y(0) + 5}" stroke="${FIO2}"/><text class="e" x="${x(sm)}" y="${H - 14}" text-anchor="${sm === 52 ? 'end' : 'middle'}">${t}</text>`;
  s += `<text class="e" x="${mL}" y="${H - 14}">estreia</text>`;
  const linha = pts => pts.map((p, i) => (i ? 'L' : 'M') + f1(x(p[0])) + ' ' + f1(y(p[1]))).join('');
  const anos = Object.keys(por).map(Number), fim = [];
  for (const a of anos) { const dif = a === 2025; s += `<path d="${linha(por[a])}" fill="none" stroke="${OSSO}" stroke-opacity="${dif ? .8 : .3}" stroke-width="${dif ? 1.6 : 1.2}"/>`; fim.push({t: String(a), v: por[a][por[a].length - 1][1], cor: dif ? OSSO : MUDO}); }
  const ex = D.safra_ex, corEx = RAR[ex.g].t;
  s += `<path d="${linha(ex.s)}" fill="none" stroke="${RAR[ex.g].c}" stroke-width="1.6" stroke-dasharray="2 4" stroke-linecap="round"/>`;
  fim.push({t: cel ? 'AWP' : 'Chrome Cannon', v: ex.s[ex.s.length - 1][1], cor: corEx});
  const M = D.safra_med;
  s += `<path d="${linha(M)}" fill="none" stroke="${BG}" stroke-width="7"/><path d="${linha(M)}" fill="none" stroke="${AMBAR}" stroke-width="3.2" stroke-linejoin="round"/>`;
  M.forEach(m => s += `<circle cx="${f1(x(m[0]))}" cy="${f1(y(m[1]))}" r="${m[0] === 4 || m[0] === 52 || !m[0] ? 5.5 : 2.6}" fill="${m[0] === 4 || m[0] === 52 || !m[0] ? AMBAR : BG}" stroke="${AMBAR}" stroke-width="1.6"/>`);
  fim.push({t: 'mediana', v: M[M.length - 1][1], cor: AMBAR, b: 1});
  const ys = afasta(fim.map(f => y(f.v)), 13.5, mT, H - mB);
  fim.forEach((f, i) => { s += `<path d="M${W - mR + 3} ${f1(y(f.v))}L${W - mR + 12} ${f1(ys[i])}" stroke="${f.cor}" stroke-opacity=".5" fill="none"/><text x="${W - mR + 15}" y="${f1(ys[i] + 4)}" font-size="12" ${f.b ? 'font-weight="700"' : ''} fill="${f.cor}">${f.t}${cel ? '' : ` <tspan class="tn" fill-opacity=".8">${Math.round(f.v * 100)}</tspan>`}</text>`; });
  // números-herói dentro da área
  const m4 = M.find(m => m[0] === 4), m52 = M[M.length - 1], g = cel ? 36 : 54;
  s += `<text class="gn halo" x="${x(4) + 12}" y="${y(m4[1]) - 44}" font-size="${g}" fill="${AMBAR}">US$ ${Math.round(m4[1] * 100)}</text><text class="an halo" x="${x(4) + 14}" y="${y(m4[1]) - 24}">depois de 4 semanas</text>`;
  s += `<path d="M${x(4) + 10} ${y(m4[1]) - 20}L${x(4) + 3} ${y(m4[1]) - 8}" stroke="${AMBAR}" fill="none"/>`;
  s += `<text class="gn halo" x="${x(52) - 8}" y="${y(m52[1]) + (cel ? 56 : 70)}" text-anchor="end" font-size="${g}" fill="${AMBAR}">US$ ${Math.round(m52[1] * 100)}</text><text class="an halo" x="${x(52) - 8}" y="${y(m52[1]) + (cel ? 74 : 90)}" text-anchor="end">depois de 1 ano</text>`;
  s += `<path d="M${x(52) - 14} ${y(m52[1]) + (cel ? 30 : 34)}L${x(52) - 3} ${y(m52[1]) + 9}" stroke="${AMBAR}" fill="none"/>`;
  for (const t of [.25, .5, .75]) s += `<text class="e halo" x="${mL}" y="${y(t) - 5}">US$ ${t * 100}</text>`;
  s += `<text class="an halo" x="${x(0) + 12}" y="${y(1) + 5}"><tspan class="tn anb">US$ 100</tspan> na semana de estreia</text>`;
  const p25 = por[2025].find(p => p[0] === 39);
  if (!cel) s += `<text class="an halo" x="${x(39) - 4}" y="${y(p25[1]) - 12}" text-anchor="end">2025: a única safra que voltou a subir</text>`;
  el.innerHTML = s + '</svg>';
  const e4 = ex.s.find(p => p[0] === 4), e52 = ex.s[ex.s.length - 1];
  $('#safra-item').innerHTML = `<figure class="item" style="--r:${RAR[ex.g].c}">${foto('awp', ex.img)}<div><small>Um caso · AWP · Testada em Campo</small><b>Chrome Cannon</b><span class="chip" style="--rt:${corEx}">${RAR[ex.g].n} · estreou em 7 fev 2024</span></div>
    <div class="lin3"><span>estreia</span><span>4 semanas</span><span>1 ano</span><b>${usd(ex.p0, 0)}</b><b>${usd(e4[2], 0)}</b><b>${usd(e52[2], 0)}</b></div></figure>`;
}

/* =====================================================================
   03 · FLOAT: 100 colunas em torno de 1× sobre a barra de float
   ===================================================================== */
function float() {
  const ex = D.float_ex, ft = ex.v.find(v => v[0] === 3)[1];
  $('#float-itens').innerHTML = ex.v.map(([d, p, im]) => { const a = Math.max(LIM[d - 1], ex.f[0]), b = Math.min(LIM[d], ex.f[1]);
    return `<figure class="item" style="--r:${RAR[ex.g].c}">${foto('ak', im, '512fx384f', `data-d="${d}"`)}<small><span class="chip" style="--rt:${OSSO}">${ABR[d]}</span> <span class="nd">${DESG[d]}</span></small><small class="arma">${ex.a}</small><b>${ex.p}</b><span class="preco">${usd(p)}</span><span class="sub2">${d === 3 ? '1×<span class="nd"> (referência)</span>' : vezes(p / ft, 2) + '<span class="nd"> a FT</span>'}</span>${fbar((a + b) / 2)}</figure>`; }).join('');
  const el = $('#float-plot'), W = el.clientWidth, cel = W < 720, H = cel ? 330 : 400, mL = cel ? 30 : 46, mR = cel ? 2 : 8, mT = 26, mB = 66, F = D.float;
  const y0 = H - mB, l0 = Math.log(.72), l1 = Math.log(6.4), x = f => mL + f * (W - mL - mR), y = v => y0 - (Math.log(v) - l0) / (l1 - l0) * (y0 - mT), bw = (W - mL - mR) / 100, cw = Math.max(1.6, bw - (cel ? 1 : 2.5));
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  for (const t of [2, 3, 5]) s += `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${FIO}" stroke-dasharray="1 5"/><text class="e" x="${mL - 8}" y="${y(t) + 4}" text-anchor="end">${t}×</text>`;
  for (const t of LIM.slice(1, 5)) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${mT}" y2="${y0 + 12}" stroke="${FIO2}" stroke-dasharray="2 3"/>`;
  const op = [0, 1, .8, .6, .46, .36];
  F.forEach(f => { const xx = x(f[0] / 100) + (bw - cw) / 2, a = y(f[2]), b = y(1), dest = f[0] === 0 || f[0] === 99;
    s += `<rect x="${f1(xx)}" y="${f1(Math.min(a, b))}" width="${f1(cw)}" height="${f1(Math.max(1.5, Math.abs(a - b)))}" fill="${dest ? AMBAR : OSSO}" fill-opacity="${dest ? 1 : op[f[1]]}"/>`;
    s += `<line x1="${f1(xx + cw / 2)}" x2="${f1(xx + cw / 2)}" y1="${f1(y(Math.min(6.4, f[4])))}" y2="${f1(y(Math.max(.72, f[3])))}" stroke="${dest ? AMBAR : OSSO}" stroke-opacity="${f[1] > 3 ? .22 : .4}"/>`; });
  s += `<line x1="${mL}" x2="${W - mR}" y1="${y(1)}" y2="${y(1)}" stroke="${OSSO}" stroke-opacity=".7"/><text class="e" x="${mL - 8}" y="${y(1) + 4}" text-anchor="end" fill="${OSSO}">1×</text>`;
  // barra de float como eixo
  const by = y0 + 14, bh = 10;
  [1, 2, 3, 4, 5].forEach(d => { const a = x(LIM[d - 1]) + 1, b = x(LIM[d]) - 1; s += `<rect x="${f1(a)}" y="${by}" width="${f1(b - a)}" height="${bh}" fill="${OSSO}" fill-opacity="${op[d]}"/>` + (d > 3 ? `<rect x="${f1(a)}" y="${by}" width="${f1(b - a)}" height="${bh}" fill="url(#risc${d})"/>` : '');
    s += `<text x="${f1((a + b) / 2)}" y="${by + bh + 17}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${OSSO}" font-stretch="88%">${cel || d === 1 || d === 4 ? ABR[d] : DESG[d]}</text>`; });
  (cel ? [0, .15, .45, 1] : LIM).forEach(t => s += `<text class="e" x="${f1(x(t))}" y="${H - 6}" text-anchor="${t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}">${t === 0 ? (cel ? '0' : 'float 0') : nf(t, t === 1 ? 0 : 2)}</text>`);
  // anotações
  const f0 = F[0], f6 = F[6], f7 = F[7], f14 = F[14], f15 = F[15], f99 = F[99], q = (a, b) => sinal(b / a - 1);
  s += `<text class="gn" x="${x(.01) + 10}" y="${y(f0[2]) + (cel ? 24 : 34)}" font-size="${cel ? 38 : 58}" fill="${AMBAR}">${vezes(f0[2], 1)}</text><text class="an" x="${x(.01) + 12}" y="${y(f0[2]) + (cel ? 42 : 54)}">${cel ? 'abaixo de 0,01' : 'com float abaixo de 0,01'}</text>`;
  const jx = x(.07), jy = y(f7[2]) - 2;
  s += `<path d="M${jx + 3} ${y(f6[2])}h${cel ? 14 : 26}V${jy}h-${cel ? 8 : 18}" fill="none" stroke="${OSSO}" stroke-opacity=".8"/><text class="an halo" x="${jx + (cel ? 22 : 34)}" y="${(y(f6[2]) + jy) / 2 + 5}"><tspan class="tn anb">${q(f6[2], f7[2])}</tspan>${cel ? '' : ' ao cruzar 0,07'}</text>`;
  if (!cel) s += `<text class="an halo" x="${x(.15) + 10}" y="${y(f14[2]) - 8}"><tspan class="tn anb">${q(f14[2], f15[2])}</tspan> ao cruzar 0,15</text>`;
  const pm = F.filter(f => f[0] >= 45 && f[0] <= 98), pl = pm.reduce((a, f) => a + f[2], 0) / pm.length;
  s += cel ? `<text class="an" x="${x(.94)}" y="${y(1) - 10}" text-anchor="end">de 0,45 a 0,98, parado em <tspan class="tn anb">${vezes(pl, 2)}</tspan></text>`
    : `<text class="an" x="${x(.7)}" y="${y(1) - 34}" text-anchor="middle">de 0,45 a 0,98 o preço fica parado:</text><text class="an" x="${x(.7)}" y="${y(1) - 14}" text-anchor="middle"><tspan class="tn anb">${vezes(pl, 2)}</tspan> do começo ao fim da Veterana de Guerra</text>`;
  s += `<text class="gn" x="${x(.985)}" y="${y(f99[2]) - 26}" text-anchor="end" font-size="${cel ? 28 : 38}" fill="${AMBAR}">${vezes(f99[2], 1)}</text><text class="an" x="${x(.985)}" y="${y(f99[2]) - 8}" text-anchor="end">${cel ? 'acima de 0,99' : 'o gancho: acima de 0,99'}</text>`;
  s += `<defs><pattern id="risc4" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><line y2="5" stroke="${BG}" stroke-width="1.2"/></pattern><pattern id="risc5" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><line y2="4" stroke="${BG}" stroke-width="1.8"/></pattern></defs>`;
  el.innerHTML = s + '</svg>';
}

/* =====================================================================
   04 · RARIDADE: régua de multiplicadores e itens reais contra o modelo
   ===================================================================== */
function hedonica() {
  const Hd = D.hedonica, co = Object.fromEntries(Hd.coef.map(c => [c[0], c]));
  // (a) quanto do preço cada bloco explica, desenhado como barra de float
  { const el = $('#hed-r2'), W = el.clientWidth, cel = W < 720, H = 96, r = Hd.r2.map(e => e[1]);
    const seg = [['Raridade', r[0], 1], ['+ desgaste', r[1] - r[0], .62], ['+ StatTrak e origem', r[2] - r[1], .42], ['+ arma', r[3] - r[2], .28]];
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`, acc = 0; const by = 40, bh = 16;
    seg.forEach(([t, v, o], i) => { const a = acc * W, b = (acc + v) * W; acc += v;
      s += `<rect x="${f1(a)}" y="${by}" width="${f1(Math.max(1, b - a - 2))}" height="${bh}" fill="${OSSO}" fill-opacity="${o}"/>`;
      if (i < 2) s += `<text x="${f1(a)}" y="${by - 10}" font-size="${i ? 13 : 15}" font-weight="700" fill="${OSSO}" font-stretch="86%">${i ? (cel ? '+' : '+ desgaste ') + `<tspan class="tn">${Math.round(v * 100)}</tspan>` : `RARIDADE <tspan class="gn" fill="${AMBAR}" font-size="26">${Math.round(v * 100)}%</tspan>`}</text>`; });
    const xe = r[3] * W;
    s += `<rect x="${f1(xe)}" y="${by}" width="${f1(W - xe)}" height="${bh}" fill="url(#hach2)"/><text x="${W}" y="${by - 10}" text-anchor="end" font-size="13" font-weight="700" fill="${MUDO}" font-stretch="86%">${cel ? 'A PINTURA' : 'NÃO EXPLICADO: A PINTURA'} <tspan class="tn" fill="${OSSO}">${Math.round((1 - r[3]) * 100)}%</tspan></text>`;
    s += `<line x1="${f1(xe - 1)}" x2="${f1(xe - 1)}" y1="${by - 6}" y2="${by + bh + 6}" stroke="${AMBAR}" stroke-width="3"/>`;
    s += `<text class="an" x="${f1(xe - 8)}" y="${by + bh + 22}" text-anchor="end">${cel ? '' : `+ StatTrak e origem <tspan class="tn">${Math.round((r[2] - r[1]) * 100)}</tspan> · + arma <tspan class="tn">${Math.round((r[3] - r[2]) * 100)}</tspan> · `}<tspan class="anb" fill="${AMBAR}">o modelo inteiro explica <tspan class="tn">${Math.round(r[3] * 100)}%</tspan></tspan></text>`;
    el.innerHTML = s + '</svg>'; }
  // (b) régua logarítmica
  { const el = $('#hed-regua'), W = el.clientWidth, cel = W < 720, mL = 2, mR = cel ? 22 : 30, l0 = Math.log(.44), l1 = Math.log(112);
    const x = v => mL + (Math.log(v) - l0) / (l1 - l0) * (W - mL - mR);
    const A = 196, B = cel ? 118 : 84, Cc = 96, E = 62, H = 34 + A + B + Cc + E + 30, yA = 34, yB = yA + A, yC = yB + B, yE = yC + Cc, yF = yE + E;
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
    for (const t of [.5, 1, 2, 5, 10, 20, 50, 100]) s += `<line x1="${f1(x(t))}" x2="${f1(x(t))}" y1="${yA - 8}" y2="${yF}" stroke="${t === 1 ? OSSO : FIO}" stroke-opacity="${t === 1 ? .55 : 1}" ${t === 1 ? '' : 'stroke-dasharray="1 5"'}/><text class="e" x="${f1(x(t))}" y="${yF + 16}" text-anchor="middle" ${t === 1 ? `fill="${OSSO}"` : ''}>${nf(t, t < 1 ? 1 : 0)}×</text>`;
    s += `<text class="an" x="${f1(x(1) + 6)}" y="${yA - 14}"><tspan class="anb">1×</tspan> = item-base: P250 Nível Militar FT, ${usd(Hd.base)}</text>`;
    [[yA, 'Raridade'], [yB, 'Desgaste'], [yC, 'Arma'], [yE, 'Extras']].forEach(([yy, t], i) => { if (i) s += `<line x1="0" x2="${W}" y1="${yy}" y2="${yy}" stroke="${FIO}"/>`; s += `<text class="r" x="${W}" y="${yy + 18}" text-anchor="end">${t}</text>`; });
    // raridade
    const yr = yA + 64, R = [['Industrial Grade', 1, 1], ['Mil-Spec Grade', 2, -1], ['Consumer Grade', 0, -1], ['Restricted', 3, -1], ['Classified', 4, -1], ['Covert', 5, -1]];
    R.forEach(([k, g, lado0]) => { const lado = cel && g === 4 ? 1 : lado0, c = co[k] || [k, 1, 1, 1], px = x(c[1]), rr = RAR[g], base = k === 'Mil-Spec Grade', gr = g >= 3;
      if (!base) s += `<line x1="${f1(x(c[2]))}" x2="${f1(x(c[3]))}" y1="${yr}" y2="${yr}" stroke="${rr.c}" stroke-width="3" stroke-opacity=".55" stroke-linecap="round"/>`;
      s += `<circle cx="${f1(px)}" cy="${yr}" r="${gr ? 9 : 7}" fill="${rr.c}" stroke="${BG}" stroke-width="2"/>`;
      const ly = lado < 0 ? yr - (g === 0 ? 38 : 18) : yr + 30, anc = g === 5 ? 'end' : g === 1 || (cel && g === 4) ? 'middle' : 'start', lx = g === 5 ? px + 10 : g === 1 ? Math.max(px, cel ? 46 : 0) : cel && g === 4 ? px : px - 8;
      if (g === 0) s += `<line x1="${f1(px)}" x2="${f1(px)}" y1="${yr - 9}" y2="${yr - 32}" stroke="${rr.c}" stroke-opacity=".6"/>`;
      s += `<text x="${f1(lx)}" y="${ly}" text-anchor="${anc}" font-size="${gr ? 14 : 12.5}" font-weight="700" fill="${rr.t}" font-stretch="86%">${rr.n.replace('Nível ', '')} <tspan class="tn" fill="${OSSO}" font-size="${gr ? (g === 5 ? 22 : 16) : 12.5}">${base ? '1×' : vezes(c[1], g === 5 || g === 4 ? 0 : 1)}</tspan></text>`; });
    // 85 quadradinhos = 1 quadrado
    { const q = cel ? 6 : 8, gq = 2, lin = 5, colsq = 17, bx = x(1) - q / 2, by = yr + 46, cov = co['Covert'][1], nq = Math.round(cov), larg = colsq * (q + gq);
      for (let k = 0; k < nq; k++) s += `<rect x="${f1(bx + Math.floor(k / lin) * (q + gq))}" y="${by + (k % lin) * (q + gq)}" width="${q}" height="${q}" fill="${RAR[2].c}"/>`;
      const lado = lin * (q + gq) - gq, rx = x(cov) - lado / 2;
      s += `<rect x="${f1(rx)}" y="${by}" width="${lado}" height="${lado}" fill="${RAR[5].c}"/><line x1="${f1(bx + larg + 8)}" x2="${f1(rx - 10)}" y1="${by + lado / 2}" y2="${by + lado / 2}" stroke="${FIO2}"/>`;
      s += `<text class="an halo" x="${f1((bx + larg + rx) / 2)}" y="${by + lado / 2 + 5}" text-anchor="middle">${cel ? `<tspan class="tn anb">${nq}</tspan> = <tspan class="tn anb">1</tspan>` : `<tspan class="tn anb">${nq}</tspan> Nível Militar pagam <tspan class="tn anb">1</tspan> Oculta`}</text>`; }
    // desgaste
    const yw = yB + (cel ? 60 : 46), Wr = [['Battle-Scarred', 5, 1], ['Well-Worn', 4, -1], ['Field-Tested', 3, 1], ['Minimal Wear', 2, -1], ['Factory New', 1, 1]];
    Wr.forEach(([k, d, lado]) => { const c = co[k] || [k, 1, 1, 1], px = x(c[1]);
      if (d !== 3) s += `<line x1="${f1(x(c[2]))}" x2="${f1(x(c[3]))}" y1="${yw}" y2="${yw}" stroke="${OSSO}" stroke-width="3" stroke-opacity=".4" stroke-linecap="round"/>`;
      s += `<circle cx="${f1(px)}" cy="${yw}" r="6" fill="${d === 3 ? BG : OSSO}" stroke="${d === 3 ? OSSO : BG}" stroke-width="2"/>`;
      const n2 = cel && d >= 4 ? 2 : 1; if (n2 === 2) s += `<line x1="${f1(px)}" x2="${f1(px)}" y1="${lado < 0 ? yw - 8 : yw + 8}" y2="${lado < 0 ? yw - 30 : yw + 30}" stroke="${OSSO}" stroke-opacity=".5"/>`;
      s += `<text x="${f1(cel ? px - 4 : px - 7)}" y="${lado < 0 ? yw - 14 - (n2 - 1) * 20 : yw + 24 + (n2 - 1) * 20}" font-size="12.5" font-weight="600" fill="${OSSO}" font-stretch="86%">${cel || d >= 4 ? ABR[d] : DESG[d]} <tspan class="tn" font-weight="400">${d === 3 ? '1×' : vezes(c[1], 2)}</tspan></text>`; });
    // arma: 34 traços
    const ya = yC + 54, arm = Hd.coef.slice(11);
    arm.forEach(c => { const dest = ['AK-47', 'Zeus x27'].includes(c[0]); s += `<line x1="${f1(x(c[1]))}" x2="${f1(x(c[1]))}" y1="${ya - (dest ? 13 : 9)}" y2="${ya + (dest ? 13 : 9)}" stroke="${OSSO}" stroke-opacity="${dest ? 1 : .45}" stroke-width="${dest ? 2.5 : 1.5}"/>`; });
    const trio = ['USP-S', 'M4A1-S', 'AWP'].map(k => co[k][1]), tm = trio.reduce((a, b) => a + b) / 3;
    s += `<text x="${f1(x(co['AK-47'][1]) + 7)}" y="${ya - 16}" font-size="13" font-weight="700" fill="${OSSO}" font-stretch="86%">AK-47 <tspan class="tn" font-weight="400">${vezes(co['AK-47'][1], 1)}</tspan></text>`;
    s += `<text x="${f1(x(tm))}" y="${ya + 28}" font-size="12.5" font-weight="600" fill="${OSSO}" font-stretch="86%" text-anchor="${cel ? 'middle' : 'start'}">${cel ? 'AWP, M4A1-S, USP-S' : 'AWP, M4A1-S e USP-S ≈'} <tspan class="tn" font-weight="400">${vezes(tm, 1)}</tspan></text>`;
    s += `<text x="${f1(x(co['Zeus x27'][1]) - 5)}" y="${ya - 16}" font-size="12.5" font-weight="600" fill="${OSSO}" font-stretch="86%">Zeus x27 <tspan class="tn" font-weight="400">${vezes(co['Zeus x27'][1], 1)}</tspan></text>`;
    s += `<text class="an" x="${f1(x(5))}" y="${ya + 5}" fill="${MUDO}" ${cel ? 'display="none"' : ''}>cada traço é uma das 34 armas</text>`;
    // extras
    const ye = yE + 34;
    [['StatTrak', 'StatTrak', -1], ['So em colecao', cel ? 'Só de coleção' : 'Só existe em coleção, não sai de caixa', -1]].forEach(([k, t], i) => { const c = co[k], px = x(c[1]);
      s += `<line x1="${f1(x(c[2]))}" x2="${f1(x(c[3]))}" y1="${ye}" y2="${ye}" stroke="${OSSO}" stroke-width="3" stroke-opacity=".4" stroke-linecap="round"/><circle cx="${f1(px)}" cy="${ye}" r="6" fill="${OSSO}" stroke="${BG}" stroke-width="2"/>`;
      s += `<text x="${f1(i ? x(c[3]) + 10 : px - 7)}" y="${i ? ye + 4 : ye - 14}" font-size="12.5" font-weight="600" fill="${OSSO}" font-stretch="86%">${t} <tspan class="tn" font-weight="400">${vezes(c[1], 2)}</tspan></text>`; });
    el.innerHTML = s + '</svg>'; }
  // (c) as AK-47 reais contra a previsão única
  { const el = $('#hed-aks'), W = el.clientWidth, cel = W < 720, Ak = Hd.aks, prev = Ak[0][3], H = cel ? 560 : 600, mT = 12, mB = 12, l0 = Math.log(36), l1 = Math.log(2100), ax = 46;
    const y = v => mT + (l1 - Math.log(v * .01)) / (l1 - l0) * (H - mT - mB);
    // a previsão entra na lista como uma linha própria, na posição que o preço dela manda
    const L = Ak.map(a => ({a, v: a[1]})).concat([{v: prev}]).sort((p, q) => q.v - p.v), passo = Math.min(28, (H - mT - mB - 16) / L.length);
    const ys = afasta(L.map(l => y(l.v)), passo, mT + 10, H - mB - 10);
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
    for (const t of [50, 100, 200, 500, 1000, 2000]) s += `<line x1="${ax - 5}" x2="${ax}" y1="${y(t * 100)}" y2="${y(t * 100)}" stroke="${MUDO}"/><text class="e" x="${ax - 9}" y="${y(t * 100) + 4}" text-anchor="end">${t === 2000 ? 'US$ ' : ''}${nf(t)}</text>`;
    s += `<line x1="${ax}" x2="${ax}" y1="${mT}" y2="${H - mB}" stroke="${FIO2}"/>`;
    let h = '';
    L.forEach((l, i) => { const yy = f1(ys[i]);
      if (!l.a) { s += `<path d="M${ax - 8} ${f1(y(prev))}H${ax + 8}L${ax + 22} ${yy}H${W}" fill="none" stroke="${AMBAR}" stroke-width="2"/>`;
        h += `<p class="ak-p" style="top:${f1(ys[i] - 10)}px;left:${ax + 32}px"><span>${cel ? 'previsão do modelo' : 'o que o modelo prevê para todas'}</span><b class="mono">${usd(prev, 0)}</b></p>`; return; }
      s += `<path d="M${ax} ${f1(y(l.v))}L${ax + 22} ${yy}H${ax + 30}" fill="none" stroke="${RAR[5].c}" stroke-opacity=".7"/><circle cx="${ax}" cy="${f1(y(l.v))}" r="4" fill="${RAR[5].c}" stroke="${BG}" stroke-width="1.5"/>`;
      h += `<div class="ak-l" style="top:${f1(ys[i] - 13)}px;left:${ax + 32}px">${foto('ak', l.a[2])}<b>${esc(l.a[0])}</b><span class="mono">${usd(l.v, 0)}</span></div>`; });
    el.innerHTML = s + '</svg>' + h; el.style.height = H + 'px'; }
}

/* =====================================================================
   05 · ÍNDICE: 11 anos em log, eventos escritos, e o garfo de out/2025
   ===================================================================== */
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function indice() {
  const el = $('#ind-plot'), W = el.clientWidth, cel = W < 720, I = D.indice, T = I.Todas, m0 = T[0][0];
  const im = m => (+m.slice(0, 4) - +m0.slice(0, 4)) * 12 + (+m.slice(5, 7) - +m0.slice(5, 7)), nM = im(T[T.length - 1][0]);
  const EV = D.eventos.map((e, i) => ({...e, i, k: im(e.dia.slice(0, 7)) + (+e.dia.slice(8, 10) - 1) / 30,
    t: ['Liquidação da Steam 2016', 'Liquidação 2017', 'Op. Shattered Web', 'Op. Broken Fang', 'Op. Riptide', 'Anúncio do CS2', 'Liquidação 2023', 'Lançamento do CS2', 'Arsenal', 'Ocultas viram faca'][i]}));
  const mL = cel ? 30 : 40, mR = cel ? 88 : 122, mB = 28, lanes = cel ? 0 : 4, mT = cel ? 26 : 30 + lanes * 17, H = cel ? 400 : 540;
  let lo = 1e9, hi = 0; Object.values(I).forEach(s => s.forEach(l => { lo = Math.min(lo, l[1]); hi = Math.max(hi, l[1]); })); T.forEach(l => { lo = Math.min(lo, l[2]); hi = Math.max(hi, l[3]); });
  const l0 = Math.log(lo * .94), l1 = Math.log(hi * 1.04), x = k => mL + k / nM * (W - mL - mR), y = v => mT + (l1 - Math.log(v)) / (l1 - l0) * (H - mT - mB);
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  for (const t of [100, 150, 200, 300, 400]) if (t < hi * 1.04) s += `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${t === 100 ? MUDO : FIO}" stroke-dasharray="${t === 100 ? '3 4' : '1 5'}"/><text class="e" x="${mL - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
  for (let a = 2016; a <= 2026; a += cel ? 2 : 1) { const k = im(a + '-01'); s += `<line x1="${x(k)}" x2="${x(k)}" y1="${H - mB}" y2="${H - mB + 5}" stroke="${FIO2}"/><text class="e" x="${x(k)}" y="${H - 8}" text-anchor="middle">${a}</text>`; }
  // faixa de 95% como hachura de traços mensais
  T.forEach(l => { const k = im(l[0]); s += `<line x1="${f1(x(k))}" x2="${f1(x(k))}" y1="${f1(y(l[3]))}" y2="${f1(y(l[2]))}" stroke="${OSSO}" stroke-opacity=".17" stroke-width="${cel ? 1 : 2}"/>`; });
  const linha = S => S.map((l, i) => (i ? 'L' : 'M') + f1(x(im(l[0]))) + ' ' + f1(y(l[1]))).join('');
  const fim = [];
  [['Mil-Spec Grade', 2], ['Restricted', 3], ['Classified', 4], ['Covert', 5]].forEach(([k, g]) => { s += `<path d="${linha(I[k])}" fill="none" stroke="${RAR[g].c}" stroke-width="1.3" stroke-opacity=".9" stroke-linejoin="round"/>`; fim.push({t: RAR[g].n.replace('Nível ', ''), v: I[k][I[k].length - 1][1], cor: RAR[g].t}); });
  s += `<path d="${linha(T)}" fill="none" stroke="${BG}" stroke-width="6" stroke-linejoin="round"/><path d="${linha(T)}" fill="none" stroke="${OSSO}" stroke-width="2.8" stroke-linejoin="round"/>`;
  fim.push({t: 'Todas', v: T[T.length - 1][1], cor: OSSO, b: 1});
  const ys = afasta(fim.map(f => y(f.v)), 17, mT, H - mB);
  fim.forEach((f, i) => { s += `<path d="M${W - mR + 3} ${f1(y(f.v))}L${W - mR + 11} ${f1(ys[i])}" stroke="${f.cor}" stroke-opacity=".6" fill="none"/><text x="${W - mR + 14}" y="${f1(ys[i] + 4)}" font-size="${f.b ? 14 : 12.5}" font-weight="${f.b ? 700 : 600}" fill="${f.cor}" font-stretch="86%">${f.t} <tspan class="tn" font-weight="${f.b ? 600 : 400}">${Math.round(f.v)}</tspan></text>`; });
  s += `<text class="an" x="${mL + 6}" y="${y(100) + 17}" fill="${MUDO}">fev/2015 = 100</text>`;
  // eventos
  const val = k => { const a = Math.floor(k), b = Math.min(nM, a + 1), va = T[Math.max(0, a)][1], vb = T[b][1]; return va + (vb - va) * (k - a); };
  if (cel) {
    EV.forEach(e => { const px = x(e.k), py = y(val(e.k)), ult = e.i === 9; s += `<line x1="${f1(px)}" x2="${f1(px)}" y1="${f1(py - 8)}" y2="${f1(py - 26 - (e.i % 3) * 15)}" stroke="${ult ? AMBAR : MUDO}"/><circle cx="${f1(px)}" cy="${f1(py - 33 - (e.i % 3) * 15)}" r="8" fill="${ult ? AMBAR : '#20242D'}" stroke="${ult ? AMBAR : MUDO}"/><text class="tn" x="${f1(px)}" y="${f1(py - 29 - (e.i % 3) * 15)}" text-anchor="middle" font-size="12" font-weight="600" fill="${ult ? '#111' : OSSO}">${e.i + 1}</text>`; });
  } else {
    const fimLane = [];
    EV.forEach(e => { const px = x(e.k), txt = `${e.t} ${sinal(e.semana)}`, larg = txt.length * 6.3 + 10; let l = 0; while (l < lanes - 1 && fimLane[l] != null && fimLane[l] > px - 6) l++; fimLane[l] = px + larg; e.l = l; e.txt = txt; });
    EV.forEach(e => { const px = x(e.k), ult = e.i === 9; s += `<line x1="${f1(px)}" x2="${f1(px)}" y1="${14 + e.l * 17 + 4}" y2="${f1(y(val(e.k)) - 5)}" stroke="${ult ? AMBAR : FIO2}"/><circle cx="${f1(px)}" cy="${f1(y(val(e.k)))}" r="3.5" fill="${BG}" stroke="${ult ? AMBAR : OSSO}" stroke-width="1.5"/>`; });
    EV.forEach(e => { const px = x(e.k), ult = e.i === 9; s += `<text class="halo" x="${f1(px + 5)}" y="${14 + e.l * 17 + 4}" font-size="12.5" font-weight="${ult ? 700 : 500}" font-stretch="88%" fill="${ult ? AMBAR : '#D8D9DC'}">${e.t} <tspan class="tn" fill="${e.semana < 0 ? '#FF8370' : '#7BE0A6'}">${sinal(e.semana)}</tspan></text>`; });
  }
  // número-herói
  const ult = T[T.length - 1];
  { const by = H - mB - (cel ? 34 : 32);
    s += `<text class="gn halo" x="${W - mR - 6}" y="${by}" text-anchor="end" font-size="${cel ? 44 : 58}" fill="${OSSO}">${vezes(ult[1] / 100, 1)}</text><text class="an halo" x="${W - mR - 6}" y="${by + 20}" text-anchor="end">${cel ? 'em maio de 2026' : `o índice em maio de 2026 (intervalo de 95%: ${vezes(ult[2] / 100, 1)} a ${vezes(ult[3] / 100, 1)})`}</text>`; }
  let h = s + '</svg>';
  if (cel) h += `<ol class="ev-l">${EV.map(e => `<li${e.i === 9 ? ' class="d"' : ''}><span>${e.t}</span> <b class="mono" style="color:${e.semana < 0 ? '#FF8370' : '#7BE0A6'}">${sinal(e.semana)}</b></li>`).join('')}</ol>`;
  el.innerHTML = h;

  // garfo
  { const el = $('#garfo-plot'), W = el.clientWidth, cel = W < 720, H = cel ? 330 : 392, G = D.garfo, mL = 38, mR = cel ? 92 : 104, mT = 18, mB = 30;
    const x = d => mL + (d + 14) / 56 * (W - mL - mR), lo = -.24, hi = 1.82, y = v => mT + (hi - Math.min(hi, v)) / (hi - lo) * (H - mT - mB);
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
    for (const t of [.5, 1, 1.5]) s += `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${FIO}" stroke-dasharray="1 5"/><text class="e" x="${mL - 6}" y="${y(t) + 4}" text-anchor="end">+${t * 100}%</text>`;
    s += `<line x1="${mL}" x2="${W - mR}" y1="${y(0)}" y2="${y(0)}" stroke="${MUDO}"/><text class="e" x="${mL - 6}" y="${y(0) + 4}" text-anchor="end">0</text>`;
    s += `<line x1="${x(0)}" x2="${x(0)}" y1="${mT}" y2="${H - mB}" stroke="${AMBAR}"/><text class="r" x="${x(0) + 6}" y="${mT + 10}" fill="${AMBAR}">23/10</text>`;
    for (const d of (cel ? [-14, 14, 42] : [-14, 14, 28, 42])) s += `<text class="e" x="${x(d)}" y="${H - 8}" text-anchor="${d === 42 ? 'end' : d === -14 ? 'start' : 'middle'}">${d === -14 ? '−14 dias' : d === 42 ? '+42 dias' : '+' + d}</text>`;
    const serie = (S, cor, w) => { const top = S.map((p, i) => (i ? 'L' : 'M') + f1(x(p[0])) + ' ' + f1(y(p[3]))).join(''), bot = S.slice().reverse().map(p => 'L' + f1(x(p[0])) + ' ' + f1(y(p[2]))).join('');
      return `<path d="${top}${bot}Z" fill="${cor}" fill-opacity=".14"/><path d="${S.map((p, i) => (i ? 'L' : 'M') + f1(x(p[0])) + ' ' + f1(y(p[1]))).join('')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linejoin="round"/>`; };
    s += serie(G.todas, MUDO, 1.3) + serie(G.militar, RAR[2].c, 2.6) + serie(G.ocultas, RAR[5].c, 2.6);
    const u = S => S[S.length - 1][1], rot = [['Ocultas', u(G.ocultas), RAR[5].t, 1], ['Todas', u(G.todas), MUDO, 0], ['Nível Militar', u(G.militar), RAR[2].t, 1]];
    const ys = afasta(rot.map(r => y(r[1])), 34, mT + 10, H - mB - 18);
    rot.forEach((r, i) => s += `<text x="${W - mR + 8}" y="${f1(ys[i])}" font-size="12.5" font-weight="700" fill="${r[2]}" font-stretch="86%">${r[0]}</text><text class="tn" x="${W - mR + 8}" y="${f1(ys[i] + 16)}" font-size="${r[3] ? 16 : 12.5}" font-weight="${r[3] ? 600 : 400}" fill="${r[3] ? OSSO : MUDO}">${sinal(r[1])}</text>`);
    { const f = G.ocultas[G.ocultas.length - 1]; s += `<text class="e" x="${W - mR + 8}" y="${f1(ys[0] + 31)}">de ${sinal(f[2])}</text><text class="e" x="${W - mR + 8}" y="${f1(ys[0] + 45)}">a ${sinal(f[3])}</text>`; }
    const d2 = S => S.find(p => p[0] === 2)[1];
    s += `<circle cx="${x(2)}" cy="${y(d2(G.ocultas))}" r="4" fill="${RAR[5].c}" stroke="${BG}" stroke-width="1.5"/><circle cx="${x(2)}" cy="${y(d2(G.militar))}" r="4" fill="${RAR[2].c}" stroke="${BG}" stroke-width="1.5"/>`;
    s += `<text class="an halo" x="${x(2) + 10}" y="${y(d2(G.ocultas)) + 16}">2 dias depois: <tspan class="tn anb">${sinal(d2(G.ocultas))}</tspan></text><text class="an halo" x="${x(2) + 9}" y="${y(d2(G.militar)) + 20}"><tspan class="tn anb">${sinal(d2(G.militar))}</tspan> no mesmo dia</text>`;
    el.innerHTML = s + '</svg>'; }
}

/* =====================================================================
   06 · GIRO: 130 itens com imagem ao lado de 12.929 pontos
   ===================================================================== */
function squarify(itens, X, Y, W, H) {
  const tot = itens.reduce((a, i) => a + i.v, 0), k = W * H / tot, rem = itens.map(i => ({...i, a: i.v * k})), out = [];
  let x = X, y = Y, w = W, h = H, row = [];
  const pior = (r, lado) => { const sm = r.reduce((a, i) => a + i.a, 0), mx = Math.max(...r.map(i => i.a)), mn = Math.min(...r.map(i => i.a)); return Math.max(lado * lado * mx / (sm * sm), sm * sm / (lado * lado * mn)); };
  const fecha = () => { const sm = row.reduce((a, i) => a + i.a, 0);
    if (w >= h) { const cw = sm / h; let yy = y; row.forEach(i => { const hh = i.a / cw; out.push({...i, x, y: yy, w: cw, h: hh}); yy += hh; }); x += cw; w -= cw; }
    else { const chh = sm / w; let xx = x; row.forEach(i => { const ww = i.a / chh; out.push({...i, x: xx, y, w: ww, h: chh}); xx += ww; }); y += chh; h -= chh; }
    row = []; };
  while (rem.length) { const lado = Math.min(w, h), it = rem[0]; if (!row.length || pior([...row, it], lado) <= pior(row, lado)) { row.push(it); rem.shift(); } else fecha(); }
  if (row.length) fecha();
  return out;
}
function giro() {
  const el = $('#giro-plot'), W = el.clientWidth, cel = W < 720, G = D.conc, fr = G.fr, cab = cel ? 86 : 104, gap = cel ? 10 : 14;
  const itens = G.itens.map((t, i) => ({i, v: t[6] * t[7], t}));
  let mx, my, mw, mh, dx, dy, dw, dh, H;
  if (cel) { const A = W * 780; mw = W; mh = Math.round(A * fr / W); mx = 0; my = cab; dw = W; dh = Math.round(A * (1 - fr) / W); dx = 0; dy = my + mh + cab + 22; H = dy + dh; }
  else { const hh = Math.min(600, Math.max(460, innerHeight - 300)); mw = Math.round((W - gap) * fr); mh = hh; mx = 0; my = cab; dx = mw + gap; dy = cab; dw = W - dx; dh = hh; H = cab + hh; }
  const R = squarify(itens, mx, my, mw, mh);
  let h = '';
  h += `<p class="giro-rot a" style="left:${mx}px;top:0"><b>${pct(fr, 0)}</b><span>do dinheiro · ${G.k} itens</span></p>`;
  h += `<p class="giro-rot" style="left:${dx}px;top:${cel ? dy - cab : 0}px"><b>${pct(1 - fr, 0)}</b><span>do dinheiro · os outros ${nf(G.n - G.k)} itens</span></p>`;
  R.forEach(r => { const t = r.t, rr = RAR[t[2]], comT = r.w >= 74 && r.h >= 62, comF = r.w >= 17 && r.h >= 13;
    h += `<div class="tile${comT ? ' com-t' : ''}" tabindex="0" data-i="${r.i}" style="--r:${rr.c};left:${f1(r.x)}px;top:${f1(r.y)}px;width:${f1(r.w)}px;height:${f1(r.h)}px">${comF ? foto(t[3], t[8]) : ''}${comT ? `<p>${t[2] === 6 ? '★ ' : ''}${esc(t[1] || t[0])}<small>${mil(r.v)}</small></p>` : ''}</div>`; });
  h += `<canvas width="${dw * 2}" height="${dh * 2}" style="left:${dx}px;top:${dy}px;width:${dw}px;height:${dh}px" role="img" aria-label="Um ponto para cada um dos outros ${nf(G.n - G.k)} itens"></canvas>`;
  el.innerHTML = h; el.style.height = H + 'px';
  // pontos: um por item, na ordem do giro, coluna a coluna
  const cv = $('canvas', el), g = cv.getContext('2d'), nP = G.n - G.k, passo = Math.sqrt(dw * dh / nP), lin = Math.floor(dh / passo), cols = Math.ceil(nP / lin), px = dw / cols, py = dh / lin, rr = Math.max(1, Math.min(px, py) * .3);
  g.scale(2, 2);
  for (let k = 0; k < nP; k++) { const c = Math.floor(k / lin), l = k % lin, rg = +G.cauda[k]; g.globalAlpha = rg >= 3 ? .95 : .7; g.fillStyle = RAR[rg].c; g.beginPath(); g.arc(c * px + px / 2, l * py + py / 2, rr, 0, 6.2832); g.fill(); }
  g.globalAlpha = 1;
}
const giroEl = $('#giro-plot');
const giroDica = (e, t) => { const i = D.conc.itens[+t.dataset.i], r = t.getBoundingClientRect();
  dica(`<small>${RAR[i[2]].n}${i[4] ? ' · ' + DESG[i[4]] : ''}${i[5] === 1 ? ' · StatTrak' : ''}</small><b>${esc(nomeItem(i[0], i[1], i[2] === 6))}</b><span class="mono">${mil(i[6] * i[7])}</span> em 90 dias<small>${nf(i[7])} vendas a ${usd(i[6], 0)} (mediana)</small>`, e.clientX ?? r.left + r.width / 2, e.clientY ?? r.bottom - 10, RAR[i[2]].c); };
giroEl.addEventListener('pointermove', e => { const t = e.target.closest('.tile'); t ? giroDica(e, t) : dica(null); });
giroEl.addEventListener('pointerleave', () => dica(null));
giroEl.addEventListener('focusin', e => { const t = e.target.closest('.tile'); if (t) giroDica({}, t); });
giroEl.addEventListener('focusout', () => dica(null));

/* =====================================================================
   Apoio · lojas em uma linha
   ===================================================================== */
function lojas() {
  const el = $('#lojas-plot'), W = el.clientWidth, cel = W < 560, H = 168, mL = 8, mR = 30, L = D.lojas, NOME = {csfloat: 'CSFloat', lis_skins: 'LIS-SKINS', waxpeer: 'Waxpeer', skinport: 'Skinport', market_csgo: 'Market.CSGO'};
  const x = v => mL + v / .15 * (W - mL - mR), yy = 80;
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">`;
  for (const t of [0, .05, .1, .15]) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${yy - 6}" y2="${yy + 6}" stroke="${FIO2}"/><text class="e" x="${x(t)}" y="${H - 8}" text-anchor="middle">${t ? '+' + t * 100 + '%' : 'menor preço'}</text>`;
  s += `<line x1="${x(0)}" x2="${x(.15)}" y1="${yy}" y2="${yy}" stroke="${FIO2}"/><line x1="${x(L[0][2])}" x2="${x(L[4][2])}" y1="${yy}" y2="${yy}" stroke="${OSSO}" stroke-opacity=".5" stroke-width="2"/>`;
  L.forEach((l, i) => { const px = x(l[2]), r = 5 + Math.sqrt(l[3]) * 16, d = i === 0, acima = i % 2 === 0;
    s += `<circle cx="${f1(px)}" cy="${yy}" r="${f1(r)}" fill="${d ? AMBAR : OSSO}" fill-opacity="${d ? 1 : .85}" stroke="${BG}" stroke-width="2"/>`;
    s += `<text x="${f1(px)}" y="${acima ? yy - r - 24 : yy + r + 16}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}" dx="${i === 0 ? -r : i === 4 ? r : 0}" font-size="13" font-weight="700" fill="${d ? AMBAR : OSSO}" font-stretch="86%">${NOME[l[0]]} <tspan class="tn" font-weight="400">+${nf(l[2] * 100, 1)}%</tspan></text>`;
    s += `<text class="an" fill="${MUDO}" x="${f1(px)}" y="${acima ? yy - r - 9 : yy + r + 32}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}" dx="${i === 0 ? -r : i === 4 ? r : 0}">${i === 0 && !cel ? 'a mais barata em ' : ''}${pct(l[3], 0)}${i === 0 && !cel ? ' das skins' : cel ? '' : ' das vezes'}</text>`; });
  el.innerHTML = s + '</svg>';
}

/* ---------- progresso de leitura na barra de float ---------- */
const marc = $('#leitura .marc'), lv = $('#leitura-v');
function leitura() { const h = document.documentElement, p = Math.max(0, Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - innerHeight))); marc.style.setProperty('--p', p.toFixed(4)); lv.textContent = nf(p, 2); }
addEventListener('scroll', leitura, {passive: true});

/* ---------- desenha tudo; redesenha quando a largura muda ---------- */
function tudo() { hero(); fichaCaixa(); if (heroGeo) heroGeo(); simTudo(); safra(); float(); hedonica(); indice(); giro(); lojas(); leitura(); }
roda(149); // rodada inicial típica: retorno a 1% da mediana de 4.000 rodadas da Kilowatt Case
tudo();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(tudo);
let larg = innerWidth, alt = innerHeight, tm;
addEventListener('resize', () => { if (innerWidth === larg && Math.abs(innerHeight - alt) < 120) return; larg = innerWidth; alt = innerHeight; clearTimeout(tm); tm = setTimeout(() => { cancelAnimationFrame(sim.anim); sim.ate = N; tudo(); }, 120); });
})();
