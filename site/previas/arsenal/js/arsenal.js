/* O ARSENAL · tabela interativa do mercado de skins de CS2 · Gleidison Jr
   JS próprio, sem bibliotecas. Matriz em canvas; rótulos, painel e ficha em HTML. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CDN = 'https://community.akamai.steamstatic.com/economy/image/';

/* ---------- vocabulário ---------- */
const RAR = [['Consumidor', '#A9BACB'], ['Industrial', '#5E98D9'], ['Militar', '#4B69FF'], ['Restrito', '#8847FF'], ['Secreto', '#D32CE6'], ['Oculto', '#EB4B4B'], ['★ Rara especial', '#D9981A']];
const RAR_C = ['Consum.', 'Indust.', 'Militar', 'Restrito', 'Secreto', 'Oculto', '★ Rara'];
const GRU = ['Rifles', 'Pistolas', 'Submetralhadoras', 'Pesadas', 'Facas', 'Luvas'];
const GRU_C = ['Rifles', 'Pistolas', 'SMGs', 'Pesadas', 'Facas', 'Luvas'];
const DESG = ['Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
const DESG_C = ['Nova', 'Pouco usada', 'Testada', 'Bem desg.', 'Veterana'];
const LOJAS = [['CSFloat', '#2F6FDE'], ['Skinport', '#E0672A'], ['Waxpeer', '#8E5BD0'], ['LIS-SKINS', '#1E9E7A'], ['Market.CSGO', '#C23B6B']];
const FAIXAS = ['< US$ 1', '1 a 5', '5 a 25', '25 a 100', '100 a 500', '500 a 2 mil', '> 2 mil'];
const F_LIM = [100, 500, 2500, 10000, 50000, 200000];
const ORIG = ['De caixa', 'De coleção de mapa', 'Outras'];
const EST_PT = { 'Anodized': 'Anodizada', 'Anodized Airbrushed': 'Anod. aerografada', 'Anodized Multicolored': 'Anod. multicolor', 'Case Hardening': 'Cementada', 'Custom Paint Job': 'Pintura custom', 'Gunsmith': 'Armeiro', 'Hydrographic': 'Hidrográfica', 'None': 'Sem pintura', 'Patina': 'Pátina', 'Solid Color': 'Cor sólida', 'Spray-Paint': 'Spray' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/* ---------- formatos ---------- */
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = v => nf0.format(v);
const usd = c => c == null ? 'sem preço' : 'US$ ' + (c >= 10000 ? nf0.format(c / 100) : nf2.format(c / 100));
const usdC = c => c == null ? '–' : c >= 1e6 ? nf1.format(c / 1e5) + ' mil' : c >= 10000 ? nf0.format(c / 100) : nf2.format(c / 100);
const dolK = d => d >= 1e6 ? 'US$ ' + nf1.format(d / 1e6) + ' mi' : d >= 1e4 ? 'US$ ' + nf0.format(d / 1e3) + ' mil' : 'US$ ' + nf0.format(d);
const pct = (v, d) => v == null ? '–' : (d ? nf1 : nf0).format(v * 100) + '%';
const vari = v => v == null ? '–' : v >= 9.5 ? nf0.format(v + 1) + '×' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf0.format(Math.abs(v) * 100) + '%';
const vezes = v => (v >= 10 ? nf0 : nf1).format(v) + ' vezes';
const ord = n => n + 'ª';
const mesTxt = m => { const y = 2013 + Math.floor((m + 7) / 12), k = (m + 7) % 12; return MESES[k] + '/' + String(y).slice(2); };

/* ---------- escalas ---------- */
const bins = (lim, cores, rot) => ({ lim, cores, rot, cor: v => { let i = 0; while (i < lim.length && v >= lim[i]) i++; return cores[i]; } });
const VERDE = ['#E6E1CF', '#C5DBBE', '#94CBAE', '#57B39C', '#2B938C', '#1C6C7C', '#173F63'];
const AMBAR = ['#F1E6D2', '#F3D19C', '#EFB05F', '#E5882F', '#C95D1B', '#933612'];
const E_PRECO = bins(F_LIM, VERDE, ['<1', '1', '5', '25', '100', '500', '2 mil+']);
const E_LONGA = bins([-0.5, 0, 1, 3, 10], ['#B63A27', '#EBA48D', '#CDE6D6', '#86C9AE', '#369E85', '#0C5F58'], ['<−50%', '−50%', '0', '+100%', '+300%', '11×']);
const E_CURTA = bins([-0.2, -0.05, 0.05, 0.2], ['#B63A27', '#EBA48D', '#E4E1D8', '#86C9AE', '#17806F'], ['<−20%', '−20%', '±5%', '+5%', '+20%']);
const E_VEND = bins([30, 90, 300, 900, 2000], AMBAR, ['<30', '30', '90', '300', '900', '2 mil+']);
const E_DIN = bins([100, 1000, 5000, 20000, 60000, 150000], VERDE, ['<100', '100', '1 mil', '5 mil', '20 mil', '60 mil', '150 mil+']);
const E_OFER = bins([500, 1000, 2000, 4000, 8000], AMBAR, ['<500', '500', '1 mil', '2 mil', '4 mil', '8 mil+']);
const E_GAP = bins([0.03, 0.06, 0.1, 0.2, 0.5], AMBAR, ['<3%', '3%', '6%', '10%', '20%', '50%+']);
const E_DESG = bins([-0.3, -0.1, -0.02, 0.02, 0.5, 2, 6], ['#B63A27', '#E08A70', '#F1C9B8', '#E4E1D8', '#B5DCC8', '#6CBDA4', '#27907F', '#0C5F58'], ['<−30%', '−30%', '−10%', 'igual', '+2%', '+50%', '3×', '7×']);
const E_ST = bins([0, 0.25, 0.5, 1, 2], ['#EBA48D', '#DDE9D9', '#A6D5BE', '#5DB79F', '#22897B', '#0C5F58'], ['<0', '0', '+25%', '+50%', '2×', '3×']);
const E_ANO = bins([2015, 2017, 2019, 2021, 2023, 2025], ['#173F63', '#1C6C7C', '#2B938C', '#57B39C', '#94CBAE', '#C5DBBE', '#EFD37A'], ['2013', '2015', '2017', '2019', '2021', '2023', '2025']);
const CINZA = '#D9D5CA', OCO = '#CBC7BC', TINTA = '#15171B', TINTA2 = '#4A4F57', FIO = '#E3E0D8';

/* ---------- estado ---------- */
const E = { l: 'raridade', c: 'raridade', e: 'all', k: null, n: 0, o: null, fr: -1, fp: -1 };
let D, SK = [], ARM = [], G = {}, IMG = null, SERIES = null, LENTES = [], DIMS = {};
let celular = false;
const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const soma = a => a.reduce((x, y) => x + y, 0);
const faixa = p => { let i = 0; while (i < 6 && p >= F_LIM[i]) i++; return i; };
const nomeSkin = s => ARM[s.a].n + ' | ' + s.p;

/* ---------- carga ---------- */
async function inicia() {
  D = await (await fetch('dados/arsenal.json')).json();
  ARM = D.armas.map((a, i) => ({ i, n: a[0], g: a[1], sk: [] }));
  const s = D.s;
  for (let i = 0; i < D.meta.n; i++) {
    const k = { i, a: s.a[i], g: ARM[s.a[i]].g, p: s.p[i], r: s.r[i] % 10, contra: s.r[i] >= 10, y: s.y[i], o: s.o[i], e: s.e[i], col: s.col[i], fl: s.fl[i], st: s.st[i], sv: s.sv[i],
      w: s.w[i], pr: s.pr[i], pw: s.pw[i], ps: s.ps[i], lj: s.lj[i], gap: s.gap[i], ch: s.ch[i], v90: s.v90[i], din: s.din[i], av: s.av[i], v7: s.v7[i], v5: s.v5[i], ve: s.ve[i], v12: s.v12[i], d0: s.d0[i], h: s.h[i] };
    k.fx = faixa(k.pr);
    if (k.ps) { const r = []; for (let w = 0; w < 5; w++) if (k.ps[w] && k.pw[w]) r.push(k.ps[w] / k.pw[w] - 1); k.stp = med(r); } else k.stp = null;
    k.busca = (ARM[k.a].n + ' ' + k.p).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    SK.push(k); ARM[k.a].sk.push(k);
  }
  fatos(); defineDims(); defineLentes();
  leHash(); montaUI(); $('#app').classList.remove('carregando');
  mede(); aplica(true);
  fetch('dados/imagens.json').then(r => r.json()).then(j => { IMG = j; suja(); if (E.k != null) ficha(); });
  if (!location.hash && !localStorage.getItem('arsenal_tour')) setTimeout(() => tour(0), 500);
}

/* ---------- fatos do mercado inteiro (alimentam as frases-resposta) ---------- */
function fatos() {
  const n = SK.length; G.n = n; G.armas = ARM.length;
  G.din = soma(SK.map(s => s.din)); G.v90 = soma(SK.map(s => s.v90)); G.av = soma(SK.map(s => s.av));
  G.med = med(SK.map(s => s.pr));
  G.topo = k => SK.filter(s => s[k] != null).sort((a, b) => b[k] - a[k]);
  G.grupo = g => SK.filter(s => s.g === g);
  G.rank = {}; for (const k of ['pr', 'v90', 'din', 'v5', 've', 'v12']) { const t = G.topo(k); G.rank[k] = new Map(t.map((s, i) => [s.i, i + 1])); G.rank[k].n = t.length; }
  G.top100 = new Set(G.topo('pr').slice(0, 100).map(s => s.i));
}

/* ---------- dimensões das colunas ---------- */
function defineDims() {
  const est = D.meta.estilos.map(e => EST_PT[e] || e).concat(['Não informado']);
  DIMS = {
    raridade: { nome: 'Raridade', cols: RAR.map((r, i) => ({ n: r[0], c: RAR_C[i], m: ['Con', 'Ind', 'Mil', 'Res', 'Sec', 'Ocu', '★'][i], cor: r[1] })), col: s => s.r },
    faixa: { nome: 'Faixa de preço', cols: FAIXAS.map((f, i) => ({ n: f.replace(/^(\d)/, 'US$ $1'), c: f, m: ['<1', '1+', '5+', '25+', '100+', '500+', '2k+'][i] })), col: (s, m) => faixa(m.p) },
    ano: { nome: 'Ano de lançamento', cols: Array.from({ length: 14 }, (_, i) => ({ n: String(2013 + i), c: "'" + String(13 + i) })).concat([{ n: 'Sem data', c: 's/d' }]), col: s => s.y ? s.y - 2013 : 14 },
    desgaste: { nome: 'Desgaste', cols: DESG.map((d, i) => ({ n: d, c: DESG_C[i], m: ['FN', 'MW', 'FT', 'WW', 'BS'][i] })), porDesgaste: true, col: (s, m) => m.w },
    origem: { nome: 'Tipo de coleção', cols: ORIG.map((o, i) => ({ n: o, c: ['De caixa', 'De mapa', 'Outras'][i], m: ['Caixa', 'Mapa', 'Outras'][i] })), col: s => s.o },
    estilo: { nome: 'Estilo de pintura', cols: est.map(e => ({ n: e, c: e, m: e.replace('Anod. ', 'An.').slice(0, 5) })), col: s => s.e < 0 ? est.length - 1 : s.e }
  };
}

/* ---------- lentes ---------- */
function defineLentes() {
  const B = s => `<b>${s}</b>`;
  const nm = s => esc(nomeSkin(s));
  const rk = (lista, f, corf) => ({ tipo: 'rank', itens: lista.map(s => ({ s, v: f(s), cor: corf ? corf(s) : TINTA2 })) });
  const armas = soBool => ARM.filter(a => !soBool || a.g < 4);
  const P = { fonte: 'Preço: menor anúncio em 5 lojas, 22/12/2026.' };
  const H = { fonte: 'Histórico de vendas da Steam, mediana do mês, até mai/2026. Sem facas nem luvas.' };
  const V = { fonte: 'Vendas concluídas na Skinport, 90 dias até 22/12/2026.' };
  LENTES = [
    /* ---- ARSENAL ---- */
    { id: 'raridade', tema: 'Arsenal', q: 'Do que é feito o arsenal?', dica: 'cor = raridade', dim: 'raridade', val: s => s.r, cat: RAR.map(r => ({ rot: r[0], cor: r[1] })), agg: 'n', un: 'skins', leg: 'Raridade (as cores do jogo)', fonte: 'Catálogo do jogo em 22/12/2026.',
      achado() { const a = ARM.slice().sort((x, y) => y.sk.length - x.sk.length)[0], m = SK.filter(s => s.r === 2).length, e = SK.filter(s => s.r === 6).length;
        return `São ${B(int(G.n) + ' skins')} em ${B(G.armas + ' armas')}. A maior coleção é a da ${B(a.n)}, com ${a.sk.length}.<small>Cada quadradinho é uma skin. ${int(m)} são de raridade Militar, a mais comum entre as armas; facas e luvas (★) somam ${int(e)}.</small>`; },
      mini: () => ({ tit: 'Skins por raridade', tipo: 'barras', itens: RAR.map((r, i) => ({ rot: RAR_C[i].replace('★ ', '★'), v: SK.filter(s => s.r === i).length, cor: r[1] })), fmt: int }) },
    { id: 'lancamento', tema: 'Arsenal', q: 'Quando cada skin chegou?', dica: 'cor = ano de lançamento', dim: 'ano', val: s => s.y || null, esc: E_ANO, agg: 'n', un: 'skins', leg: 'Ano de lançamento', fmt: v => String(v), fonte: 'Data da coleção no catálogo ou primeira venda na Steam.',
      achado() { const c = {}; SK.forEach(s => { if (s.y) c[s.y] = (c[s.y] || 0) + 1; }); const t = Object.entries(c).sort((a, b) => b[1] - a[1]);
        const rec = SK.filter(s => s.y >= 2025).length;
        return `${B(t[0][0])} ainda é o ano com mais skins: ${B(t[0][1])}. Em 2025 e 2026 chegaram ${B(rec)}.<small>O ritmo caiu em 2022 e 2023 (${c[2022]} e ${c[2023]} skins) e voltou a subir depois. ${SK.filter(s => !s.y).length} skins ficam sem data.</small>`; },
      mini: () => ({ tit: 'Skins lançadas por ano', tipo: 'barras', itens: Array.from({ length: 14 }, (_, i) => ({ rot: String(13 + i), v: SK.filter(s => s.y === 2013 + i).length, cor: E_ANO.cor(2013 + i) })), fmt: int }) },
    { id: 'origem', tema: 'Arsenal', q: 'Skin de coleção de mapa vale mais?', dica: 'números = preço mediano', dim: 'origem', num: 1, val: (s, m) => m.p, esc: E_PRECO, agg: 'med', fmt: usdC, leg: 'Preço da skin (US$)', ...P,
      achado() { const a = med(SK.filter(s => s.o === 0 && s.g < 4).map(s => s.pr)), b = med(SK.filter(s => s.o === 1).map(s => s.pr));
        const ca = SK.filter(s => s.o === 0 && s.g < 4), cb = SK.filter(s => s.o === 1);
        const pa = ca.filter(s => s.pr >= 10000).length / ca.length, pb = cb.filter(s => s.pr >= 10000).length / cb.length;
        return `No preço típico, quase empata: ${B(usd(b))} nas coleções de mapa contra ${B(usd(a))} nas armas de caixa.<small>A diferença aparece no topo: ${pct(pb)} das skins de coleção de mapa passam de US$ 100, contra ${pct(pa)} das armas de caixa. Facas e luvas ficam todas no grupo "de caixa".</small>`; },
      mini: () => ({ tit: 'Armas acima de US$ 100, por origem', tipo: 'barras', itens: [0, 1].map(o => { const c = SK.filter(s => s.o === o && s.g < 4); return { rot: ORIG[o], v: c.filter(s => s.pr >= 10000).length / c.length, cor: TINTA2 }; }), fmt: v => pct(v) }) },
    { id: 'estilo', tema: 'Arsenal', q: 'Qual estilo de pintura vale mais?', dica: 'números = preço mediano', dim: 'estilo', num: 1, val: (s, m) => m.p, esc: E_PRECO, agg: 'med', fmt: usdC, leg: 'Preço da skin (US$)', ...P,
      dados() { return D.meta.estilos.map((e, i) => { const c = SK.filter(s => s.e === i && s.g < 4); return { e: EST_PT[e] || e, n: c.length, m: med(c.map(s => s.pr)) }; }).filter(x => x.n >= 15).sort((a, b) => b.m - a.m); },
      achado() { const d = this.dados(), a = d[0], z = d[d.length - 1];
        return `Entre as armas, o estilo ${B(a.e)} tem o maior preço típico: ${B(usd(a.m))}. O ${B(z.e)} fica em ${usd(z.m)}.<small>Estilo é a técnica de acabamento que o jogo registra para cada pintura. Só estilos com 15 skins ou mais.</small>`; },
      mini() { return { tit: 'Preço mediano por estilo (armas)', tipo: 'rankTxt', itens: this.dados().slice(0, 7).map(x => ({ rot: x.e, v: x.m, txt: usd(x.m), cor: E_PRECO.cor(x.m) })) }; } },

    /* ---- PREÇO ---- */
    { id: 'preco', tema: 'Preço', q: 'Quanto custa cada skin?', dica: 'cor = preço hoje', val: (s, m) => m.p, esc: E_PRECO, agg: 'med', fmt: usdC, leg: 'Preço da skin (US$)', ...P,
      achado() { const c = SK.filter(s => s.pr >= 10000).length / G.n, b = SK.filter(s => s.pr < 100).length / G.n;
        return `Metade das skins custa menos de ${B(usd(G.med))}. Só ${B(pct(c))} passam de US$ 100.<small>${pct(b)} custam menos de US$ 1. O verde escuro se concentra nas facas e luvas, no pé da tabela.</small>`; },
      mini: () => ({ tit: 'Skins por faixa de preço (US$)', tipo: 'barras', itens: FAIXAS.map((f, i) => ({ rot: E_PRECO.rot[i], v: SK.filter(s => s.fx === i).length, cor: VERDE[i] })), fmt: int }) },
    { id: 'caras', tema: 'Preço', q: 'Quais são as mais caras?', dica: 'destaque = as 100 mais caras', val: (s, m) => m.p, esc: E_PRECO, dest: s => G.top100.has(s.i), agg: 'dest', un: 'no top 100', fmt: usdC, leg: 'As 100 mais caras, pela cor do preço (US$)', ...P,
      achado() { const t = G.topo('pr'), f = t.slice(0, 100).filter(s => s.g >= 4).length;
        return `A mais cara é a ${B(nm(t[0]))}: ${B(usd(t[0].pr))}. Das 100 mais caras, ${B(f)} são facas ou luvas.<small>Entre as armas, AWP, AK-47 e M4A4 dividem o topo. Vale o desgaste mais anunciado de cada skin.</small>`; },
      mini: () => rk(G.topo('pr').slice(0, 6), s => usd(s.pr), s => RAR[s.r][1]) },
    { id: 'degrau', tema: 'Preço', q: 'A raridade encarece quanto?', dica: 'números = preço mediano', dim: 'raridade', num: 1, val: (s, m) => m.p, esc: E_PRECO, agg: 'med', fmt: usdC, leg: 'Preço da skin (US$)', ...P,
      achado() { const m = r => med(SK.filter(s => s.r === r).map(s => s.pr));
        return `Cada degrau de raridade multiplica o preço: a mediana vai de ${B(usd(m(0)))} (Consumidor) a ${B(usd(m(5)))} (Oculto).<small>Uma Oculta custa cerca de ${vezes(m(5) / m(2))} uma Militar. Facas e luvas (★): ${usd(m(6))}.</small>`; },
      mini: () => ({ tit: 'Preço mediano por raridade', tipo: 'rankTxt', itens: RAR.map((r, i) => { const m = med(SK.filter(s => s.r === i).map(s => s.pr)); return { rot: r[0], v: Math.log10(m) - .9, txt: usd(m), cor: r[1] }; }), nota: 'Barras em escala de multiplicação (cada passo = 10 vezes).' }) },
    { id: 'antigas', tema: 'Preço', q: 'Skin antiga vale mais?', dica: 'números = preço mediano por ano', dim: 'ano', num: 1, val: (s, m) => m.p, esc: E_PRECO, agg: 'med', fmt: usdC, leg: 'Preço da skin (US$)', ...P,
      achado() { const a = med(SK.filter(s => s.g < 4 && (s.y === 2013 || s.y === 2014)).map(s => s.pr)), b = med(SK.filter(s => s.g < 4 && s.y >= 2024).map(s => s.pr));
        return `Vale. Arma lançada em 2013 ou 2014 tem preço típico de ${B(usd(a))}; as de 2024 a 2026, ${B(usd(b))}.<small>São ${vezes(a / b)} o preço das novas. A conta não inclui facas nem luvas; veja a linha de medianas no topo de cada coluna.</small>`; },
      mini: () => ({ tit: 'Preço mediano das armas por ano (US$)', tipo: 'barras', itens: Array.from({ length: 14 }, (_, i) => { const m = med(SK.filter(s => s.g < 4 && s.y === 2013 + i).map(s => s.pr)); return { rot: String(13 + i), v: m, cor: E_PRECO.cor(m) }; }), fmt: v => nf2.format(v / 100).replace(/,(\d)\d$/, ',$1') }) },

    /* ---- VALORIZAÇÃO ---- */
    { id: 'cinco', tema: 'Valorização', q: 'Quais mais valorizaram em 5 anos?', dica: 'cor = variação mai/2021 a mai/2026', val: s => s.v5, esc: E_LONGA, agg: 'med', fmt: vari, leg: 'Variação do preço, mai/2021 a mai/2026', ...H,
      achado() { const t = G.topo('v5'), up = t.filter(s => s.v5 > 0).length;
        return `Das ${t.length} skins com 5 anos de histórico, ${B(up)} subiram. A do meio do ranking passou a custar ${B(vezes(med(t.map(s => s.v5)) + 1))} o preço de 2021.<small>Líder: ${nm(t[0])}, ${vari(t[0].v5)} o preço de 2021 (vale a versão comum mais vendida). Quadradinho vazado = sem histórico (facas, luvas e skins novas).</small>`; },
      mini: () => rk(G.topo('v5').slice(0, 6), s => vari(s.v5), s => E_LONGA.cor(s.v5)) },
    { id: 'estreia', tema: 'Valorização', q: 'Quem vale menos que na estreia?', dica: 'cor = variação desde o lançamento', val: s => s.ve, esc: E_LONGA, agg: 'pct', pred: v => v < 0, un: 'caíram', fmt: vari, leg: 'Variação desde os primeiros 90 dias, até mai/2026', ...H,
      achado() { const t = G.topo('ve'), q = t.filter(s => s.ve < 0), z = t[t.length - 1];
        return `${B(pct(q.length / t.length))} das ${t.length} skins acompanhadas valiam, em maio de 2026, menos que nos primeiros 90 dias de mercado.<small>Maior queda: ${nm(z)}, ${vari(z.ve)}. Quem comprou no lançamento pagou o preço da novidade.</small>`; },
      mini: () => { const t = G.topo('ve'); return rk(t.slice(-6).reverse(), s => vari(s.ve), s => E_LONGA.cor(s.ve)); } },
    { id: 'ano', tema: 'Valorização', q: 'Como foi o último ano do histórico?', dica: 'cor = variação mai/2025 a mai/2026', val: s => s.v12, esc: E_LONGA, agg: 'med', fmt: vari, leg: 'Variação do preço, mai/2025 a mai/2026', ...H,
      achado() { const t = G.topo('v12'), up = t.filter(s => s.v12 > 0).length, m = r => med(t.filter(s => s.r === r).map(s => s.v12));
        return `Entre maio de 2025 e maio de 2026, ${B(pct(up / t.length))} das ${t.length} skins subiram. As ${B('Ocultas')} dispararam: mediana de ${B(vari(m(5)))}.<small>Secretas: ${vari(m(4))}; Restritas: ${vari(m(3))}; Militares: ${vari(m(2))}. O salto aparece a partir de novembro de 2025.</small>`; },
      mini: () => ({ tit: 'Variação mediana em 12 meses, por raridade', tipo: 'barras', itens: [2, 3, 4, 5].map(r => { const m = med(SK.filter(s => s.r === r && s.v12 != null).map(s => s.v12)); return { rot: RAR_C[r], v: m, cor: RAR[r][1] }; }), fmt: vari }) },
    { id: 'semana', tema: 'Valorização', q: 'O preço mexeu nesta semana?', dica: 'cor = última semana contra 90 dias', val: s => s.v7, esc: E_CURTA, agg: 'med', fmt: vari, leg: 'Preço da última semana contra a mediana de 90 dias', fonte: 'Vendas concluídas na Skinport até 22/12/2026 (3+ vendas na semana e 20+ em 90 dias).',
      achado() { const t = G.topo('v7'), dn = t.filter(s => s.v7 <= -0.05).length, up = t.filter(s => s.v7 >= 0.05).length;
        return `Semana fraca: ${B(pct(dn / t.length))} das ${t.length} skins com vendas recentes ficaram 5% ou mais abaixo da própria mediana de 90 dias.<small>Só ${pct(up / t.length)} subiram 5% ou mais. A mediana geral foi de ${vari(med(t.map(s => s.v7)))}.</small>`; },
      mini: () => { const t = G.topo('v7'); return { tit: 'Skins por variação na semana', tipo: 'barras', itens: E_CURTA.cores.map((c, i) => ({ rot: ['< −20%', '−20 a −5', '±5%', '+5 a +20', '> +20%'][i], v: t.filter(s => E_CURTA.cor(s.v7) === c).length, cor: c })), fmt: int }; } },

    /* ---- LIQUIDEZ ---- */
    { id: 'vendas', tema: 'Liquidez', q: 'Quais vendem mais?', dica: 'cor e tamanho = unidades vendidas', val: s => s.v90, esc: E_VEND, tam: v => Math.min(1, Math.pow(v / 2500, .45)), agg: 'soma', total: () => G.v90, fmt: int, leg: 'Unidades vendidas em 90 dias', ...V,
      achado() { const t = G.topo('v90'), d = soma(t.slice(0, Math.floor(G.n / 10)).map(s => s.v90)) / G.v90;
        return `A campeã é a ${B(nm(t[0]))}: ${B(int(t[0].v90))} unidades em 90 dias. As 10% mais vendidas fazem ${B(pct(d))} de todas as vendas.<small>Rifles e pistolas somam ${pct((soma(G.grupo(0).map(s => s.v90)) + soma(G.grupo(1).map(s => s.v90))) / G.v90)} das unidades.</small>`; },
      mini: () => rk(G.topo('v90').slice(0, 6), s => int(s.v90), s => E_VEND.cor(s.v90)) },
    { id: 'dinheiro', tema: 'Liquidez', q: 'Onde está o dinheiro?', dica: 'tamanho = dólares movimentados', val: s => s.din, esc: E_DIN, tam: v => Math.min(1, Math.pow(v / 150000, .38)), agg: 'soma', total: () => G.din, fmt: v => dolK(v).replace('US$ ', ''), leg: 'Dólares movimentados em 90 dias (US$)', ...V,
      achado() { const fl = (soma(G.grupo(4).map(s => s.din)) + soma(G.grupo(5).map(s => s.din))) / G.din, vv = (soma(G.grupo(4).map(s => s.v90)) + soma(G.grupo(5).map(s => s.v90))) / G.v90;
        const t = G.topo('din'); let a = 0, k = 0; while (a < G.din / 2) a += t[k++].din;
        return `Facas e luvas são ${B(pct(vv))} das unidades vendidas, mas ${B(pct(fl))} do dinheiro.<small>Dos ${dolK(G.din)} movimentados em 90 dias, metade passou por apenas ${k} skins.</small>`; },
      mini: () => ({ tit: 'Parte do dinheiro por grupo', tipo: 'barras', itens: GRU_C.map((g, i) => ({ rot: g, v: soma(G.grupo(i).map(s => s.din)) / G.din, cor: i >= 4 ? RAR[6][1] : TINTA2 })), fmt: v => pct(v) }) },
    { id: 'paradas', tema: 'Liquidez', q: 'Quais vendem menos de uma por dia?', dica: 'destaque = menos de 90 vendas em 90 dias', val: s => s.v90, esc: E_VEND, dest: s => s.v90 < 90, agg: 'pct', pred: v => v < 90, un: 'paradas', fmt: int, leg: 'Skins com menos de 90 vendas em 90 dias', ...V,
      achado() { const q = SK.filter(s => s.v90 < 90).length / G.n, g = i => { const c = G.grupo(i); return c.filter(s => s.v90 < 90).length / c.length; };
        return `${B(pct(q))} das skins venderam menos de uma unidade por dia na Skinport.<small>${(() => { const o = [0, 1, 2, 3, 4, 5].sort((a, b) => g(a) - g(b)); return `A parcela vai de ${pct(g(o[0]))} (${GRU[o[0]].toLowerCase()}) a ${pct(g(o[5]))} (${GRU[o[5]].toLowerCase()}).`; })()} Skin parada demora a virar dinheiro.</small>`; },
      mini: () => ({ tit: 'Parcela com menos de 1 venda por dia', tipo: 'barras', itens: GRU_C.map((g, i) => { const c = G.grupo(i); return { rot: g, v: c.filter(s => s.v90 < 90).length / c.length, cor: TINTA2 }; }), fmt: v => pct(v) }) },
    { id: 'oferta', tema: 'Liquidez', q: 'Quanta coisa está à venda?', dica: 'cor = unidades anunciadas', val: s => s.av, esc: E_OFER, agg: 'soma', total: () => G.av, fmt: int, leg: 'Unidades anunciadas nas 5 lojas (todas as versões)', fonte: 'Anúncios em 5 lojas, 22/12/2026.',
      achado() { const t = G.topo('av');
        return `Há ${B(nf1.format(G.av / 1e6) + ' milhões')} de unidades anunciadas nas cinco lojas. A skin mais ofertada é a ${B(nm(t[0]))}: ${int(t[0].av)}.<small>Uma skin tem, na mediana, ${int(med(SK.map(s => s.av)))} unidades à venda, somando desgastes e versões.</small>`; },
      mini: () => rk(G.topo('av').slice(0, 6), s => int(s.av), s => E_OFER.cor(s.av)) },

    /* ---- LOJAS ---- */
    { id: 'lojas', tema: 'Lojas', q: 'O preço muda de loja para loja?', dica: 'cor = distância até a loja mais barata', val: s => s.gap, esc: E_GAP, agg: 'med', fmt: v => pct(v, 1), leg: 'Quanto o preço típico das lojas fica acima da mais barata', fonte: 'Menor anúncio em 5 lojas, 22/12/2026, sem taxas.',
      achado() { const m = f => med(SK.filter(s => s.fx === f).map(s => s.gap)), c = med(SK.filter(s => s.pr >= 10000).map(s => s.gap));
        return `Muda. O preço típico das lojas fica ${B(pct(med(SK.map(s => s.gap)), 1))} acima da loja mais barata.<small>Nas skins de menos de US$ 1 a distância é de ${pct(m(0), 1)}; nas de mais de US$ 100, ${pct(c, 1)}. Quanto mais cara a skin, mais alinhadas as lojas.</small>`; },
      mini: () => ({ tit: 'Distância mediana por faixa de preço (US$)', tipo: 'barras', itens: FAIXAS.map((f, i) => { const m = med(SK.filter(s => s.fx === i).map(s => s.gap)); return { rot: E_PRECO.rot[i], v: m, cor: E_GAP.cor(m) }; }), fmt: v => pct(v, 0) }) },
    { id: 'barata', tema: 'Lojas', q: 'Qual loja tem o menor preço?', dica: 'cor = loja mais barata', val: s => s.ch < 0 ? null : s.ch, cat: LOJAS.map(l => ({ rot: l[0], cor: l[1] })), agg: 'moda', leg: 'Loja com o menor anúncio', fonte: 'Menor anúncio em 5 lojas, 22/12/2026, sem taxas.',
      achado() { const c = LOJAS.map((l, i) => SK.filter(s => s.ch === i).length), o = c.map((v, i) => i).sort((a, b) => c[b] - c[a]);
        const car = SK.filter(s => s.pr >= 10000), cc = car.filter(s => s.ch === 0).length / car.length;
        return `${B(LOJAS[o[0]][0])} tem o menor preço em ${B(pct(c[o[0]] / G.n))} das skins e ${B(LOJAS[o[1]][0])} em ${B(pct(c[o[1]] / G.n))}.<small>Nas skins acima de US$ 100 a CSFloat vence em ${pct(cc)}. É a foto de um dia: o placar muda toda hora.</small>`; },
      mini: () => ({ tit: 'Em quantas skins cada loja é a mais barata', tipo: 'barras', itens: LOJAS.map((l, i) => ({ rot: l[0].replace('Market.CSGO', 'Market').replace('LIS-SKINS', 'LIS'), v: SK.filter(s => s.ch === i).length, cor: l[1] })), fmt: int }) },
    /* ---- DESGASTE E VERSÃO ---- */
    { id: 'desgaste', tema: 'Desgaste e versão', q: 'Quanto vale o desgaste?', dica: 'cor = preço contra a Testada em Campo', dim: 'desgaste', val: (s, m) => m.w == null || !s.pw[2] || !s.pw[m.w] ? null : s.pw[m.w] / s.pw[2] - 1, esc: E_DESG, agg: 'med', lin: m => m.w === 0, linNome: 'nova de fábrica', fmt: vari, leg: 'Preço em cada desgaste contra a mesma skin Testada em Campo', ...P,
      rel(w) { return med(SK.filter(s => s.pw[w] && s.pw[2]).map(s => s.pw[w] / s.pw[2])); },
      achado() { return `A mesma skin ${B('Nova de Fábrica')} custa, na mediana, ${B(vezes(this.rel(0)))} o preço da Testada em Campo.<small>Pouco Usada: ${vari(this.rel(1) - 1)}. Bem Desgastada: ${vari(this.rel(3) - 1)}. Veterana de Guerra: ${vari(this.rel(4) - 1)}. O prêmio está quase todo no primeiro degrau.</small>`; },
      mini() { return { tit: 'Preço mediano contra a Testada em Campo', tipo: 'barras', itens: ['Nova', 'Pouco us.', 'Testada', 'Bem desg.', 'Veterana'].map((d, i) => ({ rot: d, v: this.rel(i), cor: E_DESG.cor(this.rel(i) - 1) })), fmt: v => nf1.format(v) + '×' }; } },
    { id: 'stattrak', tema: 'Desgaste e versão', q: 'StatTrak custa quanto a mais?', dica: 'cor = prêmio da versão StatTrak', val: s => s.stp, esc: E_ST, agg: 'med', fmt: vari, leg: 'Preço da versão StatTrak contra a comum, mesmo desgaste', ...P,
      achado() { const t = SK.filter(s => s.stp != null), b = t.filter(s => s.stp < 0).length, m = g => med(t.filter(s => s.g === g).map(s => s.stp));
        return `A versão StatTrak, com contador de abates, custa ${B(pct(med(t.map(s => s.stp))) + ' a mais')} na mediana das ${int(t.length)} skins que têm as duas versões.<small>Nas facas o prêmio é de ${vari(m(4))}; nos rifles, ${vari(m(0))}. Em ${pct(b / t.length)} das skins a StatTrak sai mais barata que a comum.</small>`; },
      mini: () => { const t = SK.filter(s => s.stp != null); return { tit: 'Prêmio mediano da StatTrak por grupo', tipo: 'barras', itens: [0, 1, 2, 3, 4].map(g => { const m = med(t.filter(s => s.g === g).map(s => s.stp)); return { rot: GRU_C[g], v: m, cor: E_ST.cor(m) }; }), fmt: vari }; } }
  ];
  LENTES.forEach((l, i) => { l.i = i; if (!l.fmt) l.fmt = int; });
}
const lente = () => LENTES.find(l => l.id === E.l) || LENTES[0];
const corDe = (L, v) => v == null ? null : L.cat ? L.cat[v].cor : L.esc.cor(v);

/* ---------- geometria e marcas ---------- */
const tela = $('#tela'), ctx = tela.getContext('2d');
let W = 0, H = 0, DPR = 1, GEO = null, MARCAS = [], MAPA = new Map(), animT0 = 0, animando = false, sujo = false, hov = null, hovLin = -1, cursor = -1;
function mede() {
  const r = $('#matriz').getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2, window.devicePixelRatio || 1);
  tela.width = Math.round(W * DPR); tela.height = Math.round(H * DPR);
  celular = innerWidth <= 760;
}
function escopo() { const e = E.e; return e === 'all' ? { t: 'all' } : e[0] === 'g' ? { t: 'g', g: +e.slice(1) } : { t: 'a', a: +e.slice(1) }; }
function passa(s, m) { return (E.fr < 0 || s.r === E.fr) && (E.fp < 0 || faixa(m.p) === E.fp); }

function monta() {
  const L = lente(), dim = DIMS[E.c], esc_ = escopo(), ncol = dim.cols.length;
  // linhas
  let linhas, porGrupo = false;
  if (esc_.t === 'a') linhas = [{ a: esc_.a, n: ARM[esc_.a].n, g: ARM[esc_.a].g }];
  else if (esc_.t === 'g') linhas = ARM.filter(a => a.g === esc_.g).map(a => ({ a: a.i, n: a.n.replace(/ (Knife|Gloves)$/, ''), g: a.g }));
  else if (celular) { porGrupo = true; linhas = GRU_C.map((n, g) => ({ grupo: g, n, g })); }
  else linhas = ARM.map(a => ({ a: a.i, n: a.n, g: a.g }));
  const idx = new Map(linhas.map((l, i) => [porGrupo ? l.grupo : l.a, i]));
  // marcas
  const marcas = [];
  for (const s of SK) {
    const li = idx.get(porGrupo ? s.g : s.a); if (li == null) continue;
    if (dim.porDesgaste) { for (let w = 0; w < 5; w++) if (s.pw[w]) marcas.push({ s, w, p: s.pw[w], li }); }
    else marcas.push({ s, w: null, p: s.pr, li });
  }
  for (const m of marcas) {
    m.col = dim.col(m.s, m); m.v = L.val(m.s, m); m.ok = passa(m.s, m); m.dest = !L.dest || L.dest(m.s);
    m.cor = corDe(L, m.v); m.key = m.s.i * 8 + (m.w == null ? 7 : m.w);
  }
  // células e estatísticas
  const cel = linhas.map(() => Array.from({ length: ncol }, () => []));
  for (const m of marcas) cel[m.li][m.col].push(m);
  const ordena = (a, b) => (b.dest - a.dest) || ((b.v == null ? -Infinity : b.v) - (a.v == null ? -Infinity : a.v)) || (b.p - a.p);
  cel.forEach(l => l.forEach(c => c.sort(L.cat ? (a, b) => (b.dest - a.dest) || (b.p - a.p) : ordena)));
  const ag = ms => agrega(L, ms.filter(m => m.ok));
  linhas.forEach((l, i) => { l.cel = cel[i]; l.st = ag(L.lin ? cel[i].flat().filter(L.lin) : cel[i].flat()); l.cst = cel[i].map(ag); });
  const cols = dim.cols.map((c, j) => ({ ...c, j, st: ag(cel.map(l => l[j]).flat()), max: Math.max(0, ...cel.map(l => l[j].length)) }));
  // ordenação por coluna
  if (E.o != null && E.o < ncol && linhas.length > 1) {
    linhas.sort((a, b) => (b.cst[E.o].v == null ? -Infinity : b.cst[E.o].v) - (a.cst[E.o].v == null ? -Infinity : a.cst[E.o].v));
    linhas.forEach((l, i) => l.cel.forEach(c => c.forEach(m => m.li = i)));
  }
  // caixas
  const pagina = esc_.t === 'a';
  const rotW = pagina ? 0 : celular ? (porGrupo ? 74 : 122) : W < 800 ? 124 : 150, trilhoW = (!pagina && esc_.t === 'all' && !porGrupo && E.o == null) ? 15 : 0;
  const barW = pagina || celular ? 0 : 58, cabH = celular ? 30 : 34, barH = pagina ? 2 : celular ? 16 : 26;
  const x0 = trilhoW + rotW + 4, y0 = cabH + 3, cw = W - x0 - barW - (celular ? 6 : 16), ch = H - y0 - barH - 2;
  const nl = linhas.length; let gaps = 0;
  if (trilhoW) for (let i = 1; i < nl; i++) if (linhas[i].g !== linhas[i - 1].g) gaps++;
  const gapPx = 5, maxLin = pagina ? ch : esc_.t === 'g' || porGrupo ? Math.min(150, ch / nl) : ch / nl;
  const lh = Math.max(4, Math.min(maxLin, (ch - gaps * gapPx) / nl));
  let y = y0; linhas.forEach((l, i) => { if (trilhoW && i && l.g !== linhas[i - 1].g) y += gapPx; l.y = y; l.h = lh; y += lh; });
  // larguras das colunas
  const minW = celular ? 20 : E.n ? 0 : Math.min(18, cw / ncol * .5), livre = cw - minW * ncol;
  const pesos = cols.map(c => E.n ? 1 : c.max ? c.max + 1.5 : 0), sp = soma(pesos); let x = x0;
  cols.forEach((c, j) => { c.x = x; c.w = minW + livre * pesos[j] / sp; x += c.w; });
  // tamanho do quadradinho: o maior que cabe em todas as células
  const teto = pagina ? (celular ? 64 : 92) : esc_.t === 'g' || porGrupo ? 46 : 11, nomes = pagina;
  const cabe = s => { const g = folga(s), ah = nomes && s >= 40 ? 14 : 0;
    for (const l of linhas) for (let j = 0; j < ncol; j++) { const n = l.cel[j].length; if (!n) continue;
      const per = Math.floor((cols[j].w - 5 + g) / (s + g)), lin = Math.floor((l.h - 2 + g) / (s + ah + g)); if (per * lin < n) return false; }
    return true; };
  let S = 2; for (let s = teto; s >= 2; s -= (s > 14 ? 1 : .5)) if (cabe(s)) { S = s; break; }
  const g = folga(S), ah = nomes && S >= 40 ? 14 : 0;
  for (const l of linhas) for (let j = 0; j < ncol; j++) {
    const c = l.cel[j], n = c.length; if (!n) continue;
    const per = Math.max(1, Math.floor((cols[j].w - 5 + g) / (S + g))), lin = Math.ceil(n / per), alt = lin * (S + ah + g) - g;
    const yy = l.y + Math.max(1, (l.h - alt) / 2);
    c.forEach((m, k) => { m.tx = cols[j].x + 3 + (k % per) * (S + g); m.ty = yy + Math.floor(k / per) * (S + ah + g); m.ts = S; });
  }
  // animação: reaproveita posição anterior
  const novo = new Map();
  for (const m of marcas) { const a = MAPA.get(m.key); if (a) { m.x0 = a.x; m.y0 = a.y; m.s0 = a.sz; m.a0 = 1; } else { m.x0 = m.tx; m.y0 = m.ty; m.s0 = m.ts; m.a0 = 0; } m.x = m.x0; m.y = m.y0; m.sz = m.s0; m.al = m.a0; novo.set(m.key, m); }
  MAPA = novo; MARCAS = marcas;
  const maxL = Math.max(1e-9, ...linhas.map(l => Math.abs((E.o != null ? l.cst[E.o] : l.st).v || 0))), maxC = Math.max(1e-9, ...cols.map(c => Math.abs(c.st.v || 0)));
  GEO = { L, dim, linhas, cols, x0, y0, cw, ch, rotW, trilhoW, barW, cabH, barH, S, ah, porGrupo, pagina, maxL, maxC, esc: esc_, yFim: y };
  animT0 = performance.now(); animando = !REDUZ; if (REDUZ) for (const m of marcas) { m.x = m.tx; m.y = m.ty; m.sz = m.ts; m.al = 1; }
  cursor = -1; rotulos(); suja();
  $('#vazio').hidden = marcas.some(m => m.ok);
}
const folga = s => s < 7 ? 1 : s < 16 ? 1.5 : Math.max(3, s * .1);

function agrega(L, ms) {
  const vs = []; for (const m of ms) if (m.v != null) vs.push(m.v);
  if (L.agg === 'n') return { v: ms.length, txt: ms.length ? int(ms.length) : '' };
  if (L.agg === 'dest') { const k = ms.filter(m => m.dest).length; return { v: k, txt: k ? int(k) : '' }; }
  if (!vs.length) return { v: null, txt: '' };
  if (L.agg === 'med') { const v = med(vs); return { v, txt: L.fmt(v), cor: corDe(L, v) }; }
  if (L.agg === 'soma') { const v = soma(vs), t = L.total(); return { v, txt: v / t >= .0995 ? pct(v / t) : pct(v / t, 1), abs: L.fmt(v), cor: null }; }
  if (L.agg === 'pct') { const v = vs.filter(L.pred).length / vs.length; return { v, txt: pct(v) }; }
  if (L.agg === 'moda') { const c = {}; vs.forEach(v => c[v] = (c[v] || 0) + 1); const t = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return { v: t[1] / vs.length, txt: L.cat[t[0]].rot + ' ' + pct(t[1] / vs.length), cor: L.cat[t[0]].cor }; }
}
const aggNome = L => ({ n: 'skins', dest: L.un, med: 'mediana', soma: 'parte do total', pct: '% que ' + (L.un || ''), moda: 'mais frequente' }[L.agg]);

/* ---------- rótulos HTML (linhas, colunas, trilhos) ---------- */
function rotulos() {
  const g = GEO, R = $('#rotulos'), C = $('#cabecas'); R.textContent = ''; C.textContent = '';
  if (!g.pagina) {
    const fs = Math.max(7.5, Math.min(celular ? 11.5 : 13, g.linhas[0].h * .84));
    g.linhas.forEach((l, i) => {
      const st = E.o != null ? l.cst[E.o] : l.st;
      const b = el('button', 'rot' + (g.porGrupo || l.h > 34 ? ' alta' : ''), `<b>${esc(l.n)}</b><em>${st.txt || ''}</em>`);
      b.type = 'button'; b.style.cssText = `left:${g.trilhoW}px;top:${l.y}px;width:${g.rotW}px;height:${l.h}px;font-size:${l.h > 34 ? 14 : fs}px;line-height:${Math.min(l.h, 16)}px`;
      b.title = `${l.n}: abrir`; b.setAttribute('aria-label', `${l.n}, ${st.txt || 'sem dado'}. Abrir.`); b.dataset.li = i;
      b.onclick = () => irPara(l.grupo != null ? 'g' + l.grupo : 'a' + l.a);
      b.onmouseenter = () => { hovLin = i; suja(); }; b.onmouseleave = () => { hovLin = -1; suja(); };
      R.appendChild(b);
    });
    if (g.trilhoW) { let i = 0; while (i < g.linhas.length) { let j = i; while (j + 1 < g.linhas.length && g.linhas[j + 1].g === g.linhas[i].g) j++;
      const gi = g.linhas[i].g, b = el('button', 'trilho', (g.linhas[j].y + g.linhas[j].h - g.linhas[i].y) > 70 ? GRU_C[gi] : GRU_C[gi].slice(0, 3));
      b.type = 'button'; b.style.cssText = `left:0;top:${g.linhas[i].y}px;width:${g.trilhoW - 3}px;height:${g.linhas[j].y + g.linhas[j].h - g.linhas[i].y}px`;
      b.title = 'Ampliar ' + GRU[gi]; b.setAttribute('aria-label', 'Ampliar o grupo ' + GRU[gi]); b.onclick = () => irPara('g' + gi); R.appendChild(b); i = j + 1; } }
    const canto = el('div', 'cab canto', g.pagina ? '' : `${g.porGrupo ? 'grupo' : 'arma'} · ${E.o != null ? esc(g.cols[E.o].c) : g.L.linNome || aggNome(g.L)}`);
    canto.style.cssText = `position:absolute;left:${g.trilhoW}px;top:0;width:${g.rotW}px;height:${g.cabH}px`; if (!celular) C.appendChild(canto);
  }
  g.cols.forEach(c => {
    const curto = c.w < 78;
    const b = el('button', 'cab' + (E.o === c.j ? ' ord' : ''), `<b>${esc(c.w < 27 ? (c.m || c.c).replace(/^'/, '').slice(0, /\d/.test(c.m || c.c) ? 3 : 1) : c.w < 46 ? (c.m || c.c) : curto ? c.c : c.n)}</b>${c.w < 30 && (c.st.txt || '').length > 3 ? '' : `<em>${c.st.txt || '–'}</em>`}`);
    b.type = 'button'; b.style.cssText = `left:${c.x}px;top:0;width:${c.w - 2}px;height:${g.cabH}px`;
    b.title = `${c.n}: ordenar as armas por esta coluna`; b.setAttribute('aria-label', `${c.n}, ${c.st.txt || 'sem dado'}. Ordenar as armas por esta coluna.`); b.setAttribute('aria-pressed', E.o === c.j);
    b.onclick = () => { E.o = E.o === c.j ? null : c.j; aplica(); };
    C.appendChild(b);
  });
}

/* ---------- desenho ---------- */
const IMGS = new Map();
function imagem(i) {
  if (!IMG || !IMG[i]) return null; let o = IMGS.get(i);
  if (!o) { o = { ok: false, im: new Image() }; o.im.decoding = 'async'; o.im.onload = () => { o.ok = true; suja(); }; o.im.onerror = () => { if (!o.falha) { o.falha = true; o.im.src = CDN + IMG[i]; } }; o.im.src = CDN + IMG[i] + '/96fx96f'; IMGS.set(i, o); }
  return o.ok ? o.im : null;
}
function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function glifo(g, x, y, s, cor) { // substituto da imagem: forma simples na cor da raridade
  ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.fillStyle = cor; ctx.globalAlpha *= .9;
  if (g === 4) { ctx.rotate(-Math.PI / 5); rr(-s * .34, -s * .055, s * .46, s * .11, s * .05); ctx.fill(); ctx.beginPath(); ctx.moveTo(s * .1, -s * .07); ctx.lineTo(s * .36, 0); ctx.lineTo(s * .1, s * .07); ctx.fill(); rr(-s * .37, -s * .075, s * .2, s * .15, s * .03); ctx.fill(); }
  else if (g === 5) { rr(-s * .2, -s * .22, s * .34, s * .44, s * .1); ctx.fill(); rr(s * .1, -s * .04, s * .14, s * .22, s * .06); ctx.fill(); }
  else { rr(-s * .36, -s * .11, s * .72, s * .13, s * .03); ctx.fill(); rr(-s * .3, -s * .02, s * .13, s * .24, s * .03); ctx.fill(); if (g !== 1) { rr(s * .0, -s * .0, s * .1, s * .17, s * .02); ctx.fill(); } }
  ctx.restore();
}
function suja() { if (!sujo) { sujo = true; requestAnimationFrame(desenha); } }
function desenha(t) {
  sujo = false; const g = GEO; if (!g) return;
  let k = 1; if (animando) { k = Math.min(1, (t - animT0) / 520); const e = 1 - Math.pow(1 - k, 3); for (const m of MARCAS) { m.x = m.x0 + (m.tx - m.x0) * e; m.y = m.y0 + (m.ty - m.y0) * e; m.sz = m.s0 + (m.ts - m.s0) * e; m.al = m.a0 + (1 - m.a0) * e; } if (k >= 1) animando = false; }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  const L = g.L, xF = g.x0 + g.cw;
  // fundo: faixa da linha em foco, fios das colunas e dos grupos
  const lin = hov ? hov.li : hovLin;
  if (lin >= 0 && g.linhas[lin] && !g.pagina) { const l = g.linhas[lin]; ctx.fillStyle = '#EFEDE6'; ctx.fillRect(g.x0 - 4, l.y, g.cw + g.barW + 8, l.h); }
  ctx.strokeStyle = FIO; ctx.lineWidth = 1; ctx.beginPath();
  g.cols.forEach((c, j) => { if (j) { ctx.moveTo(Math.round(c.x) - .5, g.y0); ctx.lineTo(Math.round(c.x) - .5, g.yFim); } });
  if (g.linhas.length <= 24 && !g.pagina) g.linhas.forEach((l, i) => { if (i) { ctx.moveTo(g.x0 - 4, Math.round(l.y) - .5); ctx.lineTo(xF + g.barW, Math.round(l.y) - .5); } });
  ctx.stroke();
  if (g.trilhoW) { ctx.strokeStyle = '#B9B5AA'; ctx.beginPath(); g.linhas.forEach((l, i) => { if (i && l.g !== g.linhas[i - 1].g) { const yy = Math.round(l.y - 2.5) - .5; ctx.moveTo(0, yy); ctx.lineTo(xF + g.barW, yy); } }); ctx.stroke(); }
  // células
  if (E.n) numeros(g); else {
    const S = g.S, comImg = S >= 18;
    for (const m of MARCAS) {
      const vivo = m.ok && m.dest, al = m.al * (m.ok ? 1 : .1); if (al < .02) continue;
      let s = m.sz, x = m.x, y = m.y;
      if (!m.dest && !comImg) { x += s * .22; y += s * .22; s *= .56; }
      if (L.tam && !comImg) { const f = m.v == null ? .3 : .3 + .7 * L.tam(m.v); x += s * (1 - f) / 2; y += s * (1 - f) / 2; s *= f; }
      ctx.globalAlpha = al;
      const cor = !m.dest ? CINZA : m.cor;
      if (!comImg) {
        if (cor) { ctx.fillStyle = cor; rr(x, y, s, s, Math.min(2.2, s * .24)); ctx.fill(); }
        else { ctx.strokeStyle = OCO; ctx.lineWidth = 1; rr(x + .5, y + .5, s - 1, s - 1, Math.min(2, s * .24)); ctx.stroke(); }
      } else {
        const rad = Math.min(5, s * .1), c2 = cor || OCO;
        ctx.fillStyle = '#fff'; rr(x, y, s, s, rad); ctx.fill();
        ctx.save(); rr(x, y, s, s, rad); ctx.clip();
        ctx.globalAlpha = al * (cor ? .2 : .08); ctx.fillStyle = c2; ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = al; const bh = Math.max(3, s * .08); if (cor) { ctx.fillStyle = cor; ctx.fillRect(x, y + s - bh, s, bh); }
        const im = imagem(m.s.i);
        if (im) { const iw = s * .92, ih = iw * (im.naturalHeight / im.naturalWidth || .75); ctx.drawImage(im, x + (s - iw) / 2, y + (s - bh - ih) / 2, iw, ih); }
        else glifo(m.s.g, x, y - bh / 2, s, RAR[m.s.r][1]);
        ctx.restore();
        ctx.globalAlpha = al * .55; ctx.strokeStyle = c2; ctx.lineWidth = 1; rr(x + .5, y + .5, s - 1, s - 1, rad); ctx.stroke();
        if (g.ah && vivo) { ctx.globalAlpha = al; ctx.fillStyle = TINTA; ctx.font = `600 ${S >= 70 ? 11 : 10}px Archivo, sans-serif`; ctx.fontStretch = 'condensed'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          let tx = m.s.p; while (tx.length > 3 && ctx.measureText(tx).width > S + 2) tx = tx.slice(0, -2); if (tx !== m.s.p) tx = tx.trimEnd() + '…'; ctx.fillText(tx, x + s / 2, y + s + 3); }
      }
    }
    ctx.globalAlpha = 1;
    // seleção, foco do teclado e passagem do mouse
    const anel = (m, w, cor) => { if (!m) return; const p = Math.max(2, w + 1); ctx.strokeStyle = '#fff'; ctx.lineWidth = w + 2; rr(m.x - p, m.y - p, m.sz + 2 * p, m.sz + 2 * p, 3); ctx.stroke(); ctx.strokeStyle = cor; ctx.lineWidth = w; rr(m.x - p, m.y - p, m.sz + 2 * p, m.sz + 2 * p, 3); ctx.stroke(); };
    if (E.k != null) for (const m of MARCAS) if (m.s.i === E.k) anel(m, 2, TINTA);
    if (hov) anel(hov, 1.5, TINTA); if (cursor >= 0 && MARCAS[cursor]) anel(MARCAS[cursor], 2, '#E0531F');
  }
  // barras marginais
  ctx.globalAlpha = 1;
  if (g.barW) g.linhas.forEach(l => { const st = E.o != null ? l.cst[E.o] : l.st; if (st.v == null) return; const bw = Math.max(1, Math.abs(st.v) / g.maxL * (g.barW - 6)), bh = Math.max(2, Math.min(l.h - 2, l.h > 20 ? 8 : l.h * .46));
    ctx.fillStyle = st.cor || (st.v < 0 ? '#B63A27' : TINTA2); ctx.fillRect(xF + 6, l.y + (l.h - bh) / 2, bw, bh); });
  if (!g.pagina) g.cols.forEach(c => { if (c.st.v == null) return; const bh = Math.max(1, Math.abs(c.st.v) / g.maxC * (g.barH - 5)), bw = Math.min(c.w - 6, 60);
    ctx.fillStyle = c.st.cor || c.cor || (c.st.v < 0 ? '#B63A27' : TINTA2); ctx.fillRect(c.x + 3, g.yFim + 3, bw, bh); });
  ctx.fillStyle = TINTA; ctx.fillRect(g.x0, g.yFim + 2, g.cw, 1); if (g.barW) ctx.fillRect(xF + 5, g.y0, 1, g.yFim - g.y0);
  if (animando) suja();
}
function numeros(g) {
  const L = g.L; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let mx = 1e-9; g.linhas.forEach(l => l.cst.forEach(s => { if (s.v != null) mx = Math.max(mx, Math.abs(s.v)); }));
  g.linhas.forEach((l, li) => l.cst.forEach((st, j) => {
    if (st.v == null || (L.agg !== 'med' && L.agg !== 'pct' && L.agg !== 'moda' && !st.v)) return; const c = g.cols[j];
    let cor = st.cor; if (!cor) { const i = Math.min(6, Math.floor(Math.sqrt(st.v / mx) * 6.999)); cor = VERDE[i]; }
    const x = c.x + 1, y = l.y + .5, w = c.w - 3, h = Math.max(2, l.h - 1);
    ctx.fillStyle = cor; rr(x, y, w, h, Math.min(3, h * .2)); ctx.fill();
    const txt = L.agg === 'moda' ? pct(st.v) : L.agg === 'soma' ? st.abs : st.txt, fs = Math.min(13, h * .86);
    if (fs >= 7 && txt) { ctx.font = `500 ${fs}px "Plex Mono", monospace`; if (ctx.measureText(txt).width < w - 4) { ctx.fillStyle = claro(cor) ? TINTA : '#fff'; ctx.fillText(txt, x + w / 2, y + h / 2 + .5); } }
  }));
}
const claro = h => { const n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return .299 * r + .587 * g + .114 * b > 150; };

/* ---------- ponteiro e teclado na matriz ---------- */
function acha(px, py, raio) {
  let best = null, bd = raio * raio;
  for (const m of MARCAS) { if (!m.ok) continue; const cx = m.x + m.sz / 2, cy = m.y + m.sz / 2, dx = Math.max(0, Math.abs(px - cx) - m.sz / 2), dy = Math.max(0, Math.abs(py - cy) - m.sz / 2), d = dx * dx + dy * dy; if (d < bd || (d === 0 && bd > 0)) { bd = d; best = m; if (d === 0) break; } }
  return best;
}
function dica(m, px, py) {
  const d = $('#dica'); if (!m) { d.hidden = true; return; }
  const L = GEO.L, s = m.s; let lv = '';
  if (L.cat) lv = m.v == null ? '' : L.cat[m.v].rot; else if (L.id !== 'preco' && L.val(s, m) !== m.p) lv = m.v == null ? 'sem dado nesta pergunta' : L.fmt(m.v) + (L.agg === 'soma' && L.id === 'vendas' ? ' vendidas' : '');
  d.innerHTML = `<small>${esc(ARM[s.a].n)} · ${RAR[s.r][0]}${m.w != null ? ' · ' + DESG[m.w] : ''}</small><b>${esc(s.p)}</b><span>${usd(m.p)}${lv ? ' · ' + lv : ''}</span>`;
  d.hidden = false; const w = d.offsetWidth, h = d.offsetHeight; let x = px + 14, y = py + 14; if (x + w > W - 4) x = px - w - 10; if (y + h > H - 4) y = py - h - 10; d.style.left = Math.max(2, x) + 'px'; d.style.top = Math.max(2, y) + 'px';
}
tela.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || E.n) return; const r = tela.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  const m = acha(px, py, 3); if (m !== hov) { hov = m; suja(); } tela.style.cursor = m ? 'pointer' : 'default'; dica(m, px, py);
  if (!m && GEO) { const i = GEO.linhas.findIndex(l => py >= l.y && py < l.y + l.h); if (i !== hovLin) { hovLin = i; suja(); } } });
