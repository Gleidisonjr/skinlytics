// Skinlytics, a coleção. Estado inteiro na URL; cada palavra da frase é um controle.
import { D, carregar, carregarSerie, carregarFotos, versoesDe, norm } from './dados.js';
import { COR, COR_ESC, QUEM, ARRANJO, GRUPO, DESDE, MEDIDA, acha, medidasDe, setMoeda, getMoeda, din, dinCru, num, inteiro, pct, vezes, mesCurto, mesLongo, mesDe, mediana, razaoDesde, marcoOcultas } from './medidas.js';
import { arranja } from './arranjos.js';
import { Cena } from './cena.js';
import { silhueta } from './formas.js';
import { pintaFita } from './fita.js';

const $ = s => document.querySelector(s);
const PADRAO = { q: 'todas', a: 'bancada', m: 'preco', g: 'raridade', t: 'igual', d: 'ano', c: 'usd', r: '', p: '', s: '', l: '', v: '' };
let E = { ...PADRAO }, cena, atual = null, chaveAnt = '', passeio = null;
const celular = () => innerWidth <= 760;

// ---------- as 27 perguntas prontas: cada uma é um estado da mesma cena
const itens = a => a.dados.itens;
const PRE = {
  '01': { a: 'fila', m: 'preco' }, '04': { a: 'fila', m: 'preco', top: itens }, '13': { a: 'regua', m: 'preco' },
  '03': { a: 'fila', m: 'din' }, '02': { a: 'bancada', dez: true }, '06': { a: 'bancada', top: itens }, '05': { a: 'fila', m: 'vend', top: itens },
  '27': { a: 'montes', g: 'arma', t: 'din' }, '16': { a: 'montes', g: 'raridade', t: 'din' },
  '11': { a: 'balanca', m: 'subiu', d: 'ano' }, '10': { a: 'raias', m: 'subiu', d: 'ano' }, '09': { a: 'fila', m: 'subiu', d: 'ano', top: a => a.dados.grupos['2026'].itens },
  '12': { a: 'fila', m: 'subiu', d: 'recorde' }, '15': { a: 'raias', m: 'subiu', d: '2015' }, '19': { a: 'fila', m: 'subiu', d: '2015', c: 'brl' },
  '14': { a: 'fila', m: 'estreia' }, '07': { a: 'balanca', m: 'subiu', d: 'estreia' }, '08': { a: 'fila', m: 'subiu', d: 'estreia', top: a => a.dados.grupos.todas.itens },
  '25': { a: 'fila', m: 'subiu', d: 'umano' }, '24': { a: 'raias', m: 'subiu', d: 'marco' },
  '17': { a: 'balanca', m: 'st' }, '18': { a: 'fila', m: 'fn' }, '26': { a: 'balanca', m: 'sv' },
  '20': { a: 'fila', m: 'lojas' }, '22': { a: 'montes', g: 'loja', t: 'igual' }, '21': { a: 'fila', m: 'dif' }, '23': { a: 'fila', m: 'lojas', top: itens },
};
const ASSUNTOS = [
  ['Preço', ['01', '04', '13']], ['Dinheiro', ['03', '02', '06', '05', '27', '16']], ['Sobe e desce', ['11', '10', '09', '12', '15', '19']],
  ['Estreia', ['14', '07', '08', '25', '24']], ['Versões', ['17', '18', '26']], ['Lojas', ['20', '22', '21', '23']],
];
const preset = id => { const p = PRE[id]; return { ...PADRAO, c: E.c, a: p.a, m: p.m || 'preco', g: p.g || 'raridade', t: p.t || 'igual', d: p.d || 'ano', ...(p.c ? { c: p.c } : {}), p: id }; };

// ---------- URL
function lerURL() {
  const u = new URLSearchParams(location.search), e = { ...PADRAO };
  for (const k of Object.keys(PADRAO)) if (u.has(k)) e[k] = u.get(k);
  return normaliza(e);
}
function normaliza(e) {
  if (!QUEM.some(x => x.id === e.q)) e.q = 'todas';
  if (!ARRANJO.some(x => x.id === e.a)) e.a = 'bancada';
  const ms = medidasDe(e.a); if (!ms.some(x => x.id === e.m)) e.m = ms[0].id;
  if (!GRUPO.some(x => x.id === e.g)) e.g = 'raridade';
  if (!DESDE.some(x => x.id === e.d)) e.d = 'ano';
  if (e.t !== 'din') e.t = 'igual'; if (e.c !== 'brl') e.c = 'usd';
  if (e.p && !PRE[e.p]) e.p = '';
  if (e.s && !D.porId.has(e.s)) e.s = '';
  return e;
}
function gravaURL(push) {
  const u = new URLSearchParams(); for (const k of Object.keys(PADRAO)) if (E[k] !== PADRAO[k]) u.set(k, E[k]);
  const q = u.toString(), url = location.pathname + (q ? '?' + q : '');
  if (url === location.pathname + location.search) return;
  history[push ? 'pushState' : 'replaceState'](null, '', url);
}
const chave = e => [e.q, e.a, e.m, e.g, e.t, e.d, e.c, e.r, e.p].join('|');
const usaSerie = e => (acha(ARRANJO, e.a).usa === 'm' && e.m === 'subiu' && !['ano', 'estreia', 'recorde'].includes(e.d)) || e.l;

