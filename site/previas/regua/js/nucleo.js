/* Régua de Preços · núcleo: dados, lentes, disposição dos pontos e desenho em canvas.
   Sem bibliotecas. O painel, a ficha, a busca e o tour ficam em painel.js. */
'use strict';
const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;

/* ---------- formatos ---------- */
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fNum = x => nf0.format(x);
const fUSD = x => 'US$ ' + (x < 100 ? nf2.format(x) : nf0.format(x));
const fPct = (x, c) => (c ? nf1 : nf0).format(x * 100) + '%';
const fSinal = (x, c) => (x >= 0 ? '+' : '−') + (c ? nf1 : nf0).format(Math.abs(x) * 100) + '%';
const fVezes = x => (x >= 10 ? nf0 : nf1).format(x) + '×';
const fMil = x => x >= 1e6 ? 'US$ ' + nf1.format(x / 1e6) + ' mi' : x >= 1e3 ? 'US$ ' + nf0.format(x / 1e3) + ' mil' : fUSD(x);
const fRegua = v => v >= 1000 ? nf0.format(v / 1000) + ' mil' : v >= 1 ? nf0.format(v) : nf2.format(v);

/* ---------- vocabulário e cores ---------- */
const TINTA = '#15181D', PAPEL = '#FAF9F5', FIO = '#E6E3DB', CINZA = '#5F6570', MUDO = '#DEDFE2', FITA = '#FFDD3C';
const RARIDADES = ['Consumidor', 'Industrial', 'Militar', 'Restrito', 'Secreto', 'Oculto', 'Facas e luvas'];
const COR_RAR = ['#9FB2C8', '#5B9BD9', '#3D5AF0', '#8847FF', '#D32CE6', '#E5484D', '#D79A1E'];
const DESGASTES = ['Sem desgaste', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const DESG_AB = ['', 'FN', 'MW', 'FT', 'WW', 'BS'];
const VERSOES = ['Comum', 'StatTrak', 'Souvenir'];
const LOJAS = ['Skinport', 'CSFloat', 'Market.CSGO', 'Waxpeer', 'LIS-SKINS'];
const COR_LOJA = ['#257DE0', '#F47230', '#00B894', '#F2A600', '#EE7FAC'];
const FAIXAS = ['até US$ 1', 'US$ 1 a 10', 'US$ 10 a 100', 'US$ 100 a 1.000', 'mais de US$ 1.000'];
const AZ5 = ['#84B9F3', '#519CED', '#257DE0', '#1757AC', '#0E3D7E'];
const AZ7 = ['#0E3D7E', '#1757AC', '#2370CD', '#338CED', '#519CED', '#6AABF1', '#84B9F3'];
const ERAS = [[2013, 2014], [2015, 2016], [2017, 2018], [2019, 2020], [2021, 2022], [2023, 2024], [2025, 2026]];
const ERA_ROT = ERAS.map(e => e[0] + '–' + String(e[1]).slice(2));

const TEMAS = [
  { id: 'preco', n: 'Preço' },
  { id: 'estado', n: 'Raridade e estado' },
  { id: 'dinheiro', n: 'Vendas e dinheiro' },
  { id: 'valor', n: 'Valorização' },
  { id: 'lojas', n: 'Lojas' },
];
const LENTES = [
  { id: 'tudo', tema: 'preco', q: 'Quanto custa uma skin?', c: 'O mercado inteiro', modo: 'pilha', cor: 'raridade' },
  { id: 'bolso', tema: 'preco', q: 'O que cabe no bolso?', c: 'Faixas de preço', modo: 'pilha', cor: 'faixa' },
  { id: 'caras', tema: 'preco', q: 'Quais são as mais caras?', c: 'As mais caras', modo: 'pilha', cor: 'raridade', zoom: [300, 0] },
  { id: 'tipos', tema: 'preco', q: 'Onde ficam facas e luvas?', c: 'Facas, luvas e armas', modo: 'pilha', cor: 'raridade', linhas: 'cat' },
  { id: 'armas', tema: 'preco', q: 'Qual arma tem as skins mais caras?', c: 'Arma por arma', modo: 'pilha', cor: 'raridade', linhas: 'arma' },
  { id: 'facas', tema: 'preco', q: 'Qual faca vale mais?', c: 'Modelos de faca', modo: 'pilha', cor: 'desgaste', linhas: 'faca', zoom: [35, 3500] },
  { id: 'raridade', tema: 'estado', q: 'Raridade maior, preço maior?', c: 'Raridade', modo: 'pilha', cor: 'raridade', linhas: 'rar' },
  { id: 'desgaste', tema: 'estado', q: 'Quanto o desgaste pesa no preço?', c: 'Desgaste', modo: 'pilha', cor: 'desgaste', linhas: 'desg', escada: true },
  { id: 'stattrak', tema: 'estado', q: 'StatTrak vale mais?', c: 'StatTrak e Souvenir', modo: 'pilha', cor: 'versao', linhas: 'versao' },
  { id: 'ano', tema: 'estado', q: 'Skin antiga vale mais?', c: 'Ano de lançamento', modo: 'pilha', cor: 'era', linhas: 'era' },
  { id: 'vendas', tema: 'dinheiro', q: 'O que mais vende?', c: 'Preço × vendas', modo: 'disp', y: 'q', cor: 'raridade' },
  { id: 'dinheiro', tema: 'dinheiro', q: 'Onde está o dinheiro?', c: 'Dinheiro por faixa', modo: 'dinheiro', cor: 'raridade' },
  { id: 'campeas', tema: 'dinheiro', q: 'Quais skins movem mais dinheiro?', c: 'As campeãs', modo: 'disp', y: 'q', cor: 'raridade', bolha: true },
  { id: 'paradas', tema: 'dinheiro', q: 'O que quase não vende?', c: 'Itens parados', modo: 'pilha', cor: 'parada' },
  { id: 'semana', tema: 'dinheiro', q: 'O que subiu e caiu na semana?', c: 'A última semana', modo: 'disp', y: 'd7', cor: 'd7' },
  { id: 'cinco', tema: 'valor', q: 'Quais mais valorizaram em 5 anos?', c: 'Cinco anos', modo: 'disp', y: 'v5', cor: 'raridade' },
  { id: 'raridade5', tema: 'valor', q: 'Qual raridade subiu mais?', c: 'Alta por raridade', modo: 'pilha', cor: 'v5', linhas: 'rar5' },
  { id: 'estreia', tema: 'valor', q: 'Comprar no lançamento compensa?', c: 'Desde a estreia', modo: 'disp', y: 've', cor: 've' },
  { id: 'lojas', tema: 'lojas', q: 'Qual loja é mais barata?', c: 'Loja mais barata', modo: 'pilha', cor: 'loja', linhas: 'loja' },
  { id: 'economia', tema: 'lojas', q: 'Quanto dá para economizar pesquisando?', c: 'Diferença entre lojas', modo: 'disp', y: 'gap', cor: 'loja' },
];

/* ---------- estado ---------- */
const A = {
  pronto: false, lente: LENTES[0], sel: -1, hover: -1, pincel: null,
  filtro: { arma: '', rar: '', ver: '' }, d0: 0, d1: 1, W: 0, H: 0, dpr: 1, movel: false,
  anim: null, sujo: true, reduz: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const R = { A, LENTES, TEMAS, ao: {} };   // ponte com painel.js
let D, LZ, IMG = null;
let N, P, LP, S, W, V, Q, D7, V5, VE, HIST, LJ, ARM, RAR, RARX, CAT, ANO, ERA, MONEY, FAIXA, LOJAMIN, GAP, NLOJ, CUM, POR_SKIN, NOME_IDX;
let LMIN, LMAX;
let TX, TY, TW, TH, CX, CY, CW, CH, FX, FY, FW, FH;   // alvo, atual e origem da animação
let GRP, ROW, ATIVO, ORD;                               // cor, linha, passa no filtro, ordem de empilhar
let esquema = null, linhas = null, eixoY = null, cnt = new Int32Array(1);

/* ---------- nomes ---------- */
function nomeSkin(s) { const k = D.skins[s]; return D.armas[k[0]] + (k[1] ? ' | ' + k[1] : ''); }
function nomeItem(i, curto) {
  let t = nomeSkin(S[i]);
  if (V[i] === 1) t = 'StatTrak™ ' + t; else if (V[i] === 2) t = 'Souvenir ' + t;
  if (W[i]) t += curto ? ' (' + DESG_AB[W[i]] + ')' : ' (' + DESGASTES[W[i]] + ')';
  return t;
}
function nomeMercado(i) {
  const k = D.skins[S[i]]; let t = nomeSkin(S[i]); const estrela = k[3] === 5 || k[3] === 6;
  if (V[i] === 1) t = 'StatTrak™ ' + t; else if (V[i] === 2) t = 'Souvenir ' + t;
  if (estrela) t = '★ ' + t;
  if (W[i]) t += ' (' + ['', 'Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'][W[i]] + ')';
  return t;
}
function rotuloRaridade(i) { return RARX[i] === 7 ? 'Contrabando' : RARIDADES[RAR[i]]; }

/* ---------- carga ---------- */
async function carrega() {
  const [m, l] = await Promise.all([fetch('dados/mercado.json').then(r => r.json()), fetch('dados/lentes.json').then(r => r.json())]);
  D = m; LZ = l; R.D = D; R.LZ = LZ;
  const I = D.itens; N = I.p.length;
  const f = (k, div) => { const a = new Float64Array(N); for (let i = 0; i < N; i++) a[i] = I[k][i] == null ? NaN : I[k][i] / div; return a; };
  P = f('p', 100); Q = f('q', 1); D7 = f('d', 1000); V5 = f('v5', 100); VE = f('ve', 100);
  S = Int32Array.from(I.s); W = Int8Array.from(I.w); V = Int8Array.from(I.v); HIST = Int8Array.from(I.h);
  LJ = ['sk', 'cf', 'mc', 'wx', 'ls'].map(k => { const a = new Float64Array(N); for (let i = 0; i < N; i++) a[i] = I[k][i] ? I[k][i] / 100 : NaN; return a; });
  LP = new Float64Array(N); ARM = new Int16Array(N); RAR = new Int8Array(N); RARX = new Int8Array(N); CAT = new Int8Array(N); ANO = new Int16Array(N); ERA = new Int8Array(N);
  MONEY = new Float64Array(N); FAIXA = new Int8Array(N); LOJAMIN = new Int8Array(N); GAP = new Float64Array(N); NLOJ = new Int8Array(N); CUM = new Float64Array(N);
  POR_SKIN = D.skins.map(() => []); NOME_IDX = new Map();
  let tot = 0;
  for (let i = 0; i < N; i++) {
    const k = D.skins[S[i]];
    ARM[i] = k[0]; RARX[i] = k[2]; RAR[i] = k[2] === 7 ? 5 : k[2]; CAT[i] = k[3]; ANO[i] = k[4];
    ERA[i] = -1; for (let e = 0; e < 7; e++) if (k[4] >= ERAS[e][0] && k[4] <= ERAS[e][1]) ERA[i] = e;
    MONEY[i] = P[i] * Q[i]; tot += MONEY[i];
    FAIXA[i] = P[i] <= 1 ? 0 : P[i] <= 10 ? 1 : P[i] <= 100 ? 2 : P[i] <= 1000 ? 3 : 4;
    let mn = Infinity, mx = 0, qual = -1, n = 0;
    for (let j = 0; j < 5; j++) { const x = LJ[j][i]; if (x === x) { n++; if (x < mn) { mn = x; qual = j; } if (x > mx) mx = x; } }
    NLOJ[i] = n; LOJAMIN[i] = n >= 3 ? qual : -1; GAP[i] = n >= 3 ? mx / mn - 1 : NaN;
    POR_SKIN[S[i]].push(i);
  }
  // o preço vem em centavos inteiros: espalha os itens de mesmo preço dentro do seu centavo (±0,5) para a pilha não virar espinhos
  for (let i = 0; i < N;) { let j = i; while (j < N && I.p[j] === I.p[i]) j++; const n = j - i; for (let k = i; k < j; k++) LP[k] = Math.log10((I.p[i] - 0.5 + (k - i + 0.5) / n) / 100); i = j; }
  let ac = 0; for (let i = 0; i < N; i++) { ac += MONEY[i]; CUM[i] = ac / tot; }   // itens já vêm em ordem de preço
  A.totalDinheiro = tot;
  LMIN = LP[0] - 0.09; LMAX = LP[N - 1] + 0.07; A.d0 = LMIN; A.d1 = LMAX;
  for (const k of ['TX', 'TY', 'TW', 'TH', 'CX', 'CY', 'CW', 'CH', 'FX', 'FY', 'FW', 'FH']) R[k] = new Float32Array(N);
  ({ TX, TY, TW, TH, CX, CY, CW, CH, FX, FY, FW, FH } = R);
  GRP = new Int8Array(N); ROW = new Int8Array(N); ATIVO = new Uint8Array(N).fill(1); ORD = new Int32Array(N);
  Object.assign(R, { N, P, LP, S, W, V, Q, D7, V5, VE, HIST, LJ, ARM, RAR, RARX, CAT, ANO, ERA, MONEY, FAIXA, LOJAMIN, GAP, NLOJ, CUM, POR_SKIN, ATIVO });
  fetch('dados/imagens.json').then(r => r.json()).then(j => { IMG = j; R.IMG = j; A.marcosChave = ''; pede(); if (R.ao.imagens) R.ao.imagens(); });
}
R.imagem = s => IMG && IMG.img[s] ? IMG.prefixo + IMG.img[s] : '';
R.buscaIndice = nome => { if (!NOME_IDX.size) for (let i = 0; i < N; i++) NOME_IDX.set(nomeMercado(i), i); return NOME_IDX.has(nome) ? NOME_IDX.get(nome) : -1; };

/* ---------- esquemas de cor e de linhas ---------- */
function mediana(a) { if (!a.length) return NaN; a.sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
function fazEsquema(k) {
  switch (k) {
    case 'raridade': return { t: 'Raridade', cores: COR_RAR, rot: RARIDADES, de: i => RAR[i] };
    case 'faixa': return { t: 'Faixa de preço', cores: AZ5, rot: FAIXAS, de: i => FAIXA[i] };
    case 'desgaste': return { t: 'Desgaste', cores: AZ5.slice().reverse(), rot: DESGASTES.slice(1), de: i => W[i] - 1, nota: 'Do mais novo (escuro) ao mais gasto (claro).' };
    case 'versao': return { t: 'Versão', cores: ['#7C8795', '#F47230', '#E0A800'], rot: VERSOES, de: i => V[i] };
    case 'era': return { t: 'Ano de lançamento', cores: AZ7, rot: ERA_ROT, de: i => CAT[i] < 5 ? ERA[i] : -1, nota: 'Só armas: facas e luvas ficam de fora desta lente.' };
    case 'parada': return { t: 'Vendas em 90 dias', cores: ['#E8662A', '#B9C6D6'], rot: ['menos de 1 venda por semana', '1 venda por semana ou mais'], de: i => Q[i] < 13 ? 0 : 1 };
    case 'd7': return { t: 'Preço de 7 dias contra 90 dias', cores: ['#C2410C', '#F2A27C', '#B4B8C0', '#7FB2EE', '#1757AC'], rot: ['caiu mais de 10%', 'caiu de 2% a 10%', 'ficou parecido (±2%)', 'subiu de 2% a 10%', 'subiu mais de 10%'],
      de: i => { const x = D7[i]; return x !== x ? -1 : x < -0.1 ? 0 : x < -0.02 ? 1 : x <= 0.02 ? 2 : x <= 0.1 ? 3 : 4; }, nota: 'Só itens com 3+ vendas na semana e 20+ em 90 dias.' };
    case 'v5': return { t: 'Preço de mai/2021 a mai/2026', cores: ['#E8662A', '#84B9F3', '#257DE0', '#0E3D7E'], rot: ['caiu', 'subiu até dobrar', 'de 2 a 4 vezes', 'mais de 4 vezes'],
      de: i => { const x = V5[i]; return x !== x ? -1 : x < 0 ? 0 : x < 1 ? 1 : x < 3 ? 2 : 3; }, nota: 'Steam, até maio de 2026. Sem facas e luvas.' };
    case 've': return { t: 'Preço de mai/2026 sobre o de estreia', cores: ['#C2410C', '#F2A27C', '#84B9F3', '#257DE0', '#0E3D7E'], rot: ['menos da metade', 'de metade até igual', 'até o dobro', 'de 2 a 5 vezes', 'mais de 5 vezes'],
      de: i => { const x = VE[i]; return x !== x ? -1 : x < 0.5 ? 0 : x < 1 ? 1 : x < 2 ? 2 : x < 5 ? 3 : 4; }, nota: 'Estreia = mediana dos primeiros 90 dias na Steam.' };
    case 'loja': return { t: 'Loja com o menor anúncio', cores: COR_LOJA, rot: LOJAS, de: i => LOJAMIN[i], nota: 'Um dia só (22/12/2026), preço pedido, sem taxas.' };
  }
}
function fazLinhas(k) {
  const porMediana = (chaves, de) => chaves.map(c => { const a = []; for (let i = 0; i < N; i++) if (de(i) === c) a.push(P[i]); return [mediana(a), c]; }).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  let chaves, de, rot;
  switch (k) {
    case 'cat': de = i => CAT[i]; chaves = porMediana([0, 1, 2, 3, 4, 5, 6], de); rot = c => D.cats[c]; break;
    case 'arma': de = i => ARM[i]; chaves = LZ.armas.linhas; rot = c => D.armas[c]; break;
    case 'faca': de = i => ARM[i]; chaves = LZ.facas.linhas; rot = c => D.armas[c]; break;
    case 'rar': de = i => RAR[i]; chaves = [6, 5, 4, 3, 2, 1, 0]; rot = c => RARIDADES[c]; break;
    case 'rar5': de = i => (V5[i] === V5[i] ? RAR[i] : -1); chaves = LZ.raridade5.rar.slice().reverse(); rot = c => RARIDADES[c]; break;
    case 'desg': de = i => W[i]; chaves = [1, 2, 3, 4, 5]; rot = c => DESGASTES[c]; break;
    case 'versao': de = i => V[i]; chaves = [0, 1, 2]; rot = c => VERSOES[c]; break;
    case 'era': de = i => (CAT[i] < 5 ? ERA[i] : -1); chaves = [0, 1, 2, 3, 4, 5, 6]; rot = c => ERA_ROT[c]; break;
    case 'loja': de = i => LOJAMIN[i]; chaves = porMediana([0, 1, 2, 3, 4], i => LOJAMIN[i]); {
      const n = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) if (LOJAMIN[i] >= 0) n[LOJAMIN[i]]++; chaves = [0, 1, 2, 3, 4].sort((a, b) => n[b] - n[a]); } rot = c => LOJAS[c]; break;
  }
  const pos = new Map(chaves.map((c, j) => [c, j]));
  const L = { rot: chaves.map(rot), n: chaves.map(() => 0), med: [], de: i => { const c = de(i); return pos.has(c) ? pos.get(c) : -1; } };
  const val = chaves.map(() => []);
  for (let i = 0; i < N; i++) { const r = L.de(i); if (r >= 0) { L.n[r]++; val[r].push(P[i]); } }
  L.med = val.map(mediana);
  L.extra = L.med.map((m, r) => fNum(L.n[r]) + ' itens · mediana ' + fUSD(m));
  if (k === 'rar5') { const v5 = chaves.map(() => []); for (let i = 0; i < N; i++) { const r = L.de(i); if (r >= 0) v5[r].push(V5[i]); } L.extra = v5.map((a, r) => fNum(L.n[r]) + ' itens · alta mediana de ' + fSinal(mediana(a)) + ' em 5 anos'); }
  return L;
}
function fazEixo(k) {
  const mx = a => { let m = -Infinity; for (let i = 0; i < N; i++) if (a[i] === a[i] && a[i] > m) m = a[i]; return m; };
  switch (k) {
    case 'q': return { t: 'vendas em 90 dias', log: true, min: 2.4, max: mx(Q) * 1.5, val: i => Q[i], marcas: [3, 10, 30, 100, 300, 1000, 3000, 10000].map(v => [v, fNum(v)]), fmt: x => fNum(x) + ' vendas em 90 dias' };
    case 'd7': return { t: 'preço de 7 dias contra o de 90 dias', min: -0.42, max: 0.42, ref: 0, refT: 'igual aos 90 dias', val: i => D7[i], marcas: [[-0.4, '−40% ou menos'], [-0.2, '−20%'], [0, '0%'], [0.2, '+20%'], [0.4, '+40% ou mais']], fmt: x => fSinal(x, 1) + ' na semana' };
    case 'v5': return { t: 'preço de mai/2026 sobre o de mai/2021', log: true, min: 0.3, max: (mx(V5) + 1) * 1.4, ref: 1, refT: 'mesmo preço de 2021', val: i => V5[i] + 1, marcas: [[0.5, 'metade'], [1, 'igual'], [2, 'dobrou'], [4, '4×'], [8, '8×'], [16, '16×'], [32, '32×']], fmt: x => fSinal(x - 1) + ' em 5 anos (' + fVezes(x) + ')' };
    case 've': return { t: 'preço de mai/2026 sobre o de estreia', log: true, min: 0.04, max: mx(VE) * 1.5, ref: 1, refT: 'mesmo preço da estreia', val: i => VE[i], marcas: [[0.1, '10%'], [0.25, 'um quarto'], [0.5, 'metade'], [1, 'igual'], [2, 'dobrou'], [5, '5×'], [10, '10×'], [25, '25×'], [50, '50×']], fmt: x => fVezes(x) + ' o preço de estreia' };
    case 'gap': return { t: 'diferença entre a loja mais cara e a mais barata', min: -0.04, max: 1.56, val: i => GAP[i], marcas: [[0, '0%'], [0.25, '25%'], [0.5, '50%'], [1, '100%'], [1.5, '150% ou mais']], fmt: x => fPct(x) + ' entre lojas' };
  }
}

/* ---------- troca de lente e filtro ---------- */
function passa(i) {
  const f = A.filtro;
  if (f.arma !== '') { if (f.arma[0] === 'c') { if (CAT[i] !== +f.arma.slice(1)) return 0; } else if (ARM[i] !== +f.arma) return 0; }
  if (f.rar !== '' && RAR[i] !== +f.rar) return 0;
  if (f.ver !== '' && V[i] !== +f.ver) return 0;
  return 1;
}
function preparaLente() {
  const L = A.lente;
  esquema = fazEsquema(L.cor); linhas = L.linhas ? fazLinhas(L.linhas) : null; eixoY = L.y ? fazEixo(L.y) : null;
  R.esquema = esquema; R.linhas = linhas; R.eixoY = eixoY;
  esquema.n = esquema.cores.map(() => 0);
  let temFiltro = A.filtro.arma !== '' || A.filtro.rar !== '' || A.filtro.ver !== '';
  for (let i = 0; i < N; i++) {
    let g = esquema.de(i), r = linhas ? linhas.de(i) : 0;
    if (eixoY) { const y = eixoY.val(i); if (y !== y) r = -1; }
    if (g < 0) r = -1;
    GRP[i] = g; ROW[i] = r; ATIVO[i] = temFiltro ? passa(i) : 1;
    if (r >= 0 && ATIVO[i]) esquema.n[g]++;
  }
  // ordem de empilhar: ativos primeiro, por cor; dentro da cor, por preço (o índice já é ordem de preço)
  const chave = new Float64Array(N);
  for (let i = 0; i < N; i++) chave[i] = (ATIVO[i] ? 0 : 1e9) + GRP[i] * 1e6 + i;
  const o = Array.from({ length: N }, (_, i) => i).sort((a, b) => chave[a] - chave[b]);
  ORD.set(o);
  // grupos de desenho
  A.grupos = esquema.cores.map(() => []); A.mudos = [];
  for (let k = 0; k < N; k++) { const i = ORD[k]; if (ROW[i] < 0) continue; if (ATIVO[i]) A.grupos[GRP[i]].push(i); else A.mudos.push(i); }
  A.marcosChave = '';
}
R.setLente = function (id, opt) {
  const L = LENTES.find(l => l.id === id) || LENTES[0];
  const antes = A.lente; A.lente = L;
  if (!A.pronto) return;
  copia(CX, FX); copia(CY, FY); copia(CW, FW); copia(CH, FH);
  A.retAntes = antes.modo === 'dinheiro';
  preparaLente();
  if (!(opt && opt.mantemZoom)) {
    if (L.zoom) { A.d0 = Math.log10(L.zoom[0]); A.d1 = L.zoom[1] ? Math.log10(L.zoom[1]) : LMAX; } else { A.d0 = LMIN; A.d1 = LMAX; }
    A.pincel = null;
  }
  marcaZoom(); dispoe();
  A.anim = A.reduz || (opt && opt.semAnim) ? null : { t0: performance.now(), dur: 850 };
  if (!A.anim) fixa();
  pede();
  if (R.ao.lente) R.ao.lente(L);
  if (R.ao.vista) R.ao.vista();
};
R.setFiltro = function (f) { Object.assign(A.filtro, f); preparaLente(); dispoe(); fixa(); pede(); if (R.ao.lente) R.ao.lente(A.lente); if (R.ao.vista) R.ao.vista(); };
R.seleciona = function (i, opt) {
  A.sel = i == null ? -1 : i; A.marcosChave = '';
  if (i >= 0 && !(opt && opt.semZoom)) { // traz o item para dentro da vista
    const l = LP[i]; if (l < A.d0 + 0.02 * (A.d1 - A.d0) || l > A.d1 - 0.02 * (A.d1 - A.d0)) { const m = (A.d1 - A.d0) / 2; vista(l - m, l + m); }
  }
  pede(); if (R.ao.sel) R.ao.sel(A.sel);
};
function copia(a, b) { b.set(a); }
function fixa() { copia(TX, CX); copia(TY, CY); copia(TW, CW); copia(TH, CH); A.anim = null; }

/* ---------- vista (zoom da régua) ---------- */
function vista(a, b, anima) {
  let span = Math.max(0.05, Math.min(LMAX - LMIN, b - a)), c = (a + b) / 2;
  a = c - span / 2; b = c + span / 2;
  if (a < LMIN) { b += LMIN - a; a = LMIN; } if (b > LMAX) { a -= b - LMAX; b = LMAX; }
  A.d0 = Math.max(LMIN, a); A.d1 = Math.min(LMAX, b);
  if (!A.pronto) return;
  if (anima && !A.reduz) { copia(CX, FX); copia(CY, FY); copia(CW, FW); copia(CH, FH); dispoe(); A.anim = { t0: performance.now(), dur: 600 }; }
  else { dispoe(); fixa(); }
  pede(); if (R.ao.vista) R.ao.vista();
  marcaZoom();
}
function marcaZoom() { $('.zoom').classList.toggle('cheio', A.d0 <= LMIN + 1e-6 && A.d1 >= LMAX - 1e-6); }
R.vista = vista;
R.vistaPreco = (p0, p1, anima) => vista(Math.log10(p0), Math.log10(p1), anima);
R.zoom = (fator, lx) => { const c = lx == null ? (A.d0 + A.d1) / 2 : lx; vista(c - (c - A.d0) * fator, c + (A.d1 - c) * fator, lx == null); };
const sx = l => A.box.x0 + (l - A.d0) * A.box.kx;
const xs = x => A.d0 + (x - A.box.x0) / A.box.kx;
R.sx = sx;

/* ---------- disposição ---------- */
function medeCaixa() {
  const m = A.movel, W_ = A.W, H_ = A.H;
  const marcosH = m ? 100 : 128, regua = m ? 26 : 30, guia = 16;
  const b = { x0: m ? 8 : 18, x1: W_ - (m ? 8 : 18), y0: 6, marcosH, regua, guia };
  b.reguaY = H_ - marcosH - guia - regua; b.y1 = b.reguaY - 5; b.marcosY = H_ - marcosH;
  b.kx = (b.x1 - b.x0) / (A.d1 - A.d0);
  A.box = b;
}
function dispoe() {
  if (!A.W) return;
  medeCaixa();
  const L = A.lente;
  if (L.modo === 'pilha') dispoePilha(); else if (L.modo === 'disp') dispoeDisp(); else dispoeDinheiro();
}
function alturas(nr, y0, y1) {  // divide a área em linhas com altura proporcional à raiz da quantidade
  const rot = nr > 1 ? (A.movel ? 13 : 16) : 0, vao = nr > 1 ? 4 : 0;
  const livre = (y1 - y0) - nr * (rot + vao);
  let pesos = [];
  if (nr > 1) {   // altura proporcional ao pico de cada linha, para o ponto ter o mesmo tamanho em todas
    const bw = 5, cols = Math.ceil((A.box.x1 - A.box.x0) / bw) + 2, c = new Int32Array(nr * cols), pico = new Array(nr).fill(1);
    for (let i = 0; i < N; i++) { const r = ROW[i]; if (r < 0) continue; const l = LP[i]; if (l < A.d0 || l > A.d1) continue; const k = ++c[r * cols + (((l - A.d0) * A.box.kx / bw) | 0)]; if (k > pico[r]) pico[r] = k; }
    const mx = Math.max(...pico); pesos = pico.map(p => Math.max(p, mx * 0.14));
  } else pesos = [1];
  const tot = pesos.reduce((a, b) => a + b, 0);
  const out = []; let y = y0;
  for (let r = 0; r < nr; r++) { const h = livre * pesos[r] / tot; y += rot + vao; out.push({ topo: y - rot, y0: y, y1: y + h, h }); y += h; }
  return out;
}
function dispoePilha() {
  const b = A.box, nr = linhas ? linhas.rot.length : 1;
  const faixas = alturas(nr, b.y0 + (nr > 1 ? 0 : 26), b.y1);
  A.faixas = faixas;
  const largura = b.x1 - b.x0, d0 = A.d0, d1 = A.d1, kx = b.kx;
  const DMIN = 1.7, DMAX = A.movel ? 11 : 15;
  const cabe = d => {
    const cols = Math.ceil(largura / d) + 2;
    if (cnt.length < nr * cols) cnt = new Int32Array(nr * cols * 2); else cnt.fill(0, 0, nr * cols);
    for (let i = 0; i < N; i++) {
      const r = ROW[i]; if (r < 0) continue; const l = LP[i]; if (l < d0 || l > d1) continue;
      const k = ++cnt[r * cols + (((l - d0) * kx / d) | 0)];
      if (k * d > faixas[r].h) return false;
    }
    return true;
  };
  let d = DMIN, aperta = false;
  if (cabe(DMAX)) d = DMAX;
  else if (!cabe(DMIN)) aperta = true;
  else { let lo = DMIN, hi = DMAX; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (cabe(m)) lo = m; else hi = m; } d = lo; }
  const cols = Math.ceil(largura / d) + 2;
  const passo = faixas.map(() => d);
  if (aperta) {
    cnt.fill(0, 0, nr * cols); const mx = new Int32Array(nr);
    for (let i = 0; i < N; i++) { const r = ROW[i]; if (r < 0) continue; const l = LP[i]; if (l < d0 || l > d1) continue; const k = ++cnt[r * cols + (((l - d0) * kx / d) | 0)]; if (k > mx[r]) mx[r] = k; }
    for (let r = 0; r < nr; r++) passo[r] = Math.min(d, faixas[r].h / Math.max(1, mx[r]));
  }
  if (cnt.length < nr * cols) cnt = new Int32Array(nr * cols * 2);
  cnt.fill(0, 0, nr * cols);
  const raio = d < 3.2 ? d * 0.5 : d * 0.5 - (d > 6 ? 0.9 : 0.45);
  const fora = 3 * d / kx;
  for (let k = 0; k < N; k++) {
    const i = ORD[k], r = ROW[i], l = LP[i];
    if (r < 0) { TX[i] = sx(l); TY[i] = b.y1; TW[i] = 0; TH[i] = 0; continue; }
    if (l < d0 - fora || l > d1 + fora) { TX[i] = l < d0 ? b.x0 - 30 : b.x1 + 30; TY[i] = faixas[r].y1 - d / 2; TW[i] = 0; TH[i] = 0; continue; }
    const c = Math.floor((l - d0) * kx / d);
    let pos = 0;
    if (c >= 0 && c < cols) pos = cnt[r * cols + c]++;
    TX[i] = b.x0 + (c + 0.5) * d; TY[i] = faixas[r].y1 - (pos + 0.5) * passo[r]; TW[i] = raio; TH[i] = raio;
  }
  A.passoPilha = d;
}
function escalaY(e, y0, y1) {
  if (e.log) { const a = Math.log(e.min), k = (y1 - y0) / (Math.log(e.max) - a); return v => y1 - (Math.log(Math.max(e.min, Math.min(e.max, v))) - a) * k; }
  const k = (y1 - y0) / (e.max - e.min); return v => y1 - (Math.max(e.min, Math.min(e.max, v)) - e.min) * k;
}
function dispoeDisp() {
  const b = A.box, e = eixoY, L = A.lente;
  const y0 = b.y0 + 22, y1 = b.y1 - 8;
  const fy = escalaY(e, y0, y1); A.fy = fy; A.areaY = [y0, y1];
  const zoomK = Math.log10((LMAX - LMIN) / (A.d1 - A.d0)) ;
  let nv = 0; for (let i = 0; i < N; i++) if (ROW[i] >= 0) nv++;
  const base = (A.movel ? 1.5 : 2) + (nv < 2500 ? 1.1 : nv < 5000 ? 0.4 : 0) + Math.min(4, zoomK * 2.4);
  let mxM = 0; if (L.bolha) for (let i = 0; i < N; i++) if (MONEY[i] > mxM) mxM = MONEY[i];
  const rb = A.movel ? 20 : 30;
  for (let i = 0; i < N; i++) {
    const l = LP[i];
    if (ROW[i] < 0) { TX[i] = sx(l); TY[i] = b.y1; TW[i] = 0; TH[i] = 0; continue; }
    TX[i] = sx(l); TY[i] = fy(e.val(i));
    const r = L.bolha ? Math.max(1.1, Math.sqrt(MONEY[i] / mxM) * rb) : base;
    TW[i] = r; TH[i] = r;
  }
}
function dispoeDinheiro() {
  const b = A.box, d0 = A.d0, d1 = A.d1, kx = b.kx;
  const altura = b.y1 - b.y0, topoCurva = b.y0 + 20, baseCurva = b.y0 + Math.round(altura * 0.27), topoBarras = baseCurva + 34;
  A.curva = { y0: topoCurva, y1: baseCurva }; A.barras = { y0: topoBarras, y1: b.y1 };
  const cw = A.movel ? 7 : 9, cols = Math.ceil((b.x1 - b.x0) / cw) + 2;
  const soma = new Float64Array(cols);
  for (let i = 0; i < N; i++) { const l = LP[i]; if (l < d0 || l > d1) continue; soma[((l - d0) * kx / cw) | 0] += MONEY[i]; }
  let mx = 0; for (let c = 0; c < cols; c++) if (soma[c] > mx) mx = soma[c];
  const k = (b.y1 - topoBarras) / (mx || 1); A.barras.k = k; A.barras.mx = mx; A.barras.cw = cw;
  soma.fill(0);
  for (let q = 0; q < N; q++) {
    const i = ORD[q], l = LP[i];
    if (l < d0 - 0.02 || l > d1 + 0.02) { TX[i] = l < d0 ? b.x0 - 30 : b.x1 + 30; TY[i] = b.y1; TW[i] = 0; TH[i] = 0; continue; }
    const c = Math.floor((l - d0) * kx / cw), h = MONEY[i] * k;
    const base = c >= 0 && c < cols ? soma[c] : 0; if (c >= 0 && c < cols) soma[c] += h;
    TX[i] = b.x0 + (c + 0.5) * cw; TY[i] = b.y1 - base - h / 2; TW[i] = cw / 2 - 0.6; TH[i] = h / 2;
  }
}

/* ---------- régua: marcas ---------- */
function marcasRegua() {
  const p0 = Math.pow(10, A.d0), p1 = Math.pow(10, A.d1), out = [], pxDec = A.box.kx;
  if (p1 / p0 > 12) {
    for (let e = Math.floor(A.d0); e <= Math.ceil(A.d1); e++) for (let m = 1; m < 10; m++) {
      const v = m * Math.pow(10, e); if (v < p0 || v > p1) continue;
      const rot = m === 1 || (pxDec > 170 && (m === 2 || m === 5)) || (pxDec > 520 && (m === 3 || m === 7));
      out.push({ v: +v.toPrecision(3), x: sx(Math.log10(v)), g: m === 1 ? 2 : rot ? 1 : 0, rot });
    }
  } else {
    const alvo = (p1 - p0) / (A.movel ? 4 : 8), pot = Math.pow(10, Math.floor(Math.log10(alvo))), f = alvo / pot;
    const passo = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pot, menor = passo / 5;
    for (let v = Math.ceil(p0 / menor) * menor; v <= p1; v += menor) {
      const q = Math.round(v / menor), grande = q % 5 === 0;
      out.push({ v: +(q * menor).toPrecision(6), x: sx(Math.log10(q * menor)), g: grande ? 2 : 0, rot: grande, fino: passo < 1 });
    }
  }
  return out;
}

/* ---------- desenho ---------- */
let cv, cx;
function pede() { A.sujo = true; }
R.pede = pede;
function quadro(t) {
  if (A.anim) {
    let k = (t - A.anim.t0) / A.anim.dur; if (k >= 1) { fixa(); k = 1; } else {
      k = k < 0 ? 0 : k; const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      for (let i = 0; i < N; i++) { CX[i] = FX[i] + (TX[i] - FX[i]) * e; CY[i] = FY[i] + (TY[i] - FY[i]) * e; CW[i] = FW[i] + (TW[i] - FW[i]) * e; CH[i] = FH[i] + (TH[i] - FH[i]) * e; }
    }
    A.sujo = true;
  }
  if (A.sujo && A.pronto) { A.sujo = false; desenha(); marcos(); }
  requestAnimationFrame(quadro);
}
function texto(t, x, y, o) {
  o = o || {};
  cx.font = (o.peso || 500) + ' ' + (o.tam || 12) + 'px ' + (o.cond === false ? 'Barlow' : '"Barlow Condensed"') + ', sans-serif';
  cx.textAlign = o.al || 'left'; cx.textBaseline = o.base || 'alphabetic';
  if (o.halo !== false) { cx.lineWidth = o.haloL || 4; cx.strokeStyle = o.haloC || PAPEL; cx.lineJoin = 'round'; cx.strokeText(t, x, y); }
  cx.fillStyle = o.cor || TINTA; cx.fillText(t, x, y);
}
function desenha() {
  const b = A.box, L = A.lente, W_ = A.W, H_ = A.H;
  cx.setTransform(A.dpr, 0, 0, A.dpr, 0, 0);
  cx.clearRect(0, 0, W_, H_);
  const marcas = marcasRegua();
  // fios verticais nas marcas principais
  cx.strokeStyle = FIO; cx.lineWidth = 1; cx.beginPath();
  for (const m of marcas) if (m.g === 2) { const x = Math.round(m.x) + 0.5; cx.moveTo(x, b.y0); cx.lineTo(x, b.reguaY); }
  cx.stroke();
  // estrutura da lente
  if (L.modo === 'pilha' && linhas) fundoLinhas(); else if (L.modo === 'disp') fundoEixo(); else if (L.modo === 'dinheiro') fundoDinheiro();
  if (L.modo === 'pilha' && !linhas) { cx.strokeStyle = '#C9C5BA'; cx.beginPath(); cx.moveTo(b.x0, b.y1 + 0.5); cx.lineTo(b.x1, b.y1 + 0.5); cx.stroke(); }
  // faixa medida
  if (A.pincel) { const x0 = sx(A.pincel[0]), x1 = sx(A.pincel[1]); cx.fillStyle = 'rgba(255,221,60,.22)'; cx.fillRect(x0, b.y0, x1 - x0, b.reguaY - b.y0); cx.fillStyle = 'rgba(21,24,29,.55)'; cx.fillRect(x0 - 0.5, b.y0, 1, b.reguaY - b.y0); cx.fillRect(x1 - 0.5, b.y0, 1, b.reguaY - b.y0); }
  // pontos
  cx.save(); cx.beginPath(); cx.rect(0, 0, W_, b.reguaY); cx.clip();
  const ret = L.modo === 'dinheiro' || (A.anim && A.retAntes);
  const veu = A.sel >= 0;
  cx.globalAlpha = L.modo === 'disp' ? (L.bolha ? 0.55 : 0.72) : 1;
  pinta(A.mudos, MUDO, ret);
  for (let g = 0; g < A.grupos.length; g++) pinta(A.grupos[g], esquema.cores[g], ret);
  cx.globalAlpha = 1;
  if (L.bolha && !A.anim) { cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 1; cx.beginPath(); for (let i = 0; i < N; i++) if (CW[i] > 5 && ATIVO[i]) { cx.moveTo(CX[i] + CW[i], CY[i]); cx.arc(CX[i], CY[i], CW[i], 0, TAU); } cx.stroke(); }
  if (!A.anim) anotacoes();
  if (veu && !A.anim) destaqueSelecao();
  if (A.hover >= 0 && !A.anim) { const i = A.hover; if (L.escada && A.sel < 0) escada(S[i], V[i], TINTA, 1.4); anel(i, TINTA, 2); if ((L.cor === 'loja') && CW[i] > 0) haltere(i); }
  cx.restore();
  regua(marcas);
}
function pinta(lista, cor, ret) {
  if (!lista.length) return;
  cx.fillStyle = cor; cx.beginPath();
  const xmax = A.W + 40;
  for (let q = 0; q < lista.length; q++) {
    const i = lista[q], w = CW[i]; if (w < 0.25) continue; const x = CX[i]; if (x < -40 || x > xmax) continue; const y = CY[i];
    if (ret) { const h = Math.max(CH[i], 0.2); cx.rect(x - w, y - h, w * 2, h * 2); }
    else if (w < 1.5) cx.rect(x - w, y - w, w * 2, w * 2);
    else { cx.moveTo(x + w, y); cx.arc(x, y, w, 0, TAU); }
  }
  cx.fill();
}
function anel(i, cor, l) { const r = Math.max(CW[i], 2.5) + 2.5; cx.lineWidth = l + 2; cx.strokeStyle = '#fff'; cx.beginPath(); cx.arc(CX[i], A.lente.modo === 'dinheiro' ? CY[i] : CY[i], r, 0, TAU); cx.stroke(); cx.lineWidth = l; cx.strokeStyle = cor; cx.stroke(); }
function fundoLinhas() {
  const b = A.box, f = A.faixas; if (!f) return;
  for (let r = 0; r < f.length; r++) {
    const y = Math.round(f[r].y1) + 0.5;
    cx.strokeStyle = '#C9C5BA'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(b.x0, y); cx.lineTo(b.x1, y); cx.stroke();
    const md = linhas.med[r], xm = sx(Math.log10(md));
    f[r].xm = xm;
  }
}
function rotulosLinhas() {
  const b = A.box, f = A.faixas; if (!f || !linhas) return;
  for (let r = 0; r < f.length; r++) {
    const xm = f[r].xm, yb = f[r].y1; if (xm > b.x0 && xm < b.x1) { cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(xm, yb - 11); cx.lineTo(xm, yb + 1); cx.stroke(); cx.strokeStyle = TINTA; cx.lineWidth = 2.2; cx.stroke(); cx.lineCap = 'butt'; }
    const y = f[r].topo + (A.movel ? 10 : 12);
    texto(linhas.rot[r].toUpperCase(), b.x0 + 2, y, { peso: 700, tam: A.movel ? 12 : 13.5 });
    const w = cx.measureText(linhas.rot[r].toUpperCase()).width;
    texto(linhas.extra[r], b.x0 + 10 + w, y, { peso: 500, tam: A.movel ? 11.5 : 12.5, cor: CINZA });
  }
}
function fundoEixo() {
  const b = A.box, e = eixoY, fy = A.fy; if (!fy) return;
  cx.lineWidth = 1;
  for (const [v] of e.marcas) { if (v < e.min || v > e.max) continue; const y = Math.round(fy(v)) + 0.5; cx.strokeStyle = e.ref === v ? '#8E939B' : FIO; cx.beginPath(); cx.moveTo(b.x0, y); cx.lineTo(b.x1, y); cx.stroke(); }
}
function rotulosEixo() {
  const b = A.box, e = eixoY, fy = A.fy; if (!fy) return;
  for (const [v, t] of e.marcas) { if (v < e.min || v > e.max) continue; texto(t, b.x0 + 3, fy(v) - 4, { tam: A.movel ? 11.5 : 12.5, peso: 600, cor: e.ref === v ? TINTA : CINZA }); }
  texto('↑ ' + e.t, b.x0 + 3, b.y0 + 13, { tam: A.movel ? 12 : 13, peso: 600, cor: TINTA });
}
function fundoDinheiro() {
  const b = A.box, c = A.curva, g = A.barras; if (!c) return;
  // curva acumulada (painel próprio, de 0 a 100%)
  cx.strokeStyle = FIO; cx.lineWidth = 1;
  for (const v of [0, 0.5, 1]) { const y = Math.round(c.y1 - v * (c.y1 - c.y0)) + 0.5; cx.beginPath(); cx.moveTo(b.x0, y); cx.lineTo(b.x1, y); cx.stroke(); }
  let i0 = 0; while (i0 < N && LP[i0] < A.d0) i0++;
  cx.beginPath(); let ult = b.x0, uy = c.y1 - (i0 > 0 ? CUM[i0 - 1] : 0) * (c.y1 - c.y0); cx.moveTo(b.x0, uy);
  for (let i = i0; i < N && LP[i] <= A.d1; i++) { ult = sx(LP[i]); uy = c.y1 - CUM[i] * (c.y1 - c.y0); cx.lineTo(ult, uy); }
  cx.lineTo(b.x1, uy);
  cx.strokeStyle = TINTA; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.stroke();
  cx.lineTo(b.x1, c.y1); cx.lineTo(b.x0, c.y1); cx.closePath(); cx.fillStyle = 'rgba(21,24,29,.06)'; cx.fill();
  // base das barras
  cx.strokeStyle = '#C9C5BA'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(b.x0, b.y1 + 0.5); cx.lineTo(b.x1, b.y1 + 0.5); cx.stroke();
  const alvo = g.mx / 2.2, pot = Math.pow(10, Math.floor(Math.log10(alvo))), f = alvo / pot, passo = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pot;
  g.marcas = [];
  for (let v = passo; v <= g.mx; v += passo) { const y = Math.round(b.y1 - v * g.k) + 0.5; cx.strokeStyle = FIO; cx.beginPath(); cx.moveTo(b.x0, y); cx.lineTo(b.x1, y); cx.stroke(); g.marcas.push([v, y]); }
}
function ultimoAte(l) { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (LP[m] <= l) lo = m; else hi = m - 1; } return lo; }
function linhaV(l, rot, sub, y0, y1, lado) {
  const b = A.box, x = Math.round(sx(l)) + 0.5; if (x < b.x0 - 2 || x > b.x1 + 2) return;
  cx.strokeStyle = TINTA; cx.lineWidth = 1.2; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(x, y0); cx.lineTo(x, y1); cx.stroke(); cx.setLineDash([]);
  const al = lado || (x > b.x1 - 170 ? 'right' : 'left'), dx = al === 'right' ? -6 : 6;
  texto(rot, x + dx, y0 + 12, { peso: 700, tam: A.movel ? 13 : 15, al });
  if (sub) texto(sub, x + dx, y0 + (A.movel ? 26 : 29), { peso: 500, tam: A.movel ? 11.5 : 13, cor: CINZA, al });
}
function anotacoes() {
  const b = A.box, L = A.lente, z = LZ[L.id] || {};
  if (L.modo === 'pilha' && linhas) rotulosLinhas();
  caixasRot = [];
  if (L.modo === 'disp') { rotulosEixo(); if (LZ[L.id].mini.tipo === 'ranking') for (const it of LZ[L.id].mini.itens.slice(0, A.movel ? 3 : 6)) etiqueta(it.i); }
  if (L.id === 'tudo') linhaV(Math.log10(LZ._geral.mediana), 'metade custa menos de ' + fUSD(LZ._geral.mediana), 'a outra metade, mais', b.y0 + 2, b.y1);
  if (L.id === 'bolso') {
    const lim = [-9, 0, 1, 2, 3, 9], n = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) n[FAIXA[i]]++;
    for (let k = 0; k < 5; k++) {
      const a = Math.max(A.d0, lim[k]), c = Math.min(A.d1, lim[k + 1]); if (c <= a) continue;
      const xa = sx(a), xc = sx(c); if (xc - xa < 46) continue;
      texto(fPct(n[k] / N, n[k] / N < 0.02 ? 1 : 0), (xa + xc) / 2, b.y0 + 18, { peso: 700, tam: A.movel ? 17 : 22, al: 'center' });
      texto(FAIXAS[k], (xa + xc) / 2, b.y0 + (A.movel ? 32 : 36), { peso: 500, tam: A.movel ? 11 : 13, cor: CINZA, al: 'center' });
    }
    cx.strokeStyle = '#8E939B'; cx.lineWidth = 1; cx.setLineDash([3, 3]); cx.beginPath();
    for (const l of [0, 1, 2, 3]) { const x = Math.round(sx(l)) + 0.5; if (x > b.x0 && x < b.x1) { cx.moveTo(x, b.y0 + 4); cx.lineTo(x, b.y1); } } cx.stroke(); cx.setLineDash([]);
  }
  if (L.id === 'dinheiro') {
    const c = A.curva, g = A.barras;
    texto('DINHEIRO ACUMULADO, DAS MAIS BARATAS ÀS MAIS CARAS', b.x0 + 2, c.y0 - 7, { peso: 700, tam: A.movel ? 11 : 12.5 });
    texto('100%', b.x0 + 2, c.y0 + 12, { tam: 12, peso: 600, cor: CINZA }); texto('50%', b.x0 + 2, (c.y0 + c.y1) / 2 - 3, { tam: 12, peso: 600, cor: CINZA });
    texto('DINHEIRO EM 90 DIAS EM CADA FAIXA DA RÉGUA (PREÇO × VENDAS)', b.x0 + 2, g.y0 - 8, { peso: 700, tam: A.movel ? 11 : 12.5 });
    for (const [v, y] of g.marcas || []) texto(fMil(v), b.x0 + 2, y - 3, { tam: 12, peso: 600, cor: CINZA });
    const lm = Math.log10(z.meio), xm = sx(lm);
    if (xm > b.x0 && xm < b.x1) {
      const ym = (c.y0 + c.y1) / 2; cx.fillStyle = TINTA; cx.beginPath(); cx.arc(xm, ym, 4.5, 0, TAU); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.stroke();
      texto('metade do dinheiro fica acima de ' + fUSD(z.meio), xm - 9, ym - 7, { peso: 700, tam: A.movel ? 12.5 : 15, al: 'right' });
    }
  }
  if (L.escada && A.sel < 0 && A.hover < 0) for (const m of [LZ._marcos[2].i, LZ._marcos[3].i, LZ._marcos[4].i]) { escada(S[m], V[m], TINTA, 1.3, true); }
}
let caixasRot = [];
function etiqueta(i) {
  if (CW[i] < 0.5 || !ATIVO[i]) return; const b = A.box, x = CX[i], y = CY[i]; if (x < b.x0 || x > b.x1) return;
  anel(i, TINTA, 1.2);
  const t = nomeItem(i, true), tam = A.movel ? 11.5 : 13; cx.font = '600 ' + tam + 'px "Barlow Condensed", sans-serif';
  const w = cx.measureText(t).width, r = CW[i] + 7;
  const op = [[x + r, y + 4, 'left'], [x - r, y + 4, 'right'], [x + r * 0.7, y - r * 0.7, 'left'], [x - r * 0.7, y - r * 0.7, 'right'], [x + r * 0.7, y + r * 0.7 + 8, 'left'], [x - r * 0.7, y + r * 0.7 + 8, 'right'], [x, y - r - 2, 'center'], [x, y + r + 12, 'center']];
  for (const [tx, ty, al] of op) {
    const x0 = al === 'left' ? tx : al === 'right' ? tx - w : tx - w / 2, cxa = [x0 - 3, ty - tam, x0 + w + 3, ty + 4];
    if (cxa[0] < b.x0 || cxa[2] > b.x1 || cxa[1] < b.y0 + 16 || cxa[3] > b.y1) continue;
    if (caixasRot.some(c => cxa[0] < c[2] && cxa[2] > c[0] && cxa[1] < c[3] && cxa[3] > c[1])) continue;
    caixasRot.push(cxa); texto(t, tx, ty, { peso: 600, tam, al }); return;
  }
}
function escada(s, v, cor, larg, rotula) {   // liga os desgastes da mesma skin e versão
  const it = POR_SKIN[s].filter(i => V[i] === v && W[i] > 0 && CW[i] > 0).sort((a, b) => W[a] - W[b]); if (it.length < 2) return;
  cx.strokeStyle = '#fff'; cx.lineWidth = larg + 2.5; cx.lineJoin = 'round'; cx.beginPath(); it.forEach((i, k) => k ? cx.lineTo(CX[i], CY[i]) : cx.moveTo(CX[i], CY[i])); cx.stroke();
  cx.strokeStyle = cor; cx.lineWidth = larg; cx.stroke();
  for (const i of it) { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(CX[i], CY[i], 3.6, 0, TAU); cx.fill(); cx.strokeStyle = cor; cx.lineWidth = 1.6; cx.stroke(); }
  if (rotula) { const i = it[0], dir = CX[i] > A.box.x1 - 150; texto(nomeSkin(s), CX[i] + (dir ? -8 : 8), CY[i] - 7, { peso: 600, tam: A.movel ? 11.5 : 13, al: dir ? 'right' : 'left' }); }
}
function haltere(i) {   // a mesma skin nas cinco lojas, na altura do ponto
  const y = CY[i]; let mn = Infinity, mx = -Infinity;
  for (let j = 0; j < 5; j++) { const p = LJ[j][i]; if (p === p) { const x = sx(Math.log10(p)); if (x < mn) mn = x; if (x > mx) mx = x; } }
  if (!(mx > mn)) return;
  cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(mn, y); cx.lineTo(mx, y); cx.stroke();
  cx.strokeStyle = TINTA; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(mn, y); cx.lineTo(mx, y); cx.stroke();
  for (let j = 0; j < 5; j++) { const p = LJ[j][i]; if (p !== p) continue; const x = sx(Math.log10(p)); cx.fillStyle = COR_LOJA[j]; cx.beginPath(); cx.arc(x, y, 5, 0, TAU); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.stroke(); }
}
function destaqueSelecao() {
  const i = A.sel, b = A.box;
  cx.fillStyle = 'rgba(250,249,245,.62)'; cx.fillRect(0, 0, A.W, b.reguaY);
  const irm = POR_SKIN[S[i]];
  for (const v of [0, 1, 2]) {
    const it = irm.filter(k => V[k] === v && CW[k] > 0).sort((a, c) => W[a] - W[c]); if (!it.length) continue;
    const forte = v === V[i];
    if (it.length > 1) { cx.strokeStyle = forte ? TINTA : 'rgba(21,24,29,.35)'; cx.lineWidth = forte ? 1.8 : 1.1; cx.lineJoin = 'round'; if (!forte) cx.setLineDash([3, 3]); cx.beginPath(); it.forEach((k, q) => q ? cx.lineTo(CX[k], CY[k]) : cx.moveTo(CX[k], CY[k])); cx.stroke(); cx.setLineDash([]); }
    for (const k of it) {
      const r = Math.max(CW[k], 3.4) + (k === i ? 2.5 : 0.5), ret = A.lente.modo === 'dinheiro';
      cx.fillStyle = GRP[k] >= 0 ? esquema.cores[GRP[k]] : MUDO; cx.beginPath(); cx.arc(CX[k], CY[k], r, 0, TAU); cx.fill();
      cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.stroke();
      if (k === i) { cx.strokeStyle = TINTA; cx.lineWidth = 2.4; cx.beginPath(); cx.arc(CX[k], CY[k], r + 3, 0, TAU); cx.stroke(); }
    }
  }
  // rótulos de desgaste nos irmãos da mesma versão
  const mesma = irm.filter(k => V[k] === V[i] && CW[k] > 0 && W[k] > 0);
  let ultX = -99;
  for (const k of mesma.sort((a, c) => CX[a] - CX[c])) { if (CX[k] - ultX < 20 && k !== i) continue; ultX = CX[k]; texto(DESG_AB[W[k]], CX[k], CY[k] - Math.max(CW[k], 3.4) - (k === i ? 9 : 6), { peso: 700, tam: 12, al: 'center' }); }
  if (A.lente.cor === 'loja') haltere(i);
}
function regua(marcas) {
  const b = A.box, y = b.reguaY, h = b.regua;
  cx.fillStyle = FITA; cx.fillRect(0, y, A.W, h);
  cx.fillStyle = TINTA; cx.fillRect(0, y, A.W, 1.5); cx.fillRect(0, y + h - 1, A.W, 1);
  cx.strokeStyle = TINTA; cx.lineWidth = 1; cx.beginPath();
  for (const m of marcas) { const x = Math.round(m.x) + 0.5; cx.moveTo(x, y); cx.lineTo(x, y + (m.g === 2 ? h * 0.42 : m.g === 1 ? h * 0.3 : h * 0.18)); }
  cx.stroke();
  let ult = -99;
  for (const m of marcas) if (m.rot && m.x - ult > (A.movel ? 34 : 40) && m.x > b.x0 + 14 && m.x < b.x1 - (m.v >= 1000 ? 40 : 24)) {
    ult = m.x; const t = m.fino ? nf2.format(m.v) : fRegua(m.v);
    texto(t, m.x + 4, y + h - 6, { peso: m.g === 2 ? 700 : 500, tam: A.movel ? 13 : (m.g === 2 ? 15 : 13), halo: false });
  }
  texto('US$', 4, y + h - 6, { peso: 700, tam: A.movel ? 11 : 12, halo: false });
  // faixa medida
  if (A.pincel) { const x0 = sx(A.pincel[0]), x1 = sx(A.pincel[1]); cx.fillStyle = 'rgba(21,24,29,.82)'; cx.fillRect(x0, y + h - 5, x1 - x0, 5); cx.fillRect(x0 - 1.5, y, 3, h); cx.fillRect(x1 - 1.5, y, 3, h); }
  // ponteiros: item sob o cursor e item escolhido (com as cinco lojas)
  const ponteiro = (l, cor, alt) => { const x = sx(l); if (x < -10 || x > A.W + 10) return; cx.fillStyle = cor; cx.beginPath(); cx.moveTo(x, y + 1); cx.lineTo(x - alt * 0.6, y - alt); cx.lineTo(x + alt * 0.6, y - alt); cx.closePath(); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.2; cx.stroke(); };
  if (A.sel >= 0) {
    for (let j = 0; j < 5; j++) { const p = LJ[j][A.sel]; if (p !== p) continue; const x = sx(Math.log10(p)); cx.fillStyle = COR_LOJA[j]; cx.strokeStyle = TINTA; cx.lineWidth = 1; cx.beginPath(); cx.arc(x, y + h - 6, 4, 0, TAU); cx.fill(); cx.stroke(); }
    ponteiro(LP[A.sel], TINTA, 9);
  }
  if (A.hover >= 0 && A.hover !== A.sel) ponteiro(LP[A.hover], '#5F6570', 7);
  // guias dos marcos
  if (A.marcosPos) { cx.strokeStyle = '#8E939B'; cx.lineWidth = 1; cx.beginPath(); for (const m of A.marcosPos) { cx.moveTo(m.x, y + h); cx.lineTo(m.x, y + h + 4); cx.lineTo(m.cx, b.marcosY - 2); cx.lineTo(m.cx, b.marcosY + 2); } cx.stroke(); cx.fillStyle = TINTA; for (const m of A.marcosPos) { cx.beginPath(); cx.arc(m.x, y + h, 2.6, 0, TAU); cx.fill(); } }
}

