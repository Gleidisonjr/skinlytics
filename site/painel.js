'use strict';
/* Base compartilhada, palco, ficha e parede de skins. As análises ficam em analises.js. */
const $ = id => document.getElementById(id);
const num = (v, casas = 0) => v.toLocaleString('pt-BR', {minimumFractionDigits: casas, maximumFractionDigits: casas});
const pct = (v, casas = 0) => num(Math.abs(v) * 100, casas) + '%';
const comSinal = (v, casas = 0) => (Math.abs(v * 100) < .5 * 10 ** -casas ? '' : v > 0 ? '+' : '−') + pct(v, casas);
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const data = (iso, op = {day: 'numeric', month: 'long', year: 'numeric'}) => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', op);
const curta = iso => data(iso, {day: 'numeric', month: 'short'}).replace('.', '').replace(' de ', ' ');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
const imagem = (u, t) => `${u}/${t}`;

const DESGASTE = [null, 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const LIMITES = [0, .07, .15, .38, .45, 1];
// nome em português, cor do jogo e cor do texto sobre ela
const RARIDADE = {
  'Rara especial': ['Rara especial', '#e5ad2f', '#14171c'], 'Contraband': ['Contrabandeado', '#d9811c', '#14171c'],
  'Covert': ['Oculto', '#d92f3c', '#fff'], 'Classified': ['Secreto', '#bd1fd0', '#fff'], 'Restricted': ['Restrito', '#7434dd', '#fff'],
  'Mil-Spec Grade': ['Nível Militar', '#3552e0', '#fff'], 'Industrial Grade': ['Nível Industrial', '#6fa6e2', '#14171c'],
  'Consumer Grade': ['Nível Consumidor', '#b4c4d8', '#14171c'],
};
const LOJA = {skinport: 'Skinport', csfloat: 'CSFloat', market_csgo: 'Market.CSGO', waxpeer: 'Waxpeer', lis_skins: 'LIS-SKINS'};
const TIPO = {'Rifles': 'Fuzis', 'Pistols': 'Pistolas', 'SMGs': 'Submetralhadoras', 'Knives': 'Facas', 'Gloves': 'Luvas', 'Heavy': 'Armas pesadas', 'Equipment': 'Equipamento'};
const VERSAO = ['Comum', 'StatTrak', 'Souvenir'];
// posições de cada versão em skins.json
const [D, V, PRECO, JANELA, V90, VAR, REF, OFERTA, STEAM, STEAMDIA] = [...Array(10).keys()];

let S, R, mini, moeda = 'usd';
const estado = {skin: null, versao: 0, float: .2, limite: 24};
const dinheiro = (c, casas) => {
  if (c == null) return 'sem dado';
  const v = c / 100 * (moeda === 'brl' ? R.dolar[1] : 1);
  return (v < 0 ? '−' : '') + (moeda === 'brl' ? 'R$' : 'US$') + '\u00a0' + num(Math.abs(v), casas ?? (Math.abs(v) < 1000 ? 2 : 0));
};
const nome = s => s.p ? `${s.a} ${s.p}` : s.a;
const cor = g => RARIDADE[g][1], corTexto = g => RARIDADE[g][2];
const armas = new Map();
const arma = a => { const k = slug(a); if (!armas.has(k)) armas.set(k, fetch(`dados/armas/${k}.json`).then(r => r.ok ? r.json() : null).catch(() => null)); return armas.get(k); };
const principal = s => s.v.reduce((a, b) => (b[V90] ?? 0) > (a[V90] ?? 0) ? b : a);
const daVersao = () => estado.skin.v.filter(v => v[V] === estado.versao);
const faixaDe = f => { let i = 1; while (i < 5 && f >= LIMITES[i]) i++; return i; };
const atual = () => { const vs = daVersao(); return vs.find(v => v[D] == null) ?? vs.find(v => v[D] === faixaDe(estado.float)); };
// meio da parte da faixa que a skin realmente alcança
function centro(s, d) {
  const a = Math.max(LIMITES[d - 1], s.f[0] ?? 0), b = Math.min(LIMITES[d], s.f[1] ?? 1);
  return a < b ? (a + b) / 2 : (LIMITES[d - 1] + LIMITES[d]) / 2;
}

/* ---------- gráfico de linha, usado em toda a página ---------- */
function grafico(alvo, {pontos, banda, altura = 280, eixoY, eixoX, dica, traco = 'currentColor', refs = [], cortes = [], topo, chao, furo = Infinity, aoFocar, esquerda = 62}) {
  const L = alvo.clientWidth, base = altura - 34, esq = L < 520 && esquerda < 70 ? Math.min(esquerda, 44) : esquerda;
  if (pontos.length < 2) { alvo.innerHTML = '<p class="vazio">Ainda não há leituras suficientes para um gráfico desta versão.</p>'; alvo.foca = null; return null; }
  const ys = pontos.map(p => p[1]).concat(banda ? banda.flatMap(b => [b[1], b[2]]) : []), x0 = pontos[0][0], x1 = pontos.at(-1)[0];
  let lo = chao ?? Math.min(...ys), hi = topo ?? Math.max(...ys);
  if (chao == null) lo = Math.max(0, lo - (hi - lo) * .1); if (topo == null) hi += (hi - lo) * .06;
  const x = v => esq + (v - x0) / (x1 - x0) * (L - esq - 10), y = v => base - (limita(v, lo, hi) - lo) / (hi - lo || 1) * (base - 14);
  const passo = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10((hi - lo) / 4))).find(k => k >= (hi - lo) / 4.5) ?? (hi - lo) / 4;
  let s = `<svg height="${altura}" aria-hidden="true">`;
  for (let v = Math.ceil(lo / passo) * passo; v <= hi + 1e-9; v += passo) s += `<line x1="${esq}" x2="${L}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".18"/><text x="${esq - 10}" y="${y(v) + 5}" text-anchor="end">${eixoY(v)}</text>`;
  cortes.forEach(([v, r]) => s += `<line x1="${x(v)}" x2="${x(v)}" y1="6" y2="${base}" stroke="currentColor" opacity=".4"/>${r ? `<text x="${x(v) + 7}" y="18">${r}</text>` : ''}`);
  if (banda) s += `<path d="M${banda.map(b => `${x(b[0])},${y(b[2])}`).join('L')}L${[...banda].reverse().map(b => `${x(b[0])},${y(b[1])}`).join('L')}Z" fill="currentColor" opacity=".2"/>`;
  refs.forEach(([v, r]) => s += `<line x1="${esq}" x2="${L}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-dasharray="5 6"/><text x="${L}" y="${y(v) - 9}" text-anchor="end">${r}</text>`);
  let cheio = '', vago = '';
  pontos.forEach((p, i) => { const q = pontos[i - 1], c = `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`; if (q && p[0] - q[0] > furo) { vago += `M${x(q[0])},${y(q[1])}L${c}`; cheio += 'M' + c; } else cheio += (i ? 'L' : 'M') + c; });
  s += `<path d="${cheio}" fill="none" stroke="${traco}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>${vago ? `<path d="${vago}" fill="none" stroke="${traco}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>` : ''}`;
  let ocupado = -99;
  eixoX.forEach(([v, r]) => { // rótulo que encostaria no anterior não aparece
    if (v < x0 || v > x1) return; const px = x(v), t = r.length * 8, ini = px < esq + 22 ? px : px > L - 34 ? px - t : px - t / 2; if (ini < ocupado + 10) return; ocupado = ini + t; s += `<text x="${px}" y="${altura - 6}" text-anchor="${px < esq + 22 ? 'start' : px > L - 34 ? 'end' : 'middle'}">${r}</text>`; });
  alvo.innerHTML = s + `<g class="extra"></g><g class="mira" visibility="hidden"><line y1="6" y2="${base}" stroke="currentColor"/><circle r="7" fill="${traco}" stroke="currentColor" stroke-width="2"/></g></svg><div class="dica" hidden></div>`;
  const mira = alvo.querySelector('.mira'), caixa = alvo.querySelector('.dica'); let foco = null;
  alvo.foca = i => {
    foco = i; mira.setAttribute('visibility', i == null ? 'hidden' : 'visible'); caixa.hidden = i == null || !dica; aoFocar?.(i); if (i == null) return;
    const p = pontos[i], px = x(p[0]);
    mira.firstChild.setAttribute('x1', px); mira.firstChild.setAttribute('x2', px); mira.lastChild.setAttribute('cx', px); mira.lastChild.setAttribute('cy', y(p[1]));
    if (dica) { caixa.innerHTML = dica(i); caixa.style.left = limita(px, 92, L - 92) + 'px'; }
  };
  alvo.aponta = e => { const px = e.clientX - alvo.getBoundingClientRect().left; let m = 0; pontos.forEach((p, i) => { if (Math.abs(x(p[0]) - px) < Math.abs(x(pontos[m][0]) - px)) m = i; }); alvo.foca(m); };
  alvo.anda = n => alvo.foca(foco == null ? (n > 0 ? 0 : pontos.length - 1) : limita(foco + n, 0, pontos.length - 1));
  if (!alvo.dataset.ligado) {
    alvo.dataset.ligado = 1;
    ['pointermove', 'pointerdown'].forEach(t => alvo.addEventListener(t, e => alvo.foca && alvo.aponta(e)));
    ['pointerleave', 'blur'].forEach(t => alvo.addEventListener(t, () => alvo.foca?.(null)));
    alvo.addEventListener('keydown', e => { const n = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (n && alvo.foca) { e.preventDefault(); alvo.anda(n); } });
  }
  return {x, y, base, extra: alvo.querySelector('.extra')};
}