tela.addEventListener('pointerleave', () => { hov = null; hovLin = -1; dica(null); suja(); });
tela.addEventListener('click', e => { const r = tela.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (E.n) { const g = GEO, l = g.linhas.find(l => py >= l.y && py < l.y + l.h); if (l && px >= g.x0 && !g.pagina) irPara(l.grupo != null ? 'g' + l.grupo : 'a' + l.a); return; }
  const m = acha(px, py, celular ? 16 : 5); if (m) { E.k = m.s.i; hov = null; dica(null); grava(); ficha(); suja(); } });
tela.addEventListener('keydown', e => {
  if (!MARCAS.length || E.n) return; const vis = MARCAS.map((m, i) => i).filter(i => MARCAS[i].ok); if (!vis.length) return;
  const cur = cursor >= 0 ? MARCAS[cursor] : null; let alvo = null;
  if (e.key === 'Enter' && cur) { E.k = cur.s.i; grava(); ficha(); suja(); e.preventDefault(); return; }
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!dir) return; e.preventDefault();
  if (!cur) alvo = vis[0]; else { let bd = Infinity; for (const i of vis) { const m = MARCAS[i]; if (m === cur) continue; const dx = m.tx - cur.tx, dy = m.ty - cur.ty, a = dx * dir[0] + dy * dir[1]; if (a <= .5) continue; const o = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]), d = a + o * 3; if (d < bd) { bd = d; alvo = i; } } }
  if (alvo != null) { cursor = alvo; const m = MARCAS[alvo]; dica(m, m.tx, m.ty + m.ts); suja(); }
});
tela.addEventListener('blur', () => { cursor = -1; dica(null); suja(); });