/* ---------- marcos: skins reais sob a régua ---------- */
const elMarcos = new Map();
function marcos() {
  const b = A.box, cont = $('#marcos');
  const larg = A.movel ? 88 : 112, vao = 6, max = Math.max(2, Math.floor((b.x1 - b.x0 + vao) / (larg + vao)));
  const chave = [A.d0.toFixed(4), A.d1.toFixed(4), A.W, A.H, A.sel, A.filtro.arma, A.filtro.rar, A.filtro.ver, IMG ? 1 : 0].join('|');
  if (chave === A.marcosChave) return; A.marcosChave = chave;
  const esc = [], usados = new Set();
  const poe = (i, t, forte) => { if (i < 0 || usados.has(S[i]) || LP[i] < A.d0 || LP[i] > A.d1) return false; if (esc.length >= max) return false; const x = sx(LP[i]); if (!forte) for (const e of esc) if (Math.abs(e.x - x) < larg * 0.62) return false; usados.add(S[i]); esc.push({ i, t, x }); return true; };
  if (A.sel >= 0) poe(A.sel, 'escolhida', true);
  const temFiltro = A.filtro.arma !== '' || A.filtro.rar !== '' || A.filtro.ver !== '';
  if (!temFiltro) { const fixos = LZ._marcos, ordem = [0, 6, 1, 2, 4, 3, 5]; for (const k of ordem) poe(fixos[k].i, fixos[k].t); }
  // completa com as skins que mais movimentam dinheiro em cada trecho à vista
  const nt = max * 2, melhor = new Int32Array(nt).fill(-1);
  for (let i = 0; i < N; i++) { const l = LP[i]; if (l < A.d0 || l > A.d1 || !ATIVO[i] || V[i] !== 0 && !temFiltro) continue; const t = Math.min(nt - 1, ((l - A.d0) / (A.d1 - A.d0) * nt) | 0); if (melhor[t] < 0 || MONEY[i] > MONEY[melhor[t]]) melhor[t] = i; }
  const cand = Array.from(melhor).filter(i => i >= 0).sort((a, c) => MONEY[c] - MONEY[a]);
  for (const i of cand) poe(i, 'muito negociada');
  esc.sort((a, c) => a.x - c.x);
  // posição dos cartões sem sobreposição
  const meio = larg / 2; let ant = b.x0 - vao - meio + 0;
  for (const e of esc) { e.cx = Math.max(e.x, ant + larg + vao); ant = e.cx; }
  let prox = A.W - (A.movel ? 2 : 6) + meio + vao;
  for (let k = esc.length - 1; k >= 0; k--) { esc[k].cx = Math.min(esc[k].cx, prox - larg - vao); prox = esc[k].cx; }
  for (const e of esc) e.cx = Math.max(meio + 2, e.cx);
  A.marcosPos = esc;
  const vivos = new Set();
  for (const e of esc) {
    vivos.add(e.i); let el = elMarcos.get(e.i);
    if (!el) {
      el = document.createElement('button'); el.className = 'marco'; el.type = 'button';
      el.innerHTML = '<span class="mini-img"></span><span class="marco-t"></span><span class="marco-n"></span><span class="marco-p"></span>';
      el.addEventListener('click', () => R.seleciona(e.i, { semZoom: true }));
      elMarcos.set(e.i, el); cont.appendChild(el);
      el.querySelector('.marco-n').textContent = nomeItem(e.i, true); el.querySelector('.marco-p').textContent = fUSD(P[e.i]);
    }
    R.poeImagem(el.querySelector('.mini-img'), e.i);
    el.querySelector('.marco-t').textContent = e.t;
    el.classList.toggle('marco-sel', e.i === A.sel);
    el.style.width = larg + 'px'; el.style.transform = 'translate(' + Math.round(e.cx - meio) + 'px,0)';
    el.setAttribute('aria-label', e.t + ': ' + nomeItem(e.i) + ', ' + fUSD(P[e.i]));
  }
  for (const [i, el] of elMarcos) if (!vivos.has(i)) { el.remove(); elMarcos.delete(i); }
  A.sujo = true;
}
R.poeImagem = function (caixa, i) {   // imagem real com substituto de forma simples na cor da raridade
  const s = S[i], url = R.imagem(s);
  caixa.style.setProperty('--rar', COR_RAR[RAR[i]]);
  if (caixa.dataset.s === String(s) && (caixa.dataset.ok || !url)) return;
  caixa.dataset.s = s; caixa.classList.add('sem-img');
  if (!caixa.querySelector('i')) { const f = document.createElement('i'); f.textContent = D.armas[ARM[i]].replace(' Knife', '').slice(0, 12); caixa.appendChild(f); }
  else caixa.querySelector('i').textContent = D.armas[ARM[i]].replace(' Knife', '').slice(0, 12);
  const velha = caixa.querySelector('img'); if (velha) velha.remove();
  if (!url) return;
  caixa.dataset.ok = 1;
  const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
  im.onload = () => caixa.classList.remove('sem-img'); im.onerror = () => im.remove();
  im.src = url; caixa.appendChild(im);
};