/* ---------- palco ---------- */
// Sorteio com semente fixa: os riscos são sempre os mesmos e só aumentam com o float
function sorteio(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function riscos() {
  const c = $('riscos'), k = Math.min(2, devicePixelRatio), L = c.clientWidth, A = c.clientHeight, g = c.getContext('2d');
  if (c.width !== Math.round(L * k) || c.height !== Math.round(A * k)) { c.width = L * k; c.height = A * k; }
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, L, A);
  if (daVersao().some(v => v[D] == null)) return;
  const f = estado.float, r = sorteio(7), claro = corTexto(estado.skin.g) === '#fff' ? '255,255,255' : '20,23,28';
  g.lineCap = 'round';
  for (let i = 0, n = Math.round(620 * f ** .85 * Math.min(1, L / 1100 + .25)); i < n; i++) {
    const x = r() * L, y = r() * A, a = -.42 + (r() - .5) * (r() < .16 ? 3 : .55), t = 20 + r() ** 3 * 460 * (.5 + f), e = (r() - .5) * 26, o = .08 + r() ** 2 * (.25 + f * .4);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * t / 2 + e, y + Math.sin(a) * t / 2 - e, x + Math.cos(a) * t, y + Math.sin(a) * t);
    g.strokeStyle = `rgba(${claro},${o})`; g.lineWidth = .5 + r() ** 4 * 3.4; g.stroke();
  }
  for (let i = 0, n = Math.round(150 * Math.max(0, f - .3) ** 1.1); i < n; i++) { // lascas
    const x = r() * L, y = r() * A, t = 3 + r() ** 3 * 30, a0 = r() * 6.3;
    g.beginPath(); for (let j = 0; j < 7; j++) { const a = a0 + j / 7 * 6.283, q = t * (.35 + r() * .75); g.lineTo(x + Math.cos(a) * q * 1.7, y + Math.sin(a) * q); }
    g.fillStyle = `rgba(20,23,28,${.12 + r() * .2})`; g.fill();
  }
}
function ajustaNome() {
  const s = $('nome').querySelector('span'), L = $('cena').clientWidth, celular = innerWidth <= 700;
  s.style.fontSize = '200px';
  s.style.fontSize = Math.min(celular ? 104 : Math.min(250, innerHeight * .27), (celular ? L : L * .57) / s.offsetWidth * 200) + 'px';
  s.style.marginBottom = /[gjpqyQÇç,]/.test(s.textContent) ? '.13em' : ''; // letras que descem não encostam no preço
}
function abre(s, {versao, desgaste, rola, de} = {}) {
  const antes = estado.skin; estado.skin = s;
  const tem = [...new Set(s.v.map(v => v[V]))].sort();
  estado.versao = tem.includes(versao) ? versao : principal(s)[V];
  const vs = daVersao(), alvo = vs.find(v => v[D] && v[D] === desgaste) ?? vs.reduce((a, b) => (b[V90] ?? 0) > (a[V90] ?? 0) ? b : a);
  if (alvo[D]) estado.float = centro(s, alvo[D]);
  const [rotulo, fundo, texto] = RARIDADE[s.g], raiz = document.documentElement.style, onda = $('onda');
  if (antes && !calmo && antes.g !== s.g) { // a cor nova nasce onde a pessoa tocou, por cima da antiga
    const q = $('palco').getBoundingClientRect(), o = de?.getBoundingClientRect(); const ant = $('palco').cloneNode(false);
    ant.className = 'onda'; ant.style.cssText = `background:${cor(antes.g)};z-index:-3`; ant.removeAttribute('id'); $('palco').prepend(ant); setTimeout(() => ant.remove(), 800);
    onda.style.setProperty('--ox', (o ? o.left + o.width / 2 - q.left : q.width * .7) + 'px'); onda.style.setProperty('--oy', (o ? limita(o.top + o.height / 2 - q.top, 0, q.height) : q.height * .4) + 'px');
    onda.classList.remove('vai'); void onda.offsetWidth; onda.classList.add('vai'); $('palco').style.background = 'none'; setTimeout(() => $('palco').style.background = '', 780);
  }
  onda.style.background = fundo; raiz.setProperty('--r', fundo); raiz.setProperty('--rt', texto);
  document.querySelector('meta[name=theme-color]').content = fundo;
  $('palco').classList.toggle('tinta', texto !== '#fff');
  $('rar').textContent = `${rotulo}${s.o ? `, ${s.o}` : ''}`;
  $('nome').innerHTML = `<small>${s.p ? s.a : TIPO[s.c] ?? ''}</small><span>${s.p ?? s.a}</span>`;
  $('versoes').innerHTML = tem.length < 2 ? '' : tem.map(t => `<button type="button" data-v="${t}">${VERSAO[t]}</button>`).join('');
  $('fita').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === s.i));
  ajustaNome(); pinta();
  if (rola) $('palco').scrollIntoView();
}
function pinta() {
  const s = estado.skin, vs = daVersao(), v = atual(), semDesgaste = vs.some(x => x[D] == null), d = semDesgaste ? null : faixaDe(estado.float);
  $('versoes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === estado.versao));
  $('preco').textContent = v?.[PRECO] ? dinheiro(v[PRECO]) : 'Poucas vendas';
  const ref = vs.find(x => x[D] === 3);
  let frase = v?.[PRECO] ? `Mediana das vendas dos últimos ${v[JANELA]} dias` : v ? 'Menos de três vendas em 90 dias, então não há preço confiável' : 'Esta skin não existe com esse desgaste';
  if (v?.[PRECO] && ref?.[PRECO] && d !== 3) { const k = v[PRECO] / ref[PRECO]; frase += k >= 2 ? `, ${num(k, 1)} vezes o preço em Testada em Campo` : Math.abs(k - 1) < .005 ? ', igual ao preço em Testada em Campo' : `, ${pct(k - 1)} ${k > 1 ? 'acima' : 'abaixo'} de Testada em Campo`; }
  $('apoio').textContent = frase + '.';
  $('medidor').hidden = semDesgaste;
  if (!semDesgaste) {
    const max = Math.max(1, ...vs.map(x => x[PRECO] ?? 0));
    $('degraus').innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => {
      const x = vs.find(y => y[D] === i), w = (LIMITES[i] - LIMITES[i - 1]) * 1000 - 3; if (!x) return '';
      const h = x[PRECO] ? Math.max(1.5, x[PRECO] / max * 98) : 14;
      return `<rect data-d="${i}" class="${i === d ? 'on' : ''} ${x[PRECO] ? '' : 'sem'}" x="${LIMITES[i - 1] * 1000}" y="${100 - h}" width="${w}" height="${h}" vector-effect="non-scaling-stroke"/>`;
    }).join('')}</svg>`;
    $('float').value = estado.float; $('float').setAttribute('aria-valuetext', `Float ${num(estado.float, 2)}, ${DESGASTE[d]}`);
    $('faixas').innerHTML = [1, 2, 3, 4, 5].map(i => { const x = vs.find(y => y[D] === i); return `<button type="button" data-d="${i}" aria-pressed="${i === d}" ${x ? '' : 'disabled'}><b>${x ? x[PRECO] ? dinheiro(x[PRECO]).replace('\u00a0', '&nbsp;</i>').replace(/^/, '<i>') : 'Poucas vendas' : 'Não existe'}</b><span>${DESGASTE[i]}</span></button>`; }).join('');
  }
  riscos();
  $('t-ficha').textContent = `${nome(s)}${estado.versao ? ' ' + VERSAO[estado.versao] : ''}${d ? ', ' + DESGASTE[d] : ''}`;
  foto(s, d ?? 0); ficha(s, d ?? 0);
  const p = new URLSearchParams({skin: slug(nome(s)), ...(d && {d}), ...(estado.versao && {v: estado.versao}), ...(moeda === 'brl' && {moeda})});
  history.replaceState(null, '', '?' + p + location.hash);
}
async function foto(s, d) {
  const im = $('foto'), a = await arma(s.a), url = a?.imagens[s.i]?.[d] ?? mini?.[s.i];
  if (s !== estado.skin || !url || im.dataset.u === url) return;
  const mesma = im.dataset.s === String(s.i); im.dataset.u = url; im.dataset.s = s.i; im.alt = `${nome(s)}${d ? ', ' + DESGASTE[d] : ''}`;
  if (!mesma) im.classList.add('saiu');
  const nova = new Image(); nova.onload = () => { if (im.dataset.u === url) { im.src = nova.src; im.classList.remove('saiu'); } }; nova.src = imagem(url, '512fx384f');
}
async function ficha(s, d) {
  const a = await arma(s.a); if (s !== estado.skin || d !== (daVersao().some(v => v[D] == null) ? 0 : faixaDe(estado.float))) return;
  const k = `${estado.versao}.${d}`, longo = a?.longo[s.i]?.[k] ?? [], curto = (a?.skinport[s.i]?.[k]?.length ?? 0) >= 15 ? a.skinport[s.i][k] : a?.steam[s.i]?.[k] ?? [];
  if (longo.length >= 6) {
    const mes = m => new Date(2013, 7 + m, 15), anos = [...Array(14)].map((_, i) => [(2014 + i - 2013) * 12 - 7, String(2014 + i)]).filter((_, i) => $('serie').clientWidth > 620 || i % 2 === 0);
    $('t-serie').textContent = 'Preço mediano de venda na Steam, mês a mês';
    $('n-serie').innerHTML = 'Vendas concluídas até junho de 2026, em um <a href="https://github.com/open-data-benchmarks/cs2-skin-market-price-history-2013-2026">conjunto de dados aberto</a>.';
    const cur = longo.at(-1)[0] - longo[0][0] < 30 ? longo.filter((_, i) => i % Math.ceil(longo.length / 5) === 0).map(p => [p[0], mes(p[0]).toLocaleDateString('pt-BR', {month: 'short', year: '2-digit'}).replace('. de ', ' ').replace('.', '')]) : anos;
    grafico($('serie'), {pontos: longo, altura: 330, chao: 0, eixoY: v => dinheiro(v, 0), eixoX: cur, dica: i => `<b>${dinheiro(longo[i][1])}</b>${mes(longo[i][0]).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})}`, furo: 2, esquerda: 82});
  } else {
    const dia = n => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);
    $('t-serie').textContent = 'Menor anúncio na Steam desde outubro';
    $('n-serie').innerHTML = curto.length > 1 ? 'Trecho pontilhado é período sem leitura. <a href="https://tastyrock.com">Data by TastyRock</a>' : '';
    grafico($('serie'), {pontos: curto, altura: 330, eixoY: v => dinheiro(v, v < 1000 ? 2 : 0), eixoX: curto.filter((_, i) => i % Math.ceil(curto.length / 4) === 0).map(p => [p[0], curta(dia(p[0]))]), dica: i => `<b>${dinheiro(curto[i][1])}</b>${data(dia(curto[i][0]))}`, furo: 9, esquerda: 82});
  }
  const ps = Object.keys(LOJA).map((l, i) => [LOJA[l], a?.lojas[s.i]?.[k]?.[i]]).sort((x, y) => (x[1] ?? 1e12) - (y[1] ?? 1e12)), max = Math.max(...ps.map(p => p[1] ?? 0));
  $('onde').innerHTML = ps.map(([l, c], i) => `<li class="${c == null ? 'sem' : i ? '' : 'melhor'}"><span>${l}</span><i style="--w:${c ? c / max * 100 : 0}%"></i><span>${c == null ? 'nenhuma à venda' : dinheiro(c)}</span></li>`).join('');
  const v = atual(), tem = ps.filter(p => p[1]);
  $('n-onde').textContent = tem.length > 1 ? `Menor anúncio de cada loja em ${data(R.dia, {day: 'numeric', month: 'long'})}, sem taxas. Da mais barata para a mais cara são ${dinheiro(tem.at(-1)[1] - tem[0][1])} de diferença.${v?.[V90] ? ` Na Skinport houve ${num(v[V90])} vendas em 90 dias.` : ''}` : '';
}

/* ---------- busca, fita e parede ---------- */
let achados = [], marcado = -1;
function procura(texto) { const ps = semAcento(texto).replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean); return ps.length ? S.filter(s => ps.every(p => s.busca.includes(p))) : S; }
function mostraAchados() {
  const t = $('busca').value.trim(), l = $('achados');
  achados = t ? procura(t).slice().sort((a, b) => b.vendas - a.vendas).slice(0, 8) : []; marcado = -1;
  l.innerHTML = achados.map((s, i) => `<li role="option" id="a${i}" data-i="${i}" aria-selected="false"><i class="cor" style="--c:${cor(s.g)}"></i><b>${nome(s)}</b><span>${dinheiro(principal(s)[REF])}</span></li>`).join('') || '<li aria-disabled="true">Nenhuma skin com esse nome. Tente em inglês, como no jogo.</li>';
  l.hidden = !t; $('busca').setAttribute('aria-expanded', !l.hidden);
}
function fecha() { $('achados').hidden = true; $('busca').setAttribute('aria-expanded', false); $('busca').removeAttribute('aria-activedescendant'); }
function escolhe(s) { $('busca').value = ''; fecha(); abre(s, {de: $('busca')}); }
function fita() {
  $('fita').innerHTML = S.slice().sort((a, b) => b.vendas - a.vendas).slice(0, 30).map(s => `<button type="button" data-i="${s.i}" aria-label="${nome(s)}" style="--c:${cor(s.g)};--ct:${corTexto(s.g)}">${mini ? `<img alt="" loading="lazy" src="${imagem(mini[s.i], '256fx192f')}">` : ''}<b>${s.p ?? s.a}</b><small>${s.a}</small></button>`).join('');
}
const ORDEM = {
  vendas: (a, b) => b.vendas - a.vendas, caro: (a, b) => (b.ref ?? -1) - (a.ref ?? -1), barato: (a, b) => (a.ref ?? 1e12) - (b.ref ?? 1e12),
  sobe: (a, b) => (principal(b)[VAR] ?? -9) - (principal(a)[VAR] ?? -9), cai: (a, b) => (principal(a)[VAR] ?? 9) - (principal(b)[VAR] ?? 9),
};
function parede() {
  const cat = $('f-cat').value, g = $('f-grupo').value, p = $('f-preco').value, [lo, hi] = p ? p.split('-').map(Number) : [];
  const l = procura($('f-nome').value).filter(s => (!cat || s.c === cat) && (!g || s.g === g) && (!p || s.ref >= lo && s.ref < hi)).sort(ORDEM[$('f-ordem').value]);
  $('parede').innerHTML = l.slice(0, estado.limite).map(s => { const x = principal(s)[VAR];
    return `<button type="button" class="tijolo" data-i="${s.i}" style="--c:${cor(s.g)};--ct:${corTexto(s.g)}">${mini ? `<img alt="" loading="lazy" src="${imagem(mini[s.i], '330fx192f')}">` : ''}<span class="t1"><small>${s.p ? s.a : TIPO[s.c] ?? ''}</small>${s.p ?? s.a}</span><span class="t2"><b>${s.ref ? dinheiro(s.ref) : 'poucas vendas'}</b>${x == null ? '' : `<span style="position:static">${comSinal(x) || '0%'}</span>`}</span></button>`; }).join('');
  $('conta').textContent = `${num(l.length)} ${l.length === 1 ? 'skin' : 'skins'}. A porcentagem compara a última semana com 90 dias.`;
  $('vazio').hidden = l.length > 0; $('mais').hidden = l.length <= estado.limite;
}
function trocaMoeda() {
  document.querySelectorAll('.moeda button').forEach(b => b.setAttribute('aria-pressed', b.dataset.moeda === moeda));
  const o = $('f-preco').options, f = c => dinheiro(c, 0); o[1].text = `Até ${f(500)}`; o[2].text = `${f(500)} a ${f(2500)}`; o[3].text = `${f(2500)} a ${f(10000)}`; o[4].text = `Acima de ${f(10000)}`;
}

function eventos() {
  document.querySelector('.moeda').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; moeda = b.dataset.moeda; trocaMoeda(); pinta(); parede(); Analises.moeda(); });
  $('versoes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { estado.versao = +b.dataset.v; if (!atual()) estado.float = centro(estado.skin, daVersao()[0][D] ?? 3); pinta(); } });
  $('float').addEventListener('input', e => { const antes = faixaDe(estado.float); estado.float = +e.target.value; if (faixaDe(estado.float) !== antes) pinta(); else riscos(); });
  const porFaixa = e => { const b = e.target.closest('[data-d]'); if (b && !b.disabled) { estado.float = centro(estado.skin, +b.dataset.d); pinta(); $('faixas').querySelector(`[data-d="${b.dataset.d}"]`).focus({preventScroll: true}); } };
  $('faixas').addEventListener('click', porFaixa); $('degraus').addEventListener('click', porFaixa);
  if (!calmo) $('palco').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const q = $('palco').getBoundingClientRect(), im = $('foto').style; im.setProperty('--ry', ((e.clientX - q.left) / q.width - .5) * 26 + 'deg'); im.setProperty('--rx', -((e.clientY - q.top) / q.height - .5) * 18 + 'deg'); });
  const b = $('busca');
  b.addEventListener('input', mostraAchados); b.addEventListener('focus', () => b.value && mostraAchados()); b.addEventListener('blur', () => setTimeout(fecha, 150));
  b.addEventListener('keydown', e => {
    const n = {ArrowDown: 1, ArrowUp: -1}[e.key];
    if (n && achados.length) { e.preventDefault(); marcado = (marcado + n + achados.length) % achados.length; [...$('achados').children].forEach((l, i) => l.setAttribute('aria-selected', i === marcado)); b.setAttribute('aria-activedescendant', 'a' + marcado); $('a' + marcado).scrollIntoView({block: 'nearest'}); }
    else if (e.key === 'Enter') { e.preventDefault(); const s = achados[Math.max(0, marcado)]; if (s) escolhe(s); } else if (e.key === 'Escape') fecha();
  });
  document.querySelector('.busca').addEventListener('submit', e => e.preventDefault());
  $('achados').addEventListener('pointerdown', e => { const l = e.target.closest('[data-i]'); if (l) { e.preventDefault(); escolhe(achados[+l.dataset.i]); } });
  $('fita').addEventListener('click', e => { const f = e.target.closest('button'); if (f) abre(S[+f.dataset.i], {de: f, rola: $('palco').getBoundingClientRect().bottom < innerHeight * .7}); });
  $('parede').addEventListener('click', e => { const t = e.target.closest('.tijolo'); if (t) abre(S[+t.dataset.i], {rola: true}); });
  $('filtros').addEventListener('submit', e => e.preventDefault()); $('filtros').addEventListener('input', () => { estado.limite = 24; parede(); });
  $('mais').addEventListener('click', () => { estado.limite += 24; parede(); });
  let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; ajustaNome(); pinta(); Analises.redesenha(); } });
}

const json = f => fetch(`dados/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
addEventListener('DOMContentLoaded', () => Promise.all([json('skins'), json('resumo'), json('caixas'), document.fonts.load('900 40px Saira')]).then(([skins, resumo, caixas]) => {
  S = skins; R = resumo; S.forEach(s => { s.busca = semAcento(nome(s)).replace(/[^a-z0-9 ]/g, ''); s.vendas = s.v.reduce((t, v) => t + (v[V90] ?? 0), 0); s.ref = principal(s)[REF]; });
  const p = new URLSearchParams(location.search); if (p.get('moeda') === 'brl') moeda = 'brl';
  $('f-cat').innerHTML = '<option value="">Todos</option>' + [...new Set(S.map(s => s.c))].filter(Boolean).map(c => [c, TIPO[c] ?? c]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, r]) => `<option value="${c}">${r}</option>`).join('');
  $('f-grupo').innerHTML = '<option value="">Todas</option>' + Object.entries(RARIDADE).map(([g, r]) => `<option value="${g}">${r[0]}</option>`).join('');
  trocaMoeda(); eventos(); fita();
  // abre a skin do endereço ou a mais vendida entre as ocultas em que o preço cai a cada nível de desgaste
  const completa = s => { const ps = [1, 2, 3, 4, 5].map(d => s.v.find(v => v[D] === d && !v[V])?.[PRECO]); return s.g === 'Covert' && ps.every((x, i) => x && (!i || x < ps[i - 1])); };
  const completas = S.filter(completa), pedida = S.find(s => slug(nome(s)) === p.get('skin'));
  abre(pedida ?? (completas.length ? completas : S).reduce((a, b) => b.vendas > a.vendas ? b : a), {desgaste: +p.get('d') || undefined, versao: p.has('v') ? +p.get('v') : undefined});
  Analises.inicia(caixas); parede();
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  json('miniaturas').then(m => { mini = m; fita(); parede(); Analises.imagens(); foto(estado.skin, atual()?.[D] ?? 0); $('fita').querySelectorAll('button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === estado.skin.i)); });
}).catch(erro => { console.error(erro); $('nome').textContent = 'Os preços não carregaram'; $('apoio').textContent = 'Verifique a conexão e recarregue a página.'; }));