/* ---------- painel: resposta, legenda, resumo ---------- */
function painel() {
  const L = lente();
  $('#temaNome').textContent = L.tema; $('#temaPos').textContent = `pergunta ${L.i + 1} de ${LENTES.length}`; $('#qTexto').textContent = L.q;
  $('#achado').innerHTML = L.achado();
  // legenda
  let h = '';
  if (L.cat) h = `<div class="cats">${L.cat.map(c => `<span><i style="background:${c.cor}"></i>${c.rot}</span>`).join('')}</div>`;
  else h = `<div class="esc">${L.esc.cores.map((c, i) => `<div><i style="background:${c}"></i><span>${L.esc.rot[i]}</span></div>`).join('')}</div>`;
  const ex = [];
  if (L.tam) ex.push('<span><span class="tm"><i style="width:4px;height:4px"></i><i style="width:7px;height:7px"></i><i style="width:10px;height:10px"></i></span>tamanho = quantidade</span>');
  if (L.dest) ex.push(`<span><i style="background:${CINZA};border-color:${CINZA}"></i>fora do destaque</span>`);
  if (LENTES.some(() => MARCAS.some(m => m.v == null))) ex.push('<span><i></i>sem dado</span>');
  h += `<div class="legx">${ex.join('')}</div>`;
  $('#legTit').textContent = L.leg; $('#legenda').innerHTML = h;
  // resumo
  const m = L.mini(), M = $('#mini'); $('#miniTit').textContent = m.tit || (m.tipo === 'rank' ? 'Ranking' : 'Resumo'); M.textContent = '';
  if (m.tipo === 'rank') { if (!m.tit) $('#miniTit').textContent = L.id === 'estreia' ? 'Maiores quedas desde a estreia' : 'As primeiras do ranking'; M.appendChild(rankEl(m.itens)); }
  else if (m.tipo === 'rankTxt') { const mx = Math.max(...m.itens.map(i => i.v)); M.innerHTML = `<div class="rk">${m.itens.map((it, i) => `<span class="n">${i + 1}</span><span class="t"><u>${esc(it.rot)}</u><i style="width:${Math.max(2, it.v / mx * 100)}%;background:${it.cor}"></i></span><span class="v">${it.txt}</span>`).join('')}</div>${m.nota ? `<p class="nota">${m.nota}</p>` : ''}`; }
  else M.innerHTML = barrasEl(m);
  $('#fonte').innerHTML = `${L.fonte} <a href="#" id="lkSobre">Sobre os dados</a>`; $('#lkSobre').onclick = e => { e.preventDefault(); sobre(); };
}
function rankEl(itens) {
  const d = el('div', 'rk'); itens.forEach((it, i) => { const b = el('button', '', `<span class="n">${i + 1}</span><span class="t"><u>${esc(nomeSkin(it.s))}</u><i style="width:${Math.max(3, 100 - i * 13)}%;background:${it.cor}"></i></span><span class="v">${it.v}</span>`); b.type = 'button'; b.setAttribute('aria-label', `${nomeSkin(it.s)}, ${it.v}. Abrir ficha.`); b.onclick = () => abreSkin(it.s.i); d.appendChild(b); }); return d;
}
function barrasEl(m) {
  const mx = Math.max(...m.itens.map(i => Math.abs(i.v || 0))) || 1;
  return `<div class="bc" role="img" aria-label="${esc(m.tit || '')}: ${m.itens.map(i => i.rot + ' ' + (i.v == null ? 'sem dado' : m.fmt(i.v))).join('; ')}">${m.itens.map(i => `<div><b>${i.v == null ? '' : m.fmt(i.v)}</b><i style="height:${i.v == null ? 0 : Math.max(1.5, Math.abs(i.v) / mx * 100 * .82)}%;background:${i.cor}"></i></div>`).join('')}</div><div class="bcx">${m.itens.map(i => `<span>${i.rot}</span>`).join('')}</div>`;
}