// ---------- aplicar um estado: tudo passa por aqui
async function aplica(muda, { push = true, dur = 1100, inicial = false } = {}) {
  E = normaliza({ ...E, ...muda });
  setMoeda(E.c);
  if (usaSerie(E) && !D.serie) await carregarSerie();
  document.body.classList.toggle('com-ficha', !!E.s);
  pintaFrase(); pintaMoeda();
  const ch = chave(E), mudou = ch !== chaveAnt; chaveAnt = ch;
  if (mudou) {
    const Q = acha(QUEM, E.q), rs = E.r ? new Set(E.r.split('.').map(Number)) : null;
    const dentro = [], fora = [];
    for (const s of D.S) (Q.f(s) && (!rs || rs.has(s.r)) ? dentro : fora).push(s.i);
    pintaResposta(null); pintaFita($('#fita'), E.p, E); // texto e fita no lugar antes de medir o palco
    medePalco();
    const P = cena.palco;
    atual = arranja({ e: E, dentro, fora, aspecto: P.w / P.h, retrato: P.w / P.h < 0.9 });
    atual.dentro = dentro;
    cena.setAlvo(atual, { dur, manterCamera: inicial && !!E.v });
    const pr = E.p && PRE[E.p];
    let enf = null; cena.rotulos = [];
    if (pr && pr.top) {
      const lista = pr.top(D.A[E.p]).filter(t => D.porId.has(t.skin));
      enf = lista.map(t => D.porId.get(t.skin).i);
      cena.rotulos = lista.map(t => ({ i: D.porId.get(t.skin).i, txt: t.nome, sub: valorDe(t) + (t.desgaste && t.desgaste !== 'Sem desgaste' ? ' · ' + t.desgaste : '') }));
    } else if (pr && pr.dez) {
      const n = Math.round(dentro.length * 0.1); enf = dentro.slice().sort((a, b) => D.S[b].din - D.S[a].din).slice(0, n);
      atual.resumo.dez = { n, parte: enf.reduce((t, i) => t + D.S[i].din, 0) / atual.resumo.soma };
    }
    cena.setEnfase(enf);
    pintaResposta(atual); pintaLegenda(); pintaAssuntos();
    if (inicial && E.v) { const [x, y, k] = E.v.split(',').map(Number); if (isFinite(k) && k > 0) cena.cam = { x, y, k }; } else E.v = '';
  }
  // punhado do laço
  const sel = E.l ? E.l.split('.').map(t => parseInt(t, 36)).filter(i => i >= 0 && i < D.N) : [];
  cena.setSel(sel); pintaPunhado(sel);
  // ficha
  const aberta = E.s ? D.porId.get(E.s).i : -1;
  if (aberta !== cena.aberta) { cena.aberta = aberta; if (aberta >= 0) abreFicha(aberta, mudou ? dur : 0); else fechaFicha(); }
  else if (aberta >= 0 && mudou) { setTimeout(() => mostraAberta(aberta, 700), dur * 0.5); pintaFichaNumeros(aberta); }
  $('#bancada').setAttribute('aria-label', 'Bancada com as skins. ' + $('#frase').textContent + ' ' + $('#resposta').textContent);
  gravaURL(push);
}
function valorDe(t) {
  if (t.unidade === 'usd') return din(t.valor);
  if (t.unidade === 'fracao') return pct(t.valor, true);
  if (t.unidade === 'vezes') return num(t.valor) + ' vezes';
  return inteiro(t.valor) + ' un.';
}

function medePalco() {
  const W = innerWidth, H = innerHeight, cel = celular();
  let topo = $('#comando').getBoundingClientRect().bottom + (cel ? 8 : 14), base = cel ? 112 : 68, dir = cel ? 10 : 28, esq = cel ? 10 : 28;
  if (E.s) { if (cel) { topo = 52; base = H * 0.6 + 8; } else dir = 400 + 24; }
  if (!$('#punhado').hidden) base += cel ? 70 : 62;
  if (passeio) base += cel ? 128 : 92; // o bilhete do passeio ganha um lugar só dele, fora da imagem
  cena.setPalco({ x: esq, y: topo, w: Math.max(120, W - esq - dir), h: Math.max(120, H - topo - base) });
}

// ---------- a frase
function pintaFrase() {
  const A = acha(ARRANJO, E.a), f = $('#frase'); const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.slot : null;
  const pal = (slot, txt) => `<button type="button" class="pal" data-slot="${slot}" aria-haspopup="listbox" aria-expanded="false">${txt}</button>`;
  let h = `Mostre ${pal('q', acha(QUEM, E.q).rot)} ${pal('a', A.rot)}`;
  if (A.usa === 'g') h += ` por <span class="junto">${pal('g', acha(GRUPO, E.g).rot)},</span> com tamanho ${pal('t', E.t === 'din' ? 'pelo dinheiro' : 'igual')}`;
  if (A.usa === 'm') { const M = acha(MEDIDA, E.m); h += ` por ${pal('m', M.rot)}`; if (M.desde) h += ` desde ${pal('d', acha(DESDE, E.d).rot())}`; }
  f.innerHTML = h.replace(/(<button(?:(?!<button).)*<\/button>)$/, '<span class="junto">$1.</span>');
  if (foco) { const b = f.querySelector(`[data-slot="${foco}"]`); if (b) b.focus(); }
}
function opcoes(slot) {
  if (slot === 'q') return QUEM.map(x => [x.id, x.rot]);
  if (slot === 'a') return ARRANJO.map(x => [x.id, x.rot]);
  if (slot === 'g') return GRUPO.map(x => [x.id, x.rot]);
  if (slot === 't') return [['igual', 'igual'], ['din', 'pelo dinheiro']];
  if (slot === 'm') return medidasDe(E.a).map(x => [x.id, x.rot]);
  if (slot === 'd') return DESDE.filter(x => !x.oculto || x.id === E.d).map(x => [x.id, x.rot()]);
  return [];
}
const TIT = { q: 'quais skins', a: 'arrumadas como', g: 'separadas por', t: 'com que tamanho', m: 'ordenadas por', d: 'comparando com' };
function troca(slot, id) { aplica({ [slot]: id, p: '' }); }
function gira(slot, passo) { const o = opcoes(slot), k = o.findIndex(x => x[0] === E[slot]); troca(slot, o[(k + passo + o.length) % o.length][0]); }
function abreRoda(btn) {
  const slot = btn.dataset.slot, roda = $('#roda'); fechaTudo();
  roda.innerHTML = `<div class="tit">${TIT[slot]}</div>` + opcoes(slot).map(([id, r]) => `<button type="button" role="option" data-id="${id}" aria-selected="${id === E[slot]}">${r}</button>`).join('');
  roda.hidden = false; roda.dataset.slot = slot; btn.setAttribute('aria-expanded', 'true');
  const r = btn.getBoundingClientRect(), w = roda.offsetWidth, hh = roda.offsetHeight;
  roda.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; roda.style.top = Math.min(innerHeight - hh - 8, r.bottom + 6) + 'px';
  (roda.querySelector('[aria-selected="true"]') || roda.querySelector('button')).focus({ preventScroll: true });
}
function fechaTudo() {
  $('#roda').hidden = true; $('#lista').hidden = true; $('#achados').hidden = true; $('#busca').setAttribute('aria-expanded', 'false');
  document.querySelectorAll('[aria-expanded="true"]').forEach(b => { if (!b.classList.contains('lim')) b.setAttribute('aria-expanded', 'false'); });
}

