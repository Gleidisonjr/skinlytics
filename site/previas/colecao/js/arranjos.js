// Arranjos: cada um devolve para onde cada skin vai (x, y, largura, giro, opacidade)
// e as marcas de leitura (eixos, rótulos). Tudo determinístico, sem simulação.
import { D } from './dados.js';
import { COR_ESC, GRUPO, MEDIDA, acha, din, dinCru, inteiro, mediana, pct, vezes, mesCurto, num } from './medidas.js';

const GA = Math.PI * (3 - Math.sqrt(5));
const PE = 0.5;            // altura útil da marca ÷ largura (arma deitada)
const TINTA = '#14171C', FRACA = '#5A6470', FIO = '#AEB6BE';
const rnd = i => { let t = (i + 1) * 0x9E3779B1; t = Math.imul(t ^ (t >>> 15), 0x85EBCA6B); t ^= t >>> 13; return ((t >>> 0) % 10000) / 10000; };

function novo(N) {
  return { x: new Float32Array(N), y: new Float32Array(N), s: new Float32Array(N), rot: new Float32Array(N), alfa: new Float32Array(N).fill(1), marcas: [], bbox: null, resumo: {} };
}
/** espiral de girassol: os maiores no miolo. devolve o raio. quad > 0 puxa o disco para um retângulo de cantos redondos */
function espiral(o, ids, cx, cy, dens, ex, quad = 0) {
  let cum = 0, tot = 0; for (const i of ids) tot += o.s[i] * o.s[i] * PE;
  const Rt = Math.sqrt(tot / (Math.PI * dens)) || 1;
  for (let k = 0; k < ids.length; k++) {
    const i = ids[k], a = o.s[i] * o.s[i] * PE;
    let R = Math.sqrt((cum + a * 0.5) / (Math.PI * dens)); cum += a;
    const th = k * GA + 0.6; let u = Math.cos(th), v = Math.sin(th);
    if (quad) { const m = Math.max(Math.abs(u), Math.abs(v)), f = 1 + (1 / m - 1) * quad * Math.pow(R / Rt, 1.5); R *= f * (1 + (rnd(i * 7) - 0.5) * 0.05 * (R / Rt)); }
    o.x[i] = cx + R * u * ex; o.y[i] = cy + (R * v) / ex;
  }
  return Rt * (1 + quad * 0.41 * 0.5);
}
/** quem ficou de fora da pergunta vira poeira clara num canto; não some. */
function gaveta(o, fora, x, y, rot) {
  fora.forEach((i, k) => { o.s[i] = fora.length > 600 ? 3.6 : 5; o.alfa[i] = 0.3; o.rot[i] = 0; });
  const r = espiral(o, fora, x, y, 0.5, 1.6);
  if (fora.length && rot) o.marcas.push({ t: 't', x, y: y + r / 1.6 + 6, txt: rot, al: 'center', bl: 'top', tam: 12.5, cor: FRACA, min: 0.5 });
  return r;
}
/** abaixo do arranjo: quem não tem o dado (xa) e quem ficou fora da pergunta (xb). cresce a caixa para caberem. */
function anexos(o, c, sem, y, xa, xb) {
  const poe = (ids, x, s, alfa, txt) => {
    if (!ids.length) return;
    ids.forEach(i => { o.s[i] = s; o.alfa[i] = alfa; });
    const r = espiral(o, ids, x, 0, 0.5, 1.6), ry = r / 1.6 + 2; ids.forEach(i => { o.y[i] += y + ry; });
    o.marcas.push({ t: 't', x, y: y + ry * 2 + 4, txt, al: 'center', bl: 'top', tam: 12.5, cor: FRACA });
    o.bbox = une(o.bbox, [Math.min(o.bbox[0], x - r * 1.6), y, Math.max(o.bbox[2], x + r * 1.6), y + ry * 2 + 26]);
  };
  poe(sem || [], xa, sem && sem.length > 400 ? 4.5 : 8, 0.45, `${inteiro((sem || []).length)} sem esse dado`);
  poe(c.fora, xb, c.fora.length > 600 ? 3.6 : 5, 0.3, `${inteiro(c.fora.length)} fora da pergunta`);
}
function caixa(o, ids, pad = 0) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const i of ids) { const h = o.s[i] * 0.5; x0 = Math.min(x0, o.x[i] - h); x1 = Math.max(x1, o.x[i] + h); y0 = Math.min(y0, o.y[i] - h * 0.75); y1 = Math.max(y1, o.y[i] + h * 0.75); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}
const une = (a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);