/* ---------- página da arma ---------- */
function pagina() {
  const P = $('#pagina'), e = escopo(); if (e.t !== 'a') { P.hidden = true; return; } P.hidden = false;
  const a = ARM[e.a], L = lente(), sk = a.sk, mdn = med(sk.map(s => s.pr)), din = soma(sk.map(s => s.din));
  const maisCara = sk.slice().sort((x, y) => y.pr - x.pr)[0];
  const numerica = !L.cat, vv = s => L.val(s, { p: s.pr, w: null });
  const usaLente = numerica && L.id !== 'desgaste' && sk.filter(s => vv(s) != null).length >= 3;
  const lista = (usaLente ? sk.filter(s => vv(s) != null).sort((x, y) => L.id === 'estreia' ? vv(x) - vv(y) : vv(y) - vv(x)) : sk.slice().sort((x, y) => y.pr - x.pr)).slice(0, 10);
  const rars = [...new Set(sk.map(s => s.r))].sort((x, y) => y - x);
  const escada = rars.map(r => { const c = sk.filter(s => s.r === r); return `<tr><th><i style="background:${RAR[r][1]}"></i>${RAR[r][0]} <small style="font-weight:400;color:#8A8F97">${c.length}</small></th>${[0, 1, 2, 3, 4].map(w => { const m = med(c.filter(s => s.pw[w]).map(s => s.pw[w])); return m == null ? '<td class="v">–</td>' : `<td style="background:${E_PRECO.cor(m)};color:${claro(E_PRECO.cor(m)) ? TINTA : '#fff'}">${usdC(m)}</td>`; }).join('')}</tr>`; }).join('');
  const hi = D.hist_arma[e.a]; let hist;
  if (hi) { const pts = hi.slice(1).map((v, i) => [93 + i, v]).filter(p => p[1] != null); hist = linha(pts, { h: 150, fmt: v => int(v), base: 100 }) + `<p class="nota">Mediana do preço de ${hi[0]} skins da ${esc(a.n)} que já existiam em mai/2021 (mai/2021 = 100). Em mai/2026: <b>${int(pts[pts.length - 1][1])}</b>.</p>`; }
  else hist = `<p class="nota" style="font-size:13px;color:#4A4F57">${a.g >= 4 ? 'O histórico da Steam não cobre facas nem luvas: elas passam do limite de preço do mercado da Steam.' : 'Menos de 5 skins desta arma têm histórico desde 2021.'}</p>`;
  const i0 = ARM.indexOf(a), ant = ARM[(i0 + ARM.length - 1) % ARM.length], prox = ARM[(i0 + 1) % ARM.length];
  P.innerHTML = `<div class="pcab"><h2>${esc(a.n)}</h2><div class="kp"><div>${GRU[a.g]}<b>${sk.length} skins</b></div><div>preço mediano<b>${usd(mdn)}</b></div><div>dinheiro em 90 dias<b>${pct(din / G.din, 1)} do total</b></div><div>a mais cara<b>${esc(maisCara.p)}</b></div></div>
    <div class="nav"><button type="button" class="tx" id="pgAnt">‹ ${esc(ant.n)}</button><button type="button" class="tx" id="pgProx">${esc(prox.n)} ›</button></div></div>
    <section><h3>Ranking <small>· ${usaLente ? esc(L.leg.toLowerCase()) : 'as mais caras'}</small></h3><div id="pgRank"></div></section>
    <section><h3>Escada de preço <small>· mediana em US$, raridade × desgaste</small></h3><table class="escada"><tr><th></th>${DESG_C.map(d => `<th>${d}</th>`).join('')}</tr>${escada}</table></section>
    <section><h3>História <small>· Steam, até mai/2026</small></h3>${hist}</section>`;
  const mx = Math.max(...lista.map(s => Math.abs(usaLente ? vv(s) : s.pr)));
  const d = el('div', 'rk'); lista.forEach((s, i) => { const v = usaLente ? vv(s) : s.pr; const b = el('button', '', `<span class="n">${i + 1}</span><span class="t"><u>${esc(s.p)}</u><i style="width:${Math.max(2, Math.abs(v) / mx * 100)}%;background:${usaLente ? (corDe(L, v) || TINTA2) : RAR[s.r][1]}"></i></span><span class="v">${usaLente && v !== s.pr ? L.fmt(v) : usd(s.pr)}</span>`); b.type = 'button'; b.onclick = () => abreSkin(s.i); d.appendChild(b); });
  $('#pgRank').appendChild(d);
  $('#pgAnt').onclick = () => irPara('a' + ant.i); $('#pgProx').onclick = () => irPara('a' + prox.i);
}
function linha(pts, o) { // gráfico de linha simples em SVG; pts = [[mês, valor]]
  const w = 320, h = o.h || 120, ml = 4, mr = 44, mt = 8, mb = 16; if (pts.length < 2) return '';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys), y0 = Math.min(0, ...ys);
  const X = x => ml + (x - x0) / (x1 - x0) * (w - ml - mr), Y = y => mt + (1 - (y - y0) / (y1 - y0 || 1)) * (h - mt - mb);
  let d = ''; pts.forEach((p, i) => { d += (i && pts[i - 1][0] === p[0] - 1 ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); });
  const im = ys.indexOf(y1), u = pts[pts.length - 1]; let ax = '';
  for (let a = Math.ceil((x0 + 7) / 12); a * 12 - 7 <= x1; a++) { const m = a * 12 - 7; if (m < x0) continue; if ((x1 - x0) > 80 && a % 2) continue; ax += `<line x1="${X(m)}" x2="${X(m)}" y1="${h - mb}" y2="${h - mb + 3}" stroke="#8A8F97"/><text x="${X(m)}" y="${h - 3}" text-anchor="middle">${String(2013 + a).slice(2)}</text>`; }
  return `<svg class="ln" viewBox="0 0 ${w} ${h}" role="img" aria-label="Série de preço de ${mesTxt(x0)} a ${mesTxt(x1)}">
    ${o.base ? `<line x1="${ml}" x2="${w - mr}" y1="${Y(o.base)}" y2="${Y(o.base)}" stroke="#B9B5AA" stroke-dasharray="2 3"/>` : ''}
    <line x1="${ml}" x2="${w - mr}" y1="${h - mb}" y2="${h - mb}" stroke="#15171B"/>${ax}
    <path d="${d}" fill="none" stroke="${o.cor || '#15171B'}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="${X(u[0])}" cy="${Y(u[1])}" r="2.6" fill="${o.cor || '#15171B'}"/><text x="${X(u[0]) + 5}" y="${Y(u[1]) + 3}" style="font-weight:500;fill:#15171B">${o.fmt(u[1])}</text>
    ${im < pts.length - 6 ? `<circle cx="${X(pts[im][0])}" cy="${Y(y1)}" r="2" fill="#fff" stroke="#15171B"/><text x="${X(pts[im][0])}" y="${Math.max(8, Y(y1) - 5)}" text-anchor="${X(pts[im][0]) > w * .6 ? 'end' : 'start'}">pico ${o.fmt(y1)} · ${mesTxt(pts[im][0])}</text>` : ''}</svg>`;
}

