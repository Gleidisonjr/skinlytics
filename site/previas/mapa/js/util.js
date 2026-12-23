/* Skinlytics · utilidades: formatos em português, cores das lentes, pequenos ajudantes de DOM */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mediana = l => { if (!l.length) return null; const s = Float64Array.from(l).sort(); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };

const F = {
  moeda: 'usd', dolar: 5.67,
  n: (v, c = 0) => (+v).toLocaleString('pt-BR', {minimumFractionDigits: c, maximumFractionDigits: c}),
  /* dinheiro a partir de centavos de dólar */
  din(cent, curto) {
    if (cent == null) return '–';
    const v = cent / 100 * (F.moeda === 'brl' ? F.dolar : 1), s = F.moeda === 'brl' ? 'R$\u00a0' : 'US$\u00a0';
    if (v >= 1e6) return s + F.n(v / 1e6, v < 1e7 ? 1 : 0) + '\u00a0mi';
    if (curto && v >= 1e4) return s + F.n(v / 1e3, v < 1e5 ? 1 : 0) + '\u00a0mil';
    return s + F.n(v, v < 100 ? 2 : 0);
  },
  pct: (v, c = 0, sinal = true) => v == null ? '–' : (sinal ? (Math.round(Math.abs(v) * 100 * 10 ** c) === 0 ? '' : v > 0 ? '+' : '−') : (v < 0 ? '−' : '')) + F.n(Math.abs(v) * 100, c) + '%',
  vezes: v => v == null ? '–' : F.n(v, v < 10 ? 1 : 0) + '×',
  ord: (n, fem = true) => F.n(n) + (fem ? 'ª' : 'º'),
  /* valor de uma lente */
  val(l, v, curto) {
    if (v == null) return 'sem dado';
    switch (l.fmt) {
      case 'usd': return F.din(v, curto);
      case 'usd0': return F.din(v * 100, true);
      case 'x': return F.vezes(v);
      case 'pct': return F.pct(v, Math.abs(v) < 0.1 ? 1 : 0);
      case 'pct0': return F.pct(v, 0, false);
      case 'pct1': return F.pct(v, 1, false);
      case 'ano': return String(v);
      default: return F.n(v);
    }
  },
  /* rótulo curto de um corte da legenda */
  corte(l, v) {
    switch (l.fmt) {
      case 'usd': return F.dinCurto(v);
      case 'usd0': return F.dinCurto(v * 100);
      case 'x': return F.n(v, v % 1 ? (v * 10 % 1 ? 2 : 1) : 0) + '×';
      case 'pct': return (v > 0 ? '+' : v < 0 ? '−' : '') + F.n(Math.abs(v) * 100) + '%';
      case 'pct0': case 'pct1': return F.n(v * 100) + '%';
      case 'ano': return String(v);
      default: return v >= 1000 ? F.n(v / 1000) + ' mil' : F.n(v);
    }
  },
  dinCurto(cent) {
    const v = cent / 100 * (F.moeda === 'brl' ? F.dolar : 1), s = F.moeda === 'brl' ? 'R$\u00a0' : 'US$\u00a0';
    const r = F.moeda === 'brl' ? +v.toPrecision(2) : v;
    return s + (r >= 1e6 ? F.n(r / 1e6, 1) + ' mi' : r >= 1000 ? F.n(r / 1000, r % 1000 ? 1 : 0) + ' mil' : F.n(r, r < 10 && r % 1 ? 2 : 0));
  },
  /* troca {usd:123} por dinheiro formatado e põe os números em negrito */
  frase(t) {
    return esc(t).replace(/\{usd:(\d+)\}/g, (_, c) => '§' + F.din(+c) + '§')
      .replace(/(§[^§]+§)|((?:[+−])?\d+(?:\.\d{3})*(?:,\d+)?(?:%|\s?vezes)?)/g, (m, a, b, pos, s) => a ? '<b>' + a.slice(1, -1) + '</b>' : /^(20\d\d|90|30)$/.test(b) || /[A-Za-zÀ-ú]/.test(s[pos - 1] || '') ? b : '<b>' + b + '</b>');
  },
};
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesDe = i => { const m = 7 + i; return MESES[m % 12] + '/' + (2013 + Math.floor(m / 12)); };  // índice 0 = ago/2013
const DESG = ['Sem desgaste', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const DESG_C = ['–', 'NF', 'PU', 'TC', 'BD', 'VG'];

/* ---------- cores ---------- */
const COR = {
  tinta: '#1F2430', tinta2: '#5B6270', tinta3: '#8A909C', papel: '#FBFAF6', mar: '#E3ECEF', terra: '#FFFFFF',
  semdado: '#E9E6DE', fora: '#EFEDE7', ouro: '#E4AE39', foco: '#3D5AFE',
  raridade: ['#9DB3CC', '#5E98D9', '#4B69FF', '#8847FF', '#D32CE6', '#EB4B4B', '#E0A526', '#B5651D'],
  lojas: ['#257DE0', '#F47230', '#00B894', '#F2A600', '#EE7FAC'],
  versoes: ['#C9C5BA', '#CF6A32', '#E6B800', '#6A4CE2'],
  seq: ['#E9E2F8', '#D6C8F3', '#BCA6EC', '#9F80E2', '#7D56D4', '#5C35BA', '#3A1B88'],          // um matiz, claro → escuro
  quente: ['#FBEEDF', '#F6D2AE', '#EBA774', '#D7773F', '#B24D1E', '#8A3510'],                  // para "longe do pico"
  neg: ['#A93F1B', '#D9743F', '#F0B48C', '#F8DCC8'],                                            // queda: escuro → claro
  pos: ['#CFE6E8', '#93C7CD', '#4FA3AE', '#22798A', '#0F4F62'],                                 // alta: claro → escuro
};
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mistura = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/* k cores tiradas de uma rampa, igualmente espaçadas */
function rampa(base, k) {
  if (k === 1) return [base[base.length - 1]];
  return Array.from({length: k}, (_, i) => { const p = i / (k - 1) * (base.length - 1), a = Math.floor(p); return a >= base.length - 1 ? base[base.length - 1] : mistura(base[a], base[a + 1], p - a); });
}
/* cores e rótulos das faixas de uma lente */
function faixasDe(l) {
  if (l.tipo === 'cat') return {cores: COR[l.cores].slice(0, l.nomes.length), rotulos: l.nomes};
  const c = l.cortes, k = c.length + 1;
  let cores;
  if (l.tipo === 'seq') cores = rampa(COR.seq, k);
  else if (l.tipo === 'seqinv') cores = rampa(COR.quente, k).reverse();
  else { const nn = l.zero + 1, np = k - nn; cores = [...rampa(COR.neg, nn + 1).slice(0, nn), ...rampa(COR.pos, np + 1).slice(1)]; }
  const rot = [], din = l.fmt === 'usd' || l.fmt === 'usd0', nu = v => F.corte(l, v).replace(/^(US\$|R\$)\s/, ''), su = v => nu(v).replace(/[%×]$/, '');
  for (let i = 0; i < k; i++) {
    if (l.inteiro) rot.push(i === 0 ? 'até ' + nu(c[0] - 1) : i === k - 1 ? nu(c[i - 1]) + '+' : c[i] - 1 === c[i - 1] ? nu(c[i - 1]) : nu(c[i - 1]) + '–' + String(c[i] - 1).slice(l.fmt === 'ano' ? 2 : 0));
    else rot.push(i === 0 ? '< ' + nu(c[0]) : i === k - 1 ? '≥ ' + nu(c[i - 1]) : su(c[i - 1]) + ' a ' + nu(c[i]));
  }
  const un = din ? (F.moeda === 'brl' ? 'em R$' : 'em US$') : '';
  return {cores, rotulos: rot, un, log: (l.tipo === 'seq' && c[k - 2] / c[0] >= 40)};
}
function faixaDe(l, v) {
  if (v == null) return -1;
  if (l.tipo === 'cat') return v;
  const c = l.cortes; let i = 0; while (i < c.length && v >= c[i]) i++; return i;
}
const slug = a => a.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const reduzMov = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = () => innerWidth < 760;
/* miniatura com substituto: hexágono na cor da raridade */
function mini(D, i, cls = '', tam = '96fx96f') {
  const cor = COR.raridade[D.c.g[i]], u = D.img ? D.img.pre + D.img.u[i] : '';
  return `<span class="mini ${cls}" style="--rar:${cor}">${u ? `<img src="${u}/${tam}" data-b="${u}" alt="" loading="lazy" decoding="async" onerror="if(this.dataset.b&&this.src!==this.dataset.b){this.src=this.dataset.b;this.dataset.b=''}else{this.remove()}">` : ''}</span>`;
}