/* ---------- interação ---------- */
function acha(x, y) {
  let melhor = -1, dm = 1e9;
  for (let i = 0; i < N; i++) {
    const w = CW[i]; if (w < 0.25) continue; const dx = CX[i] - x; if (dx > 30 || dx < -30) continue;
    const h = A.lente.modo === 'dinheiro' ? Math.max(CH[i], 1) : w, dy = CY[i] - y;
    let d;
    if (A.lente.modo === 'dinheiro') { d = Math.max(Math.abs(dx) - w, 0) + Math.max(Math.abs(dy) - h, 0); if (d > 3) continue; }
    else { d = Math.hypot(dx, dy) - w; if (d > (A.toque ? 12 : 5)) continue; }
    if (!ATIVO[i]) d += 4;
    if (d < dm) { dm = d; melhor = i; }
  }
  return melhor;
}
function dicaMostra(i, x, y) {
  const el = $('#dica'); if (i < 0) { el.hidden = true; return; }
  const L = A.lente; let extra = '';
  if (eixoY) extra = eixoY.fmt(eixoY.val(i));
  else if (L.modo === 'dinheiro') extra = fMil(MONEY[i]) + ' em 90 dias';
  else if (L.cor === 'loja' && LOJAMIN[i] >= 0) extra = 'menor anúncio: ' + LOJAS[LOJAMIN[i]] + ' · ' + fUSD(LJ[LOJAMIN[i]][i]);
  else if (L.cor === 'v5' && V5[i] === V5[i]) extra = fSinal(V5[i]) + ' em 5 anos';
  else extra = fNum(Q[i]) + ' vendas em 90 dias';
  if (L.bolha) extra += ' · ' + fMil(MONEY[i]);
  el.innerHTML = '<b></b><span class="dica-p"></span><span class="dica-e"></span>';
  el.children[0].textContent = nomeItem(i); el.children[1].innerHTML = '<i style="background:' + COR_RAR[RAR[i]] + '"></i>' + fUSD(P[i]) + ' · ' + rotuloRaridade(i); el.children[2].textContent = extra;
  el.hidden = false;
  const w = el.offsetWidth, h = el.offsetHeight; let px = x + 14, py = y - h - 10;
  if (px + w > A.W - 4) px = x - w - 14; if (px < 4) px = 4; if (py < 4) py = y + 16;
  el.style.transform = 'translate(' + Math.round(px) + 'px,' + Math.round(py) + 'px)';
}
function ligaEventos() {
  const pts = new Map(); let arr = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); pts.set(e.pointerId, [x, y]); A.toque = e.pointerType !== 'mouse';
    const b = A.box;
    if (pts.size === 2) { const p = [...pts.values()]; arr = { tipo: 'pinca', dist: Math.abs(p[0][0] - p[1][0]) || 1, meio: xs((p[0][0] + p[1][0]) / 2), d0: A.d0, d1: A.d1, andou: 9 }; return; }
    arr = { tipo: y >= b.reguaY - 4 && y <= b.reguaY + b.regua + 6 ? 'pincel' : 'anda', x, y, l: xs(x), d0: A.d0, d1: A.d1, andou: 0 };
    A.hover = -1; dicaMostra(-1);
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = pos(e);
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [x, y]);
    if (!arr) { if (e.pointerType === 'mouse') { const i = y < A.box.reguaY ? acha(x, y) : -1; if (i !== A.hover) { A.hover = i; pede(); } dicaMostra(i, x, y); cv.style.cursor = i >= 0 ? 'pointer' : y >= A.box.reguaY - 4 && y <= A.box.reguaY + A.box.regua + 6 ? 'ew-resize' : 'grab'; } return; }
    if (arr.tipo === 'pinca' && pts.size >= 2) { const p = [...pts.values()], dist = Math.abs(p[0][0] - p[1][0]) || 1, f = arr.dist / dist; vista(arr.meio - (arr.meio - arr.d0) * f, arr.meio + (arr.d1 - arr.meio) * f); return; }
    arr.andou = Math.max(arr.andou, Math.abs(x - arr.x) + Math.abs(y - arr.y));
    if (arr.andou < 4) return;
    if (arr.tipo === 'anda') { const dl = (x - arr.x) / A.box.kx; vista(arr.d0 - dl, arr.d1 - dl); cv.style.cursor = 'grabbing'; }
    else if (arr.tipo === 'pincel') { const l = xs(x); A.pincel = [Math.max(A.d0, Math.min(arr.l, l)), Math.min(A.d1, Math.max(arr.l, l))]; pede(); if (R.ao.vista) R.ao.vista(); }
  });
  const solta = e => {
    const [x, y] = pos(e); pts.delete(e.pointerId);
    if (!arr) return; const a = arr; if (pts.size === 0) arr = null; else return;
    if (a.tipo === 'pinca') return;
    if (a.andou < 5) {
      if (a.tipo === 'pincel') { if (A.pincel) { A.pincel = null; pede(); if (R.ao.vista) R.ao.vista(); } return; }
      const i = acha(x, y); R.seleciona(i, { semZoom: true });
    } else if (a.tipo === 'pincel' && A.pincel && A.pincel[1] - A.pincel[0] < 0.004) { A.pincel = null; pede(); }
    if (R.ao.url) R.ao.url();
  };
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); arr = null; });
  cv.addEventListener('pointerleave', () => { if (!arr) { A.hover = -1; dicaMostra(-1); pede(); } });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x] = pos(e); const f = Math.exp((e.deltaMode ? e.deltaY * 30 : e.deltaY) * 0.0016); if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { const dl = (e.deltaX || e.deltaY) / A.box.kx; vista(A.d0 + dl, A.d1 + dl); } else R.zoom(f, xs(x)); A.hover = -1; dicaMostra(-1); if (R.ao.url) R.ao.url(); }, { passive: false });
  cv.addEventListener('dblclick', e => { const [x] = pos(e); const c = xs(x); vista(c - (c - A.d0) * 0.45, c + (A.d1 - c) * 0.45, true); });
  cv.addEventListener('keydown', e => {
    const passo = (A.d1 - A.d0) * 0.15; let ok = true;
    if (e.key === 'ArrowLeft') vista(A.d0 - passo, A.d1 - passo); else if (e.key === 'ArrowRight') vista(A.d0 + passo, A.d1 + passo);
    else if (e.key === '+' || e.key === '=') R.zoom(0.7); else if (e.key === '-' || e.key === '_') R.zoom(1.4); else if (e.key === '0') vista(LMIN, LMAX, true);
    else if (e.key === 'Escape') R.seleciona(-1); else ok = false;
    if (ok) { e.preventDefault(); if (R.ao.url) R.ao.url(); }
  });
  $('#z-mais').onclick = () => { R.zoom(0.6); if (R.ao.url) R.ao.url(); }; $('#z-menos').onclick = () => { R.zoom(1.6); if (R.ao.url) R.ao.url(); };
  $('#z-tudo').onclick = () => { A.pincel = null; vista(LMIN, LMAX, true); if (R.ao.url) R.ao.url(); };
}
function mede() {
  const t = $('#tela'), r = t.getBoundingClientRect(); if (!r.width) return;
  A.movel = innerWidth < 720; A.W = Math.round(r.width); A.H = Math.round(r.height); A.dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = A.W * A.dpr; cv.height = A.H * A.dpr; cv.style.width = A.W + 'px'; cv.style.height = A.H + 'px';
  if (A.pronto) { dispoe(); fixa(); A.marcosChave = ''; pede(); $('#marcos').style.top = A.box.marcosY + 'px'; $('#marcos').style.height = A.box.marcosH + 'px'; document.documentElement.style.setProperty('--abaixo', (A.H - A.box.reguaY) + 'px'); }
}
R.limites = () => [LMIN, LMAX];
R.estatisticas = function () {   // contagens da faixa medida (ou da faixa à vista)
  const a = A.pincel ? A.pincel[0] : A.d0, b = A.pincel ? A.pincel[1] : A.d1;
  const v = [], rar = [0, 0, 0, 0, 0, 0, 0]; let q = 0, m = 0, n = 0, pmin = Infinity, pmax = 0;
  for (let i = 0; i < N; i++) { if (LP[i] < a || LP[i] > b || !ATIVO[i]) continue; n++; if (P[i] < pmin) pmin = P[i]; if (P[i] > pmax) pmax = P[i]; v.push(P[i]); q += Q[i]; m += MONEY[i]; rar[RAR[i]]++; }
  return { n, de: A.pincel || !n ? Math.pow(10, a) : pmin, ate: A.pincel || !n ? Math.pow(10, b) : pmax, med: mediana(v), vendas: q, dinheiro: m, parteDinheiro: m / A.totalDinheiro, rar, pincel: !!A.pincel, tudo: !A.pincel && a <= LMIN + 1e-6 && b >= LMAX - 1e-6 };
};
Object.assign(R, { nomeItem, nomeSkin, nomeMercado, rotuloRaridade, mediana, fNum, fUSD, fPct, fSinal, fVezes, fMil, RARIDADES, COR_RAR, DESGASTES, DESG_AB, VERSOES, LOJAS, COR_LOJA, FAIXAS, MUDO });

async function inicia() {
  cv = $('#cv'); cx = cv.getContext('2d');
  try { await carrega(); } catch (e) { $('#carrega').textContent = 'Não foi possível carregar os dados. Abra o site por um servidor (http), não como arquivo.'; console.error(e); return; }
  A.pronto = true;
  if (R.ao.antes) R.ao.antes();       // painel.js lê a URL e define lente, filtro e vista
  preparaLente(); mede();
  // entrada: os pontos sobem a partir da régua
  for (let i = 0; i < N; i++) { CX[i] = TX[i]; CY[i] = A.box.y1; CW[i] = 0; CH[i] = 0; }
  copia(CX, FX); copia(CY, FY); copia(CW, FW); copia(CH, FH);
  A.anim = A.reduz ? null : { t0: performance.now() + 120, dur: 1100 }; if (!A.anim) fixa();
  $('#carrega').remove(); marcaZoom();
  mede(); ligaEventos();
  new ResizeObserver(() => mede()).observe($('#tela'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pede);
  if (R.ao.pronto) R.ao.pronto();
  requestAnimationFrame(quadro);
}
document.addEventListener('DOMContentLoaded', inicia);
