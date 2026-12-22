'use strict';
const $ = id => document.getElementById(id);
const NBSP = '\u00a0';
const num = (v, casas = 0) => v.toLocaleString('pt-BR', {minimumFractionDigits: casas, maximumFractionDigits: casas});
const pct = (v, casas = 0) => num(Math.abs(v) * 100, casas) + '%';
const comSinal = (v, casas = 0) => (Math.abs(v * 100) < .5 * 10 ** -casas ? '' : v > 0 ? '+' : '−') + pct(v, casas);
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const slug = s => semAcento(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const data = (iso, ano) => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', {day: 'numeric', month: 'long', ...(ano && {year: 'numeric'})});
const curta = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', {day: 'numeric', month: 'short'}).replace('.', '').replace(' de ', ' ');
const doDia = n => new Date(Date.UTC(2026, 9, 1 + n)).toISOString().slice(0, 10);

const DESGASTE = [null, 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const LIMITES = [0, .07, .15, .38, .45, 1];
// nome em português, cor do palco, cor do texto sobre ela
const RARIDADE = {
  'Rara especial': ['Rara especial', '#e5ad2f', '#14171c'], 'Contraband': ['Contrabandeado', '#d9811c', '#14171c'],
  'Covert': ['Oculto', '#d92f3c', '#fff'], 'Classified': ['Secreto', '#bd1fd0', '#fff'], 'Restricted': ['Restrito', '#7434dd', '#fff'],
  'Mil-Spec Grade': ['Nível Militar', '#3552e0', '#fff'], 'Industrial Grade': ['Nível Industrial', '#6fa6e2', '#14171c'],
  'Consumer Grade': ['Nível Consumidor', '#b4c4d8', '#14171c'],
};
const TIPO = {'Rifles': 'Fuzis', 'Sniper Rifles': 'Fuzis de precisão', 'Pistols': 'Pistolas', 'SMGs': 'Submetralhadoras', 'Shotguns': 'Escopetas', 'Machineguns': 'Metralhadoras', 'Knives': 'Facas', 'Gloves': 'Luvas', 'Heavy': 'Armas pesadas', 'Equipment': 'Equipamento'};
const VERSAO = ['Comum', 'StatTrak', 'Souvenir'];
// posições dentro de cada versão no arquivo skins.json
const [D, V, PRECO, JANELA, V90, VAR, ANUNCIO, AVENDA, STEAM, STEAMDIA] = [...Array(10).keys()];

let S, R, mini, moeda = 'usd';
const estado = {skin: null, versao: 0, float: .2, grupo: 'Todas', ordem: ['vendas', -1], limite: 20};
const dinheiro = c => {
  if (c == null) return 'sem dado';
  const v = c / 100 * (moeda === 'brl' ? R.dolar[1] : 1);
  return (moeda === 'brl' ? 'R$' : 'US$') + NBSP + num(v, v < 1000 ? 2 : 0);
};
const nome = s => `${s.a} ${s.p}`;
const cor = g => RARIDADE[g]?.[1] ?? '#8d99a8';
const armas = new Map();
const arma = a => { const k = slug(a); if (!armas.has(k)) armas.set(k, fetch(`dados/armas/${k}.json`).then(r => r.ok ? r.json() : null).catch(() => null)); return armas.get(k); };
const daVersao = () => estado.skin.v.filter(v => v[V] === estado.versao);
const faixaDe = f => { let i = 1; while (i < 5 && f >= LIMITES[i]) i++; return i; };
const meio = d => (LIMITES[d - 1] + LIMITES[d]) / 2;
const atual = () => { const vs = daVersao(); return vs.find(v => v[D] == null) ?? vs.find(v => v[D] === faixaDe(estado.float)); };

/* ---------- palco ---------- */
function abre(s, opcoes = {}) {
  estado.skin = s;
  const tem = [...new Set(s.v.map(v => v[V]))].sort();
  estado.versao = opcoes.versao != null && tem.includes(opcoes.versao) ? opcoes.versao : tem[0];
  const vs = daVersao(), alvo = vs.find(v => v[D] === opcoes.desgaste && v[D] != null) ?? vs.reduce((a, b) => (b[V90] ?? 0) > (a[V90] ?? 0) ? b : a);
  if (alvo[D]) estado.float = centro(s, alvo[D]);
  const [rotulo, fundo, texto] = RARIDADE[s.g];
  document.documentElement.style.setProperty('--r', fundo); document.documentElement.style.setProperty('--rt', texto);
  document.querySelector('meta[name=theme-color]').content = fundo;
  $('palco').classList.toggle('tinta', texto !== '#fff');
  $('rar').textContent = `${rotulo}${s.o ? `, ${s.o}` : ''}`;
  $('nome').innerHTML = `<small>${s.a}</small>${s.p}`;
  $('versoes').hidden = tem.length < 2;
  $('versoes').innerHTML = tem.map(t => `<button type="button" data-v="${t}">${VERSAO[t]}</button>`).join('');
  pinta();
  if (opcoes.rola) $('palco').scrollIntoView();
}
// meio da parte da faixa que a skin realmente alcança
function centro(s, d) {
  const a = Math.max(LIMITES[d - 1], s.f[0] ?? 0), b = Math.min(LIMITES[d], s.f[1] ?? 1);
  return a < b ? (a + b) / 2 : meio(d);
}
function pinta() {
  const s = estado.skin, vs = daVersao(), v = atual(), semDesgaste = vs.some(x => x[D] == null), d = semDesgaste ? null : faixaDe(estado.float);
  $('versoes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === estado.versao));
  $('preco').textContent = v?.[PRECO] ? dinheiro(v[PRECO]) : 'Poucas vendas';
  const ref = vs.find(x => x[D] === 3);
  let frase = v?.[PRECO] ? `Mediana das vendas dos últimos ${v[JANELA]} dias` : v ? 'Menos de três vendas em 90 dias, então não há preço confiável' : 'Esta skin não é vendida com esse desgaste';
  if (v?.[PRECO] && ref?.[PRECO] && d !== 3) {
    const k = v[PRECO] / ref[PRECO];
    frase += k >= 2 ? `, ${num(k, 1)} vezes o preço em ${DESGASTE[3]}` : Math.abs(k - 1) < .005 ? `, igual ao preço em ${DESGASTE[3]}` : `, ${pct(k - 1)} ${k > 1 ? 'acima' : 'abaixo'} do preço em ${DESGASTE[3]}`;
  }
  $('apoio').textContent = frase + '.';

  document.querySelector('.regua').hidden = semDesgaste;
  if (!semDesgaste) {
    const max = Math.max(1, ...vs.map(x => x[PRECO] ?? 0));
    $('degraus').innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => {
      const x = vs.find(y => y[D] === i), e = LIMITES[i - 1] * 1000, w = (LIMITES[i] - LIMITES[i - 1]) * 1000 - 3;
      if (!x) return '';
      const h = x[PRECO] ? Math.max(1.5, x[PRECO] / max * 98) : 14;
      return `<rect data-d="${i}" class="${i === d ? 'on' : ''} ${x[PRECO] ? '' : 'sem'}" x="${e}" y="${100 - h}" width="${w}" height="${h}" vector-effect="non-scaling-stroke"/>`;
    }).join('')}</svg>`;
    $('float').value = estado.float;
    $('float').setAttribute('aria-valuetext', `Float ${num(estado.float, 2)}, ${DESGASTE[d]}`);
    $('faixas').innerHTML = [1, 2, 3, 4, 5].map(i => {
      const x = vs.find(y => y[D] === i);
      return `<button type="button" data-d="${i}" aria-pressed="${i === d}" ${x ? '' : 'disabled'}><b>${x ? x[PRECO] ? dinheiro(x[PRECO]) : 'Poucas vendas' : 'Não existe'}</b><span>${DESGASTE[i]}</span></button>`;
    }).join('');
  }
  $('t-ficha').textContent = `${nome(s)}${estado.versao ? ' ' + VERSAO[estado.versao] : ''}${d ? ', ' + DESGASTE[d] : ''}`;
  const linhas = v ? [
    ['Preço de venda', `mediana na Skinport${v[JANELA] ? `, ${v[JANELA]} dias` : ''}`, dinheiro(v[PRECO])],
    ['Menor anúncio na Skinport', v[AVENDA] ? `${num(v[AVENDA])} à venda em ${curta(R.dia)}` : 'nenhuma à venda agora', v[ANUNCIO] ? dinheiro(v[ANUNCIO]) : 'nenhum'],
    ['Menor anúncio na Steam', v[STEAMDIA] ? `lido em ${curta(v[STEAMDIA])}` : 'sem leitura', dinheiro(v[STEAM])],
    ['Vendas em 90 dias', 'na Skinport', num(v[V90] ?? 0)],
  ] : [];
  $('numeros').innerHTML = linhas.map(([a, b, c]) => `<div><dt>${a}<small>${b}</small></dt><dd>${c}</dd></div>`).join('');
  foto(s, d ?? 0); serie(s, d ?? 0);
  const p = new URLSearchParams({skin: slug(nome(s)), ...(d && {d}), ...(estado.versao && {v: estado.versao}), ...(moeda === 'brl' && {moeda})});
  history.replaceState(null, '', '?' + p + location.hash);
}
async function foto(s, d) {
  const im = $('foto'), a = await arma(s.a), url = a?.imagens[s.i]?.[d] ?? mini?.[s.i];
  if (s !== estado.skin || !url || im.dataset.u === url) return;
  im.dataset.u = url; im.classList.add('saiu'); im.alt = `${nome(s)}${d ? ', ' + DESGASTE[d] : ''}`;
  const nova = new Image();
  nova.onload = () => { if (im.dataset.u === url) { im.src = nova.src; im.classList.remove('saiu'); } };
  nova.src = url + '/512fx384f';
}

/* ---------- gráfico de linha com leitura ---------- */
function linha(alvo, pontos, {formata, minimo, corLinha, furos = 9}) {
  const L = alvo.clientWidth, A = 260, esq = 66, base = A - 30;
  if (pontos.length < 2) { alvo.innerHTML = '<p class="vazio">Ainda não há leituras suficientes para um gráfico desta versão.</p>'; alvo.foca = null; return; }
  const xs = pontos.map(p => p[0]), ys = pontos.map(p => p[1]), x0 = xs[0], x1 = xs.at(-1);
  let lo = minimo ?? Math.min(...ys), hi = Math.max(...ys); if (minimo == null) { const f = (hi - lo || hi * .1) * .12; lo = Math.max(0, lo - f); hi += f; }
  const x = v => esq + (v - x0) / (x1 - x0 || 1) * (L - esq - 8), y = v => base - (v - lo) / (hi - lo || 1) * (base - 12);
  let svg = `<svg height="${A}" aria-hidden="true">`;
  for (let k = 0; k < 4; k++) { const v = lo + (hi - lo) * k / 3; svg += `<line x1="${esq}" x2="${L}" y1="${y(v)}" y2="${y(v)}" stroke="#d6dae0"/><text x="${esq - 10}" y="${y(v) + 5}" text-anchor="end">${formata(v, true)}</text>`; }
  // um intervalo longo sem leitura aparece tracejado
  pontos.slice(1).forEach((p, i) => { const q = pontos[i]; svg += `<line x1="${x(q[0])}" y1="${y(q[1])}" x2="${x(p[0])}" y2="${y(p[1])}" stroke="${corLinha}" stroke-width="2.5" stroke-linecap="round" ${p[0] - q[0] > furos ? 'stroke-dasharray="3 7"' : ''}/>`; });
  const marcas = L < 520 ? [0, 1] : [0, .5, 1];
  marcas.forEach(t => { const n = Math.round(x0 + (x1 - x0) * t); svg += `<text x="${x(n)}" y="${A - 5}" text-anchor="${t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}">${curta(doDia(n))}</text>`; });
  alvo.innerHTML = svg + `<g class="mira" visibility="hidden"><line y1="8" y2="${base}" stroke="#14171c"/><circle r="6" fill="${corLinha}" stroke="#fff" stroke-width="2.5"/></g></svg><div class="dica" hidden></div>`;
  const mira = alvo.querySelector('.mira'), dica = alvo.querySelector('.dica');
  let foco = null;
  alvo.foca = i => {
    foco = i; mira.setAttribute('visibility', i == null ? 'hidden' : 'visible'); dica.hidden = i == null; if (i == null) return;
    const [a, b] = pontos[i];
    mira.firstChild.setAttribute('x1', x(a)); mira.firstChild.setAttribute('x2', x(a)); mira.lastChild.setAttribute('cx', x(a)); mira.lastChild.setAttribute('cy', y(b));
    dica.innerHTML = `<b>${formata(b)}</b>${data(doDia(a))}`; dica.style.left = Math.max(75, Math.min(L - 75, x(a))) + 'px';
  };
  alvo.aponta = e => { const px = e.clientX - alvo.getBoundingClientRect().left; let m = 0; pontos.forEach((p, i) => { if (Math.abs(x(p[0]) - px) < Math.abs(x(pontos[m][0]) - px)) m = i; }); alvo.foca(m); };
  alvo.anda = n => alvo.foca(foco == null ? (n > 0 ? 0 : pontos.length - 1) : Math.max(0, Math.min(pontos.length - 1, foco + n)));
}
function ligaGrafico(alvo) {
  ['pointermove', 'pointerdown'].forEach(t => alvo.addEventListener(t, e => alvo.foca && alvo.aponta(e)));
  alvo.addEventListener('pointerleave', () => alvo.foca?.(null)); alvo.addEventListener('blur', () => alvo.foca?.(null));
  alvo.addEventListener('keydown', e => { const n = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (n && alvo.foca) { e.preventDefault(); alvo.anda(n); } });
}
async function serie(s, d) {
  const a = await arma(s.a); if (s !== estado.skin || d !== (atual()?.[D] ?? (daVersao().some(v => v[D] == null) ? 0 : faixaDe(estado.float)))) return;
  const chave = `${estado.versao}.${d}`, propria = a?.skinport[s.i]?.[chave] ?? [], steam = a?.steam[s.i]?.[chave] ?? [];
  const usa = propria.length >= 15 ? propria : steam;
  $('t-serie').textContent = usa === propria ? 'Mediana de venda na Skinport, por semana' : 'Menor anúncio na Steam, por dia de leitura';
  $('n-serie').innerHTML = usa === propria ? '' : 'Trecho tracejado é período sem leitura. <a href="https://tastyrock.com">Data by TastyRock</a>';
  linha($('serie'), usa, {formata: v => dinheiro(v), corLinha: '#14171c'});
}

/* ---------- busca ---------- */
let achados = [], marcado = -1;
const indexa = s => semAcento(`${s.a} ${s.p}`).replace(/[^a-z0-9 ]/g, '');
const vendas = s => s.v.reduce((t, v) => t + (v[V90] ?? 0), 0);
function procura(texto, lista = S) {
  const ps = semAcento(texto).replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  return ps.length ? lista.filter(s => ps.every(p => s.busca.includes(p))) : lista;
}
function mostraAchados() {
  const t = $('busca').value.trim(), l = $('achados');
  achados = t ? procura(t).sort((a, b) => b.vendas - a.vendas).slice(0, 8) : [];
  marcado = -1;
  l.innerHTML = achados.map((s, i) => `<li role="option" id="a${i}" data-i="${i}" aria-selected="false"><i class="cor" style="--c:${cor(s.g)}"></i><b>${nome(s)}</b><span>${dinheiro(principal(s)[PRECO])}</span></li>`).join('') || '<li aria-disabled="true">Nenhuma skin com esse nome. Tente em inglês, como no jogo.</li>';
  l.hidden = !t; $('busca').setAttribute('aria-expanded', !l.hidden);
}
function fecha() { $('achados').hidden = true; $('busca').setAttribute('aria-expanded', false); $('busca').removeAttribute('aria-activedescendant'); }
const principal = s => s.v.reduce((a, b) => (b[V90] ?? 0) > (a[V90] ?? 0) ? b : a);
function escolhe(s) { $('busca').value = ''; fecha(); abre(s); }

/* ---------- mercado ---------- */
function mercado() {
  const de = g => R.indice.filter(l => l[0] === g), todas = de('Todas'), mov = Object.fromEntries(R.movimento.map(m => [m[0], m]));
  const ultimo = todas.at(-1), pior = todas.reduce((a, b) => b[2] < a[2] ? b : a), primeiro = todas[0], q = ultimo[2] / 100 - 1, geral = mov.Todas;
  $('t-mercado').textContent = `As skins ${q < 0 ? 'perderam' : 'ganharam'} ${pct(q)} do preço na Steam entre outubro e ${new Date(ultimo[1] + 'T12:00').toLocaleDateString('pt-BR', {month: 'long'})}`;
  $('p-mercado').textContent = `O ponto mais baixo foi em ${data(pior[1])}, com queda de ${pct(pior[2] / 100 - 1)}. Nas vendas da Skinport, a mediana da última semana está ${pct(geral[2], 1)} ${geral[2] < 0 ? 'abaixo' : 'acima'} da de 90 dias.`;
  const g = estado.grupo, serieG = de(g);
  $('grupos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
  linha($('indice'), serieG.map(l => [Math.round((Date.parse(l[1]) - Date.UTC(2026, 9, 1)) / 864e5), l[2]]), {formata: (v, eixo) => num(v, eixo ? 0 : 1), corLinha: g === 'Todas' ? '#14171c' : cor(g)});
  $('n-indice').innerHTML = `Mediana de ${num(serieG.at(-1)[3])} skins, das mais vendidas. A última leitura ampla é de ${data(ultimo[1])}. <a href="https://tastyrock.com">Data by TastyRock</a>`;
  const ordem = ['Todas', ...Object.keys(RARIDADE)].filter(k => mov[k]), lo = Math.min(0, ...ordem.map(k => mov[k][2])), hi = Math.max(0, ...ordem.map(k => mov[k][2])), T = hi - lo || 1;
  $('movimento').innerHTML = ordem.map(k => { const v = mov[k][2]; return `<div class="${k === g ? 'on' : ''}"><span>${k === 'Todas' ? 'Todas' : RARIDADE[k][0]}</span><i style="--c:${k === 'Todas' ? '#14171c' : cor(k)};--z:${-lo / T * 100}%;--e:${(Math.min(0, v) - lo) / T * 100}%;--w:${Math.abs(v) / T * 100}%"></i><b>${comSinal(v, 1)}</b></div>`; }).join('');
}

/* ---------- desgaste e lojas ---------- */
function comparacoes() {
  const w = Object.fromEntries(R.desgaste.map(l => [l[0], l])), st = R.stattrak, teto = Math.max(...R.desgaste.map(l => l[3])) * 1.04;
  $('t-desgaste').textContent = `Uma skin Nova de Fábrica custa ${num(w[1][2], 1)} vezes a mesma skin Testada em Campo`;
  $('p-desgaste').textContent = `De Testada em Campo para Veterana de Guerra o desconto é bem menor: ${pct(w[5][2] - 1)}. A diferença de preço está quase toda entre as skins mais limpas.`;
  $('p-stattrak').textContent = `O contador de abates StatTrak acrescenta ${pct(st[1] - 1)} ao preço, mas em ${pct(st[4])} dos casos a versão com contador sai mais barata que a comum.`;
  $('intervalos').innerHTML = R.desgaste.map(([d, a, m, b, n]) => `<div title="${num(n)} skins"><span>${DESGASTE[d]}</span><i style="--a:${a / teto * 100}%;--b:${Math.max(0, b - a) / teto * 100}%;--m:${m / teto * 100}%"></i><b>${num(m, 2)}</b></div>`).join('');
  const [a, m, b, n, menos] = R.lojas;
  $('t-lojas').textContent = m < 1 ? `Na Skinport, a mesma skin é anunciada por ${pct(1 - m)} menos que na Steam` : `Na Skinport, a mesma skin é anunciada por ${pct(m - 1)} mais que na Steam`;
  $('p-lojas').textContent = `Entre ${num(n)} das skins mais vendidas, ${pct(menos)} estão mais baratas na Skinport. Parte da diferença tem explicação: o saldo da Steam não vira dinheiro, enquanto na Skinport o vendedor recebe na conta.`;
  $('n-lojas').textContent = `Metade das skins fica entre ${pct(a)} e ${pct(b)}. Os dois preços foram lidos em ${data(R.dia, true)}.`;
  const dr = R.dias_ruins; if (dr.length) $('ruins').textContent = `Descartamos ${dr.length} dias, entre ${data(dr[0])} e ${data(dr.at(-1))}, em que a fonte trazia parte dos preços errada.`;
  histograma();
}
function histograma() {
  const alvo = $('histo'), L = alvo.clientWidth, A = 280, base = A - 30, passo = .05, ini = .5, fim = 1.3, n = Math.round((fim - ini) / passo), c = Array.from({length: n}, () => []);
  R.lojas_pontos.forEach(p => c[Math.max(0, Math.min(n - 1, Math.floor((p[2] / p[1] - ini) / passo + 1e-9)))].push(p));
  const max = Math.max(...c.map(x => x.length)), w = L / n;
  let s = `<svg height="${A}" role="img" aria-label="Distribuição de ${R.lojas_pontos.length} skins"><line x1="0" x2="${L}" y1="${base}" y2="${base}" stroke="#14171c"/>`;
  c.forEach((x, i) => { const h = x.length / max * (base - 30); if (h) s += `<rect data-i="${i}" x="${i * w + 1}" y="${base - h}" width="${w - 2}" height="${h}" fill="${ini + i * passo >= .999 ? '#8a929e' : '#14171c'}"/><text x="${i * w + w / 2}" y="${base - h - 7}" text-anchor="middle">${x.length}</text>`; });
  [.6, .8, 1, 1.2].slice(0, L < 420 ? 3 : 4).forEach(v => s += `<text x="${(v - ini) / passo * w}" y="${A - 6}" text-anchor="middle">${pct(v)}</text>`);
  s += `<text x="${L}" y="${A - 6}" text-anchor="end">${c[n - 1].length ? 'ou mais' : ''}</text>`;
  const x1 = (1 - ini) / passo * w;
  alvo.innerHTML = s + `<line x1="${x1}" x2="${x1}" y1="4" y2="${base}" stroke="#14171c" stroke-dasharray="4 4"/><text x="${x1 + 8}" y="16">mesmo preço</text></svg>`;
}

/* ---------- tabela ---------- */
const COLUNAS = [['nome', 'Skin', ''], ['grupo', 'Raridade', 'e r'], ['desgaste', 'Mais vendida em', 'e d'], ['preco', 'Preço', ''], ['variacao', 'Semana <span>contra 90 dias</span>', ''], ['vendas', 'Vendas em 90 dias', 'n']];
const VALOR = {nome, grupo: s => -Object.keys(RARIDADE).indexOf(s.g), desgaste: s => principal(s)[D] ?? 0, preco: s => principal(s)[PRECO], variacao: s => principal(s)[VAR], vendas: s => s.vendas};
function tabela() {
  const [campo, sentido] = estado.ordem, cat = $('f-cat').value, g = $('f-grupo').value, [lo, hi] = ($('f-preco').value || '-1-1e12').match(/^(-?\d+)-(.+)$/).slice(1).map(Number), f = VALOR[campo];
  const l = procura($('f-nome').value, S).filter(s => (!cat || s.c === cat) && (!g || s.g === g) && (!$('f-preco').value || (principal(s)[PRECO] ?? -1) >= lo && principal(s)[PRECO] < hi))
    .sort((a, b) => { const x = f(a), y = f(b); if (x == null || y == null) return (x == null) - (y == null); return (campo === 'nome' ? x.localeCompare(y) : x - y) * sentido || b.vendas - a.vendas; });
  $('cab').innerHTML = COLUNAS.map(([c, r, k]) => `<th class="${k}" ${c === campo ? `aria-sort="${sentido < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-c="${c}">${r}</button></th>`).join('');
  $('corpo').innerHTML = l.slice(0, estado.limite).map(s => {
    const v = principal(s), x = v[VAR];
    return `<tr><td><button type="button" class="abre" data-i="${s.i}">${mini ? `<img loading="lazy" alt="" width="78" height="54" src="${mini[s.i]}/128fx96f">` : ''}<span>${nome(s)}</span></button></td><td class="e rr"><span class="r"><i class="cor" style="--c:${cor(s.g)}"></i>${RARIDADE[s.g][0]}</span></td><td class="e d">${v[V] ? VERSAO[v[V]] + ' ' : ''}${DESGASTE[v[D]] ?? 'Sem desgaste'}</td><td>${v[PRECO] ? dinheiro(v[PRECO]) : 'poucas vendas'}</td><td class="${x == null ? '' : x < -.005 ? 'cai' : x > .005 ? 'sobe' : ''}">${x == null ? 'sem dado' : comSinal(x)}</td><td class="n">${num(s.vendas)}</td></tr>`;
  }).join('');
  $('conta').textContent = `${num(l.length)} ${l.length === 1 ? 'skin' : 'skins'}`;
  $('vazio').hidden = l.length > 0; $('mais').hidden = l.length <= estado.limite; document.querySelector('.rolagem').hidden = !l.length;
}

/* ---------- eventos ---------- */
function eventos() {
  document.querySelector('.moeda').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; moeda = b.dataset.moeda; trocaMoeda(); pinta(); tabela();
  });
  $('versoes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { estado.versao = +b.dataset.v; pinta(); } });
  $('float').addEventListener('input', e => { const antes = faixaDe(estado.float); estado.float = +e.target.value; if (faixaDe(estado.float) !== antes) pinta(); });
  const porFaixa = e => { const b = e.target.closest('[data-d]'); if (b && !b.disabled) { estado.float = centro(estado.skin, +b.dataset.d); pinta(); $('faixas').querySelector(`[data-d="${b.dataset.d}"]`).focus({preventScroll: true}); } };
  $('faixas').addEventListener('click', porFaixa); $('degraus').addEventListener('click', porFaixa);
  const b = $('busca');
  b.addEventListener('input', mostraAchados); b.addEventListener('focus', () => b.value && mostraAchados()); b.addEventListener('blur', () => setTimeout(fecha, 150));
  b.addEventListener('keydown', e => {
    const n = {ArrowDown: 1, ArrowUp: -1}[e.key];
    if (n && achados.length) { e.preventDefault(); marcado = (marcado + n + achados.length) % achados.length; [...$('achados').children].forEach((l, i) => l.setAttribute('aria-selected', i === marcado)); b.setAttribute('aria-activedescendant', 'a' + marcado); $('a' + marcado).scrollIntoView({block: 'nearest'}); }
    else if (e.key === 'Enter') { e.preventDefault(); const s = achados[Math.max(0, marcado)]; if (s) escolhe(s); } else if (e.key === 'Escape') fecha();
  });
  document.querySelector('.busca').addEventListener('submit', e => e.preventDefault());
  $('achados').addEventListener('pointerdown', e => { const l = e.target.closest('[data-i]'); if (l) { e.preventDefault(); escolhe(achados[+l.dataset.i]); } });
  $('grupos').addEventListener('click', e => { const g = e.target.closest('button'); if (g) { estado.grupo = g.dataset.g; mercado(); } });
  $('filtros').addEventListener('submit', e => e.preventDefault());
  $('filtros').addEventListener('input', () => { estado.limite = 20; tabela(); });
  $('cab').addEventListener('click', e => { const c = e.target.closest('button')?.dataset.c; if (!c) return; estado.ordem = estado.ordem[0] === c ? [c, -estado.ordem[1]] : [c, c === 'nome' ? 1 : -1]; tabela(); $('cab').querySelector(`[data-c=${c}]`).focus(); });
  $('corpo').addEventListener('click', e => { const a = e.target.closest('.abre'); if (a) abre(S[+a.dataset.i], {rola: true}); });
  $('mais').addEventListener('click', () => { estado.limite += 20; tabela(); });
  ligaGrafico($('serie')); ligaGrafico($('indice'));
  let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; pinta(); mercado(); histograma(); } });
}
function trocaMoeda() {
  document.querySelectorAll('.moeda button').forEach(b => b.setAttribute('aria-pressed', b.dataset.moeda === moeda));
  const k = moeda === 'brl' ? R.dolar[1] : 1, m = moeda === 'brl' ? 'R$' : 'US$', f = c => `${m} ${num(Math.round(c / 100 * k))}`, o = $('f-preco').options;
  o[1].text = `Até ${f(500)}`; o[2].text = `${f(500)} a ${f(2500)}`; o[3].text = `${f(2500)} a ${f(10000)}`; o[4].text = `Acima de ${f(10000)}`;
}

