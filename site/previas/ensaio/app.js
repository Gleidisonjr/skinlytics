/* A caixa nunca paga: palco de quadrados persistentes. Sem bibliotecas. */
(() => {
'use strict';
const D = window.D, $ = s => document.querySelector(s);
const PRE = 'https://community.akamai.steamstatic.com/economy/image/';
const PAL = ['#B0C3D9', '#5E98D9', '#4B69FF', '#8847FF', '#D32CE6', '#EB4B4B', '#E4AE39', '#E4AE39', '#565C68', '#252932', '#EDE9DF', '#C5F04A', '#FF8A4C', '#3A3F4A'];
const NEU = 8, OFF = 9, INK = 10, LIME = 11, MID = 13;
const ORDEM_COR = [OFF, MID, NEU, 0, 1, 2, 3, 4, 5, INK, 6, 7, 12, LIME];
const RN = ['Nível Consumidor', 'Nível Industrial', 'Nível Militar', 'Restrito', 'Secreto', 'Oculto', 'Faca ou luva', 'Contrabandeado'];
const DES = ['', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const RM = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- formatos ---------- */
const us = (cent, d = 2) => 'US$\u00a0' + (cent / 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const int = n => Math.round(n).toLocaleString('pt-BR');
const dec = (n, d = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const curto = n => n === 'CS:GO Weapon Case' ? 'CS:GO 1' : n.replace(' Weapon Case', '').replace(' Case', '').replace('Operation ', 'Op. ');
const tipo = a => /Knife|Bayonet|Karambit|Daggers|Kukri/.test(a) ? 'faca' : /Gloves|Wraps/.test(a) ? 'luva' : /AWP|SSG|SCAR|G3SG1/.test(a) ? 'sniper'
  : /Glock|USP|P2000|P250|Five|Tec-9|CZ75|Desert|R8|Dual/.test(a) ? 'pistola' : /Case/.test(a) ? 'caixa' : /MAC|MP|UMP|P90|Bizon/.test(a) ? 'smg' : /Nova|XM|MAG|Sawed|M249|Negev/.test(a) ? 'pesada' : 'rifle';

/* ---------- peças de anotação ---------- */
const an = (x, y, h, cls = '', w) => `<div class="an ${cls}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;${w ? `width:${Math.round(w)}px` : 'white-space:nowrap'}">${h}</div>`;
const skin = (o, x, y, w, h, cls = '', desg = 0) => `<span class="skin ${cls}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${Math.round(w)}px;height:${Math.round(h)}px;--c:${PAL[o.g]};--w:${[0, 0, .2, .45, .7, .95][desg]}"><svg aria-hidden="true"><use href="#s-${tipo(o.a)}"/></svg><i class="risco"></i><img alt="${o.a} | ${o.p}" loading="lazy" src="${PRE + o.img}/${w > 150 ? '512fx384f' : '256fx192f'}" onload="this.parentNode.classList.add('ok')" onerror="this.remove()"></span>`;
const ln = (x1, y1, x2, y2, cls = 'guia', extra = '') => `<path class="${cls}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" ${extra}/>`;
const arco = (x1, y1, x2, y2, k = .25) => { const mx = (x1 + x2) / 2 - (y2 - y1) * k, my = (y1 + y2) / 2 + (x2 - x1) * k; return `<path class="guia" d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.5" fill="#EDE9DF"/>`; };
const tx = (x, y, s, anc = 'start', extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anc}" ${extra}>${s}</text>`;

/* ---------- motor: N quadrados com posição, tamanho, cor e opacidade ---------- */
const N = D.conc.n;
const cur = new Float32Array(N * 5), frm = new Float32Array(N * 5), to = new Float32Array(N * 5);
const c0 = new Uint8Array(N), c1 = new Uint8Array(N), dl = new Float32Array(N), uu = new Float32Array(N), rnd = new Float32Array(N);
for (let i = 0; i < N; i++) rnd[i] = ((i * 2654435761) >>> 0) / 4294967296;
const cv = $('#u'), ctx = cv.getContext('2d'), G = $('#g'), HH = $('#h'), palco = $('#palco'), nota = $('#nota');
let W = 0, H = 0, dpr = 1, P = null, mob = false, passo = -1, t0 = 0, dur = 0, raf = 0, ativo = 0, tmo = 0, acha = null;
const dica = $('#dica');
const DLM = .38;

function medidas(k) {
  W = palco.clientWidth; H = palco.clientHeight; mob = W < 900; dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  G.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (mob) {
    const alt = k >= 0 && passos[k] ? passos[k].offsetHeight + 34 : H * .34, sh = Math.round(clamp(alt, 190, H * .46)); palco.style.setProperty('--sh', sh + 'px');
    P = { x: 14, y: 56, w: W - 28, h: H - sh - 56 - 38 };
    nota.style.cssText = `left:14px;right:14px;top:${P.y + P.h + 5}px`;
  } else {
    const x = W < 1180 ? 430 : 500; $('#legenda').style.width = (x - 100) + 'px';
    P = { x, y: 72, w: W - x - 56, h: H - 72 - 56 };
    nota.style.cssText = `left:${x}px;right:56px;top:${P.y + P.h + 14}px`;
  }
}

function desenha(fim) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const B = new Array(PAL.length * 17);
  const poe = (c, a, x, y, w, h) => { const lv = Math.round(a * 16); if (!lv) return; const k = c * 17 + lv; (B[k] || (B[k] = new Path2D())).rect(x, y, w, h); };
  for (let i = 0; i < ativo; i++) {
    const o = i * 5, a = cur[o + 4]; if (a < .03) continue;
    let x = cur[o], y = cur[o + 1], w = cur[o + 2], h = cur[o + 3];
    if (x > W || y > H || x + w < 0 || y + h < 0) continue;
    if (fim && w >= 2) { x = Math.round(x * dpr) / dpr; y = Math.round(y * dpr) / dpr; w = Math.max(1 / dpr, Math.round(w * dpr) / dpr); h = Math.max(1 / dpr, Math.round(h * dpr) / dpr); }
    const u = uu[i];
    if (c0[i] === c1[i] || u >= 1) poe(c1[i], a, x, y, w, h); else { poe(c0[i], a * (1 - u), x, y, w, h); poe(c1[i], a * u, x, y, w, h); }
  }
  for (const c of ORDEM_COR) { ctx.fillStyle = PAL[c]; for (let lv = 1; lv <= 16; lv++) { const p = B[c * 17 + lv]; if (p) { ctx.globalAlpha = lv / 16; ctx.fill(p); } } }
  ctx.globalAlpha = 1;
}

function quadro(agora) {
  const t = dur ? Math.min(1, (agora - t0) / dur) : 1;
  for (let i = 0; i < ativo; i++) {
    let u = (t - dl[i]) / (1 - DLM); u = u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10); uu[i] = u;
    const o = i * 5;
    cur[o] = frm[o] + (to[o] - frm[o]) * u; cur[o + 1] = frm[o + 1] + (to[o + 1] - frm[o + 1]) * u;
    cur[o + 2] = frm[o + 2] + (to[o + 2] - frm[o + 2]) * u; cur[o + 3] = frm[o + 3] + (to[o + 3] - frm[o + 3]) * u;
    cur[o + 4] = frm[o + 4] + (to[o + 4] - frm[o + 4]) * u;
  }
  desenha(t >= 1);
  raf = t < 1 ? requestAnimationFrame(quadro) : 0;
}

/* cena atual: c.put(i, x, y, w, h, cor, alfa) define o destino do quadrado i */
function ir(k, seco) {
  const primeiro = passo < 0; passo = k;
  if (mob) medidas(k);
  frm.set(cur); c0.set(c1);
  for (let i = 0; i < ativo; i++) { const o = i * 5; to[o] = cur[o]; to[o + 1] = cur[o + 1]; to[o + 2] = cur[o + 2]; to[o + 3] = cur[o + 3]; to[o + 4] = 0; }
  let usados = 0;
  const c = { P, mob, W, H, svg: [], html: [], put(i, x, y, w, h, cor, a = 1) { const o = i * 5; to[o] = x; to[o + 1] = y; to[o + 2] = w; to[o + 3] = h; to[o + 4] = a; c1[i] = cor; if (i >= usados) usados = i + 1; } };
  CENAS[k](c); acha = c.hit || null; dica.classList.remove('v');
  const novoAtivo = Math.max(ativo, usados);
  for (let i = 0; i < novoAtivo; i++) {
    const o = i * 5;
    if (frm[o + 4] < .03 && to[o + 4] > 0) { frm[o] = to[o] + to[o + 2] / 2; frm[o + 1] = to[o + 1] + to[o + 3] / 2; frm[o + 2] = 0; frm[o + 3] = 0; c0[i] = c1[i]; }
    else if (to[o + 4] === 0 && frm[o + 4] > 0) { to[o] = frm[o] + frm[o + 2] / 2; to[o + 1] = frm[o + 1] + frm[o + 3] / 2; to[o + 2] = 0; to[o + 3] = 0; c1[i] = c0[i]; }
    dl[i] = primeiro ? DLM * (i / 4200) : DLM * (.6 * clamp((to[o] - P.x) / P.w, 0, 1) + .4 * rnd[i]);
  }
  ativo = novoAtivo;
  dur = seco || RM.matches ? 0 : primeiro ? 1500 : 1150; t0 = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(quadro);
  // camada de anotações
  clearTimeout(tmo); G.classList.remove('v'); HH.classList.remove('v');
  const poe = () => { G.innerHTML = c.svg.join(''); HH.innerHTML = c.html.join(''); nota.textContent = ((mob && passos[k].dataset.nm) || passos[k].dataset.nota || '') + (c.hit ? (mob ? ' Toque para ver detalhes.' : ' Passe o mouse para ver detalhes.') : ''); G.classList.add('v'); HH.classList.add('v'); };
  if (dur) tmo = setTimeout(poe, dur * .62); else poe();
  passos.forEach((p, i) => p.classList.toggle('a', i === k));
  marcaProg();
}

/* =====================================================================
   CAPÍTULO 1: caixas. Quadrado b*100+j = abertura j da caixa b.
   ===================================================================== */
const CX = D.caixas, KW = CX.findIndex(k => k.n === 'Kilowatt Case'), VG = CX.findIndex(k => k.n === 'Operation Vanguard Weapon Case');
const rodada = CX.map(k => k.ab.reduce((s, a) => s + a[1], 0));
const gasto = CX.reduce((s, k) => s + 100 * k.custo, 0), voltou = rodada.reduce((a, b) => a + b, 0);
const jMax = CX.map(k => k.ab.reduce((m, a, j) => a[1] > k.ab[m][1] ? j : m, 0));

function grade(P, mob) {
  const top = mob ? 78 : 60, lab = mob ? 14 : 23, tenta = cols => {
    const rows = 42 / cols, bw = P.w / cols, bh = (P.h - top) / rows;
    return { cols, rows, bw, bh, cell: Math.max(3, Math.floor(Math.min(bw * .88, bh - lab) / 10)) };
  };
  const a = tenta(7), b = tenta(6), g = b.cell > a.cell ? b : a;
  g.top = top; g.lab = lab; g.tam = g.cell * 10; g.sq = g.cell - (g.cell >= 7 ? 1.5 : 1);
  g.bl = CX.map((_, i) => ({ x: P.x + (i % g.cols) * g.bw + (g.bw - g.tam) / 2, y: P.y + top + ((i / g.cols) | 0) * g.bh }));
  return g;
}
const cartaCaixa = b => { const k = CX[b], r = rodada[b] / (k.custo * 100); return skin({ a: 'Case', p: k.n, g: INK, img: k.img }, 0, 0, 96, 64) + `<div><b>${k.n}</b> <span class="m">${k.ano}</span><br>abrir custa ${us(k.custo)}<br>devolve, na média, <b>${Math.round(k.dev * 100)}¢</b> por dólar<br><span class="m">nesta rodada: ${Math.round(r * 100)}¢ · sai no lucro em 100 aberturas: ${k.lucro < .01 ? 'menos de 1%' : Math.round(k.lucro * 100) + '%'}</span></div>`; };
const hitBlocos = g => (x, y) => { const b = g.bl.findIndex(o => x >= o.x - 4 && x <= o.x + g.tam + 4 && y >= o.y - 4 && y <= o.y + g.tam + g.lab); return b < 0 ? null : cartaCaixa(b); };
const rotulosBlocos = (c, g, f) => { CX.forEach((k, b) => { const h = f(k, b); if (h) c.html.push(an(g.bl[b].x + g.tam / 2, g.bl[b].y + g.tam + 5, h, 'c')); }); };

// lado do quadrado quando a área é o valor (célula cheia = custo de uma abertura)
const ladoValor = (v, custo, cell) => { const s = cell * Math.sqrt(v / custo); return s >= 1 ? [s, 1] : [1, Math.max(.12, s * s)]; };

const CENAS = [];

// 0. herói: a parede de 4.200 aberturas
CENAS.push(c => {
  const { P, mob } = c, g = grade(P, mob);
  CX.forEach((k, b) => k.ab.forEach((a, j) => c.put(b * 100 + j, g.bl[b].x + (j % 10) * g.cell, g.bl[b].y + ((j / 10) | 0) * g.cell, g.sq, g.sq, a[0], 1)));
  const cont = [0, 0, 0, 0, 0, 0, 0]; CX.forEach(k => k.ab.forEach(a => cont[a[0]]++));
  const nomes = { 2: 'Nível Militar', 3: 'Restrito', 4: 'Secreto', 5: 'Oculto', 6: 'Faca ou luva' };
  c.html.push(an(P.x, P.y - 2, `<div class="chips">${[2, 3, 4, 5, 6].map(r => `<span style="--c:${PAL[r]}"><i></i><b>${nomes[r]}</b><em>${int(cont[r])}</em></span>`).join('')}</div>`, '', mob ? P.w : P.w * .7));
  // a sorte grande da rodada
  const b = VG, j = jMax[b], sx = g.bl[b].x + (j % 10) * g.cell + g.sq / 2, sy = g.bl[b].y + ((j / 10) | 0) * g.cell;
  const k = CX[b].max, cw = mob ? 54 : 92, ch = mob ? 34 : 56, cx = P.x + P.w - cw, cy = mob ? P.y + 36 : P.y - 8;
  c.html.push(skin(k, cx, cy, cw, ch));
  c.html.push(an(cx - 10, cy + (mob ? 1 : 8), `<span class="t">A sorte grande da rodada</span><br>${mob ? k.a : k.a + ' | ' + k.p}, ${us(k.v, 0)}`, 'r'));
  const ly = cy + ch - (mob ? 4 : 10), lx = cx - (mob ? 150 : 190);
  c.svg.push(`<path class="guia" d="M${cx - 10} ${ly}H${Math.max(lx, sx + 20)}Q${sx} ${ly} ${sx} ${sy - 4}"/><rect x="${sx - g.sq / 2 - 2.5}" y="${sy - 2.5}" width="${g.sq + 5}" height="${g.sq + 5}" fill="none" stroke="#EDE9DF" stroke-width="1.5"/>`);
  c.hit = hitBlocos(g);
  if (!mob) rotulosBlocos(c, g, k => `<span class="m">${curto(k.n)}</span>`);
  else c.html.push(an(P.x, P.y + 46, `<span class="m">1 bloco = 1 caixa,<br>100 aberturas</span>`));
});

function zoomK(c, g) {
  const { P, mob } = c, cz = Math.floor(Math.min(P.h - (mob ? 124 : 70), mob ? P.w : P.w * .64) / 10), tam = cz * 10;
  const ox = mob ? P.x + (P.w - tam) / 2 : P.x + P.w - tam - 6, oy = mob ? P.y + P.h - tam - 2 : P.y + (P.h - tam) / 2 + 16, z = cz / g.cell;
  return { cz, tam, ox, oy, z, gap: Math.max(2, Math.round(cz * .1)), map: (x, y) => [ox + (x - g.bl[KW].x) * z, oy + (y - g.bl[KW].y) * z] };
}

// 1. uma abertura
CENAS.push(c => {
  const { P, mob } = c, g = grade(P, mob), Z = zoomK(c, g);
  CX.forEach((k, b) => k.ab.forEach((a, j) => { const [x, y] = Z.map(g.bl[b].x + (j % 10) * g.cell, g.bl[b].y + ((j / 10) | 0) * g.cell); c.put(b * 100 + j, x, y, Z.cz - Z.gap, Z.cz - Z.gap, a[0], b === KW ? 1 : 0); }));
  const um = CX[KW].um, s = Z.cz - Z.gap;
  c.svg.push(`<rect x="${Z.ox - 4}" y="${Z.oy - 4}" width="${s + 8}" height="${s + 8}" fill="none" stroke="#EDE9DF" stroke-width="2"/>`);
  if (mob) {
    const cw = 104, ch = 66, y = P.y + 22;
    c.html.push(an(P.x, P.y - 2, `<span class="t">Abertura nº 1 da Kilowatt Case</span>`));
    c.html.push(skin(um, P.x, y, cw, ch));
    c.html.push(an(P.x + cw + 12, y - 2, `<div class="num g2">${us(um.v)}</div>`));
    c.html.push(an(P.x + cw + 12, y + 42, `${um.a} | ${um.p}<br><span class="m">${DES[um.d]} · pagou ${us(CX[KW].custo)}</span>`));
    c.svg.push(arco(P.x + cw / 2, y + ch + 3, Z.ox + s / 2, Z.oy - 7, -.2));
  } else {
    const cw = Math.min(280, P.w - Z.tam - 60), ch = cw * .62, y = Z.oy + 26;
    c.html.push(an(P.x, Z.oy - 4, `<span class="t">Abertura nº 1</span>`));
    c.html.push(skin(um, P.x, y, cw, ch));
    c.html.push(an(P.x, y + ch + 18, `<div class="num">${us(um.v)}</div>`));
    c.html.push(an(P.x, y + ch + 112, `<b>${um.a} | ${um.p}</b><br><span class="m">${DES[um.d]} · ${RN[um.g]}<br>Custo da abertura: ${us(CX[KW].custo)}</span>`));
    c.svg.push(arco(P.x + cw + 6, y + 30, Z.ox - 8, Z.oy + s / 2, -.18));
    c.html.push(an(Z.ox, Z.oy - 14, `<span class="t">Kilowatt Case</span> <span class="m">· 100 aberturas, na ordem · ${us(CX[KW].custo * 100, 0)} pagos</span>`, 'b'));
  }
});

// 2. o tamanho é o valor
CENAS.push(c => {
  const { P, mob } = c, g = grade(P, mob), Z = zoomK(c, g), k = CX[KW], jm = jMax[KW];
  let kx = 0, ky = 0, kl = 0;
  CX.forEach((q, b) => q.ab.forEach((a, j) => {
    const [x, y] = Z.map(g.bl[b].x + (j % 10) * g.cell, g.bl[b].y + ((j / 10) | 0) * g.cell), [l, al] = ladoValor(a[1], q.custo, Z.cz);
    let px = x + (Z.cz - Z.gap - l) / 2, py = y + (Z.cz - Z.gap - l) / 2;
    if (b === KW && j === jm) { px = clamp(px, P.x + 2, P.x + P.w - l - 2); py = clamp(py, P.y + (mob ? 70 : 8), P.y + P.h - l - 2); kx = px; ky = py; kl = l; }
    c.put(b * 100 + j, px, py, l, l, a[0], b === KW ? al : 0);
  }));
  c.svg.push(`<rect class="pont" x="${Z.ox - 5}" y="${Z.oy - 5}" width="${Z.tam + 8 - Z.gap}" height="${Z.tam + 8 - Z.gap}"/>`);
  const f = k.max, cw = kl * .78, ch = cw * .5;
  c.html.push(skin(f, kx + (kl - cw) / 2, ky + kl * .14, cw, ch, 'nu'));
  c.html.push(an(kx + kl / 2, ky + kl * .14 + ch + 4, `<div class="num ${mob ? 'g3' : 'g2'}" style="color:#0D0F13;line-height:1">${us(f.v)}</div><div style="color:#0D0F13;font-weight:600;margin-top:2px">${f.a} | ${f.p}</div>`, 'c inv'));
  const resto = rodada[KW] - f.v;
  if (mob) {
    c.html.push(an(P.x, P.y - 2, `<div class="num g2">${us(rodada[KW], 0)}</div><span class="m">de volta, de ${us(k.custo * 100, 0)} pagos</span>`));
    c.html.push(an(P.x + P.w, P.y + 4, `as outras 99 skins<br>somam <b>${us(resto, 0)}</b>`, 'r'));
    c.html.push(an(Z.ox, Z.oy - 8, `<span class="m">pontilhado: os 100 quadrados cheios que você pagou</span>`, 'b'));
  } else {
    c.html.push(an(P.x, Z.oy + 20, `<div class="num">${us(rodada[KW], 0)}</div>`));
    c.html.push(an(P.x, Z.oy + 112, `<b>de volta</b>, dos ${us(k.custo * 100, 0)} pagos<br><span class="m">em 100 aberturas da Kilowatt Case</span>`));
    c.html.push(an(P.x, Z.oy + 210, `<span class="t">Poeira</span><br>As outras 99 skins,<br>somadas, valem <b>${us(resto, 0)}</b>.`));
    c.svg.push(arco(P.x + 150, Z.oy + 236, Z.ox + Z.cz * .5, Z.oy + Z.cz * 2.5, -.2));
    c.html.push(an(Z.ox, Z.oy - 14, `<span class="m">pontilhado: os 100 quadrados cheios que foram pagos</span>`, 'b'));
  }
});

// 3. as 4.200, com área = valor
CENAS.push(c => {
  const { P, mob } = c, g = grade(P, mob);
  let kx = 0, ky = 0, kl = 0;
  CX.forEach((q, b) => q.ab.forEach((a, j) => {
    const [l, al] = ladoValor(a[1], q.custo, g.cell), x = g.bl[b].x + (j % 10) * g.cell + (g.sq - l) / 2, y = g.bl[b].y + ((j / 10) | 0) * g.cell + (g.sq - l) / 2;
    if (b === VG && j === jMax[VG]) { kx = x; ky = y; kl = l; }
    c.put(b * 100 + j, x, y, l, l, a[0], al);
  }));
  const f = CX[VG].max; c.hit = hitBlocos(g);
  c.html.push(skin(f, kx + kl * .1, ky + kl * .06, kl * .8, kl * .4, 'nu'));
  c.html.push(an(kx + kl / 2, ky + kl * .46, mob ? `<div style="color:#0D0F13;font-weight:600;font-size:12px;line-height:1.1">${us(f.v, 0)}</div>` : `<div style="color:#0D0F13;font-size:12px;line-height:1.25"><b>Karambit</b><br><span class="num g4">${us(f.v, 0)}</span><br><b>única no lucro</b></div>`, 'c inv'));
  const cls = mob ? 'num g2' : 'num g2';
  c.html.push(an(P.x, P.y - 6, `<div class="${cls}"><span class="mudo">${us(gasto, 0)}</span> <span style="font-size:.6em;vertical-align:.18em" class="mudo">→</span> ${us(voltou, 0)}</div>`));
  c.html.push(an(P.x + P.w, P.y + (mob ? 40 : 4), mob ? `pagos → de volta: <b>${Math.round(voltou / gasto * 100)} centavos por dólar</b>` : `<span class="m">pagos → de volta</span><br><b>${Math.round(voltou / gasto * 100)} centavos por dólar</b>, nesta rodada`, 'r'));
  if (!mob) rotulosBlocos(c, g, (k, b) => { const r = rodada[b] / (k.custo * 100); return b === VG ? '' : `<span class="m">${curto(k.n)} ${Math.round(r * 100)}¢</span>`; });
  else rotulosBlocos(c, g, (k, b) => { const r = rodada[b] / (k.custo * 100); return b === 0 || b === 41 ? `<span class="m">${Math.round(r * 100)}¢</span>` : ''; });
});

// 4. retorno esperado: nenhuma se paga
CENAS.push(c => {
  const { P, mob } = c, g = grade(P, mob);
  CX.forEach((k, b) => { const ac = Math.round(k.dev * 100); for (let j = 0; j < 100; j++) c.put(b * 100 + j, g.bl[b].x + (j % 10) * g.cell, g.bl[b].y + ((j / 10) | 0) * g.cell, g.sq, g.sq, 99 - j < ac ? INK : OFF, 1); });
  const med = (CX[20].dev + CX[21].dev) / 2; c.hit = hitBlocos(g);
  c.html.push(an(P.x, P.y - 6, `<div class="num g2">0 de 42</div>`));
  c.html.push(an(P.x + (mob ? 132 : 210), P.y + (mob ? 0 : 2), mob ? `caixas devolvem o que custam.<br><span class="m">Mediana: <b style="color:#EDE9DF">${Math.round(med * 100)}¢</b> por dólar</span>` : `caixas devolvem, na média, o que custam.<br><span class="m">Da melhor para a pior. Mediana: <b style="color:#EDE9DF">${Math.round(med * 100)} centavos</b> por dólar gasto.</span>`));
  rotulosBlocos(c, g, (k, b) => mob ? `<b>${Math.round(k.dev * 100)}¢</b>` : `<b>${Math.round(k.dev * 100)}¢</b> <span class="m">${curto(k.n)}</span>`);
  if (!mob) {
    c.html.push(an(g.bl[0].x - 6, g.bl[0].y + 2, `<span class="t">melhor</span>`, 'r'));
    c.html.push(an(g.bl[41].x + g.tam + 6, g.bl[41].y + 2, `<span class="t">pior</span>`));
  }
});

// 5. a sorte: 100 jogadores por caixa
CENAS.push(c => {
  const { P, mob } = c, top = mob ? 62 : 76, eixo = 26, esq = mob ? 0 : 176, dir = mob ? 0 : 58;
  const x0 = P.x + esq, x1 = P.x + P.w - dir, y0 = P.y + top, rh = (P.h - top - eixo) / 42, MAXV = 2.1;
  const sq = rh < 9.5 ? 3 : 4, pit = sq + 1, sx = v => x0 + Math.min(v, MAXV) / MAXV * (x1 - x0 - pit);
  CX.forEach((k, b) => {
    const base = y0 + (b + 1) * rh - 1, bins = new Map(); let m = 0;
    const bi = k.q.map(v => { const i = Math.floor((sx(v) - x0) / pit); const h = (bins.get(i) || 0) + 1; bins.set(i, h); if (h > m) m = h; return i; });
    const py = Math.min(pit, rh * 2.3 / m), cnt = new Map();
    k.q.forEach((v, j) => { const i = bi[j], h = cnt.get(i) || 0; cnt.set(i, h + 1); c.put(b * 100 + j, x0 + i * pit, base - h * py - sq, sq, sq, v > 1 ? LIME : NEU, 1); });
  });
  const xe = sx(1) - .5, yb = y0 + 42 * rh;
  c.hit = (x, y) => { const b = Math.floor((y - y0) / rh); return b >= 0 && b < 42 && x >= P.x ? cartaCaixa(b) : null; };
  c.svg.push(ln(xe, y0 - 14, xe, yb + 4, 'lima', 'stroke-width="1.5"'));
  c.svg.push(ln(x0, yb + 4, x1, yb + 4, 'eixo'));
  [[0, 'US$ 0'], [.5, '0,50'], [1, 'US$ 1 de volta por dólar gasto'], [1.5, '1,50'], [2, '2 ou mais']].forEach(([v, s]) => { if (mob && v === 1.5) return; c.svg.push(tx(sx(v), yb + 19, mob && v === 1 ? 'US$ 1 por dólar' : s, v === 0 ? 'start' : v === 2 ? 'end' : 'middle', v === 1 ? 'style="fill:#C5F04A"' : '')); });
  c.html.push(an(xe + 8, y0 - 16, `<span class="t lima">empate →</span>`, 'b'));
  c.html.push(an(P.x, P.y - 6, `<div class="num g2 lima">13 <span style="font-size:.5em">em 100</span></div>`));
  c.html.push(an(P.x + (mob ? 150 : 218), P.y + (mob ? 0 : 2), mob ? `saem no lucro na Glove Case,<br>a melhor de todas` : `jogadores saem no lucro na Glove Case, a melhor.<br><span class="m">Cada linha, uma caixa; cada quadrado, 1% dos jogadores.</span>`));
  const pct = k => k.lucro < .01 ? '<1%' : Math.round(k.lucro * 100) + '%';
  if (!mob) {
    CX.forEach((k, b) => { const y = y0 + (b + .5) * rh; c.svg.push(tx(x0 - 12, y + 4, curto(k.n), 'end', b === 0 || b === 41 || b === VG ? 'style="fill:#EDE9DF"' : '')); c.svg.push(tx(x1 + dir, y + 4, pct(k), 'end', k.lucro >= .1 ? 'style="fill:#C5F04A;font-weight:600"' : '')); });
    c.svg.push(tx(x1 + dir, y0 - 8, 'no lucro', 'end'));
  } else {
    [[0, 'Glove Case: 13% no lucro'], [41, 'Kilowatt: menos de 1%']].forEach(([b, s]) => c.html.push(an(x1, y0 + (b + .5) * rh - (b === 41 ? 14 : 2), `<span class="${b === 0 ? 'lima' : ''}" style="font-weight:600">${s}</span>`, 'r mid')));
  }
});

/* =====================================================================
   CAPÍTULO 2: lançamento. Quadrado = skin, x = valor em relação à estreia.
   ===================================================================== */
const SF = D.safra.itens, UM = D.um;
function ajusta(avail, conta) { for (const k of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]) for (const cell of [6, 5, 4.5, 4, 3.5, 3]) if (conta(k, cell) * cell <= avail) return { k, cell }; return { k: 16, cell: 3 }; }
function safraGeo(c) {
  const { P, mob } = c, top = mob ? 70 : 104, eixo = 46, x0 = P.x + 2, x1 = P.x + P.w - 2, base = P.y + P.h - eixo, avail = base - P.y - top, lo = .04, hi = 4;
  const sx = r => x0 + Math.log(clamp(r, lo, hi * .999) / lo) / Math.log(hi / lo) * (x1 - x0);
  const { k, cell } = ajusta(avail, (k, cell) => { let m = 0; for (const col of [2, 4]) { const cnt = new Map(); for (let i = 0; i < SF.length; i += k) { const b = Math.floor((sx(SF[i][col]) - x0) / cell), v = (cnt.get(b) || 0) + 1; cnt.set(b, v); if (v > m) m = v; } } return m; });
  return { P, mob, top, x0, x1, base, avail, sx, k, cell, n: Math.ceil(SF.length / k), gap: cell >= 4.5 ? 1 : .7 };
}
function safraEixo(c, g, titulo) {
  c.svg.push(ln(g.x0, g.base + 3, g.x1, g.base + 3, 'eixo'));
  [[.05, '5'], [.1, '10'], [.25, '25'], [.5, '50'], [1, 'US$ 100'], [2, '200']].forEach(([v, s]) => { c.svg.push(ln(g.sx(v), g.base + 3, g.sx(v), g.base + 8, 'eixo')); c.svg.push(tx(g.sx(v), g.base + 21, s, 'middle', v === 1 ? 'style="fill:#EDE9DF;font-weight:600"' : '')); });
  c.svg.push(tx(g.x0, g.base + 39, g.mob ? 'valor de cada US$ 100 pagos na estreia' : titulo, 'start'));
  c.svg.push(ln(g.sx(1), g.P.y + g.top - 8, g.sx(1), g.base + 3, 'pont'));
}
function safraHist(c, g, col) {
  const cnt = new Map(); let u = 0;
  for (let i = 0; i < SF.length; i += g.k, u++) { const r = SF[i][col], b = Math.floor((g.sx(r) - g.x0) / g.cell), h = cnt.get(b) || 0; cnt.set(b, h + 1); c.put(u, g.x0 + b * g.cell, g.base - (h + 1) * g.cell, g.cell - g.gap, g.cell - g.gap, r > 1 ? LIME : NEU, 1); }
  return cnt;
}
const akSem = s => UM.sem.find(x => x[0] === s)[1], AK0 = akSem(0);
function akMarca(c, g, r, cnt, texto, esq) {
  const x = g.sx(r), b = Math.floor((x - g.x0) / g.cell), y = g.base - ((cnt.get(b) || 0) + 1) * g.cell - 3;
  c.svg.push(`<rect x="${g.x0 + b * g.cell - 1}" y="${y - g.cell}" width="${g.cell + 1}" height="${g.cell + 1}" fill="#EB4B4B" stroke="#EDE9DF" stroke-width="1.5"/>`);
  const sobe = esq && g.mob ? 64 : 26;
  c.svg.push(ln(x, y - g.cell - 3, x, y - g.cell - sobe, 'guia'));
  c.html.push(an(x + (esq ? -6 : 6), y - g.cell - sobe - 4, texto, esq ? 'r mid' : 'mid'));
}
const kNota = (c, g, oque) => { if (g.k > 1) c.html.push(an(g.x1, g.base + 27, `<span class="m">${g.mob ? '' : 'nesta tela, '}1 quadrado = ${g.k} ${oque}</span>`, 'r')); };

// 6. uma skin: a AK-47 | Inheritance
CENAS.push(c => {
  const { P, mob } = c, g = safraGeo(c), rows = Math.max(8, Math.floor(g.avail * (mob ? .52 : .6) / g.cell)), cols = Math.ceil(g.n / rows), tx0 = g.sx(1) - cols * g.cell / 2;
  for (let u = 0; u < g.n; u++) c.put(u, tx0 + ((u / rows) | 0) * g.cell, g.base - (u % rows + 1) * g.cell, g.cell - g.gap, g.cell - g.gap, NEU, 1);
  safraEixo(c, g, 'quanto vale hoje cada US$ 100 pagos na semana de estreia (escala logarítmica)');
  const ty = g.base - rows * g.cell;
  if (mob) c.html.push(an(g.sx(1), ty - 5, `<span class="t">${int(SF.length)} skins</span> <span class="m">partem de 100</span>`, 'c b'));
  else c.html.push(an(tx0 + cols * g.cell + 10, ty + 2, `<span class="t">${int(SF.length)} skins</span><br><span class="m">na semana de estreia,<br>todas valem 100</span>`));
  // trajetória da AK na mesma régua
  const ult = UM.sem[UM.sem.length - 1][1], pts = [[1, 'estreia', AK0], [akSem(4) / AK0, '4 semanas', akSem(4)], [ult / AK0, 'jun/2026', ult], [UM.hoje / AK0, 'hoje', UM.hoje]];
  const yt = P.y + (mob ? 46 : 78), xa = g.sx(pts[3][0]);
  c.svg.push(`<path d="M${g.sx(1)} ${yt}H${xa}" stroke="#EB4B4B" stroke-width="2.5" fill="none"/><path d="M${xa + 9} ${yt - 6}L${xa - 1} ${yt}L${xa + 9} ${yt + 6}" stroke="#EB4B4B" stroke-width="2.5" fill="none"/>`);
  pts.forEach(([r, s, v], i) => {
    const x = g.sx(r); if (i < 3) c.svg.push(`<rect x="${x - 5}" y="${yt - 5}" width="10" height="10" fill="#EB4B4B" stroke="#0D0F13" stroke-width="2"/>`);
    c.html.push(an(x, yt - 12, `<span class="m">${s}</span><br><b class="num g4">${us(v, 0)}</b>`, (i === 0 ? '' : 'c ') + 'b'));
  });
  c.svg.push(ln(g.sx(1), yt + 8, g.sx(1), ty - (mob ? 26 : 6), 'pont'));
  c.html.push(an(g.sx(Math.sqrt(pts[1][0] * pts[2][0])), yt + 12, `<span class="m">${mob ? '−39% em quatro semanas' : 'Perdeu 39% em quatro semanas.'}</span>`, 'c'));
  const cw = mob ? 120 : 270, ch = cw * .6, cy = mob ? g.base - ch - 62 : g.base - ch - 96;
  c.html.push(skin({ a: 'AK-47', p: 'Inheritance', g: 5, img: UM.img }, P.x, cy, cw, ch));
  c.html.push(an(P.x, cy + ch + 8, `<span class="t c5">AK-47 | Inheritance</span><br><span class="m">Testada em Campo · Oculto${mob ? '' : '<br>saiu na Kilowatt Case em 7/2/2024'}</span>`));
  if (!mob) {
    const gx0 = P.x + cw + 44, gx1 = tx0 - 56, gy0 = cy + 14, gy1 = cy + ch - 2, S = UM.sem, sm = S[S.length - 1][0] + 27, mx = Math.max(...S.map(v => v[1]));
    if (gx1 - gx0 > 150) {
      const X = w => gx0 + w / sm * (gx1 - gx0), Y = v => gy1 - v / mx * (gy1 - gy0);
      c.svg.push(ln(gx0, gy1 + .5, gx1, gy1 + .5, 'eixo') + `<path d="${S.map((v, i) => `${i ? 'L' : 'M'}${X(v[0]).toFixed(1)} ${Y(v[1]).toFixed(1)}`).join('')}" fill="none" stroke="#EB4B4B" stroke-width="2" stroke-linejoin="round"/>` + ln(X(S[S.length - 1][0]), Y(S[S.length - 1][1]), X(sm), Y(UM.hoje), 'guia', 'stroke="#EB4B4B" stroke-dasharray="2 3"') + `<rect x="${X(sm) - 4}" y="${Y(UM.hoje) - 4}" width="8" height="8" fill="#EB4B4B"/><rect x="${X(0) - 4}" y="${Y(AK0) - 4}" width="8" height="8" fill="#EB4B4B"/>`);
      c.html.push(an(X(0) + 10, Y(AK0) - 8, `<b>${us(AK0, 0)}</b> <span class="m">fev/2024</span>`));
      c.html.push(an(X(sm), Y(UM.hoje) - 10, `<b>${us(UM.hoje, 0)}</b> <span class="m">dez/2026</span>`, 'r b'));
      c.html.push(an(gx0, gy1 + 8, `<span class="m">preço semana a semana, em dólares</span>`));
    }
  }
  kNota(c, g, 'skins');
});

// 7 e 8. quatro semanas, um ano
function cenaSafra(c, col, sem) {
  const { P, mob } = c, g = safraGeo(c), cnt = safraHist(c, g, col), med = D.safra.med[col === 2 ? 1 : 4], acima = col === 2 ? D.safra.acima4 : D.safra.acima52;
  safraEixo(c, g, 'quanto vale cada US$ 100 pagos na semana de estreia (escala logarítmica)');
  const xm = g.sx(med);
  c.svg.push(ln(xm, P.y + g.top - 26, xm, g.base + 3, 'guia', 'stroke="#EDE9DF" stroke-width="1.5"'));
  c.html.push(an(xm - 10, P.y - 8, `<div class="num">${us(med * 10000, 0)}</div>`, 'r'));
  c.html.push(an(xm - 10, P.y + (mob ? 46 : 84), `<span class="t">mediana, ${sem}</span>`, 'r'));
  if (col === 4) { const x4 = g.sx(D.safra.med[1]); c.svg.push(ln(x4, P.y + g.top + 10, x4, g.base + 3, 'pont', 'stroke="#9299A6"')); c.html.push(an(x4 + 5, P.y + g.top + 6, `<span class="m">4 semanas: ${us(D.safra.med[1] * 10000, 0)}</span>`)); }
  c.html.push(an(g.sx(1.18), g.base - (mob ? 92 : 170), `<span class="num g3 lima">${dec(acima * 100)}%</span><br><span class="lima">valem mais que<br>na estreia</span>`));
  if (col === 2) c.html.push(an(g.sx(1), P.y + g.top - 10, `<span class="m">estreia</span>`, 'c b'));
  akMarca(c, g, akSem(col === 2 ? 4 : 52) / AK0, cnt, `<b class="c5">a Inheritance</b><span class="m">: ${us(akSem(col === 2 ? 4 : 52) / AK0 * 10000, 0)}</span>`, col === 4);
  kNota(c, g, 'skins');
  return g;
}
CENAS.push(c => cenaSafra(c, 2, '4 semanas depois'));
CENAS.push(c => {
  const g = cenaSafra(c, 4, '1 ano depois'), { P, mob } = c;
  // todas as safras: onde a mediana terminou o primeiro ano
  const co = {}; D.safra.coortes.forEach(r => { if (r[1] === 52) co[r[0]] = r[2]; });
  const anos = Object.keys(co).map(Number), w = mob ? 150 : 250, h = mob ? 44 : 74, x = P.x + P.w - w, y = P.y + (mob ? 4 : 6), sy = v => y + h - v * h;
  c.svg.push(ln(x, sy(1), x + w, sy(1), 'pont')); c.svg.push(ln(x, sy(0), x + w, sy(0), 'eixo'));
  anos.forEach((a, i) => { const px = x + (i + .5) * w / anos.length, v = co[a]; c.svg.push(ln(px, sy(1), px, sy(v), 'eixo', 'stroke="#565C68"')); c.svg.push(`<rect x="${px - 3}" y="${sy(v) - 3}" width="6" height="6" fill="#EDE9DF"/>`); if (i === 0 || i === anos.length - 1 || (!mob && v === Math.min(...Object.values(co)))) c.svg.push(tx(px, sy(0) + 14, String(a), 'middle')); });
  const mn = Math.min(...Object.values(co)), mx = Math.max(...Object.values(co));
  c.html.push(an(x, y - 4, `<span class="t">todas as safras</span>${mob ? '' : ` <span class="m">· 1 ano depois: de ${Math.round(mn * 100)} a ${Math.round(mx * 100)}</span>`}`, 'b'));
  c.svg.push(tx(x - 5, sy(1) + 4, '100', 'end'));
});

/* =====================================================================
   CAPÍTULO 3: desgaste.
   ===================================================================== */
const FL = D.float, DG = UM.desgastes, FT = DG.find(d => d[0] === 3)[1], LIM = [0, .07, .15, .38, .45, 1];
// 9. uma skin, cinco desgastes
CENAS.push(c => {
  const { P, mob } = c, pit = Math.min(P.w / 5, 176), x0 = P.x + (P.w - 5 * pit) / 2, base = P.y + P.h - (mob ? 40 : 46), cw = Math.min(pit - 8, 150), ch = cw * .62, yc = P.y + (mob ? 0 : 4), cell = clamp(Math.floor((P.h - 46 - ch - (mob ? 66 : 100)) / 20), 5, mob ? 10 : 17), gap = cell >= 9 ? 2 : 1;
  let u = 0;
  DG.forEach((d, i) => {
    const n = Math.round(d[1] / FT * 40), cx = x0 + i * pit + (pit - 5 * cell) / 2;
    for (let s = 0; s < n; s++) c.put(u++, cx + (s % 5) * cell, base - (((s / 5) | 0) + 1) * cell, cell - gap, cell - gap, i === 0 ? LIME : NEU, 1);
    const mx = x0 + (i + .5) * pit, alt = Math.ceil(n / 5) * cell;
    c.html.push(skin({ a: 'AK-47', p: 'Inheritance', g: 5, img: d[2] }, mx - cw / 2, yc, cw, ch, '', d[0]));
    c.html.push(an(mx, base - alt - 8, `<div class="num ${mob ? 'g4' : 'g3'} ${i === 0 ? 'lima' : ''}">${mob && i ? dec(d[1] / 100, 2) : us(d[1])}</div><span class="${i === 0 ? 'lima' : 'm'}">${dec(d[1] / FT, 2)}×</span>`, 'c b'));
    c.html.push(an(mx, base + 6, mob ? `<span style="font-weight:600">${['', 'Nova', 'Pouco Usada', 'Testada', 'Bem Desg.', 'Veterana'][d[0]]}</span><br><span class="m">${dec(LIM[i], 2)} a ${dec(Math.min(LIM[i + 1], UM.float[1]), 2)}</span>` : `<span style="font-weight:600">${DES[d[0]]}</span><br><span class="m">float ${dec(LIM[i], 2)} a ${dec(Math.min(LIM[i + 1], UM.float[1]), 2)}</span>`, 'c'));
  });
  c.svg.push(ln(x0, base + 2, x0 + 5 * pit, base + 2, 'eixo'));
});
// 10. a curva de float inteira. Eixo por faixa de desgaste: as estreitas são ampliadas.
CENAS.push(c => {
  const { P, mob } = c, top = mob ? 58 : 84, reg = mob ? 46 : 52, base = P.y + P.h - reg, avail = base - P.y - top;
  const fr = mob ? [.2, .16, .2, .08, .36] : [.22, .18, .24, .1, .26], nb = [7, 8, 23, 7, 55], ini = [0, 7, 15, 38, 45], bx0 = [], bw = []; let acc = P.x;
  fr.forEach((f, i) => { bx0[i] = acc; bw[i] = f * P.w / nb[i]; acc += f * P.w; });
  const s = clamp(bw[4], 2.2, 4.6), MAXR = 5.7, u = MAXR / Math.floor(avail / s), sy = v => base - v / u * s;
  const X = i => { const d = i < 7 ? 0 : i < 15 ? 1 : i < 38 ? 2 : i < 45 ? 3 : 4; return [bx0[d] + (i - ini[d]) * bw[d], bw[d]]; };
  let n = 0;
  FL.forEach(f => { const [x, w] = X(f[0]), cols = Math.max(1, Math.round(w / s)), cw = w / cols, rows = Math.round(f[2] / u), gap = cw >= 3.4 ? 1 : .5, cor = f[0] === 0 || f[0] === 99 ? LIME : NEU; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) c.put(n++, x + q * cw, base - (r + 1) * s, cw - gap, s - gap, cor, 1); });
  const fio = k => FL.map((f, i) => { const [x, w] = X(f[0]); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${Math.max(sy(f[k]), P.y + top - 12).toFixed(1)}H${(x + w).toFixed(1)}`; }).join('');
  c.svg.push(`<path d="${fio(3)}" fill="none" stroke="#EDE9DF" stroke-width="1" opacity=".55"/><path d="${fio(4)}" fill="none" stroke="#EDE9DF" stroke-width="1" opacity=".55"/>`);
  c.svg.push(ln(P.x, sy(1), P.x + P.w, sy(1), 'pont', 'stroke="#9299A6"'));
  // régua de desgaste
  const nomes = mob ? ['Nova de F.', 'P. Usada', 'Testada', 'BD', 'Veterana de Guerra'] : ['Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desg.', 'Veterana de Guerra'];
  LIM.slice(0, 5).forEach((a, i) => {
    const xa = bx0[i], xb = xa + fr[i] * P.w;
    c.svg.push(`<rect x="${xa + 1}" y="${base + 5}" width="${xb - xa - 2}" height="5" fill="${i % 2 ? '#3A3F4A' : '#565C68'}"/>`);
    c.svg.push(tx((xa + xb) / 2, base + 25, nomes[i], 'middle', `style="fill:#EDE9DF${mob ? ';font-size:12px' : ''}"`));
    if (!(mob && i === 3)) c.svg.push(tx(xa + (i ? 0 : 1), base + 41, i ? dec(a, 2) : 'float 0', i ? 'middle' : 'start'));
  });
  c.svg.push(tx(P.x + P.w, base + 41, '1', 'end'));
  // anotações
  const f0 = FL[0], f6 = FL[6], f7 = FL[7], f99 = FL[99], x1 = bx0[0] + bw[0] + (mob ? 6 : 12);
  c.html.push(an(x1, P.y - 8, `<div class="num lima">${dec(f0[2], 1)}×</div>`));
  c.html.push(an(x1 + (mob ? 2 : 186), P.y + (mob ? 50 : 6), mob ? `<span class="lima">float abaixo de 0,01:<br>a mais limpa possível</span>` : `<span class="t lima">float abaixo de 0,01</span><br><span class="m">a skin mais limpa possível.<br>Metade delas fica entre ${dec(f0[3], 1)}× e ${dec(f0[4], 1)}×.</span>`));
  const queda = Math.round((f7[2] / f6[2] - 1) * 100);
  c.html.push(an(bx0[1] + (mob ? 5 : 12), sy(f6[2]) - (mob ? 46 : 62), `<span class="t">degrau em 0,07</span><br><b>${String(queda).replace('-', '−')}%</b> <span class="m">${mob ? 'de um centésimo<br>para o outro' : 'de 0,069 para 0,070:<br>deixa de ser Nova de Fábrica'}</span>`));
  c.html.push(an(P.x + P.w, sy(f99[2]) - 6, `<span class="t lima">${dec(f99[2], 1)}× no 0,99</span><br><span class="lima">${mob ? 'a mais destruída' : 'a mais destruída possível<br>também é disputada'}</span>`, 'r b'));
  if (!mob) c.html.push(an(bx0[4] + 10, sy(1) - 3, `<span class="m">1× = Testada em Campo</span>`, 'b'));
  if (!mob) c.html.push(an(bx0[2] + fr[2] * P.w / 2, sy(1.6), `<span class="m">da Testada em Campo em diante,<br>o float quase não muda o preço</span>`, 'c b'));
});

/* =====================================================================
   CAPÍTULO 4: o que explica o preço.
   ===================================================================== */
const HE = D.hed.itens.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), HREP = D.hed.rep, COEF = Object.fromEntries(D.hed.coef.map(r => [r[0], r]));
Object.keys(HREP).forEach(k => HREP[k].g = +k);
const ORD_R = [5, 4, 3, 2, 1, 0];
function hedGeo(c) {
  const { P, mob } = c, top = mob ? 64 : 92, eixo = mob ? 44 : 30, x0 = P.x + 2, x1 = P.x + P.w - 2, base = P.y + P.h - eixo, avail = base - P.y - top, lo = Math.log(4), hi = Math.log(800000), gapR = mob ? 8 : 12, minRow = mob ? 40 : 60;
  const sx = l => x0 + (l - lo) / (hi - lo) * (x1 - x0);
  const picos = (k, cell) => { const pg = [0, 0, 0, 0, 0, 0], cg = ORD_R.map(() => new Map()), all = new Map(); let m = 0; for (let i = 0; i < HE.length; i += k) { const b = Math.floor((sx(HE[i][1]) - x0) / cell), g = HE[i][0], w = (cg[g].get(b) || 0) + 1, v = (all.get(b) || 0) + 1; cg[g].set(b, w); if (w > pg[g]) pg[g] = w; all.set(b, v); if (v > m) m = v; } return { pg, m }; };
  // k e célula saem da escada (passo 12); o passo 11 usa o mesmo k com célula maior
  const { k, cell } = ajusta(avail, (k, cell) => (picos(k, cell).pg.reduce((s, p) => s + Math.max(p * cell, minRow), 0) + 5 * gapR) / cell);
  let cell1 = cell; for (const t of [10, 9, 8, 7, 6, 5, 4.5, 4, 3.5, 3]) if (t >= cell && picos(k, t).m * t <= avail) { cell1 = t; break; }
  return { P, mob, top, x0, x1, base, avail, sx, k, cell, cell1, gapR, minRow, pg: picos(k, cell).pg };
}
function hedEixo(c, g) {
  c.svg.push(ln(g.x0, g.base + 3, g.x1, g.base + 3, 'eixo'));
  [[5, '5 centavos'], [100, 'US$ 1'], [1000, '10'], [10000, '100'], [100000, '1 mil'], [500000, '5 mil']].forEach(([v, s]) => { if (g.mob && v === 500000) return; const x = g.sx(Math.log(v)); c.svg.push(ln(x, g.base + 3, x, g.base + 8, 'eixo')); c.svg.push(tx(x, g.base + 21, g.mob && v === 5 ? '5¢' : s, v === 5 ? 'start' : 'middle')); });
}
// 11. todos os preços
CENAS.push(c => {
  const { P, mob } = c, g = hedGeo(c), cnt = new Map(), cl = g.cell1, gp = cl >= 4.5 ? 1 : .7; let u = 0;
  for (let i = 0; i < HE.length; i += g.k, u++) { const b = Math.floor((g.sx(HE[i][1]) - g.x0) / cl), h = cnt.get(b) || 0; cnt.set(b, h + 1); c.put(u, g.x0 + b * cl, g.base - (h + 1) * cl, cl - gp, cl - gp, NEU, 1); }
  hedEixo(c, g);
  c.html.push(an(P.x, P.y - 8, `<div class="num">${int(HE.length)}</div>`));
  c.html.push(an(P.x + (mob ? 124 : 216), P.y + (mob ? 2 : 8), `itens, cada um no seu preço.<br><span class="m">${mob ? 'Metade custa menos de' : 'Metade deles custa menos de'} ${us(Math.exp(HE.map(h => h[1]).sort((a, b) => a - b)[HE.length >> 1]))}.</span>`));
  const xa = g.sx(Math.log(3052)), ba = Math.floor((xa - g.x0) / cl), ya = g.base - ((cnt.get(ba) || 0) + 1) * cl - 4;
  c.svg.push(`<rect x="${g.x0 + ba * cl - 1}" y="${ya - cl}" width="${cl + 1}" height="${cl + 1}" fill="#EB4B4B" stroke="#EDE9DF" stroke-width="1.5"/>` + ln(xa, ya - cl - 3, xa, ya - cl - 30, 'guia'));
  c.html.push(an(xa, ya - cl - 34, `<b class="c5">a Inheritance</b><br><span class="m">${us(3052)}</span>`, 'c b'));
  c.html.push(an(g.sx(Math.log(591253)), g.base - 16, `<span class="m">a mais cara:<br>${us(591253, 0)}</span>`, 'r b'));
  kNota(c, g, 'itens');
});
// 12. a escada de raridade
CENAS.push(c => {
  const { P, mob } = c, g = hedGeo(c), bases = {}, alt = {}; let y = P.y + g.top;
  ORD_R.forEach(r => { alt[r] = Math.max(g.pg[r] * g.cell, g.minRow); y += alt[r]; bases[r] = y; y += g.gapR; });
  const ext = (g.base - (y - g.gapR)) / 6; ORD_R.forEach((r, i) => bases[r] += ext * (i + 1));
  const cnt = ORD_R.map(() => new Map()), q = [[], [], [], [], [], []], gp = g.cell >= 4.5 ? 1 : .7; let u = 0;
  for (let i = 0; i < HE.length; i += g.k, u++) { const r = HE[i][0], b = Math.floor((g.sx(HE[i][1]) - g.x0) / g.cell), h = cnt[r].get(b) || 0; cnt[r].set(b, h + 1); q[r].push(HE[i][1]); c.put(u, g.x0 + b * g.cell, bases[r] - (h + 1) * g.cell, g.cell - gp, g.cell - gp, r, 1); }
  hedEixo(c, g);
  const local = (r, xa, xb) => { let m = 0; cnt[r].forEach((h, b) => { const x = g.x0 + b * g.cell; if (x + g.cell >= xa && x <= xb && h > m) m = h; }); return m * g.cell; };
  const nome = ['Nível Consumidor', 'Nível Industrial', 'Nível Militar', 'Restrito', 'Secreto', 'Oculto'], ing = ['Consumer Grade', 'Industrial Grade', '', 'Restricted', 'Classified', 'Covert'];
  const f = v => v >= 10 ? String(Math.round(v)) : dec(v, 1);
  ORD_R.forEach(r => {
    const v = q[r], p02 = g.sx(v[Math.floor(v.length * .02)]), p98 = g.sx(v[Math.floor(v.length * .98)]), by = bases[r], rep = HREP[r], co = COEF[ing[r]];
    c.svg.push(ln(g.x0, by + 1, g.x1, by + 1, 'eixo', 'stroke="#1E222A"'));
    const mult = r === 2 ? '1×' : f(co[1]) + '×', ic = r === 2 ? 'a referência' : r < 2 ? `${f(co[2])} a ${f(co[3])} · não sai de caixa` : `entre ${f(co[2])} e ${f(co[3])}`;
    const cw = mob ? 46 : 80, ch = cw * .62, tw = mob ? 104 : 168, larg = cw + 8 + tw, esq = p02 - P.x >= P.x + P.w - p98;
    const corpo = mob ? `<span class="t c${r}">${nome[r].replace('Nível ', '')}</span> <span class="num g4 c${r}">${mult}</span>` : `<span class="t c${r}">${nome[r]}</span><br><span class="num g3 c${r}">${mult}</span><br><span class="m">${ic}</span>`;
    if (esq) { const xr = Math.max(p02 - 12, P.x + larg), sobe = local(r, xr - larg, xr), yb = by - sobe - 4; c.html.push(skin(rep, xr - cw, yb - ch, cw, ch)); c.html.push(an(xr - cw - 8, yb + 2, corpo, 'r b')); }
    else { const xl = Math.min(p98 + 12, P.x + P.w - larg), sobe = local(r, xl, xl + larg), yb = by - sobe - 4; c.html.push(skin(rep, xl, yb - ch, cw, ch)); c.html.push(an(xl + cw + 8, yb + 2, corpo, 'b')); }
  });
  // faixa do R²
  const r2 = D.hed.r2.map(r => r[1]), partes = [[r2[0], 'raridade', '#EDE9DF'], [r2[1] - r2[0], 'desgaste', '#9299A6'], [r2[2] - r2[1], '', '#6B7280'], [r2[3] - r2[2], 'arma', '#565C68'], [1 - r2[3], 'sem explicação', '#252932']];
  const bw = mob ? P.w - 76 : P.w * .56, bx0 = P.x + P.w - bw, byy = P.y + (mob ? 22 : 26), bh = mob ? 8 : 10; let acc = 0;
  partes.forEach(([fr, s, cor], i) => {
    const xa = bx0 + acc * bw, w = fr * bw; c.svg.push(`<rect x="${xa + (i ? 1 : 0)}" y="${byy}" width="${Math.max(1, w - 1)}" height="${bh}" fill="${cor}"/>`); acc += fr; if (!s) return;
    const txt = `${s} ${i === 0 || i === 4 ? '' : '+'}${Math.round(fr * 100)}${i === 0 || i === 4 ? '%' : ''}`;
    if (mob && i === 1) { c.svg.push(tx(xa, byy - 6, 'desgaste +9 · arma +3', 'start')); return; }
    if (i === 3) { if (!mob) { c.svg.push(ln(xa + w / 2, byy - 2, xa + w / 2, byy - 8, 'guia')); c.svg.push(tx(xa + w / 2, byy - 12, txt, 'middle')); } }
    else c.svg.push(tx(i === 4 ? xa + w : xa, byy + bh + 15, txt, i === 4 ? 'end' : 'start', i === 0 ? 'style="fill:#EDE9DF;font-weight:600"' : ''));
  });
  c.html.push(an(mob ? P.x : bx0 - 16, P.y - 8, `<div class="num ${mob ? 'g2' : ''}">${Math.round(r2[0] * 100)}%</div>`, mob ? '' : 'r'));
  if (!mob) c.html.push(an(bx0, P.y - 6, `<span class="t">o que explica o preço</span>`));
  kNota(c, g, 'itens');
});

/* =====================================================================
   CAPÍTULO 5: treze anos.
   ===================================================================== */
const ES = D.estreias.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), IDX = D.indice, M0 = 18; // 2015-02
const mesDe = s => { const [a, m, d] = s.split('-').map(Number); return (a - 2013) * 12 + (m - 8) + ((d || 1) - 1) / 30; };
function idxGeo(c) {
  const { P, mob } = c, top = mob ? 54 : 70, eixo = 22, dir = mob ? 46 : 104, x0 = P.x + (mob ? 2 : 30), x1 = P.x + P.w - dir, base = P.y + P.h - eixo, avail = base - P.y - top, rugH = avail * (mob ? .2 : .2);
  const sx = m => x0 + m / 155 * (x1 - x0), mp = (x1 - x0) / 155, porMes = new Map(); ES.forEach(e => porMes.set(e[0], (porMes.get(e[0]) || 0) + 1)); const mx = Math.max(...porMes.values());
  let k = 1, sq = 3, cols = 1; busca: for (k of [1, 2, 3, 4, 6, 8]) for (sq of [3, 2.5, 2]) { cols = Math.max(1, Math.floor(mp / sq)); if (Math.ceil(mx / k / cols) * sq <= rugH) break busca; }
  const yt = P.y + top, yb = base - rugH - (mob ? 16 : 26), lo = Math.log(56), hi = Math.log(400), sy = v => yb - (Math.log(v) - lo) / (hi - lo) * (yb - yt);
  return { P, mob, x0, x1, base, sx, sy, mp, k, sq, cols, yt, yb, rugH };
}
function rug(c, g, alfa) {
  const cnt = new Map(); let u = 0, vis = new Map();
  ES.forEach(e => { const n = cnt.get(e[0]) || 0; cnt.set(e[0], n + 1); if (n % g.k) return; const s = vis.get(e[0]) || 0; vis.set(e[0], s + 1); c.put(u++, g.sx(e[0]) + (s % g.cols) * g.sq, g.base - (((s / g.cols) | 0) + 1) * g.sq, Math.max(1, g.sq - .5), Math.max(1, g.sq - .5), e[1], alfa); });
}
// 13. o índice
CENAS.push(c => {
  const { P, mob } = c, g = idxGeo(c); rug(c, g, .85);
  const caminho = (arr, f, m0 = M0) => arr.map((v, i) => `${i ? 'L' : 'M'}${g.sx(m0 + i + .5).toFixed(1)} ${g.sy(f(v)).toFixed(1)}`).join('');
  c.svg.push(`<g fill="none" stroke="#EDE9DF" stroke-width=".7" opacity=".13">${IDX.boot.map(b => `<path d="${caminho(b, v => v)}"/>`).join('')}</g>`);
  [100, 200, 300].forEach(v => { c.svg.push(ln(g.x0, g.sy(v), g.x1, g.sy(v), 'pont')); c.svg.push(mob ? tx(g.x0, g.sy(v) - 4, String(v), 'start') : tx(g.x0 - 6, g.sy(v) + 4, String(v), 'end')); });
  for (let a = 2014; a <= 2026; a += mob ? 3 : 1) { const x = g.sx((a - 2013) * 12 - 7); c.svg.push(ln(x, g.base + 2, x, g.base + 6, 'eixo')); c.svg.push(tx(x, g.base + 18, String(a), 'middle')); }
  c.svg.push(ln(g.x0, g.base + 2, g.x1, g.base + 2, 'eixo'));
  const rar = (nome, cor) => { const s = IDX.rar[nome], m0 = mesDe(s[0][0]); c.svg.push(`<path d="${caminho(s, v => v[1], m0)}" fill="none" stroke="${cor}" stroke-width="1.2" opacity=".75"/>`); return s[s.length - 1][1]; };
  const fc = rar('Covert', '#EB4B4B'), fm = rar('Mil-Spec Grade', '#7C92FF');
  c.svg.push(`<path d="${caminho(IDX.todas, v => v[1])}" fill="none" stroke="#0D0F13" stroke-width="6"/><path d="${caminho(IDX.todas, v => v[1])}" fill="none" stroke="#EDE9DF" stroke-width="2.6" stroke-linejoin="round"/>`);
  const fim = IDX.todas[IDX.todas.length - 1][1], xf = g.x1 + 6;
  c.html.push(an(xf, g.sy(fm), `<b class="c2">${Math.round(fm)}</b>${mob ? '' : ' <span class="c2">Nível Militar</span>'}`, 'mid'));
  c.html.push(an(xf, g.sy(fim), `<b>${Math.round(fim)}</b>${mob ? '' : ' todas as skins'}`, 'mid'));
  c.html.push(an(xf, g.sy(fc), `<b class="c5">${Math.round(fc)}</b>${mob ? '' : ' <span class="c5">Oculto</span>'}`, 'mid'));
  c.html.push(an(P.x + (mob ? 0 : 30), P.y - 8, `<div class="num">${dec(fim / 100, 1)}×</div>`));
  c.html.push(an(P.x + (mob ? 104 : 200), P.y + (mob ? 2 : 8), `<span class="t">fev/2015 = 100</span><br><span class="m">${mob ? 'maio de 2026: ' + Math.round(fim) : 'em maio de 2026 o índice marca ' + Math.round(fim) + ',<br>com intervalo de 95% entre ' + Math.round(IDX.todas[IDX.todas.length - 1][2]) + ' e ' + Math.round(IDX.todas[IDX.todas.length - 1][3])}</span>`));
  // eventos escritos na linha
  const val = m => { const i = clamp(Math.round(m - M0 - .5), 0, IDX.todas.length - 1); return IDX.todas[i][1]; };
  const rot = { '2016-06-23': ['Liquidação de verão 2016', '−21% em uma semana, a pior da série', 1], '2023-03-22': ['Anúncio do CS2', '+7% na semana', -1], '2021-09-22': ['Operação Riptide', '−16% na semana', 1], '2025-10-23': ['Cinco Ocultas viram faca', 'veja o próximo passo', -1] };
  D.eventos.forEach(e => {
    const m = mesDe(e.dia), x = g.sx(m), y = g.sy(val(m)), r = rot[e.dia];
    if (!r || (mob && e.dia === '2021-09-22')) { c.svg.push(`<circle cx="${x}" cy="${y}" r="2.5" fill="#0D0F13" stroke="#9299A6"/>`); return; }
    const sob = r[2] < 0, y2 = sob ? y - (mob ? 34 : 64) : y + (mob ? 34 : 70);
    c.svg.push(ln(x, y + (sob ? -5 : 5), x, y2, 'guia') + `<circle cx="${x}" cy="${y}" r="4" fill="#0D0F13" stroke="#EDE9DF" stroke-width="2"/>`);
    const dirx = m > 120;
    c.html.push(an(x + (dirx ? 4 : -4), y2 + (sob ? -2 : 2), `<span class="t">${r[0]}</span>${mob && e.dia !== '2016-06-23' ? '' : `<br><span class="m">${mob ? r[1].replace(', a pior da série', '') : r[1]}</span>`}`, 'cx ' + (dirx ? 'r' : '') + (sob ? ' b' : '')));
  });
  c.html.push(an(g.x0, g.base - g.rugH - 4, `<span class="m">${mob ? 'cada quadrado: ' + (g.k > 1 ? g.k + ' skins' : '1 skin') + ', no mês de estreia' : 'embaixo: cada quadrado é ' + (g.k > 1 ? g.k + ' skins' : 'uma skin') + ', no mês em que estreou, na cor da raridade'}</span>`, 'b'));
});
// 14. outubro de 2025
CENAS.push(c => {
  const { P, mob } = c, g = idxGeo(c); rug(c, g, 0);
  const F = D.faca, top = mob ? 30 : 40, x0 = P.x + (mob ? 34 : 56), x1 = P.x + P.w - (mob ? 86 : 190), yt = P.y + top, yb = P.y + P.h - 34, sx = d => x0 + (d + 14) / 56 * (x1 - x0), sy = v => yb - (v + .25) / 2.1 * (yb - yt);
  [-.2, 0, .5, 1, 1.5].forEach(v => { c.svg.push(ln(x0, sy(v), x1, sy(v), v === 0 ? 'eixo' : 'pont', v === 0 ? 'stroke="#565C68"' : '')); c.svg.push(tx(x0 - 6, sy(v) + 4, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 100)) + '%', 'end')); });
  [-14, -7, 0, 7, 14, 21, 28, 42].forEach(d => { if (mob && d % 14) return; c.svg.push(tx(sx(d), yb + 18, d === 0 ? '23/10/2025' : d === 42 ? (mob ? '+42 dias' : '6 semanas depois') : (d > 0 ? '+' : '−') + Math.abs(d) + (mob ? '' : ' dias'), d === 42 ? 'end' : 'middle', d === 0 ? 'style="fill:#EDE9DF;font-weight:600"' : '')); });
  c.svg.push(ln(sx(0), yt - 6, sx(0), yb, 'guia', 'stroke="#EDE9DF" stroke-dasharray="3 3"'));
  const faixa = (s, cor) => `<path d="${s.map((r, i) => `${i ? 'L' : 'M'}${sx(r[0]).toFixed(1)} ${sy(r[3]).toFixed(1)}`).join('')}${s.slice().reverse().map(r => `L${sx(r[0]).toFixed(1)} ${sy(r[2]).toFixed(1)}`).join('')}Z" fill="${cor}" opacity=".2"/>`;
  const linha = (s, cor, w) => `<path d="${s.map((r, i) => `${i ? 'L' : 'M'}${sx(r[0]).toFixed(1)} ${sy(r[1]).toFixed(1)}`).join('')}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linejoin="round"/>`;
  c.svg.push(faixa(F.ocultas, '#EB4B4B') + faixa(F.militar, '#4B69FF') + linha(F.todas, '#9299A6', 1.5) + linha(F.militar, '#7C92FF', 2.6) + linha(F.ocultas, '#EB4B4B', 2.6));
  const em = (s, d) => s.find(r => r[0] === d)[1], o7 = em(F.ocultas, 7), m7 = em(F.militar, 7), o42 = em(F.ocultas, 42), m42 = em(F.militar, 42), t42 = em(F.todas, 42);
  const pct = v => (v > 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + '%';
  c.html.push(an(sx(0) + 8, yt - 10, `<span class="t">nova regra</span><br><span class="m">cinco Ocultas viram${mob ? '<br>' : ' '}uma faca</span>`));
  [[7, o7, 'c5', -1], [7, m7, 'c2', 1]].forEach(([d, v, cl, s]) => { c.svg.push(`<circle cx="${sx(d)}" cy="${sy(v)}" r="4" fill="#0D0F13" stroke="${cl === 'c5' ? '#EB4B4B' : '#7C92FF'}" stroke-width="2"/>`); c.html.push(an(sx(d) + (s < 0 ? -8 : 6), sy(v) + (s < 0 ? -6 : 8), `<span class="num g4 ${cl}">${pct(v)}</span> <span class="m">em 7 dias</span>`, s < 0 ? 'r b' : '')); });
  const xr = x1 + 8, cw = mob ? 0 : 84, ch = cw * .62;
  c.html.push(an(xr, sy(o42) - (mob ? 0 : 6), `<div class="num ${mob ? 'g3' : 'g2'} c5">${pct(o42)}</div><span class="t c5">Ocultas</span>`, 'mid'));
  c.html.push(an(xr, sy(m42) + (mob ? 16 : 20), `<span class="num g4 c2">${pct(m42)}</span><br><span class="t c2">${mob ? 'N. Militar' : 'Nível Militar'}</span>`, 'mid'));
  c.html.push(an(xr, sy(t42) - (mob ? 4 : 10), `<span class="m"><b>${pct(t42)}</b>${mob ? '' : ' todas'}</span>`, 'mid'));
  if (!mob) { c.html.push(skin(HREP[5], xr, sy(o42) - ch - 52, cw, ch)); c.html.push(skin(HREP[2], xr, sy(m42) + 62, cw, ch)); c.html.push(an(sx(30), sy(1.55), `<span class="m">faixa: intervalo de 95% da mediana.<br>Entre as Ocultas ele é largo: nem todas<br>subiram do mesmo jeito.</span>`, 'c')); }
  else c.html.push(skin(HREP[5], sx(20), sy(1.62), 70, 44)), c.html.push(an(sx(20) + 78, sy(1.62) + 4, `<span class="m">faixa: intervalo<br>de 95%</span>`));
});

/* =====================================================================
   CAPÍTULO 6: concentração. Quadrado i = item i, em ordem de dinheiro movimentado.
   ===================================================================== */
const CT = D.conc.t, CG = D.conc.g, N1 = D.conc.n1, N10 = Math.floor(N * .1);
function squarify(vals, x, y, w, h) {
  const out = [], total = vals.reduce((a, b) => a + b, 0), esc = w * h / total; let i = 0; const n = vals.length;
  while (i < n) {
    const curto_ = Math.min(w, h); let s = 0, pior = Infinity, j = i; const mx = vals[i] * esc;
    while (j < n) { const a = vals[j] * esc, s2 = s + a, p = Math.max(curto_ * curto_ * mx / (s2 * s2), s2 * s2 / (curto_ * curto_ * a)); if (p > pior) break; pior = p; s = s2; j++; }
    const esp = s / curto_; let off = 0;
    for (let k = i; k < j; k++) { const len = vals[k] * esc / esp; if (w >= h) out.push([x, y + off, esp, len]); else out.push([x + off, y, len, esp]); off += len; }
    if (w >= h) { x += esp; w -= esp; } else { y += esp; h -= esp; }
    i = j;
  }
  return out;
}
const concTop = mob => mob ? 58 : 76;
// 15. todos iguais
CENAS.push(c => {
  const { P, mob } = c, top = concTop(mob), h = P.h - top, pit = Math.floor(Math.sqrt(P.w * h / N) * 20) / 20, cols = Math.floor(P.w / pit), sq = pit - (pit > 5 ? 1.5 : pit > 3.5 ? 1 : .7), x0 = P.x + (P.w - cols * pit) / 2, y0 = P.y + top;
  for (let i = 0; i < N; i++) c.put(i, x0 + (i % cols) * pit, y0 + ((i / cols) | 0) * pit, sq, sq, i < N1 ? +CG[i] : MID, 1);
  const lin = Math.ceil(N1 / cols), xe = x0 + ((N1 - 1) % cols + 1) * pit;
  c.html.push(an(P.x, P.y - 8, `<div class="num">1%</div>`));
  c.html.push(an(P.x + (mob ? 78 : 130), P.y + (mob ? 2 : 8), `<span class="t">${N1} itens acesos</span><br><span class="m">${mob ? 'os que mais giram dinheiro' : 'os que mais movimentaram dinheiro em 90 dias,<br>no começo da fila: ' + (lin === 1 ? 'nem uma fileira inteira' : 'a primeira fileira')}</span>`));
  c.svg.push(`<path class="guia" d="M${x0 - 1} ${y0 - 5}H${(lin > 1 ? x0 + cols * pit : xe).toFixed(1)}" stroke="#EDE9DF" stroke-width="1.5"/>`);
  c.html.push(an(P.x + P.w / 2, y0 + (P.h - top) * .5, `<span class="t">os outros 99%</span><br><span class="m">${int(N - N1)} itens, em ordem de dinheiro movimentado</span>`, 'c mid cx'));
});
// 16. área = dinheiro
CENAS.push(c => {
  const { P, mob } = c, top = concTop(mob), y0 = P.y + top, h = P.h - top, tot = CT.reduce((a, b) => a + Math.max(b, .5), 0), vals = CT.map(v => Math.max(v, .5));
  const f1 = vals.slice(0, N1).reduce((a, b) => a + b, 0) / tot, f2 = vals.slice(N1, N10).reduce((a, b) => a + b, 0) / tot, f3 = 1 - f1 - f2;
  const zonas = mob ? [[P.x, y0, P.w, h * f1], [P.x, y0 + h * f1, P.w, h * f2], [P.x, y0 + h * (f1 + f2), P.w, h * f3]] : [[P.x, y0, P.w * f1, h], [P.x + P.w * f1, y0, P.w * f2, h], [P.x + P.w * (f1 + f2), y0, P.w * f3, h]];
  const cortes = [[0, N1], [N1, N10], [N10, N]], rs = [];
  cortes.forEach(([a, b], z) => { const Z = zonas[z], m = z ? 3 : 0; squarify(vals.slice(a, b), Z[0] + (mob ? 0 : m), Z[1] + (mob ? m : 0), Z[2] - (mob ? 0 : m), Z[3] - (mob ? m : 0)).forEach(r => rs.push(r)); });
  for (let i = 0; i < N; i++) { const r = rs[i], g = r[2] > 4 && r[3] > 4 ? 1 : r[2] > 2 && r[3] > 2 ? .5 : 0; c.put(i, r[0], r[1], Math.max(.6, r[2] - g), Math.max(.6, r[3] - g), i < N1 ? +CG[i] : i < N10 ? NEU : MID, 1); }
  c.hit = (x, y) => { for (let i = 0; i < D.conc.top.length; i++) { const r = rs[i]; if (x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) { const t = D.conc.top[i]; return skin(Object.assign({ g: +CG[i] }, t), 0, 0, 96, 64) + `<div><b>${t.p ? t.a + ' | ' + t.p : t.a}</b><br><span class="m">${t.st ? 'StatTrak · ' : ''}${DES[t.d] || ''}</span><br>${i + 1}º em dinheiro movimentado<br><b>US$ ${int(CT[i])}</b> em 90 dias<br><span class="m">${int(t.q)} vendas a ${us(t.v)}</span></div>`; } } return null; };
  // imagens e nomes dentro dos maiores ladrilhos
  D.conc.top.forEach((t, i) => {
    const r = rs[i], w = r[2] - 1, hh = r[3] - 1; if (w < (mob ? 28 : 30) || hh < (mob ? 20 : 26)) return;
    const comTexto = w >= 76 && hh >= 70, ih = comTexto ? hh - 34 : hh - 6;
    c.html.push(skin(Object.assign({ g: +CG[i] }, t), r[0] + 3, r[1] + 3, w - 6, ih, 'nu'));
    if (comTexto) c.html.push(an(r[0] + 5, r[1] + hh - 31, `<div style="color:#0D0F13;text-shadow:none;font-size:12px;line-height:1.2;font-weight:600;white-space:nowrap;overflow:hidden;width:${Math.round(w - 9)}px">${t.p ? t.a.replace(' Knife', '').replace(' Gloves', '') + ' | ' + t.p : t.a}<br><span style="font-weight:400">${us(CT[i] * 100, 0).replace(/\.\d{3}$/, ' mil')}</span></div>`));
  });
  const pc = f => Math.round(f * 100) + '%';
  c.html.push(an(P.x, P.y - 8, `<div class="num">${pc(f1)}</div>`));
  if (mob) {
    c.html.push(an(P.x + 96, P.y + 2, `<span class="t">do dinheiro em 1% dos itens</span><br><span class="m">área = dinheiro movimentado</span>`));
    c.html.push(an(P.x + P.w - 4, zonas[1][1] + zonas[1][3] / 2, `<span class="t">${pc(f2)}</span> <span class="m">nos 9% seguintes</span>`, 'r mid cx'));
    c.html.push(an(P.x + P.w - 4, zonas[2][1] + zonas[2][3] / 2, `<span class="t">${pc(f3)}</span> <span class="m">nos outros 90%</span>`, 'r mid cx'));
  } else {
    c.html.push(an(P.x + 200, P.y + 8, `<span class="t">do dinheiro em 1% dos itens</span><br><span class="m">${N1} itens movimentaram US$ ${dec(tot * f1 / 1e6, 1)} milhões<br>de US$ ${dec(tot / 1e6, 1)} milhões em 90 dias</span>`));
    c.html.push(an(zonas[1][0] + zonas[1][2] / 2, y0 - 8, `<span class="t">${pc(f2)}</span> <span class="m">nos 9% seguintes · ${int(N10 - N1)} itens</span>`, 'c b'));
    c.html.push(an(zonas[2][0] + zonas[2][2], y0 - 8, `<span class="t">${pc(f3)}</span> <span class="m">nos outros 90%</span>`, 'r b'));
  }
});

/* =====================================================================
   navegação: rolagem, teclado, botões e barra de capítulos
   ===================================================================== */
const passos = [...document.querySelectorAll('.passo')], NP = passos.length, ensaio = $('#ensaio'), prog = $('#prog');
const CAPS = ['Caixas', 'Lançamento', 'Desgaste', 'Preço', 'Treze anos', 'Concentração'];
let stepH = 600;
CAPS.forEach((n, i) => {
  const idx = passos.map((p, j) => +p.dataset.cap === i + 1 ? j : -1).filter(j => j >= 0), b = document.createElement('button');
  b.type = 'button'; b.style.setProperty('--n', idx.length); b.dataset.i = idx[0]; b.setAttribute('aria-label', `Capítulo ${i + 1}: ${n}`);
  b.innerHTML = `<span class="tr">${idx.map(j => `<i data-j="${j}"></i>`).join('')}</span>${i + 1} ${n}`;
  b.onclick = () => vai(idx[0]); prog.appendChild(b);
});
function marcaProg() {
  prog.querySelectorAll('i').forEach(i => { const j = +i.dataset.j; i.className = j < passo ? 'f' : j === passo ? 'a' : ''; });
  prog.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-current', +passos[passo].dataset.cap === i + 1));
  $('#cont').textContent = `${passo + 1}/${NP}`; $('#ant').disabled = passo === 0; $('#prox').disabled = false;
}
function alturas() { stepH = Math.round(window.innerHeight * .8); ensaio.style.height = (NP - 1) * stepH + palco.clientHeight + 'px'; }
const passoDaRolagem = () => clamp(Math.round((window.scrollY - ensaio.offsetTop) / stepH), 0, NP - 1);
function vai(k) {
  if (k >= NP) { window.scrollTo({ top: ensaio.offsetTop + ensaio.offsetHeight - 40, behavior: RM.matches ? 'auto' : 'smooth' }); return; }
  window.scrollTo({ top: ensaio.offsetTop + clamp(k, 0, NP - 1) * stepH, behavior: RM.matches ? 'auto' : 'smooth' });
}
let rolando = false;
addEventListener('scroll', () => { dica.classList.remove('v'); if (rolando) return; rolando = true; requestAnimationFrame(() => { rolando = false; const k = passoDaRolagem(); if (k !== passo) ir(k); }); }, { passive: true });
$('#ant').onclick = () => vai(passo - 1); $('#prox').onclick = () => vai(passo + 1);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (window.scrollY > ensaio.offsetTop + ensaio.offsetHeight - palco.clientHeight + 10) return;
  if (e.key === 'ArrowRight' || e.key === 'j') { e.preventDefault(); vai(passo + 1); }
  else if (e.key === 'ArrowLeft' || e.key === 'k') { e.preventDefault(); vai(passo - 1); }
});
const mostraDica = e => {
  if (!acha) return; const r = palco.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = acha(x, y);
  if (!h) { dica.classList.remove('v'); return; }
  if (dica.dataset.h !== h) { dica.innerHTML = h; dica.dataset.h = h; }
  const w = 236, hh = dica.offsetHeight || 150; dica.style.left = clamp(x + 16, 8, W - w - 8) + 'px'; dica.style.top = clamp(y + 16 + hh > H - 8 ? y - hh - 12 : y + 16, 8, H - hh - 8) + 'px'; dica.classList.add('v');
};
palco.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mostraDica(e); });
palco.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('button,a')) mostraDica(e); });
palco.addEventListener('pointerleave', () => dica.classList.remove('v'));
let lw = 0, lh = 0, rt = 0;
function refaz() { const w = window.innerWidth, h = palco.clientHeight; if (w === lw && Math.abs(h - lh) < 90) return; lw = w; lh = h; medidas(passo); alturas(); const k = passo < 0 ? passoDaRolagem() : passo; passo = passo < 0 ? -1 : passo; ir(k, passo >= 0 && k === passo ? true : false); }
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refaz, 120); });
const inicia = () => { lw = window.innerWidth; lh = palco.clientHeight; medidas(-1); alturas(); ir(passoDaRolagem()); };
if (document.fonts && document.fonts.ready) document.fonts.ready.then(inicia); else inicia();
window.__skin = { ir: k => vai(k), passos: NP, get passo() { return passo; } };
})();