/* ---------- ficha da skin ---------- */
function svgSub(s) { const c = RAR[s.r][1]; return s.g === 4 ? `<svg viewBox="0 0 200 120" aria-hidden="true"><g transform="rotate(-28 100 60)" fill="${c}"><rect x="20" y="52" width="62" height="18" rx="5"/><path d="M82 50h74l24 11-24 11H82z" opacity=".8"/></g></svg>` : s.g === 5 ? `<svg viewBox="0 0 200 120" aria-hidden="true"><g fill="${c}"><rect x="62" y="14" width="64" height="92" rx="20"/><rect x="118" y="50" width="28" height="46" rx="12" opacity=".8"/></g></svg>` : `<svg viewBox="0 0 200 120" aria-hidden="true"><g fill="${c}"><rect x="18" y="42" width="164" height="24" rx="5"/><rect x="34" y="62" width="26" height="42" rx="5" opacity=".85"/><rect x="92" y="64" width="18" height="26" rx="4" opacity=".7"/></g></svg>`; }
async function ficha() {
  const F = $('#ficha'); if (E.k == null || !SK[E.k]) { F.hidden = true; return; }
  const s = SK[E.k], a = ARM[s.a], rc = RAR[s.r][1];
  const pos = (k, lista) => { const t = lista.filter(x => x[k] != null).sort((x, y) => y[k] - x[k]); return [t.indexOf(s) + 1, t.length]; };
  const [pa, na] = pos('pr', a.sk), [pg, ng] = pos('pr', SK), [va, nva] = pos('v90', a.sk), [vg] = pos('v90', SK);
  const li = [`<li><b>${ord(pa)}</b> mais cara das ${na} ${esc(a.n)}</li>`, `<li><b>${ord(pg)}</b> mais cara das ${int(ng)} skins</li>`, `<li><b>${ord(va)}</b> que mais vende entre as ${esc(a.n)} (${ord(vg)} no geral)</li>`];
  if (s.v5 != null) { const [p5, n5] = pos('v5', SK); li.push(`<li><b>${ord(p5)}</b> que mais valorizou em 5 anos, entre ${n5}</li>`); }
  const pmax = Math.max(...s.pw.filter(Boolean), ...(s.ps || []).filter(Boolean));
  const desg = s.pw.map((p, w) => p == null ? '' : `<span class="rt${w + 1 === s.w ? ' m' : ''}">${DESG[w]}</span><span class="tr"><i style="width:${p / pmax * 100}%;background:${rc}"></i>${s.ps && s.ps[w] ? `<i class="st" style="width:${s.ps[w] / pmax * 100}%"></i>` : ''}</span><span class="v${w + 1 === s.w ? ' m' : ''}">${usd(p)}</span>`).join('');
  const lv = s.lj.filter(Boolean), lmin = Math.min(...lv), lmax = Math.max(...lv);
  const loj = s.lj.map((p, i) => [p, i]).filter(x => x[0]).sort((x, y) => x[0] - y[0]).map(([p, i]) => `<span class="rt${p === lmin ? ' m' : ''}">${LOJAS[i][0]}</span><span class="tr"><i style="width:${p / lmax * 100}%;background:${p === lmin ? TINTA : '#B9B5AA'}"></i></span><span class="v${p === lmin ? ' m' : ''}">${usd(p)}</span>`).join('');
  const cls = v => v == null ? '' : v > 0 ? 'pos' : v < 0 ? 'neg' : '';
  const col = s.col >= 0 ? D.meta.colecoes[s.col].replace(/^The /, '').replace(/ Collection$/, '') : null;
  F.style.setProperty('--rc', rc);
  F.innerHTML = `<div class="fx"><button type="button" id="fAnt" aria-label="Skin anterior da arma">‹</button><button type="button" id="fProx" aria-label="Próxima skin da arma">›</button><button type="button" id="fX" aria-label="Fechar ficha">✕</button></div>
  <div class="img">${IMG && IMG[s.i] ? `<img alt="${esc(nomeSkin(s))}" src="${CDN + IMG[s.i]}/360fx360f">` : svgSub(s)}</div>
  <div class="corpo">
    <div><div class="arma">${esc(a.n)} <span class="pill">${s.contra ? 'Contrabando' : RAR[s.r][0]}</span>${s.st ? '<span>StatTrak</span>' : ''}${s.sv ? '<span>Souvenir</span>' : ''}</div><h2>${esc(s.p)}</h2>
      <div class="meta">${[col ? 'Coleção ' + esc(col) : null, s.y ? 'lançada em ' + s.y : null, s.fl ? 'float ' + nf2.format(s.fl[0]) + ' a ' + nf2.format(s.fl[1]) : null].filter(Boolean).join(' · ')}</div></div>
    <div class="kpis"><div><span>Preço hoje</span><b>${usd(s.pr)}</b><small>${s.w ? DESG[s.w - 1] : 'sem desgaste'}</small></div>
      <div><span>5 anos</span><b class="${cls(s.v5)}">${vari(s.v5)}</b><small>${s.v5 == null ? 'sem histórico' : 'mai/21 a mai/26'}</small></div>
      <div><span>Vendas 90 d</span><b>${int(s.v90)}</b><small>${dolK(s.din)}</small></div></div>
    <div><h3>Posição nos rankings</h3><ul class="pos-l">${li.join('')}</ul></div>
    <div><h3>Preço por desgaste${s.ps ? ' <span style="color:#E0531F;letter-spacing:0;text-transform:none">▏StatTrak</span>' : ''}</h3><div class="barras">${desg}</div></div>
    <div><h3>Nas cinco lojas · ${s.w ? DESG[s.w - 1] : ''} · 22/12/2026</h3><div class="barras">${loj}</div>${lv.length > 1 ? `<p class="nota">Da mais barata à mais cara: ${pct(lmax / lmin - 1)} de diferença, sem taxas.</p>` : ''}</div>
    <div id="fHist"><h3>Histórico na Steam</h3><p class="nota">carregando…</p></div>
    <button type="button" class="abre" id="fArma">Abrir a página da ${esc(a.n)} →</button>
  </div>`;
  const im = F.querySelector('.img img'); if (im) im.onerror = () => { if (!im.dataset.t) { im.dataset.t = 1; im.src = CDN + IMG[s.i]; } else F.querySelector('.img').innerHTML = svgSub(s); };
  F.hidden = false;
  $('#fX').onclick = fechaFicha; const ix = a.sk.indexOf(s);
  $('#fAnt').onclick = () => abreSkin(a.sk[(ix + a.sk.length - 1) % a.sk.length].i); $('#fProx').onclick = () => abreSkin(a.sk[(ix + 1) % a.sk.length].i);
  $('#fArma').onclick = () => { E.k = null; ficha(); irPara('a' + a.i); };
  if (!SERIES) SERIES = await (await fetch('dados/series.json')).json();
  if (E.k !== s.i) return; const se = SERIES[s.i], FH = $('#fHist');
  if (!se) { FH.innerHTML = `<h3>Histórico na Steam</h3><p class="nota">${s.g >= 4 ? 'Facas e luvas não têm histórico na Steam.' : 'Esta skin não tem série no histórico usado (skins de coleção sem caixa e lançamentos recentes ficam de fora).'}</p>`; return; }
  const pts = se.slice(1).map((v, i) => [se[0] + i, v]).filter(p => p[1] != null);
  FH.innerHTML = `<h3>Histórico na Steam · ${esc(s.h || '')} · US$</h3>${linha(pts, { h: 130, fmt: v => nf2.format(v / 100), cor: rc === '#A9BACB' ? '#6E8296' : rc })}<p class="nota">Mediana do mês, de ${mesTxt(pts[0][0])} a ${mesTxt(pts[pts.length - 1][0])}. Não compare com o preço de hoje nas lojas: são fontes diferentes.</p>`;
}
function fechaFicha() { E.k = null; $('#ficha').hidden = true; grava(); suja(); tela.focus({ preventScroll: true }); }
function abreSkin(i) { const s = SK[i], e = escopo(); if ((e.t === 'a' && e.a !== s.a) || (e.t === 'g' && e.g !== s.g)) { E.e = 'all'; E.k = i; aplica(); } else { E.k = i; grava(); suja(); } if (E.fr >= 0 && s.r !== E.fr) { E.fr = -1; aplica(); } ficha(); $('#ficha').focus({ preventScroll: true }); }