// tamanho pela área: área ∝ dinheiro em 12 meses (com piso para a marca não sumir)
function tamanhos(o, ids, areaTotal, modo) {
  if (modo === 'igual') { const s = Math.sqrt(areaTotal / (ids.length * PE)); ids.forEach(i => { o.s[i] = s; }); return; }
  let soma = 0; const piso = 12000;
  ids.forEach(i => { soma += Math.max(D.S[i].din, piso); });
  ids.forEach(i => { o.s[i] = Math.sqrt((Math.max(D.S[i].din, piso) / soma) * areaTotal / PE); });
}

// ============ BANCADA
export function bancada(c) {
  const o = novo(D.N), ids = c.dentro.slice().sort((a, b) => D.S[b].din - D.S[a].din);
  const ret = c.retrato, ex = ret ? 0.86 : 1.42;
  tamanhos(o, ids, ret ? 430000 : 760000, 'din');
  ids.forEach(i => { o.rot[i] = (rnd(i) - 0.5) * 0.7; });
  espiral(o, ids, 0, 0, 0.86, ex, 0.3);
  o.bbox = caixa(o, ids.slice(0, Math.max(1, ids.length)), 2); const R = o.bbox[2];
  anexos(o, c, null, o.bbox[3] + 24, 0, o.bbox[2] * 0.6);
  const soma = ids.reduce((t, i) => t + D.S[i].din, 0);
  o.resumo = { n: ids.length, soma };
  return o;
}

// ============ MONTES
export function montes(c) {
  const o = novo(D.N), G = acha(GRUPO, c.e.g), modo = c.e.t === 'din' ? 'din' : 'igual';
  const mapa = new Map(); const sem = [];
  for (const i of c.dentro) { const k = G.de(D.S[i]); if (k == null) { sem.push(i); continue; } if (!mapa.has(k)) mapa.set(k, []); mapa.get(k).push(i); }
  let grupos = [...mapa.entries()].map(([k, ids]) => ({ k, ids, soma: ids.reduce((t, i) => t + D.S[i].din, 0) }));
  const peso = g => (modo === 'din' ? g.soma : g.ids.length);
  if (G.porValor) grupos.sort((a, b) => peso(b) - peso(a)); else grupos.sort((a, b) => (a.k > b.k ? 1 : -1));
  const dentro = grupos.flatMap(g => g.ids);
  tamanhos(o, dentro, c.retrato ? 380000 : 700000, modo);
  for (const g of grupos) {
    g.ids.sort((a, b) => (modo === 'din' ? D.S[b].din - D.S[a].din : D.S[a].r - D.S[b].r || D.S[b].din - D.S[a].din));
    g.ids.forEach(i => { o.rot[i] = (rnd(i) - 0.5) * 0.3; });
    g.R = Math.max(espiral(o, g.ids, 0, 0, 0.9, 1.12) * 1.12, 16);
  }
  // fluxo em linhas; procura a largura que mais se aproxima do palco
  const vao = c.retrato ? 26 : 38, rotH = 62, lmin = grupos.length > 12 ? 0 : 96;
  const monta = Wmax => {
    const linhas = [[]]; let w = 0;
    for (const g of grupos) { const l = Math.max(g.R * 2, lmin) + vao; if (w + l > Wmax && linhas[linhas.length - 1].length) { linhas.push([]); w = 0; } linhas[linhas.length - 1].push(g); w += l; }
    let y = 0, Wt = 0;
    for (const L of linhas) {
      const h = Math.max(...L.map(g => g.R * 2 / 1.25)); const larg = L.reduce((t, g) => t + Math.max(g.R * 2, lmin) + vao, -vao); Wt = Math.max(Wt, larg);
      let x = -larg / 2;
      for (const g of L) { const l = Math.max(g.R * 2, lmin); g.cx = x + l / 2; g.cy = y + h - g.R / 1.25; g.base = y + h; x += l + vao; }
      y += h + rotH;
    }
    return { W: Wt, H: y };
  };
  let melhor = null;
  const maxR = Math.max(...grupos.map(g => g.R * 2));
  for (let k = 0; k < 40; k++) {
    const Wmax = maxR + k * 90; const r = monta(Wmax); const erro = Math.abs(Math.log((r.W / r.H) / c.aspecto));
    if (!melhor || erro < melhor.erro) melhor = { Wmax, erro };
  }
  const tam = monta(melhor.Wmax);
  const nomes = G.nomes ? G.nomes() : null;
  const total = grupos.reduce((t, g) => t + peso(g), 0);
  const maiorR = Math.max(...grupos.map(g => g.R));
  for (const g of grupos) {
    for (const i of g.ids) { o.x[i] += g.cx; o.y[i] += g.cy; }
    const nome = nomes ? nomes[g.k] : String(g.k);
    const fr = peso(g) / total;
    const peq = g.R < maiorR * 0.33;
    o.marcas.push({ t: 't', x: g.cx, y: g.base + 8, txt: nome, al: 'center', bl: 'top', tam: peq ? 12.5 : 16, peso: 700, cor: G.cor ? COR_ESC[g.k] : TINTA, disp: true, evita: true });
    o.marcas.push({ t: 't', x: g.cx, y: g.base + 8, dy: peq ? 16 : 21, txt: modo === 'din' ? (g.soma ? `${din(g.soma)} · ${pct(fr)}` : 'sem venda') : `${inteiro(g.ids.length)} · ${pct(fr)}`, al: 'center', bl: 'top', tam: 12.5, cor: FRACA, dep: true });
    g.nome = nome; g.fr = fr;
  }
  o.bbox = [-tam.W / 2, 0, tam.W / 2, tam.H - 20];
  anexos(o, c, sem, tam.H + 10, -tam.W / 4, tam.W / 4);
  const maior = grupos.slice().sort((a, b) => peso(b) - peso(a))[0];
  o.resumo = { n: dentro.length, grupos, maior, modo, G };
  return o;
}