// ---------- a resposta: uma frase, com número do dado
const pl = (n, um, muitos) => (n === 1 ? um : muitos);
function respostaLivre(o) {
  const r = o.resumo, Q = acha(QUEM, E.q), n = r.n, nome = Q.nome, A = E.a;
  if (!n) return 'Nenhuma skin entra nessa pergunta.';
  if (A === 'bancada') return `<b>${inteiro(n)}</b> ${nome} giraram <b>${din(r.soma)}</b> em 12 meses. Foto maior, mais dinheiro.`;
  if (A === 'montes') {
    const g = r.maior; if (!g) return '';
    return r.modo === 'din' ? `O maior monte é <b>${g.nome}</b>: ${din(g.soma)} em 12 meses, <b>${pct(g.fr)}</b> do dinheiro.` : `O maior monte é <b>${g.nome}</b>: ${inteiro(g.ids.length)} das ${inteiro(n)} ${nome}, <b>${pct(g.fr)}</b>.`;
  }
  const M = r.M, md = r.md, d = acha(DESDE, E.d).rot();
  if (A === 'balanca') {
    if (M.id === 'subiu') return `Desde ${d}, <b>${inteiro(r.esq)}</b> ${pl(r.esq, 'caiu', 'caíram')} e <b>${inteiro(r.dir)}</b> ${pl(r.dir, 'subiu', 'subiram')}: ${pct(r.dir / n)} no lado que sobe.`;
    const qual = M.id === 'st' ? 'StatTrak' : M.id === 'sv' ? 'Souvenir' : 'Nova de Fábrica';
    return `Em <b>${inteiro(r.dir)}</b> ${pl(r.dir, 'skin', 'skins')} a ${qual} custa mais; em <b>${inteiro(r.esq)}</b>, menos (${pct(r.esq / n)}).`;
  }
  let t = '';
  if (M.id === 'preco') t = `Metade das ${inteiro(n)} ${nome} custa menos de <b>${M.fmt(md)}</b>.`;
  else if (M.id === 'lojas') t = `Metade das ${inteiro(n)} ${nome} tem anúncio abaixo de <b>${M.fmt(md)}</b> nas outras lojas.`;
  else if (M.id === 'din') t = `Metade das ${inteiro(n)} ${nome} girou menos de <b>${M.fmt(md)}</b> em 12 meses.`;
  else if (M.id === 'vend') t = `Metade das ${inteiro(n)} ${nome} vendeu menos de <b>${M.fmt(md)}</b> unidades em 12 meses.`;
  else if (M.id === 'dif') t = `Na típica, a loja mais cara pede <b>${pct(md)}</b> a mais que a mais barata.`;
  else if (M.id === 'estreia') { const c = {}; r.com.forEach(i => { const a = D.meses[D.S[i].ini].slice(0, 4); c[a] = (c[a] || 0) + 1; }); const [ano, k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; t = `O ano com mais estreias foi <b>${ano}</b>, com ${inteiro(k)} das ${inteiro(n)} ${nome}.`; }
  else if (M.id === 'subiu') {
    const sub = r.com.filter(i => r.val[i] >= 1).length;
    t = E.d === 'recorde' ? `A típica das ${inteiro(n)} ${nome} está <b>${pct(1 - md)}</b> abaixo do próprio recorde.` : `Desde ${d}, a típica das ${inteiro(n)} ${nome} ${md >= 1 ? 'subiu' : 'caiu'} <b>${md >= 2 ? num(md) + ' vezes' : pct(Math.abs(md - 1))}</b>; ${pct(sub / n)} subiram.`;
  } else { const qual = M.id === 'st' ? 'StatTrak' : M.id === 'sv' ? 'Souvenir' : 'Nova de Fábrica', base = M.id === 'fn' ? 'a Testada em Campo' : 'a normal'; t = `A ${qual} típica custa <b>${md >= 2 ? num(md) + ' vezes' : pct(md - 1, true)}</b> ${md >= 2 ? '' : md >= 1 ? 'a mais que ' : 'em relação a '}${base} (${inteiro(n)} ${nome} com as duas).`; }
  if (A === 'raias' && r.lanes && r.lanes.length > 1) { const top = r.lanes.slice().sort((a, b) => b.md - a.md)[0]; t = `A raia mais alta é <b>${D.raridades[top.r]}</b>, com típica de <b>${M.fmt(top.md)}</b>.`; }
  return t;
}
// respostas oficiais vêm em dólar; em reais, converte pelo câmbio do último mês e avisa
function emReais(t) {
  if (E.c !== 'brl') return t;
  const fx = D.cambio[D.M - 1];
  return t.replace(/US\$ ([\d.]+(?:,\d+)?)( mil(?:hões|hão)?)?/g, (_, n, u) => { let v = parseFloat(n.replace(/\./g, '').replace(',', '.')); if (u) v *= / mil$/.test(u) ? 1e3 : 1e6; return 'R$ ' + num(v * fx); });
}
function pintaResposta(o) {
  const an = E.p ? D.A[E.p] : null, P = $('#pergunta'), R = $('#resposta'), AV = $('#aviso');
  P.hidden = !an; if (an) P.textContent = an.pergunta;
  let h = an ? emReais(an.resposta) : o ? respostaLivre(o) : R.innerHTML || '&nbsp;';
  let aviso = an ? an.aviso : '';
  if (o && !an && o.resumo.sem) aviso = `${inteiro(o.resumo.sem)} ${pl(o.resumo.sem, 'skin ficou', 'skins ficaram')} de fora por não ter esse dado.`;
  if (an && o && o.resumo.dez) h += ` Na bancada: as ${inteiro(o.resumo.dez.n)} skins acesas somam ${pct(o.resumo.dez.parte)} em 12 meses.`;
  if (an && E.c === 'brl' && /R\$/.test(h)) aviso += ` Em reais pelo câmbio de ${mesCurto(D.M - 1)}: R$ ${num(D.cambio[D.M - 1])} por dólar.`;
  if (o || an) { const ab = !AV.hidden; R.innerHTML = h + (aviso ? ` <button type="button" class="lim" aria-expanded="${ab}" aria-controls="aviso" title="Leia com cuidado">!</button>` : ''); AV.textContent = aviso; if (!aviso) AV.hidden = true; }
}

function pintaMoeda() { document.querySelectorAll('#moeda b').forEach(b => b.classList.toggle('on', b.dataset.m === E.c)); }
function pintaLegenda() {
  const rs = E.r ? new Set(E.r.split('.').map(Number)) : null;
  $('#legenda').innerHTML = D.raridades.map((n, r) => (r === 7 ? '' : `<button type="button" data-r="${r}" aria-pressed="${!rs || rs.has(r)}" style="color:${COR[r]}" title="Só ${n} (Shift soma)"><span>${n}</span></button>`)).join('');
}
function pintaAssuntos() {
  $('#assuntos').innerHTML = ASSUNTOS.map(([n, ids], k) => `<button type="button" data-k="${k}" aria-expanded="false" aria-haspopup="true" class="${ids.includes(E.p) ? 'atual' : ''}">${n}</button>`).join('');
}
function abreLista(btn) {
  const k = +btn.dataset.k, L = $('#lista'), aberto = !L.hidden && L.dataset.k === String(k); fechaTudo(); if (aberto) return;
  L.innerHTML = ASSUNTOS[k][1].map(id => `<button type="button" data-p="${id}" aria-current="${E.p === id}">${D.A[id].pergunta}</button>`).join('');
  L.hidden = false; L.dataset.k = k; btn.setAttribute('aria-expanded', 'true');
  if (!celular()) { const r = btn.getBoundingClientRect(); L.style.left = Math.min(r.left, innerWidth - L.offsetWidth - 12) + 'px'; }
  L.querySelector('button').focus({ preventScroll: true });
}

// ---------- punhado: quanto valiam, quanto valem
const PER = ['ano', '2023', '2020', '2018', '2015'];
function pintaPunhado(sel) {
  const el = $('#punhado'), era = el.hidden;
  if (!sel.length || !D.serie) { el.hidden = true; if (!era) { medePalco(); if (!E.s && !E.v) cena.enquadra(600); } return; }
  const per = PER.includes(E.d) ? E.d : 'ano', a = per === 'ano' ? D.M - 13 : acha(DESDE, per).mes(), b = D.M - 1, se = D.serie, br = E.c === 'brl';
  const vale = sel.filter(i => se.preco(i, a) && se.preco(i, b));
  let va = 0, vb = 0; vale.forEach(i => { va += se.preco(i, a); vb += se.preco(i, b); });
  if (br) { va *= D.cambio[a]; vb *= D.cambio[b]; }
  const fora = sel.length - vale.length, v = vb / va - 1;
  el.innerHTML = `<p><b>${inteiro(sel.length)}</b> ${pl(sel.length, 'skin', 'skins')} no punhado. ` + (vale.length ? `Uma de cada custava <b>${dinCru(va)}</b> em <button type="button" class="per" title="Trocar a data">${mesCurto(a)}</button> e custa <b>${dinCru(vb)}</b> hoje: <b>${v >= 0 ? 'subiu' : 'caiu'} ${pct(Math.abs(v))}</b>.` : `Nenhuma tinha preço em <button type="button" class="per">${mesCurto(a)}</button>.`) + (fora && vale.length ? ` ${inteiro(fora)} sem preço nas duas datas.` : '') + `</p><canvas width="260" height="88"></canvas><button type="button" class="solta">soltar</button>`;
  el.hidden = false; if (era) { medePalco(); if (!E.s && !E.v) cena.enquadra(600); }
  // a vida do punhado: soma mês a mês (preço ausente repete o anterior)
  const g = el.querySelector('canvas').getContext('2d'), pts = [], ult = new Map();
  for (let m = a; m <= b; m++) { let t = 0; for (const i of vale) { const p = se.preco(i, m); if (p) ult.set(i, p); t += ult.get(i) || 0; } pts.push(t * (br ? D.cambio[m] : 1)); }
  const lo = Math.min(...pts), hi = Math.max(...pts);
  g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = '#14171C'; g.beginPath();
  pts.forEach((p, k) => { const x = 6 + (k / Math.max(1, pts.length - 1)) * 248, y = 80 - ((p - lo) / (hi - lo || 1)) * 70; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  g.fillStyle = '#14171C'; g.beginPath(); g.arc(254, 80 - ((pts[pts.length - 1] - lo) / (hi - lo || 1)) * 70, 5, 0, 7); g.fill();
}

// ---------- ficha: nasce da skin tocada
function fechaFicha() {
  const f = $('#ficha'); f.classList.remove('aberta'); setTimeout(() => { if (!E.s) f.hidden = true; }, 460);
  medePalco(); if (!E.v) cena.enquadra(700);
}
// a cena inteira continua à vista ao lado da ficha; só chega mais perto se a skin estiver miúda demais
function mostraAberta(i, dur) {
  medePalco(); const a = cena.ajuste();
  if (cena.bs[i] * a.k >= 9 || cena.ba[i] < 0.5) cena.enquadra(dur);
  else { const k = Math.min(a.k * 2.6, 12 / cena.bs[i]), P = cena.palco, bb = cena.bbox, mx = P.w / 2 / k, my = P.h / 2 / k; cena.kAjuste = a.k;
    cena.voa({ x: Math.max(bb[0] + mx, Math.min(bb[2] - mx, cena.bx[i])), y: Math.max(bb[1] + my, Math.min(bb[3] - my, cena.by[i])), k }, dur); }
}
let versaoAberta = null, fichaVer = null;
async function abreFicha(i, espera = 0) {
  const s = D.S[i], f = $('#ficha'), cel = celular();
  versaoAberta = null; fichaVer = null;
  f.innerHTML = `<button type="button" class="fecha">fechar</button>
    <p class="num">Nº ${inteiro(i + 1)} de ${inteiro(D.N)} em dinheiro girado</p>
    <div class="foto"><img alt="" referrerpolicy="no-referrer"><canvas width="720" height="400"></canvas></div>
    <h2><span>${s.arma}</span>${s.nome || 'sem pintura'}</h2>
    <p class="meta"><b style="color:${COR_ESC[s.r]}">${D.raridades[s.r]}</b>${s.origem ? ' · ' + s.origem : ''} · na Steam desde ${mesCurto(s.ini)}</p>
    <div class="hoje"></div>
    <h3>A vida do preço<small class="qual"></small></h3><canvas class="vida" width="712" height="300" role="img" aria-label="Preço mês a mês desde a estreia"></canvas>
    <h3>Versões hoje<small>toque numa para ver a vida dela</small></h3><div class="versoes">carregando…</div>
    <h3>Nas lojas<small>preço pedido em 22/12/2026</small></h3><ul class="lojas"></ul>
    <p class="pe">Preço é o que o comprador paga na Steam; quem vende recebe 15% menos.</p>`;
  const cv = f.querySelector('.foto canvas'), g = cv.getContext('2d'); g.translate(360, 205); 
  g.fillStyle = COR[s.r] + '55'; g.beginPath(); g.ellipse(0, 120, 250, 36, 0, 0, 7); g.fill(); silhueta(g, s.classe, 560, COR[s.r], COR_ESC[s.r]);
  const img = f.querySelector('.foto img'); img.alt = 'Foto da ' + s.titulo; img.onload = () => img.classList.add('ok');
  carregarFotos().then(F => { if (E.s === s.id) img.src = D.foto_prefixo + F[i] + '/512fx384f'; });
  f.hidden = false; f.scrollTop = 0; void f.offsetWidth; f.classList.add('aberta');
  setTimeout(() => { if (E.s === s.id) mostraAberta(i, 800); }, espera * 0.6);
  // a foto sai da marca e pousa na ficha
  if (!cena.reduzido && !espera) {
    const [sx, sy] = cena.tela(cena.x[i], cena.y[i]), w0 = Math.max(24, cena.s[i] * cena.cam.k), alvo = cel ? { x: innerWidth / 2, y: innerHeight * 0.4 + 90, w: 200 } : { x: innerWidth - 200, y: 150, w: 300 };
    const v = document.createElement('canvas'); v.width = 256; v.height = 192; const vg = v.getContext('2d');
    if (cena.img[i]) vg.drawImage(cena.img[i], 0, 0, 256, 192); else { vg.translate(128, 100); silhueta(vg, s.classe, 240, COR[s.r], COR_ESC[s.r]); }
    Object.assign(v.style, { position: 'fixed', left: '0', top: '0', width: '256px', height: '192px', zIndex: 40, pointerEvents: 'none', transformOrigin: '0 0' });
    document.body.appendChild(v);
    const tr = (x, y, w) => `translate(${x - w / 2}px, ${y - w * 0.375}px) scale(${w / 256})`;
    v.animate([{ transform: tr(sx, sy, w0), opacity: 1 }, { transform: tr(alvo.x, alvo.y, alvo.w), opacity: 1, offset: 0.85 }, { transform: tr(alvo.x, alvo.y, alvo.w), opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' }).onfinish = () => v.remove();
  }
  await carregarSerie(); if (E.s !== s.id) return;
  pintaFichaNumeros(i);
  try { fichaVer = await versoesDe(i); } catch (e) { fichaVer = []; }
  if (E.s !== s.id) return;
  pintaVersoes(i);
}
function pintaFichaNumeros(i) {
  const s = D.S[i], f = $('#ficha'); if (!f.querySelector('.hoje')) return;
  let h;
  if (s.preco == null) h = s.lojaMin ? `<strong>${din(s.lojaMin)}</strong>é o menor anúncio nas lojas. Sem preço na Steam: ela tem teto perto de US$ 2 mil.` : `<strong>sem preço</strong>Não há venda recente na Steam.`;
  else h = `<strong>${din(s.preco)}</strong>hoje na Steam, ${D.desgastes[s.desg]}` + (s.var1 != null ? ` · <b>${s.var1 >= 0 ? 'subiu' : 'caiu'} ${pct(Math.abs((1 + s.var1) * (E.c === 'brl' ? D.cambio[D.M - 1] / D.cambio[D.M - 13] : 1) - 1))}</b> em um ano` : '') + (s.rep ? '<br>Preço repetido: menos de 3 dias de venda neste mês.' : '');
  if (s.rec) h += `<br>Recorde: <b>${din(s.rec, s.recm)}</b> em ${mesCurto(s.recm)}` + (s.preco && s.preco < s.rec ? `, hoje ${pct(1 - s.preco / s.rec)} abaixo.` : '.');
  f.querySelector('.hoje').innerHTML = h;
  // lojas
  const L = [['Steam', s.preco]].concat(D.lojas.map((n, k) => [n, s.lojas ? s.lojas[k] : null])).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
  const mx = Math.max(...L.map(x => x[1]));
  f.querySelector('.lojas').innerHTML = L.length ? L.map(([n, p], k) => `<li class="${k ? '' : 'min'}"><span>${n}</span><i style="width:${Math.max(2, (p / mx) * 100)}%"></i><span>${din(p)}</span></li>`).join('') : '<li>Sem anúncio nas lojas.</li>';
  pintaVida(i); if (fichaVer) pintaVersoes(i);
}
function pintaVida(i) {
  const s = D.S[i], cv = $('#ficha .vida'); if (!cv || !D.serie) return;
  const g = cv.getContext('2d'), W = 356, H = 150, se = D.serie, M = D.M, br = E.c === 'brl';
  g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
  const P = []; for (let m = 0; m < M; m++) { const p = se.preco(i, m); P.push(p ? p * (br ? D.cambio[m] : 1) : null); }
  const V = versaoAberta ? versaoAberta.preco.map((p, m) => (p ? p * (br ? D.cambio[m] : 1) : null)) : null;
  const todos = P.concat(V || []).filter(Boolean); if (!todos.length) return;
  let lo = Math.min(...todos), hi = Math.max(...todos); if (hi / lo < 1.5) { hi *= 1.3; lo /= 1.3; }
  const x = m => 4 + (m / (M - 1)) * (W - 84), y = v => 16 + (1 - (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (H - 44);
  g.font = '500 11px Instrument Sans, sans-serif'; g.fillStyle = '#46505B'; g.textBaseline = 'top';
  D.meses.forEach((t, m) => { if (t.endsWith('-01') && (+t.slice(0, 4)) % 4 === 2) { g.fillRect(x(m), H - 22, 1, 5); g.textAlign = 'center'; g.fillText(t.slice(0, 4), x(m), H - 14); } });
  g.fillRect(4, H - 22, W - 84, 1);
  const linha = (arr, cor, lw, rep) => {
    g.lineJoin = g.lineCap = 'round'; g.lineWidth = lw; let ant = null;
    for (let m = 0; m < M; m++) { const v = arr[m]; if (v == null) { ant = null; continue; } if (ant != null) { g.beginPath(); g.moveTo(x(m - 1), y(ant)); g.lineTo(x(m), y(v)); g.strokeStyle = cor; g.globalAlpha = rep && se.repetido(i, m) ? 0.35 : 1; g.stroke(); } ant = v; }
    g.globalAlpha = 1;
  };
  linha(P, V ? '#9AA4AE' : COR_ESC[s.r], V ? 1.5 : 2.2, true);
  if (V) linha(V, '#14171C', 2.2, false);
  const A = V || P; let ult = M - 1; while (ult > 0 && A[ult] == null) ult--;
  let rm = 0; A.forEach((v, m) => { if (v != null && (A[rm] == null || v > A[rm])) rm = m; });
  g.fillStyle = '#14171C'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 11.5px Instrument Sans, sans-serif';
  g.beginPath(); g.arc(x(ult), y(A[ult]), 3.5, 0, 7); g.fill(); g.fillText(dinCru(A[ult]), x(ult) + 7, y(A[ult]));
  if (rm !== ult && Math.abs(y(A[rm]) - y(A[ult])) > 12 || x(ult) - x(rm) > 70) { g.beginPath(); g.arc(x(rm), y(A[rm]), 3.5, 0, 7); g.fill(); g.textAlign = x(rm) > W - 170 ? 'right' : 'left'; g.textBaseline = 'bottom'; g.fillText('pico ' + dinCru(A[rm]) + ', ' + mesCurto(rm), x(rm) + (g.textAlign === 'right' ? -6 : 6), y(A[rm]) - 3); }
  g.font = '500 10.5px Instrument Sans, sans-serif'; g.fillStyle = '#46505B'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('escala log', 4, 0);
  $('#ficha .qual').textContent = versaoAberta ? `${versaoAberta.desgaste}${versaoAberta.tipo !== 'Normal' ? ', ' + versaoAberta.tipo : ''}` : D.desgastes[s.desg] + ', a mais vendida';
}
const ABREV = { 'Nova de Fábrica': 'Nova', 'Pouco Usada': 'Pouco usada', 'Testada em Campo': 'Testada', 'Bem Desgastada': 'Desgastada', 'Veterana de Guerra': 'Veterana', 'Sem desgaste': 'Única' };
function pintaVersoes(i) {
  const s = D.S[i], el = $('#ficha .versoes'); if (!el || !fichaVer) return;
  const tipos = ['Normal', 'StatTrak', 'Souvenir'].filter(t => fichaVer.some(v => v.tipo === t)), desg = D.desgastes.filter(d => fichaVer.some(v => v.desgaste === d));
  if (!fichaVer.length) { el.textContent = 'Sem versões com preço.'; return; }
  el.innerHTML = `<table><thead><tr><th scope="col">desgaste</th>${tipos.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>` + desg.map(d => `<tr><th scope="row" title="${d}">${ABREV[d]}</th>` + tipos.map(t => { const v = fichaVer.find(z => z.desgaste === d && z.tipo === t), k = fichaVer.indexOf(v), ref = t === 'Normal' && d === D.desgastes[s.desg]; return `<td class="${ref ? 'ref' : ''}">${v ? `<button type="button" data-v="${k}" aria-pressed="${versaoAberta === v}">${v.hoje ? din(v.hoje) : 'sem preço'}</button>` : ''}</td>`; }).join('') + '</tr>').join('') + '</tbody></table>';
}

// ---------- busca
function buscar(t) {
  const q = norm(t).split(' ').filter(Boolean), L = $('#achados'); if (!q.length) { L.hidden = true; return; }
  const r = D.S.filter(s => q.every(p => s.busca.includes(p))).slice(0, celular() ? 6 : 9);
  L.innerHTML = r.length ? r.map((s, k) => `<li role="option" data-i="${s.i}" aria-selected="${k === 0}"><i style="background:${COR[s.r]}"></i><span>${s.titulo}</span><em>${din(s.preco)}</em></li>`).join('') : '<li aria-disabled="true"><span>nada com esse nome</span></li>';
  L.hidden = false; $('#busca').setAttribute('aria-expanded', 'true');
}
function escolhe(i) { $('#achados').hidden = true; $('#busca').value = ''; $('#busca').blur(); aplica({ s: D.S[i].id }); }

// ---------- dica sob o cursor
function dica(i, x, y) {
  const el = $('#dica'); if (i < 0 || celular()) { el.hidden = true; return; }
  const s = D.S[i]; let extra = '';
  if (atual && atual.resumo.val && isFinite(atual.resumo.val[i]) && atual.resumo.M.id !== 'preco') extra = ' · ' + atual.resumo.M.rot + ': ' + atual.resumo.M.fmt(atual.resumo.val[i]);
  else if (E.a === 'bancada' || E.a === 'montes') extra = ' · girou ' + din(s.din);
  el.innerHTML = `${s.titulo}<small>${din(s.preco)}${extra}</small>`; el.hidden = false;
  const w = el.offsetWidth; el.style.left = Math.min(x, innerWidth - w - 30) + 'px'; el.style.top = Math.min(y, innerHeight - 70) + 'px';
}

// ---------- passeio: seis paradas, cada uma é um endereço
function paradas() {
  const red = (D.S.find(s => s.titulo === 'AK-47 | Redline') || D.S[0]).id;
  const facas = D.S.filter(s => s.c === 5).slice(0, 14).map(s => s.i.toString(36)).join('.');
  return [
    { e: { ...PADRAO }, em: '#frase', t: 'Cada foto é uma skin de verdade. Quanto maior, mais dinheiro girou em 12 meses.' },
    { e: preset('01'), em: '[data-slot="a"]', t: 'Trocou uma palavra, a coleção inteira andou. Agora em fila, da mais barata à mais cara.' },
    { e: preset('11'), em: '[data-slot="m"]', t: 'Na balança, quem caiu de um lado e quem subiu do outro. O prato mais cheio desce.' },
    { e: preset('15'), em: '#legenda', acima: true, t: 'Uma raia por raridade. As cores nunca mudam e a legenda filtra.' },
    { e: { ...preset('13'), s: red }, em: '#busca', t: 'Ache a sua skin e abra a ficha: a vida inteira do preço, versões e lojas.' },
    { e: { ...PADRAO, l: facas }, em: '#laco', acima: true, t: 'Com o laço você pega um punhado e compara quanto valia com quanto vale.' },
  ];
}
function bilhete(html, alvo, modo) {
  const b = $('#bilhete'); b.innerHTML = html; b.hidden = false; b.classList.toggle('semponta', modo === 'base' || celular());
  const w = b.offsetWidth, h = b.offsetHeight;
  if (celular()) { b.style.left = '14px'; b.style.top = Math.max(60, innerHeight - h - 116) + 'px'; return; }
  if (modo === 'base') { b.style.left = Math.round((innerWidth - (E.s ? 400 : 0) - w) / 2) + 'px'; b.style.top = innerHeight - h - 66 + 'px'; return; }
  const r = alvo.getBoundingClientRect(), piso = alvo.closest('#frase') ? $('#texto').getBoundingClientRect().bottom : r.bottom;
  b.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px'; b.style.top = Math.min(innerHeight - h - 12, piso + 14) + 'px';
}
async function vaiParada(k) {
  const P = passeio.lista; if (k >= P.length) return fimPasseio(true);
  passeio.k = k; const p = P[k]; $('#bilhete').hidden = true;
  await aplica({ ...p.e, c: p.e.c || E.c }, { push: false });
  setTimeout(() => { if (!passeio || passeio.k !== k) return; bilhete(`<span class="n">${k + 1} de ${P.length}</span>${p.t}<div><button type="button" class="forte" data-acao="segue">${k === P.length - 1 ? 'agora é com você' : 'seguir'}</button><button type="button" data-acao="sai">sair do passeio</button></div>`, null, 'base'); document.querySelectorAll('.pulso').forEach(x => x.classList.remove('pulso')); const al = document.querySelector(p.em); if (al) { void al.offsetWidth; al.classList.add('pulso'); } $('#bilhete .forte').focus({ preventScroll: true }); }, cena.reduzido ? 50 : 900);
}
function comecaPasseio() { fechaTudo(); passeio = { lista: paradas(), k: 0 }; document.body.classList.add('passeando'); chaveAnt = ''; vaiParada(0); }
function fimPasseio(completo) { passeio = null; $('#bilhete').hidden = true; document.body.classList.remove('passeando'); chaveAnt = ''; if (completo) aplica({ ...PADRAO, c: E.c }, { push: true }); else aplica({}, { push: true, dur: 500 }); }
function convite() {
  if (passeio || location.search) return;
  const p = document.querySelector('[data-slot="a"]'); if (!p) return; p.classList.add('pulso');
  bilhete(`Toque numa palavra grifada: a coleção inteira se arruma.<div><button type="button" class="forte" data-acao="passeio">ver o passeio de 1 minuto</button><button type="button" data-acao="fecha">explorar</button></div>`, p);
}

// ---------- ligações
function liga() {
  const F = $('#frase'), R = $('#roda');
  F.addEventListener('click', e => { const b = e.target.closest('.pal'); if (!b) return; if (b.getAttribute('aria-expanded') === 'true') fechaTudo(); else abreRoda(b); fechaConvite(); });
  F.addEventListener('wheel', e => { const b = e.target.closest('.pal'); if (!b) return; e.preventDefault(); const agora = performance.now(); if (agora - (F._r || 0) < 260) return; F._r = agora; fechaTudo(); gira(b.dataset.slot, e.deltaY > 0 ? 1 : -1); fechaConvite(); }, { passive: false });
  F.addEventListener('keydown', e => { const b = e.target.closest('.pal'); if (!b) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); gira(b.dataset.slot, e.key === 'ArrowDown' ? 1 : -1); } });
  R.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const slot = R.dataset.slot; fechaTudo(); troca(slot, b.dataset.id); const p = F.querySelector(`[data-slot="${slot}"]`); if (p) p.focus({ preventScroll: true }); });
  const setas = (cx, e) => { const bs = [...cx.querySelectorAll('button')], k = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[(k + 1) % bs.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); bs[(k - 1 + bs.length) % bs.length].focus(); } };
  R.addEventListener('keydown', e => setas(R, e)); $('#lista').addEventListener('keydown', e => setas($('#lista'), e));
  $('#assuntos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { abreLista(b); fechaConvite(); } });
  $('#lista').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fechaTudo(); aplica({ ...preset(b.dataset.p), s: '', l: E.l, r: '' }); });
  $('#legenda').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const r = +b.dataset.r; let set = E.r ? new Set(E.r.split('.').map(Number)) : null;
    if (e.shiftKey || e.ctrlKey || e.metaKey) { if (!set) set = new Set([0, 1, 2, 3, 4, 5, 6, 7]); set.has(r) ? set.delete(r) : set.add(r); if (r === 5) set.has(5) ? set.add(7) : set.delete(7); }
    else if (set && set.has(r) && set.size <= 2) set = null; else set = new Set(r === 5 ? [5, 7] : [r]);
    aplica({ r: !set || set.size >= 8 || !set.size ? '' : [...set].sort().join('.') });
  });
  $('#laco').addEventListener('click', () => { const on = cena.modo !== 'laco'; cena.modo = on ? 'laco' : 'mao'; $('#laco').setAttribute('aria-pressed', on); $('#bancada').style.cursor = on ? 'crosshair' : 'grab'; if (on && celular()) bilhete('Desenhe com o dedo em volta das skins que quer comparar.<div><button type="button" data-acao="fecha">entendi</button></div>', null, 'base'); });
  $('#punhado').addEventListener('click', e => { if (e.target.closest('.solta')) aplica({ l: '' }); else if (e.target.closest('.per')) { const k = PER.indexOf(PER.includes(E.d) ? E.d : 'ano'); aplica({ d: PER[(k + 1) % PER.length], p: E.m === 'subiu' && acha(ARRANJO, E.a).usa === 'm' ? '' : E.p }); } });
  $('#moeda').addEventListener('click', () => aplica({ c: E.c === 'usd' ? 'brl' : 'usd' }));
  $('#passeio').addEventListener('click', comecaPasseio);
  $('#sobre').addEventListener('click', () => $('#feito').showModal());
  $('#resposta').addEventListener('click', e => { const b = e.target.closest('.lim'); if (!b) return; const a = $('#aviso'); a.hidden = !a.hidden; b.setAttribute('aria-expanded', !a.hidden); });
  $('#bilhete').addEventListener('click', e => { const a = e.target.closest('button'); if (!a) return; const ac = a.dataset.acao; if (ac === 'segue') vaiParada(passeio.k + 1); else if (ac === 'sai') fimPasseio(false); else if (ac === 'passeio') comecaPasseio(); else fechaConvite(); });
  $('#ficha').addEventListener('click', e => {
    if (e.target.closest('.fecha')) return aplica({ s: '' });
    const b = e.target.closest('[data-v]'); if (b && fichaVer) { const v = fichaVer[+b.dataset.v]; versaoAberta = versaoAberta === v ? null : v; pintaVersoes(cena.aberta); pintaVida(cena.aberta); }
  });
  const B = $('#busca'), L = $('#achados');
  B.addEventListener('input', () => buscar(B.value)); B.addEventListener('focus', () => { fechaConvite(); if (B.value) buscar(B.value); });
  B.addEventListener('keydown', e => {
    const its = [...L.querySelectorAll('li[data-i]')], k = its.findIndex(li => li.getAttribute('aria-selected') === 'true');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!its.length) return; its.forEach(li => li.setAttribute('aria-selected', 'false')); its[(k + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length].setAttribute('aria-selected', 'true'); }
    else if (e.key === 'Enter' && its.length) { e.preventDefault(); escolhe(+its[Math.max(0, k)].dataset.i); }
  });
  L.addEventListener('pointerdown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); escolhe(+li.dataset.i); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#roda').hidden || !$('#lista').hidden || !$('#achados').hidden) { const ab = document.querySelector('.pal[aria-expanded="true"], #assuntos [aria-expanded="true"]'); fechaTudo(); if (ab) ab.focus(); } else if (passeio) fimPasseio(false); else if (!$('#bilhete').hidden) fechaConvite(); else if (E.s) aplica({ s: '' }); else if (E.l) aplica({ l: '' }); }
    else if (e.key === '/' && document.activeElement !== B) { e.preventDefault(); B.focus(); }
    else if (e.key === 'ArrowRight' && passeio && document.activeElement.closest('#bilhete')) vaiParada(passeio.k + 1);
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#roda, #lista, .pal, #assuntos, .busca')) fechaTudo(); });
  addEventListener('popstate', () => { fechaTudo(); if (passeio) { passeio = null; $('#bilhete').hidden = true; } aplica(lerURL(), { push: false }); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { chaveAnt = ''; fechaTudo(); aplica({}, { push: false, dur: 0 }); }, 180); });
}
function fechaConvite() { if (!passeio) { $('#bilhete').hidden = true; document.querySelectorAll('.pulso').forEach(p => p.classList.remove('pulso')); } }

