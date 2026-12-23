'use strict';
/* Skinlytics · Inspect · base: formatos, cores, dica flutuante, imagem com substituto e desenho preguiçoso.
   Tudo fica em window.SK para que inspect.js (histórias sob medida), componentes.js (gráficos genéricos)
   e pagina.js (montagem) conversem sem empacotador. */
window.SK = (() => {
const SK = {};
const $ = SK.$ = (s, e = document) => e.querySelector(s);
SK.$$ = (s, e = document) => [...e.querySelectorAll(s)];
SK.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- números em português ---------- */
const nf = SK.nf = (v, d = 0) => v.toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});
SK.usd = (c, d) => { const v = c / 100, a = Math.abs(v); return (v < 0 ? '−' : '') + 'US$\u00a0' + nf(a, d ?? (a >= 1000 ? 0 : 2)); };
SK.mil = c => { const v = c / 100; return 'US$\u00a0' + (v >= 1e6 ? nf(v / 1e6, 1) + ' mi' : nf(v / 1e3, 0) + ' mil'); };
SK.pct = (v, d) => nf(v * 100, d ?? (v < .001 ? 2 : v < .1 ? 1 : 0)) + '%';
SK.sinal = (v, d = 0) => { const t = nf(Math.abs(v) * 100, d); return (/^[0,]+$/.test(t) ? '' : v > 0 ? '+' : '−') + t + '%'; };
SK.vezes = (v, d) => nf(v, d ?? (v >= 10 ? 0 : v >= 2 ? 1 : 2)) + '×';
SK.f1 = v => +v.toFixed(1);
SK.esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MES = SK.MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/* formatos por nome, para os specs em JSON: "pct", "pct1", "sinal", "usd", "vezes", "cent"... */
const neg = (v, s) => (v < 0 ? '−' : '') + s;
SK.FMT = {
  num: v => neg(v, nf(Math.abs(v))), num1: v => neg(v, nf(Math.abs(v), 1)), num2: v => neg(v, nf(Math.abs(v), 2)),
  pct: v => neg(v, nf(Math.abs(v) * 100) + '%'), pct1: v => neg(v, nf(Math.abs(v) * 100, 1) + '%'),
  sinal: v => SK.sinal(v), sinal1: v => SK.sinal(v, 1),
  usd: v => neg(v, 'US$\u00a0' + nf(Math.abs(v), 2)), usd0: v => neg(v, 'US$\u00a0' + nf(Math.abs(v))),
  usdmi: v => 'US$\u00a0' + nf(v / 1e6) + ' mi', mi: v => nf(v / 1e6) + ' mi', mil: v => nf(v / 1e3) + ' mil',
  vezes: v => SK.vezes(v), vezes1: v => nf(v, 1) + '×', vezes2: v => nf(v, 2) + '×',
  cent: v => Math.round(v * 100) + '¢', ano: v => String(v), txt: v => String(v),
  mes: v => { const s = String(v); return MES[+s.slice(5, 7) - 1] + '/' + s.slice(0, 4); },
  dia: v => { const s = String(v); return +s.slice(8, 10) + ' ' + MES[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4); },
  float: v => nf(v, 2), ind: v => nf(v),
};
/* além dos nomes acima: "{} anos" (molde com o número no lugar de {}), "pp1" (pontos percentuais com sinal) */
SK.FMT.pp1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v) * 100, 1) + ' pt';
SK.FMT.r2 = v => neg(v, nf(Math.abs(v), 2));
SK.FMT.r1 = v => Math.abs(v) < 1e-9 ? '0' : neg(v, nf(Math.abs(v), 1));
SK.FMT.pp0 = v => Math.abs(v) < 5e-4 ? '0' : (v > 0 ? '+' : '−') + nf(Math.abs(v) * 100) + ' pt';
SK.FMT.vezesc = v => nf(v, v >= 1 ? 0 : v >= .1 ? 1 : 2) + '×';
SK.FMT.log10usd = v => { const u = Math.pow(10, v); return 'US$\u00a0' + nf(u, u < 1 ? 2 : 0); };
SK.FMT.dens = v => v >= .01 ? nf(v, 2) : '10' + String(Math.round(Math.log10(v))).replace('-', '−').split('').map(ch => ({'−': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'})[ch]).join('');
SK.FMT.ordinal = v => nf(v) + 'º';
SK.FMT.defas = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
SK.fmt = k => typeof k === 'function' ? k : SK.FMT[k] || (typeof k === 'string' && k.includes('{}') ? v => k.replace('{}', nf(v)) : SK.FMT.num);

/* ---------- vocabulário do jogo ---------- */
const RAR = SK.RAR = [
  {n: 'Nível Consumidor', c: '#B0C3D9', t: '#B0C3D9'}, {n: 'Nível Industrial', c: '#5E98D9', t: '#7FB0E8'},
  {n: 'Nível Militar', c: '#4B69FF', t: '#93A5FF'}, {n: 'Restrito', c: '#8847FF', t: '#B797FF'},
  {n: 'Secreto', c: '#D32CE6', t: '#EC82F8'}, {n: 'Oculto', c: '#EB4B4B', t: '#FF8080'},
  {n: 'Rara especial', c: '#FFE066', t: '#FFE066'}, {n: 'Contrabandeado', c: '#E4AE39', t: '#E4AE39'}];
SK.DESG = [null, 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
SK.ABR = [null, 'FN', 'MW', 'FT', 'WW', 'BS'];
SK.LIM = [0, .07, .15, .38, .45, 1];
const K = SK.K = {OSSO: '#EFECE4', MUDO: '#98A0AE', AMBAR: '#FF9F1C', FIO: '#2A2F3A', FIO2: '#3A404D', BG: '#0D0F13', ALTA: '#7BE0A6', QUEDA: '#FF8370', TXT: '#D8D9DC'};
/* nome → índice de raridade; aceita os nomes da Steam em inglês e as formas em português usadas nas análises */
const RAR_ID = {'consumer grade': 0, 'consumidor': 0, 'nível consumidor': 0, 'industrial grade': 1, 'industrial': 1, 'nível industrial': 1,
  'mil-spec grade': 2, 'mil-spec': 2, 'nível militar': 2, 'militar': 2, 'restricted': 3, 'restrito': 3, 'restrita': 3,
  'classified': 4, 'secreto': 4, 'secreta': 4, 'covert': 5, 'oculto': 5, 'oculta': 5, 'rara especial': 6, 'faca': 6, 'luva': 6, 'contraband': 7, 'contrabando': 7};
SK.rar = k => typeof k === 'number' ? RAR[k] : RAR[RAR_ID[String(k).toLowerCase().replace(/^★\s*/, '').replace(/s$/, '')] ?? RAR_ID[String(k).toLowerCase()] ?? -1];
/* cor de traço (c) e de texto (t) para uma chave de spec: raridade, "ambar", "osso", "mudo", "alta", "queda" ou hex */
SK.cor = k => {
  if (k == null) return {c: K.OSSO, t: K.OSSO};
  const fixo = {ambar: K.AMBAR, osso: K.OSSO, mudo: K.MUDO, alta: K.ALTA, queda: K.QUEDA}[k];
  if (fixo) return {c: fixo, t: fixo};
  const r = SK.rar(k); if (r) return {c: r.c, t: r.t};
  return /^#/.test(k) ? {c: k, t: k} : {c: K.OSSO, t: K.OSSO};
};

/* ---------- imagem de item com substituto desenhado ---------- */
const SILA = {m4s: 'm4', aug: 'm4', usp: 'pistola', deagle: 'pistola', p90: 'smg'};
SK.prefixo = '';
SK.foto = (sil0, suf, tam = '256fx192f', extra = '') => { const sil = SILA[sil0] || sil0;
  return `<span class="foto" ${extra}><svg class="sub" viewBox="${sil === 'caixa' ? '0 0 128 96' : '0 0 128 48'}" aria-hidden="true"><use href="#s-${sil}"/></svg>${suf ? `<img alt="" loading="lazy" decoding="async" src="${SK.prefixo}${suf}/${tam}" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : ''}</span>`; };
SK.fbar = p => `<div class="fbar" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i>${p == null ? '' : `<b class="marc" style="--p:${p}"></b>`}</div>`;
SK.nomeItem = (a, p, rara) => (rara ? '★ ' : '') + a + (p ? ' | ' + p : '');

/* ---------- dica flutuante: mouse, teclado e toque ---------- */
let dicaEl, presa = null;
SK.dica = (html, x, y, cor) => {
  dicaEl = dicaEl || $('#dica'); if (!dicaEl) return;
  if (!html) { dicaEl.hidden = true; presa = null; return; }
  dicaEl.innerHTML = html; dicaEl.style.setProperty('--r', cor || K.AMBAR); dicaEl.hidden = false;
  const r = dicaEl.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  dicaEl.style.left = Math.max(8, Math.min(vw - r.width - 8, x + 14)) + 'px';
  dicaEl.style.top = Math.max(8, y + 18 + r.height > innerHeight ? y - r.height - 12 : y + 18) + 'px';
};
SK.prende = el => { presa = el; };
addEventListener('scroll', () => SK.dica(null), {passive: true});
addEventListener('keydown', e => { if (e.key === 'Escape') SK.dica(null); });
document.addEventListener('pointerdown', e => { if (presa && !presa.contains(e.target)) SK.dica(null); }, true);
/* sonda(el, seletor, fn): fn(alvo, evento) devolve {h: html, c: cor} ou null. No mouse acompanha o ponteiro;
   no toque abre ao tocar e fica até tocar fora ou rolar; no teclado abre no foco. */
SK.sonda = (el, sel, fn) => {
  let foco = false;
  const mostra = (e, alvo, toque) => { const o = alvo && fn(alvo, e); if (!o) return SK.dica(null);
    const r = alvo.getBoundingClientRect(); SK.dica(o.h, e.clientX ?? r.left + r.width / 2, e.clientY ?? r.bottom - 6, o.c); presa = toque ? el : null; };
  el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mostra(e, e.target.closest(sel)); });
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') mostra(e, e.target.closest(sel), true); });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') SK.dica(null); });
  el.addEventListener('focusin', e => { const a = e.target.closest(sel); if (a && a.matches(':focus-visible')) { mostra({}, a); foco = true; } });
  el.addEventListener('focusout', () => { if (foco) { foco = false; SK.dica(null); } });
};
/* qualquer elemento com data-dica="<html>" (e data-cor opcional) ganha dica sem código extra */
SK.sonda(document.documentElement, '[data-dica]', a => ({h: a.dataset.dica, c: a.dataset.cor}));

/* um só ponto de tabulação por gráfico: Tab entra no primeiro elemento, as setas andam pelos outros (Home e End vão às pontas) */
SK.roda = (el, sel) => { el.querySelectorAll(sel).forEach((e, i) => e.setAttribute('tabindex', i ? -1 : 0));
  if (el._roda) return; el._roda = true;
  el.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!d && e.key !== 'Home' && e.key !== 'End') return;
    const L = [...el.querySelectorAll(sel)], i = L.indexOf(e.target.closest(sel)); if (i < 0) return; e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : Math.max(0, Math.min(L.length - 1, i + d)); L[i].setAttribute('tabindex', -1); L[j].setAttribute('tabindex', 0); L[j].focus(); }); };

/* ---------- utilidades de desenho ---------- */
/* rótulos que não podem se sobrepor: empurra na vertical mantendo a ordem */
SK.afasta = (ys, min, lo, hi) => {
  const o = ys.map((y, i) => ({y, i})).sort((a, b) => a.y - b.y);
  for (let k = 1; k < o.length; k++) if (o[k].y - o[k - 1].y < min) o[k].y = o[k - 1].y + min;
  if (hi != null && o.length && o[o.length - 1].y > hi) { o[o.length - 1].y = hi; for (let k = o.length - 2; k >= 0; k--) if (o[k + 1].y - o[k].y < min) o[k].y = o[k + 1].y - min; }
  if (lo != null && o.length && o[0].y < lo) { o[0].y = lo; for (let k = 1; k < o.length; k++) if (o[k].y - o[k - 1].y < min) o[k].y = o[k - 1].y + min; }
  const r = []; o.forEach(e => r[e.i] = e.y); return r;
};
/* marcas "redondas" de eixo: linear (1, 2, 5 × 10^k) e log (1, 2, 5 por década) */
SK.marcas = (lo, hi, n = 4) => { const bruto = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(bruto))), m = bruto / p, passo = (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p, r = [];
  for (let v = Math.ceil(lo / passo - 1e-9) * passo; v <= hi + passo * 1e-9; v += passo) r.push(+v.toPrecision(12)); return r; };
SK.marcasLog = (lo, hi) => { const r = []; for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e); if (v >= lo * .999 && v <= hi * 1.001) r.push(+v.toPrecision(6)); } return r; };
/* caminho dentro de um objeto: pega(obj, "series.indice") */
SK.pega = (o, caminho) => caminho ? String(caminho).split('.').reduce((a, k) => a == null ? a : a[k], o) : o;
/* título com *destaque*. Sem marcação, destaca até três números com unidade (US$, %, ×, ¢, "9 de 11");
   se não houver nenhum, destaca o primeiro número */
SK.titulo = t => { const s = SK.esc(t); let k = 0;
  if (/\*[^*]+\*/.test(s)) return s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const r = s.replace(/US\$\s?\d(?:[\d.,]*\d)?(?:\s(?:milhões|mil|bilhões)\b)?|[+−]?\d(?:[\d.,]*\d)?\s?(?:%|×|¢)|\d+ (?:de|em) \d+/g, m => k++ < 3 ? `<em>${m}</em>` : m);
  return k ? r : s.replace(/[+−]?\d(?:[\d.,]*\d)?/, '<em>$&</em>'); };

/* ---------- desenho preguiçoso ----------
   SK.plota(el, fn, reserva): fn(el) desenha o gráfico na largura atual de el. Só é chamada quando el chega perto
   da tela; `reserva` (px) segura a altura até lá para a página não pular. Mudou a largura? Só redesenha o que já foi desenhado. */
const fila = new Map();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) desenha(e.target); }), {rootMargin: '700px 0px'}) : null;
function desenha(el) { const it = fila.get(el); if (!it) return;
  if (!el.clientWidth && !it.ok) { io && io.observe(el); return; }   // figura dobrada ou gaveta fechada: espera aparecer
  if (!el.clientWidth) return; io && io.unobserve(el);
  try { it.fn(el); it.ok = true; el.classList.remove('esp'); el.style.minHeight = ''; }
  catch (e) { console.error('figura', el.id, e); el.classList.remove('esp'); el.innerHTML = '<p class="aviso">Esta figura não pôde ser desenhada.</p>'; } }
SK.plota = (el, fn, reserva = 320) => { if (!el) return; fila.set(el, {fn, ok: false}); el.classList.add('esp'); el.style.minHeight = reserva + 'px'; io ? io.observe(el) : desenha(el); };
SK.tudo = () => fila.forEach((it, el) => { if (!it.ok) desenha(el); });
SK.redesenha = () => fila.forEach((it, el) => { if (it.ok) desenha(el); });
SK.agora = el => desenha(el);
addEventListener('beforeprint', SK.tudo);
let larg = innerWidth, tm;
addEventListener('resize', () => { if (innerWidth === larg) return; larg = innerWidth; clearTimeout(tm); tm = setTimeout(() => { document.dispatchEvent(new Event('sk:largura')); SK.redesenha(); }, 140); });
return SK;
})();