// ============ escalas
function escala(M, vals, c) {
  const v = vals.filter(x => x != null && isFinite(x));
  if (M.esc === 'tempo') return { u: x => x / (D.M - 1), ticks: anos(), tipo: 'tempo' };
  if (M.esc === 'razao' && c.e.d === 'recorde' && M.id === 'subiu') {
    return { u: x => x, ticks: [0, 0.25, 0.5, 0.75, 1].map(t => ({ v: t, txt: t === 1 ? 'no recorde' : pct(t - 1) })), tipo: 'lin' };
  }
  let lo = Math.min(...v), hi = Math.max(...v);
  if (M.min) lo = Math.max(lo, M.min);
  if (M.esc === 'razao') { lo = Math.max(lo, 0.001); hi = Math.min(hi, 1000); lo = Math.min(lo, 0.8); hi = Math.max(hi, 1.25); }
  const a = Math.log(lo), b = Math.log(hi), pad = (b - a) * 0.02;
  const u = x => (Math.log(Math.max(x, lo)) - a + pad) / (b - a + 2 * pad);
  let ticks = [];
  if (M.esc === 'razao') {
    const larga = hi / lo > 60;
    for (const t of larga ? [0.001, 0.01, 0.1, 0.5, 1, 2, 10, 100, 1000] : [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 4, 10]) if (t >= lo * 0.999 && t <= hi * 1.001) ticks.push({ v: t, txt: t === 1 ? 'igual' : t < 1 ? (t >= 0.25 ? pct(t - 1) : '÷' + inteiro(1 / t)) : (t === 2 ? 'dobro' : t === 1.5 ? '+50%' : inteiro(t) + '×'), forte: t === 1 });
  } else {
    const e0 = Math.floor(Math.log10(lo)), e1 = Math.ceil(Math.log10(hi));
    for (let e = e0; e <= e1; e++) { const t = Math.pow(10, e); if (t >= lo * 0.999 && t <= hi * 1.001) ticks.push({ v: t, txt: M.fmt(t) }); }
    if (ticks.length < 3) { for (let e = e0; e <= e1; e++) for (const k of [2, 5]) { const t = k * Math.pow(10, e); if (t >= lo && t <= hi) ticks.push({ v: t, txt: M.fmt(t) }); } }
  }
  return { u, ticks, tipo: 'log', lo, hi };
}
function anos() { const t = []; D.meses.forEach((m, k) => { if (m.endsWith('-01')) t.push({ v: k, txt: m.slice(0, 4) }); }); return t; }