/* ---------- navegação e estado ---------- */
function irPara(e) { E.e = e; E.o = null; aplica(); }
function trilha() {
  const T = $('#trilha'), e = escopo(); T.textContent = '';
  const bt = (t, alvo, atual) => { const b = el('button', '', esc(t)); b.type = 'button'; if (atual) b.setAttribute('aria-current', 'true'); b.onclick = () => irPara(alvo); T.appendChild(b); };
  const sep = () => T.appendChild(el('span', '', '›'));
  bt('Arsenal', 'all', e.t === 'all');
  const GN = innerWidth < 1180 ? GRU_C : GRU;
  if (e.t === 'g') { sep(); bt(GN[e.g], 'g' + e.g, true); }
  if (e.t === 'a') { const a = ARM[e.a]; sep(); bt(GN[a.g], 'g' + a.g); sep(); bt(a.n, 'a' + a.i, true); }
  if (E.o != null && GEO && GEO.cols[E.o]) { const b = el('button', 'ord', `ordenado por ${esc(GEO.cols[E.o].n)} ✕`); b.type = 'button'; b.onclick = () => { E.o = null; aplica(); }; T.appendChild(b); }
}
function aplica(primeira) {
  if (!DIMS[E.c]) E.c = 'raridade'; if (!LENTES.some(l => l.id === E.l)) E.l = 'raridade';
  const e = escopo(); if ((e.t === 'g' && !(e.g >= 0 && e.g < 6)) || (e.t === 'a' && !ARM[e.a])) E.e = 'all';
  $('#pagina').hidden = escopo().t !== 'a'; mede(); monta(); painel(); trilha(); pagina();
  $('#selDim').value = E.c; $('#selRar').value = E.fr; $('#selFaixa').value = E.fp;
  $('#mPontos').setAttribute('aria-pressed', !E.n); $('#mNumeros').setAttribute('aria-pressed', !!E.n);
  $('#btLimpa').hidden = E.fr < 0 && E.fp < 0;
  if (!primeira) grava(); else ficha();
}
function trocaLente(id) { const L = LENTES.find(l => l.id === id); if (!L) return; E.l = id; if (L.dim) E.c = L.dim; else if (E.c === 'desgaste' || E.c === 'origem' || E.c === 'estilo' || E.c === 'ano') E.c = 'raridade'; E.n = L.num ? 1 : 0; E.o = null; aplica(); }
function grava() {
  const p = []; if (E.l !== 'raridade') p.push('l=' + E.l); if (E.c !== (lente().dim || 'raridade')) p.push('c=' + E.c); if (E.e !== 'all') p.push('e=' + E.e); if (E.k != null) p.push('k=' + E.k);
  if (!!E.n !== !!lente().num) p.push('n=' + (E.n ? 1 : 0)); if (E.o != null) p.push('o=' + E.o); if (E.fr >= 0) p.push('fr=' + E.fr); if (E.fp >= 0) p.push('fp=' + E.fp);
  history.replaceState(null, '', p.length ? '#' + p.join('&') : location.pathname + location.search);
}
function leHash() {
  const q = new URLSearchParams(location.hash.slice(1)); const L = LENTES.find(l => l.id === q.get('l'));
  E.l = L ? L.id : 'raridade'; const Lz = lente(); E.c = q.get('c') || Lz.dim || 'raridade'; E.e = q.get('e') || 'all';
  E.k = q.has('k') && SK[+q.get('k')] ? +q.get('k') : null; E.n = q.has('n') ? +q.get('n') : (Lz.num ? 1 : 0); E.o = q.has('o') ? +q.get('o') : null;
  E.fr = q.has('fr') ? +q.get('fr') : -1; E.fp = q.has('fp') ? +q.get('fp') : -1;
}
addEventListener('hashchange', () => { leHash(); aplica(true); });