// ---------- começo
async function inicia() {
  await carregar();
  let vT;
  cena = new Cena($('#bancada'), {
    abre: i => aplica({ s: E.s === D.S[i].id ? '' : D.S[i].id }),
    vazio: () => { if (E.s) aplica({ s: '' }); },
    hover: dica,
    laco: ids => { if (!passeio) $('#bilhete').hidden = true; carregarSerie().then(() => aplica({ l: ids.slice(0, 400).map(i => i.toString(36)).join('.') })); if (celular()) { cena.modo = 'mao'; $('#laco').setAttribute('aria-pressed', 'false'); } },
    camera: () => { clearTimeout(vT); vT = setTimeout(() => { if (cena.camPara || cena.movendo) return; const a = cena.ajuste(), c = cena.cam; const perto = Math.abs(Math.log(c.k / a.k)) < 0.02 && Math.abs(c.x - a.x) * c.k < 6 && Math.abs(c.y - a.y) * c.k < 6; E.v = perto || E.s ? '' : [c.x.toFixed(1), c.y.toFixed(1), c.k.toPrecision(4)].join(','); gravaURL(false); }, 350); },
  });
  window.__cena = cena; window.__estado = () => E;
  liga();
  E = lerURL(); const direto = !!location.search;
  pintaFrase(); pintaResposta(null); medePalco(); cena.espalha();
  await aplica({}, { push: false, dur: direto ? 900 : 1700, inicial: true });
  document.body.classList.add('pronto');
  carregarSerie();
  if (!direto) setTimeout(convite, cena.reduzido ? 300 : 2300);
}
inicia();