function valores(c) {
  const M = acha(MEDIDA, c.e.m); const com = [], sem = [], val = new Float64Array(D.N).fill(NaN);
  for (const i of c.dentro) { const v = M.de(D.S[i], c.e); if (v == null || !isFinite(v) || (M.esc !== 'tempo' && v <= 0)) sem.push(i); else { val[i] = v; com.push(i); } }
  return { M, com, sem, val };
}

// pilha de pontos sobre um eixo: histograma em que cada tijolo é uma skin
function pilha(o, ids, val, esc, L, s, ret, base, ordem) {
  const pa = ret ? s * 0.5 : s * 0.84, ps = ret ? s * 0.8 : s * 0.42;
  const nb = Math.max(1, Math.floor(L / pa)), col = Array.from({ length: nb }, () => []);
  for (const i of ids) col[Math.min(nb - 1, Math.max(0, Math.floor(esc.u(val[i]) * nb)))].push(i);
  let alto = 0;
  col.forEach((lista, b) => {
    lista.sort(ordem);
    lista.forEach((i, j) => {
      const a = (b + 0.5) * (L / nb), p = (j + 0.5) * ps;
      if (ret) { o.x[i] = base + p; o.y[i] = L - a; } else { o.x[i] = a; o.y[i] = base - p; }
      o.s[i] = s;
    });
    alto = Math.max(alto, lista.length * ps);
  });
  return alto;
}
function cabe(ids, val, esc, L, s, ret) {
  const pa = ret ? s * 0.5 : s * 0.84, ps = ret ? s * 0.8 : s * 0.42;
  const nb = Math.max(1, Math.floor(L / pa)), n = new Uint16Array(nb);
  for (const i of ids) n[Math.min(nb - 1, Math.max(0, Math.floor(esc.u(val[i]) * nb)))]++;
  return Math.max(...n) * ps;
}
function eixo(o, esc, L, ret, base, comp, titulo) {
  // comp: até onde vão as linhas de grade (altura das pilhas)
  for (const t of esc.ticks) {
    const a = esc.u(t.v) * L;
    if (ret) {
      o.marcas.push({ t: 'l', x1: base - 6, y1: L - a, x2: base + comp, y2: L - a, cor: t.forte ? TINTA : FIO, lw: t.forte ? 1.5 : 1, trac: !t.forte });
      o.marcas.push({ t: 't', x: base - 10, y: L - a, txt: t.txt, al: 'right', bl: 'middle', tam: 12, peso: t.forte ? 700 : 500, cor: t.forte ? TINTA : FRACA });
    } else {
      o.marcas.push({ t: 'l', x1: a, y1: base + 6, x2: a, y2: base - comp, cor: t.forte ? TINTA : FIO, lw: t.forte ? 1.5 : 1, trac: !t.forte });
      o.marcas.push({ t: 't', x: a, y: base + 10, txt: t.txt, al: 'center', bl: 'top', tam: 12.5, peso: t.forte ? 700 : 600, cor: t.forte ? TINTA : FRACA });
    }
  }
  if (ret) o.marcas.push({ t: 'l', x1: base, y1: 0, x2: base, y2: L, cor: TINTA, lw: 1.5 });
  else {
    o.marcas.push({ t: 'l', x1: 0, y1: base, x2: L, y2: base, cor: TINTA, lw: 1.5 });
    if (titulo) o.marcas.push({ t: 't', x: 0, y: base + 34, txt: titulo, al: 'left', bl: 'top', tam: 12.5, cor: FRACA });
  }
}
const porRaridade = (a, b) => D.S[a].r - D.S[b].r || D.S[b].din - D.S[a].din;