const json = f => fetch(`dados/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
Promise.all([json('skins'), json('resumo'), document.fonts.ready]).then(([skins, resumo]) => {
  S = skins; R = resumo; S.forEach(s => { s.busca = indexa(s); s.vendas = vendas(s); });
  const p = new URLSearchParams(location.search); if (p.get('moeda') === 'brl') moeda = 'brl';
  $('grupos').innerHTML = ['Todas', ...Object.keys(RARIDADE)].filter(g => R.indice.some(l => l[0] === g)).map(g => `<button type="button" data-g="${g}"><i class="cor" style="--c:${g === 'Todas' ? '#8a929e' : cor(g)}"></i>${g === 'Todas' ? 'Todas' : RARIDADE[g][0]}</button>`).join('');
  $('f-cat').innerHTML = '<option value="">Todos</option>' + [...new Set(S.map(s => s.c))].filter(Boolean).map(c => [c, TIPO[c] ?? c]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, r]) => `<option value="${c}">${r}</option>`).join('');
  $('f-grupo').innerHTML = '<option value="">Todas</option>' + Object.entries(RARIDADE).map(([g, r]) => `<option value="${g}">${r[0]}</option>`).join('');
  trocaMoeda(); eventos(); comparacoes(); mercado(); tabela();
  // abre a skin do endereço ou a mais vendida entre as ocultas em que o preço cai a cada nível de desgaste
  const completa = s => { const ps = [1, 2, 3, 4, 5].map(d => s.v.find(v => v[D] === d && !v[V])?.[PRECO]); return s.g === 'Covert' && ps.every((x, i) => x && (!i || x < ps[i - 1])); };
  const pedida = S.find(s => slug(nome(s)) === p.get('skin'));
  const completas = S.filter(completa), maisVendida = l => l.reduce((a, b) => b.vendas > a.vendas ? b : a);
  abre(pedida ?? maisVendida(completas.length ? completas : S), {desgaste: +p.get('d') || undefined, versao: p.has('v') ? +p.get('v') : undefined});
  json('miniaturas').then(m => { mini = m; tabela(); foto(estado.skin, atual()?.[D] ?? 0); });
}).catch(erro => { console.error(erro); $('nome').textContent = 'Os preços não carregaram'; $('apoio').textContent = 'Verifique a conexão e recarregue a página.'; });