/* ---------- interface fixa ---------- */
function abreFolha(f, bt) { f.hidden = false; $('#veu').hidden = false; f._volta = bt || document.activeElement; const x = f.querySelector('[aria-current]') || f.querySelector('button'); if (x) x.focus(); }
function fechaFolhas() { for (const f of [$('#lentes'), $('#sobre')]) if (!f.hidden) { f.hidden = true; if (f._volta && f._volta.focus) f._volta.focus(); } $('#veu').hidden = true; $('#btLentes').setAttribute('aria-expanded', 'false'); }
function montaUI() {
  const sd = $('#selDim'); for (const k in DIMS) sd.add(new Option(DIMS[k].nome, k)); sd.onchange = () => { E.c = sd.value; E.o = null; aplica(); };
  const sr = $('#selRar'); sr.add(new Option('Todas as raridades', -1)); RAR.forEach((r, i) => sr.add(new Option(r[0], i))); sr.onchange = () => { E.fr = +sr.value; aplica(); };
  const sf = $('#selFaixa'); sf.add(new Option('Todos os preços', -1)); FAIXAS.forEach((f, i) => sf.add(new Option(f.replace(/^(\d)/, 'US$ $1'), i))); sf.onchange = () => { E.fp = +sf.value; aplica(); };
  $('#btLimpa').onclick = () => { E.fr = E.fp = -1; aplica(); };
  $('#mPontos').onclick = () => { E.n = 0; aplica(); }; $('#mNumeros').onclick = () => { E.n = 1; aplica(); };
  $('#btAnt').onclick = () => trocaLente(LENTES[(lente().i + LENTES.length - 1) % LENTES.length].id);
  $('#btProx').onclick = () => trocaLente(LENTES[(lente().i + 1) % LENTES.length].id);
  $('#marca').onclick = e => { e.preventDefault(); Object.assign(E, { l: 'raridade', c: 'raridade', e: 'all', k: null, n: 0, o: null, fr: -1, fp: -1 }); aplica(); ficha(); };
  // folha das lentes
  const F = $('#lentes'), temas = [...new Set(LENTES.map(l => l.tema))];
  F.innerHTML = `<button type="button" class="x" aria-label="Fechar">✕</button><h2>20 perguntas ao arsenal</h2><p>Cada pergunta recolore a tabela e traz uma resposta com número. Escolha uma.</p><div class="temas">${temas.map(t => `<div><h3>${t}</h3>${LENTES.filter(l => l.tema === t).map(l => `<button type="button" data-l="${l.id}">${l.q}<small>${l.dica}</small></button>`).join('')}</div>`).join('')}</div>`;
  F.querySelector('.x').onclick = fechaFolhas; F.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { fechaFolhas(); trocaLente(b.dataset.l); });
  $('#btLentes').onclick = () => { F.querySelectorAll('[data-l]').forEach(b => b.dataset.l === E.l ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); $('#btLentes').setAttribute('aria-expanded', 'true'); abreFolha(F, $('#btLentes')); };
  $('#veu').onclick = fechaFolhas; $('#btSobre').onclick = sobre; $('#btTour').onclick = () => tour(0);
  $('#puxa').onclick = () => $('#painel').classList.toggle('aberto');
  $('#achado').onclick = () => { if (celular) $('#painel').classList.toggle('aberto'); };
  // busca
  const B = $('#busca'), S = $('#sugestoes'); let sel = -1, res = [];
  const mostra = () => { const q = B.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().split(/\s+/).filter(Boolean); sel = -1;
    if (!q.length) { S.hidden = true; B.setAttribute('aria-expanded', 'false'); return; }
    res = SK.filter(s => q.every(t => s.busca.includes(t))).sort((a, b) => b.din - a.din).slice(0, 8);
    S.innerHTML = res.length ? res.map((s, i) => `<li role="option" id="sg${i}" data-i="${s.i}"><i style="background:${RAR[s.r][1]}"></i>${esc(nomeSkin(s))}<span>${usd(s.pr)}</span></li>`).join('') : '<li style="color:#8A8F97;cursor:default">nenhuma skin com esse nome</li>';
    S.hidden = false; B.setAttribute('aria-expanded', 'true'); };
  const escolhe = i => { S.hidden = true; B.value = ''; B.blur(); abreSkin(i); };
  B.oninput = mostra; B.onfocus = mostra;
  B.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!res.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length; [...S.children].forEach((c, i) => c.setAttribute('aria-selected', i === sel)); B.setAttribute('aria-activedescendant', 'sg' + sel); }
    else if (e.key === 'Enter' && res.length) escolhe(res[Math.max(0, sel)].i); else if (e.key === 'Escape') { S.hidden = true; B.blur(); } };
  S.onmousedown = e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); escolhe(+li.dataset.i); } };
  B.onblur = () => setTimeout(() => { S.hidden = true; }, 120);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#tour').hidden) return fimTour(); if (!$('#lentes').hidden || !$('#sobre').hidden) return fechaFolhas(); if (E.k != null) return fechaFicha(); const x = escopo(); if (x.t === 'a') return irPara('g' + ARM[x.a].g); if (x.t === 'g') return irPara('all'); }
    if (e.key === '/' && document.activeElement !== B && !/INPUT|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); B.focus(); }
  });
  let rz; const remede = () => { clearTimeout(rz); rz = setTimeout(() => { const r = $('#matriz').getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1 || celular !== (innerWidth <= 760)) { MAPA = new Map(); aplica(true); } }, 80); };
  addEventListener('resize', remede); if (window.ResizeObserver) new ResizeObserver(remede).observe($('#matriz'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(suja);
}

/* ---------- sobre os dados ---------- */
function sobre() {
  const F = $('#sobre');
  F.innerHTML = `<button type="button" class="x" aria-label="Fechar">✕</button><h2>Sobre os dados</h2>
  <p>O Arsenal mostra ${int(G.n)} skins de Counter-Strike 2 em ${G.armas} armas. Tudo aqui é contagem, mediana, percentual e ranking: análise descritiva, sem modelo.</p>
  <h3>De onde vem cada número</h3><ul>
  <li><b>Preço de hoje:</b> menor anúncio de cada skin em cinco lojas (CSFloat, Skinport, Waxpeer, LIS-SKINS e Market.CSGO), coletado em 22/12/2026. O preço do item é a mediana das lojas (com menos de 3 lojas, o menor anúncio). O preço da skin é o do desgaste mais anunciado da versão comum.</li>
  <li><b>Vendas e dinheiro:</b> vendas concluídas na Skinport nos 90 dias até 22/12/2026, somando desgastes e versões.</li>
  <li><b>Valorização:</b> histórico diário de vendas da Steam, de 2013 a junho de 2026 (conjunto aberto cs2-skin-market-price-history). Uso a mediana de cada mês. As variações terminam em <b>maio de 2026</b>.</li>
  <li><b>Catálogo e imagens:</b> arquivos do jogo reunidos pelo projeto ByMykel/CSGO-API; as imagens vêm do servidor da Steam.</li></ul>
  <h3>Limites que você precisa saber</h3><ul>
  <li>O histórico da Steam <b>não tem facas nem luvas</b> e não tem várias skins famosas de coleção sem caixa (Dragon Lore, Howl, Redline). Na tabela, elas aparecem como quadradinho vazado nas perguntas de valorização.</li>
  <li><b>Não misturo as duas fontes de preço.</b> O preço da Steam em dezembro de 2026 é cerca de metade do registrado em maio de 2026 no histórico, e não dá para saber se foi queda real ou diferença de fonte. Por isso "valorização" vale só até maio de 2026.</li>
  <li>As lojas são a foto de <b>um dia</b>, com preço pedido e sem taxas. O placar entre elas muda o tempo todo.</li>
  <li>Para entrar no ranking de 5 anos a skin precisa custar US$ 0,25 ou mais em mai/2021 e ter 30 vendas no mês nas duas pontas. No "desde a estreia", 300 vendas nos primeiros 90 dias.</li>
  <li>As fases do Doppler aparecem juntas, como uma skin só, e quase não têm vendas registradas na Skinport. A M4A4 Howl (Contrabando) fica na coluna Oculto.</li>
  <li>Cerca de 0,1% dos preços diários do histórico são erros da fonte; a mediana do mês contorna isso.</li></ul>
  <div class="autor"><span>Feito por <b>Gleidison Jr</b>, analista e cientista de dados.</span><a href="https://github.com/Gleidisonjr/skinlytics" target="_blank" rel="noopener">github.com/Gleidisonjr/skinlytics</a><span style="color:#8A8F97">Dados preparados em Python (DuckDB). Sem vínculo com a Valve.</span></div>`;
  F.querySelector('.x').onclick = fechaFolhas; abreFolha(F, $('#btSobre'));
}

/* ---------- tour ---------- */
const PASSOS = [
  { h: 'Isto é o arsenal inteiro', p: 'Cada quadradinho é uma skin. As <b>linhas</b> são as armas, as <b>colunas</b> são as raridades e a cor é a do próprio jogo. Ao lado de cada arma, um número; nas bordas, as barras resumem linhas e colunas.', e: { l: 'raridade' } },
  { h: 'Troque a pergunta, a tabela responde', p: 'São 20 perguntas. Esta pinta cada skin pelo preço: <b>metade custa menos de US$ 7</b>, e o verde escuro mora nas facas e luvas, no pé da tabela.', e: { l: 'preco' } },
  { h: 'O dinheiro não está onde estão as vendas', p: 'Aqui o tamanho é o dinheiro movimentado em 90 dias. Facas e luvas são poucas unidades, mas <b>mais de 60% do dinheiro</b>.', e: { l: 'dinheiro' } },
  { h: 'Quem valorizou em 5 anos', p: 'Com o histórico da Steam até maio de 2026: das skins acompanhadas, <b>quase todas subiram</b>. Vazado significa sem histórico.', e: { l: 'cinco' } },
  { h: 'Vire a tabela', p: 'Troque as <b>colunas</b> (raridade, preço, ano, desgaste) ou peça <b>Números</b> para ler medianas. Aqui: skin antiga vale mais, ano a ano.', e: { l: 'antigas' } },
  { h: 'Entre numa arma', p: 'Clique no nome de uma arma para abrir a página dela: ranking, escada de preço por raridade e desgaste, e a história. Esta é a <b>AK-47</b>.', e: { l: 'preco', e: 'a0' } },
  { h: 'Agora é com você', p: 'Clique numa skin para ver a <b>ficha</b> com as cinco lojas e o histórico. Use a busca para achar a sua. Tecla <b>/</b> busca, <b>Esc</b> volta.', e: { l: 'raridade', e: 'all' } }
];
let passo = 0;
function tour(i) {
  passo = i; const T = $('#tour'), p = PASSOS[i]; E.k = null; $('#ficha').hidden = true; fechaFolhas();
  const L = LENTES.find(l => l.id === p.e.l); E.l = p.e.l; E.c = L.dim || 'raridade'; E.n = L.num ? 1 : 0; E.o = null; E.fr = E.fp = -1; E.e = p.e.e ? (p.e.e === 'a0' ? 'a' + ARM.findIndex(a => a.n === 'AK-47') : p.e.e) : 'all'; aplica(true);
  T.innerHTML = `<div class="pts">${PASSOS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="p">Tour · ${i + 1} de ${PASSOS.length}</div><h3>${p.h}</h3><p>${p.p}</p><div class="b"><button type="button" class="pula">${i === PASSOS.length - 1 ? '' : 'Pular'}</button>${i ? '<button type="button" class="vol">Voltar</button>' : ''}<button type="button" class="pri">${i === PASSOS.length - 1 ? 'Explorar' : 'Seguir'}</button></div>`;
  T.hidden = false; T.querySelector('.pula').onclick = fimTour; const v = T.querySelector('.vol'); if (v) v.onclick = () => tour(i - 1);
  const pri = T.querySelector('.pri'); pri.onclick = () => i === PASSOS.length - 1 ? fimTour() : tour(i + 1); pri.focus();
}
function fimTour() { $('#tour').hidden = true; try { localStorage.setItem('arsenal_tour', '1'); } catch (e) { } grava(); $('#btLentes').focus(); }

inicia().catch(e => { console.error(e); $('#app').classList.remove('carregando'); $('#palco').insertAdjacentHTML('beforeend', '<p style="padding:20px">Não consegui carregar os dados. Sirva a pasta por HTTP (python3 -m http.server).</p>'); });
})();