// ============ FILA e RAIAS
export function fila(c, raias) {
  const o = novo(D.N), { M, com, sem, val } = valores(c), ret = c.retrato;
  const L = ret ? 1000 : 1600, H = ret ? L * c.aspecto * 0.86 : (L / c.aspecto) * 0.9;
  const esc = escala(M, com.map(i => val[i]), c);
  const lanes = raias ? [0, 1, 2, 3, 4, 5, 6, 7].map(r => ({ r, ids: com.filter(i => D.S[i].r === r) })).filter(l => l.ids.length) : [{ ids: com }];
  if (raias && !ret) lanes.reverse();
  const vao = raias ? (ret ? 30 : 16) : 0;
  const minL = raias ? (ret ? 30 : 46) : 0;
  let s = raias ? 40 : 46;
  for (; s > 4; s -= 0.5) { let tot = 0; for (const l of lanes) tot += Math.max(cabe(l.ids, val, esc, L, s, ret), s * 0.6, minL) + vao; if (tot <= H) break; }
  const ordemVal = (a, b) => val[a] - val[b];
  let base = ret ? 0 : 0, topo = 0;
  const altos = lanes.map(l => Math.max(cabe(l.ids, val, esc, L, s, ret), s * 0.6, minL));
  const total = altos.reduce((t, a) => t + a + vao, 0);
  // cada raia tem sua linha de base
  let cur = ret ? 0 : total;
  lanes.forEach((l, k) => {
    const b = ret ? cur : cur;
    pilha(o, l.ids, val, esc, L, s, ret, b, raias ? ordemVal : porRaridade);
    if (raias) {
      const md = mediana(l.ids.map(i => val[i]));
      const a = esc.u(md) * L;
      if (ret) {
        o.marcas.push({ t: 'l', x1: b, y1: 0, x2: b, y2: L, cor: FIO, lw: 1 });
        o.marcas.push({ t: 't', x: b + 2, y: L + 12, txt: D.raridades[l.r], al: 'left', bl: 'top', tam: 11.5, peso: 700, cor: COR_ESC[l.r], gira: true });
        o.marcas.push({ t: 'l', x1: b, y1: L - a, x2: b + altos[k], y2: L - a, cor: COR_ESC[l.r], lw: 2 });
      } else {
        o.marcas.push({ t: 'l', x1: 0, y1: b, x2: L, y2: b, cor: FIO, lw: 1 });
        o.marcas.push({ t: 't', x: -12, y: b - 4, txt: D.raridades[l.r], al: 'right', bl: 'bottom', tam: 13.5, peso: 700, cor: COR_ESC[l.r] });
        o.marcas.push({ t: 't', x: -12, y: b - 4, dy: -17, txt: 'típica ' + M.fmt(md), al: 'right', bl: 'bottom', tam: 12, cor: FRACA });
        o.marcas.push({ t: 'l', x1: a, y1: b, x2: a, y2: b - altos[k] - 4, cor: COR_ESC[l.r], lw: 2.5 });
      }
      l.md = md;
    }
    cur += ret ? altos[k] + vao : -(altos[k] + vao);
  });
  eixo(o, esc, L, ret, ret ? 0 : total, total, M.eixo(c.e));
  const md = mediana(com.map(i => val[i]));
  if (!raias && md != null && M.esc !== 'tempo') {
    const a = esc.u(md) * L;
    if (ret) { o.marcas.push({ t: 'l', x1: 0, y1: L - a, x2: total + 8, y2: L - a, cor: TINTA, lw: 2 }); o.marcas.push({ t: 't', x: total + 8, y: L - a, dy: -4, txt: 'a típica: ' + M.fmt(md), al: 'right', bl: 'bottom', tam: 12.5, peso: 700, cor: TINTA }); }
    else { o.marcas.push({ t: 'l', x1: a, y1: total, x2: a, y2: -18, cor: TINTA, lw: 2 }); o.marcas.push({ t: 't', x: a, y: -22, txt: 'a típica: ' + M.fmt(md), al: 'center', bl: 'bottom', tam: 13.5, peso: 700, cor: TINTA }); }
  }
  if (ret) o.marcas.push({ t: 't', x: 0, y: -16, txt: M.eixo(c.e), al: 'left', bl: 'bottom', tam: 11.5, cor: FRACA });
  o.bbox = ret ? [-70, -34, total + 10, L + 30] : [raias ? -150 : -10, -44, L + 10, total + 56];
  anexos(o, c, sem, o.bbox[3] + 14, ret ? total * 0.25 : L * 0.3, ret ? total * 0.75 : L * 0.72);
  o.resumo = { n: com.length, sem: sem.length, md, M, val, com, lanes: raias ? lanes : null };
  return o;
}

// ============ RÉGUA DO TEMPO: estreia × medida
export function regua(c) {
  const o = novo(D.N), { M, com, sem, val } = valores(c), ret = c.retrato;
  const L = ret ? 1150 : 1600, H = ret ? L * c.aspecto * 0.9 : (L / c.aspecto) * 0.84;
  const esc = escala(M, com.map(i => val[i]), c);
  const s = ret ? 19 : 20, mes = L / D.M;
  // mesma estreia e quase o mesmo valor: abre em leque para não empilhar no mesmo ponto
  const visto = new Map();
  for (const i of com.slice().sort((a, b) => D.S[b].din - D.S[a].din)) {
    const S = D.S[i], a = (S.ini + 0.5) * mes, v = (1 - esc.u(val[i])) * H;
    const ch = S.ini + ':' + Math.round(v / (s * 0.34)); const k = visto.get(ch) || 0; visto.set(ch, k + 1);
    const des = ((k + 1) >> 1) * (k % 2 ? 1 : -1) * s * 0.5;
    if (ret) { o.x[i] = H - v + 0; o.y[i] = a + des * 0.6; } else { o.x[i] = a + des; o.y[i] = v; }
    o.s[i] = s; 
  }
  // eixos
  for (const t of anos()) {
    const a = (t.v + 0) * mes;
    if (ret) { o.marcas.push({ t: 'l', x1: -6, y1: a, x2: H, y2: a, cor: FIO, lw: 1, trac: true }); o.marcas.push({ t: 't', x: -10, y: a, txt: t.txt, al: 'right', bl: 'middle', tam: 12, cor: FRACA, peso: 600 }); }
    else { o.marcas.push({ t: 'l', x1: a, y1: -10, x2: a, y2: H + 8, cor: FIO, lw: 1, trac: true }); o.marcas.push({ t: 't', x: a + 4, y: H + 12, txt: t.txt, al: 'left', bl: 'top', tam: 13, cor: TINTA, peso: 700, disp: true }); }
  }
  for (const t of esc.ticks) {
    const v = (1 - esc.u(t.v)) * H;
    if (ret) { o.marcas.push({ t: 'l', x1: H - v, y1: -8, x2: H - v, y2: L, cor: t.forte ? TINTA : FIO, lw: t.forte ? 1.5 : 1, trac: !t.forte }); o.marcas.push({ t: 't', x: H - v, y: -12, txt: t.txt, al: 'center', bl: 'bottom', tam: 11.5, cor: FRACA }); }
    else { o.marcas.push({ t: 'l', x1: -8, y1: v, x2: L, y2: v, cor: t.forte ? TINTA : FIO, lw: t.forte ? 1.5 : 1, trac: !t.forte }); o.marcas.push({ t: 't', x: -12, y: v, txt: t.txt, al: 'right', bl: 'middle', tam: 12.5, cor: t.forte ? TINTA : FRACA, peso: t.forte ? 700 : 500 }); }
  }
  if (!ret) { o.marcas.push({ t: 'l', x1: 0, y1: H + 8, x2: L, y2: H + 8, cor: TINTA, lw: 1.5 }); o.marcas.push({ t: 't', x: 0, y: H + 36, txt: 'ano de estreia →  ·  na vertical: ' + M.eixo(c.e), al: 'left', bl: 'top', tam: 12.5, cor: FRACA }); }
  else o.marcas.push({ t: 't', x: 0, y: -34, txt: M.eixo(c.e), al: 'left', bl: 'bottom', tam: 11.5, cor: FRACA });
  // a típica de cada safra (ano de estreia)
  const porAno = new Map();
  for (const i of com) { const a = +D.meses[D.S[i].ini].slice(0, 4); if (!porAno.has(a)) porAno.set(a, []); porAno.get(a).push(val[i]); }
  const pts = [...porAno.entries()].sort((a, b) => a[0] - b[0]).filter(([, v]) => v.length >= 8).map(([a, v]) => { const m0 = D.meses.findIndex(m => m.startsWith(a)); const m1 = D.meses.reduce((u, m, k) => (m.startsWith(a) ? k : u), 0); const md = mediana(v); return { a, md, p: ((m0 + m1 + 1) / 2) * mes, q: (1 - esc.u(md)) * H }; });
  if (M.esc !== 'tempo' && pts.length > 2) {
    o.marcas.push({ t: 'c', pts: pts.map(p => (ret ? [H - p.q, p.p] : [p.p, p.q])), cor: TINTA, lw: 3, halo: true });
    const u = pts[0]; o.marcas.push({ t: 't', x: ret ? H - u.q : u.p, y: ret ? u.p : u.q, dy: -12, txt: 'a típica de cada safra', al: 'left', bl: 'bottom', tam: 13, peso: 700, cor: TINTA, halo: true });
  }
  o.bbox = ret ? [-60, -50, H + 12, L + 20] : [-70, -24, L + 12, H + 58];
  anexos(o, c, sem, o.bbox[3] + 14, ret ? H * 0.25 : L * 0.3, ret ? H * 0.75 : L * 0.72);
  o.resumo = { n: com.length, sem: sem.length, M, val, com, pts, md: mediana(com.map(i => val[i])) };
  return o;
}

// ============ BALANÇA: dois pratos, quem ficou abaixo e quem ficou acima do neutro
export function balanca(c) {
  const o = novo(D.N), { M, com, sem, val } = valores(c), ret = c.retrato;
  const neutro = M.neutro || 1;
  const esq = com.filter(i => val[i] < neutro), dir = com.filter(i => val[i] >= neutro);
  const maior = Math.max(esq.length, dir.length, 1);
  const s = ret ? 26 : 30, px = s * 0.84, py = s * 0.42;
  const alvo = ret ? 1.9 : 1.05; // altura ÷ largura da pilha maior
  const ncol = Math.max(3, Math.round(Math.sqrt((maior * py) / (px * alvo))));
  const Lp = ncol * px, braco = ret ? Lp * 0.66 : Lp * 0.95;
  const dif = (dir.length - esq.length) / Math.max(1, com.length);
  const ang = Math.max(-1, Math.min(1, dif * 1.6)) * 0.16; // o lado mais cheio desce
  const y0 = 0; const pe = ang >= 0 ? 1 : -1;
  const prato = (ids, lado) => {
    const cx = lado * braco * Math.cos(ang), by = y0 + lado * braco * Math.sin(ang);
    ids.sort(porRaridade);
    ids.forEach((i, k) => { const col = k % ncol, lin = Math.floor(k / ncol); o.x[i] = cx - Lp / 2 + (col + 0.5) * px; o.y[i] = by - 8 - (lin + 0.5) * py; o.s[i] = s; });
    const alto = Math.ceil(ids.length / ncol) * py;
    o.marcas.push({ t: 'l', x1: cx - Lp / 2 - 14, y1: by, x2: cx + Lp / 2 + 14, y2: by, cor: TINTA, lw: 4 });
    o.marcas.push({ t: 't', x: cx, y: by - alto - 20, txt: inteiro(ids.length), al: 'center', bl: 'bottom', tam: ret ? 30 : 44, peso: 800, cor: TINTA, disp: true, larg: 110 });
    o.marcas.push({ t: 't', x: cx, y: by - alto - 20, dy: ret ? -32 : -46, txt: `${M.lados[lado < 0 ? 0 : 1]} · ${pct(ids.length / Math.max(1, com.length))}`, al: 'center', bl: 'bottom', tam: ret ? 14 : 17, peso: 700, cor: TINTA });
    return { cx, by, alto };
  };
  const A = prato(esq, -1), B = prato(dir, 1);
  const fy = Math.max(A.by, B.by) + 86;
  o.marcas.push({ t: 'l', x1: A.cx, y1: A.by + 36, x2: B.cx, y2: B.by + 36, cor: TINTA, lw: 5 });
  o.marcas.push({ t: 'l', x1: A.cx, y1: A.by, x2: A.cx, y2: A.by + 36, cor: TINTA, lw: 3 });
  o.marcas.push({ t: 'l', x1: B.cx, y1: B.by, x2: B.cx, y2: B.by + 36, cor: TINTA, lw: 3 });
  o.marcas.push({ t: 'p', pts: [[0, y0 + 36], [-34, fy + 30], [34, fy + 30]], cor: TINTA });
  o.marcas.push({ t: 'l', x1: -120, y1: fy + 30, x2: 120, y2: fy + 30, cor: TINTA, lw: 3 });
  const topo = Math.min(A.by - A.alto, B.by - B.alto) - (ret ? 70 : 96);
  o.bbox = [A.cx - Lp / 2 - 30, topo, B.cx + Lp / 2 + 30, fy + 44];
  anexos(o, c, sem, o.bbox[3] + 14, A.cx, B.cx);
  o.resumo = { n: com.length, sem: sem.length, esq: esq.length, dir: dir.length, M, val, com, md: mediana(com.map(i => val[i])) };
  return o;
}

export function arranja(c) {
  const a = c.e.a;
  if (a === 'montes') return montes(c);
  if (a === 'fila') return fila(c, false);
  if (a === 'raias') return fila(c, true);
  if (a === 'regua') return regua(c);
  if (a === 'balanca') return balanca(c);
  return bancada(c);
}
