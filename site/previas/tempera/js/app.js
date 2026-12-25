'use strict';
/* Têmpera · app: perguntas, estado na URL, texto encaixado, ficha, busca, passeio */
(() => {
  const $ = s => document.querySelector(s), C = T.cena;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const st = { p: '10', t: null, o: null, f: null, m: null, a: null, k: null, s: null, r: false, g: null };
  let M, N, vis = null, pronto = false, novato = true;
  try { novato = !localStorage.getItem('tempera-visto'); } catch (e) { }
  const visto = () => { if (!novato) return; novato = false; try { localStorage.setItem('tempera-visto', '1'); } catch (e) { } };

  /* ---------- números em português ---------- */
  const nf = (v, d = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmt = T.fmt = {
    moeda: () => st.r ? 'R$' : 'US$',
    din(v, m, bruto) { if (v == null || !(v === v)) return 'sem preço'; if (st.r && !bruto) v *= T.cambio[m == null ? T.M - 1 : m]; const s = fmt.moeda() + ' ';
      if (v >= 1e9) return s + nf(v / 1e9, 1) + ' bilhões'; if (v >= 1e6) return s + nf(v / 1e6, v < 1e7 ? 1 : 0).replace(/,0$/, '') + (v < 1.95e6 ? ' milhão' : ' milhões'); if (v >= 1e4) return s + nf(v / 1e3, 0) + ' mil'; if (v >= 100) return s + nf(v, 0); return s + nf(v, 2); },
    pct(f, sinal) { const a = Math.abs(f * 100), s = nf(a, a < 9.95 && a >= .05 ? 1 : 0).replace(/,0$/, ''); return (sinal ? (f < 0 ? '−' : '+') : (f < 0 ? '−' : '')) + s + '%'; },
    vezes: v => nf(v, v < 9.95 ? 2 : v < 99.5 ? 1 : 0) + '×',
    int: v => nf(Math.round(v)),
    mes: m => T.MES3[+T.meses[m].slice(5, 7) - 1] + ' ' + T.meses[m].slice(0, 4),
    mesL: s => T.MESL[+s.slice(5, 7) - 1] + ' de ' + s.slice(0, 4),
  };
  const sobe = (v, pl) => (v >= 0 ? (pl ? 'subiram ' : 'subiu ') : (pl ? 'caíram ' : 'caiu ')) + fmt.pct(Math.abs(v));

  /* ---------- as 28 perguntas, em 6 assuntos ---------- */
  const A = id => T.ana[id], ser = (id, n) => A(id).dados.series[n].valores;
  const mesCol = s => T.meses.indexOf(s);
  const ASSUNTOS = [['anos', 'Anos'], ['estreia', 'Estreia'], ['preco', 'Preço'], ['dinheiro', 'Dinheiro'], ['versoes', 'Versões'], ['lojas', 'Lojas']];
  const rank = (id, grupo) => () => { const d = A(id).dados, it = (grupo ? d.grupos[typeof grupo === 'function' ? grupo() : grupo] : d).itens; return it.slice(0, 8).map(x => ({ skin: T.porId.get(x.skin), nome: x.nome, sub: x.desgaste, val: x.unidade === 'usd' ? fmt.din(x.valor) : x.unidade === 'vezes' ? fmt.vezes(x.valor) : x.unidade === 'fracao' ? fmt.pct(x.valor, 1) : fmt.int(x.valor) })); };
  const anoSel = () => st.a || Object.keys(A('09').dados.grupos).pop();
  const marcoSel = () => { if (st.k != null) return +st.k; const it = A('24').dados.itens, alvo = A('24').destaque.valor; const k = it.findIndex(x => x.ocultas === alvo); return k < 0 ? it.length - 1 : k; };
  const rarValor = (id, f, ult) => () => { const d = A(id).dados, o = {}; if (d.categorias) d.categorias.forEach((c, i) => o[c] = f(d.series[0].valores[i])); else d.series.forEach(s => { const v = s.valores[ult ? s.valores.length - 1 : 0]; if (v != null) o[s.nome] = f(v); }); return o; };
  const Q = T.Q = {
    '10': { as: 'anos', rot: 'melhor e pior', tinta: 'ano', trama: 'estreia', regua: () => ({ tipo: 'ano', col0: 5, v: ser('10', 0), base: 0, fmt: v => fmt.pct(v, 1), nome: 'variação típica no ano' }) },
    '11': { as: 'anos', rot: 'guardar um ano', tinta: 'ano', trama: 'estreia', regua: () => ({ tipo: 'mes', v: ser('11', 0), fmt: v => fmt.pct(v), nome: 'parte das versões que subiu em 12 meses', curto: 'subiram', ult: M - 1 }) },
    '09': { as: 'anos', rot: 'campeãs do ano', tinta: 'ano', trama: () => ['ano', anoSel()], regua: () => ({ tipo: 'ano', col0: 5, v: ser('10', 0), base: 0, fmt: v => fmt.pct(v, 1), nome: 'toque num ano' }), lista: rank('09', anoSel),
      frase: () => { const x = A('09').dados.grupos[anoSel()].itens[0]; return `Em ${anoSel()}, ${x.nome} (${x.desgaste}): de ${fmt.din(x.preco_inicial)} para <b>${fmt.din(x.preco_final)}</b>.`; },
      passos: () => { const ks = Object.keys(A('09').dados.grupos), i = ks.indexOf(anoSel()); return { rot: anoSel(), ant: i > 0 ? { a: ks[i - 1] } : null, seg: i < ks.length - 1 ? { a: ks[i + 1] } : null }; } },
    '24': { as: 'anos', rot: 'marcos', tinta: 'ano', trama: () => ['janela', marcoSel()], perg: 'O que mexeu nos preços em volta de cada marco?',
      regua: () => { const v = new Array(M).fill(null), it = A('24').dados.itens; it.forEach((x, k) => { const c = mesCol(x.dia.slice(0, 7)); if (v[c] == null || k === marcoSel()) v[c] = x.valor; }); return { tipo: 'marcos', v, base: 0, fmt: x => fmt.pct(x, 1), nome: 'variação típica na janela de cada marco', marca: [mesCol(it[marcoSel()].dia.slice(0, 7))] }; },
      frase: () => { const x = A('24').dados.itens[marcoSel()]; if (st.k == null) return frasePronta('24'); return `${x.nome}: a Oculta típica <b>${sobe(x.ocultas)}</b> e as outras <b>${sobe(x.outras, 1)}</b>.`; },
      passos: () => { const n = A('24').dados.itens.length, k = marcoSel(); return { rot: fmt.mesL(A('24').dados.itens[k].dia), ant: k > 0 ? { k: k - 1 } : null, seg: k < n - 1 ? { k: k + 1 } : null }; } },
    '19': { as: 'anos', rot: 'em reais', tinta: 'anoreal', trama: 'estreia', regua: () => ({ tipo: 'mes', v: ser('19', 0), v2: ser('19', 1), base: 1, fmt: v => fmt.vezes(v), nome: 'desde jan 2015 · barras: em real · linha: em dólar', ult: M - 1 }) },
    '14': { as: 'estreia', rot: 'chegadas', tinta: 'ano', trama: 'estreia', regua: () => ({ tipo: 'ano', col0: -7, v: ser('14', 1), fmt: v => fmt.int(v), nome: 'skins com versão nova no ano' }) },
    '25': { as: 'estreia', rot: 'queda inicial', tinta: 'nasc', trama: 'estreia', fio: 'idade', regua: () => ({ tipo: 'col', quando: 'idade', v: ser('25', 0), base: 1, fmt: v => fmt.pct(v), nome: 'parte do preço de estreia, mês a mês', anota: 'marca', marca: [1, 12, 24] }) },
    '07': { as: 'estreia', rot: 'multiplicou?', tinta: 'estreia', trama: 'raridade', valores: rarValor('07', fmt.vezes) },
    '08': { as: 'estreia', rot: 'maiores altas', tinta: 'estreia', trama: 'vez3', lista: rank('08', 'todas') },
    '12': { as: 'estreia', rot: 'longe do recorde', tinta: 'recorde', trama: 'estreia', regua: () => ({ tipo: 'mes', v: ser('12', 0), base: 0, fmt: v => fmt.pct(v), nome: 'distância típica do próprio recorde', ult: M - 1 }) },
    '01': { as: 'preco', rot: 'quanto custa', tinta: 'preco', trama: 'estreia', perg: 'Quanto custa uma skin?', regua: () => ({ tipo: 'mes', v: ser('01', 0), fmt: (v, i) => fmt.din(v, i), nome: 'preço típico de todas as versões à venda', ult: M - 1 }) },
    '04': { as: 'preco', rot: 'mais caras', tinta: 'preco', trama: 'preco', lista: rank('04') },
    '13': { as: 'preco', rot: 'velha vale mais?', tinta: 'preco', trama: 'estreia', barras: () => { const d = A('13').dados; return d.categorias.map((c, i) => ({ rot: c, v: d.series[0].valores[i], val: fmt.din(d.series[0].valores[i]) })).reverse(); } },
    '15': { as: 'preco', rot: 'por raridade', tinta: 'jan15', trama: 'raridade', valores: rarValor('15', fmt.vezes, 1), regua: () => ({ tipo: 'mes', v: ser('15', 0), base: 1, fmt: v => fmt.vezes(v), nome: 'versão típica contra janeiro de 2015', ult: M - 1 }) },
    '03': { as: 'dinheiro', rot: 'por mês', tinta: 'dinheiro', trama: 'estreia', regua: () => ({ tipo: 'mes', v: ser('03', 0), fmt: (v, i) => fmt.din(v, i), nome: 'dinheiro que girou no mês' + (T.parcial ? ' · dezembro vai até o dia 23' : ''), parcial: T.parcial, ult: M - 2 }) },
    '02': { as: 'dinheiro', rot: 'concentração', tinta: 'dinheiro', trama: 'dinheiro', regua: () => ({ tipo: 'mes', v: ser('02', 0), fmt: v => fmt.pct(v), nome: 'parte do dinheiro com os 10% que mais movimentam', ult: M - 1 }) },
    '06': { as: 'dinheiro', rot: 'campeãs', tinta: 'dinheiro', trama: 'dinheiro', lista: rank('06') },
    '05': { as: 'dinheiro', rot: 'mais vendidas', tinta: 'vendas', trama: 'vendas', lista: rank('05'), regua: () => ({ tipo: 'mes', v: ser('03', 1), fmt: v => v >= 1e6 ? nf(v / 1e6, 1) + ' milhões' : fmt.int(v), nome: 'unidades vendidas no mês', parcial: T.parcial, ult: M - 2 }) },
    '16': { as: 'dinheiro', rot: 'por raridade', tinta: 'dinheiro', altura: 1, trama: () => ['raridade', 'peso'], valores: rarValor('16', v => fmt.pct(v), 1) },
    '27': { as: 'dinheiro', rot: 'por arma', tinta: 'dinheiro', altura: 1, trama: () => ['arma', 'peso'] },
    '28': { as: 'dinheiro', rot: 'calendário', tinta: 'cal12', trama: 'estreia', fio: 'meses12', regua: () => ({ tipo: 'col', quando: 'meses12', v: A('28').dados.grupos['mês'].series[0].valores, base: 1, fmt: v => fmt.pct(v - 1, 1), nome: 'vendas do mês contra a média do ano', anota: 'todos' }) },
    '17': { as: 'versoes', rot: 'StatTrak', tinta: 'st', trama: 'valor', regua: () => ({ tipo: 'mes', v: ser('17', 0), base: 1, fmt: v => fmt.vezes(v), nome: 'StatTrak típica contra a normal', ult: M - 1 }) },
    '18': { as: 'versoes', rot: 'Nova de Fábrica', tinta: 'fn', trama: 'valor', regua: () => ({ tipo: 'mes', v: ser('18', 0), base: 1, fmt: v => fmt.vezes(v), nome: 'Nova de Fábrica típica contra Testada em Campo', ult: M - 1 }) },
    '26': { as: 'versoes', rot: 'Souvenir', tinta: 'sv', trama: 'valor', regua: () => ({ tipo: 'mes', v: ser('26', 0), base: 1, fmt: v => fmt.vezes(v), nome: 'Souvenir típica contra a normal', ult: M - 1 }) },
    '20': { as: 'lojas', rot: 'quanto pedem', tinta: 'lojas', fio: 'lojas', trama: 'preco', barras: () => { const d = A('20').dados; return d.categorias.map((c, i) => ({ rot: c, v: Math.log10(1 + d.series[0].valores[i]), val: fmt.din(d.series[0].valores[i]) })); } },
    '21': { as: 'lojas', rot: 'diferença', tinta: 'lojas', fio: 'lojas', trama: 'spread', perg: 'Quanto o preço muda de loja para loja?' },
    '22': { as: 'lojas', rot: 'mais barata', tinta: 'lojas', fio: 'lojas', trama: 'estreia' },
    '23': { as: 'lojas', rot: 'mais caras', tinta: 'lojas', fio: 'lojas', trama: 'lojamin', lista: rank('23'), perg: 'Quais são as mais caras nas lojas?' },
  };
  const reguaLojas = () => { const d = A('22').dados, v = T.lojasNomes.slice(1).map(n => d.series[0].valores[d.categorias.indexOf(n)]); return { tipo: 'col', quando: 'lojas', col0: 1, v, fmt: x => fmt.pct(x), nome: 'vezes em que é a mais barata das cinco', anota: 'todos' }; };
  const ORDEM = ['10', '11', '09', '24', '19', '14', '25', '07', '08', '12', '01', '04', '13', '15', '03', '02', '06', '05', '16', '27', '28', '17', '18', '26', '20', '21', '22', '23'];
  const TRAMAS = { estreia: 'estreia', raridade: 'raridade', arma: 'arma', preco: 'preço de hoje', dinheiro: 'dinheiro em 12 meses', vendas: 'vendas em 12 meses', vez3: 'valorização' };

  /* ---------- trama: a ordem das linhas ---------- */
  const cacheOrd = {};
  function trama(nome, arg, mat, dest) {
    const g = C.geo(), Sl = Math.max(100, g.s1 - g.s0), chave = nome + ':' + (arg == null ? '' : arg) + ':' + (nome === 'col' || nome === 'valor' ? mat.tinta + mat.brl : '') + ':' + Math.round(Sl) + ':' + (dest ? dest.join('.') : '');
    if (cacheOrd[chave]) return cacheOrd[chave];
    const S = T.skins, ini = T.ini, P = T.P, idx = Array.from({ length: N }, (_, i) => i);
    const porIni = (a, b) => ini[a] - ini[b] || S[b].rarN - S[a].rarN || a - b;
    const desc = f => { const v = idx.map(f); idx.sort((a, b) => { const x = v[a], y = v[b], nx = x == null || x !== x, ny = y == null || y !== y; return nx !== ny ? (nx ? 1 : -1) : nx ? porIni(a, b) : (y - x) || porIni(a, b); }); };
    let grupo = null, nomes = null, tem = null;
    if (nome === 'estreia') idx.sort(porIni);
    else if (nome === 'raridade') { const pos = [6, 5, 4, 3, 2, 1, 1, 0]; grupo = i => pos[S[i].rarN]; nomes = ['Faca ou luva', 'Oculto', 'Secreto', 'Restrito', 'Militar', 'Industrial', 'Consumidor']; idx.sort((a, b) => grupo(a) - grupo(b) || porIni(a, b)); }
    else if (nome === 'arma') { const it = A('27').dados.itens, pos = {}; it.forEach((x, k) => pos[x.arma] = k); grupo = i => pos[S[i].arma] == null ? it.length : pos[S[i].arma]; nomes = it.map(x => x.nome).concat(['outras']); idx.sort((a, b) => grupo(a) - grupo(b) || porIni(a, b)); }
    else if (nome === 'preco') desc(i => S[i].preco); else if (nome === 'dinheiro') desc(i => S[i].din); else if (nome === 'vendas') desc(i => S[i].ven); else if (nome === 'vez3') desc(i => S[i].vez3);
    else if (nome === 'col') desc(i => { const v = mat.t[i * mat.cols + arg]; if (v < 0) return null; if (/^ano/.test(mat.tinta)) { const c = mat.brl ? T.cambio : null, p = P[i * M + arg] * (c ? c[arg] : 1), q = P[i * M + arg - 12] * (c ? c[arg - 12] : 1); return Math.log(p / q); } return v; });
    else if (nome === 'valor') { tem = new Uint8Array(N); for (let i = 0; i < N; i++) for (let m = 0; m < mat.cols; m++) if (mat.t[i * mat.cols + m] >= 0) { tem[i] = 1; break; } idx.sort((a, b) => tem[b] - tem[a] || porIni(a, b)); }
    else if (nome === 'ano' || nome === 'janela') { let a, b; if (nome === 'ano') { a = mesCol((arg - 1) + '-12'); b = mesCol(arg + '-12'); } else { const x = A('24').dados.itens[arg]; a = mesCol(x.de); b = mesCol(x.ate); }
      desc(i => { const p = P[i * M + a], q = P[i * M + b]; return p > 0 && q > 0 ? Math.log(q / p) : null; }); }
    else if (nome === 'lojamin') desc(i => { const l = S[i].lojas; if (!l) return null; const v = l.slice(0, 5).filter(x => x > 0); return v.length ? Math.min(...v) : null; });
    else if (nome === 'spread') desc(i => { const l = S[i].lojas; if (!l) return null; const v = l.slice(0, 5).filter(x => x > 0); return v.length > 1 ? Math.max(...v) / Math.min(...v) : null; });
    else idx.sort(porIni);
    const y = new Float32Array(N), h = new Float32Array(N), grupos = [];
    if (grupo) { const ks = idx.map(grupo), ng = new Set(ks).size, vao = (C.vert() ? 3 : 6) / Sl, util = 1 - vao * (ng - 1), cont = {}; ks.forEach(k => cont[k] = (cont[k] || 0) + 1);
      let peso = null; // altura do grupo = parte do dinheiro (perguntas 16 e 27)
      if (arg === 'peso') { peso = {}; if (nome === 'raridade') A('16').dados.series.forEach(s => { const k = nomes.indexOf(s.nome); if (k >= 0) peso[k] = s.valores[M - 1] || 0; }); else { A('27').dados.itens.forEach((x, k) => peso[k] = x.parte); } let tot = 0; for (const k in cont) { peso[k] = Math.max(peso[k] || 0, 3 / Sl); tot += peso[k]; } for (const k in peso) peso[k] /= tot; }
      let t = 0, ant = null, G = null;
      idx.forEach(i => { const k = grupo(i), hh = peso ? util * peso[k] / cont[k] : util / N; if (k !== ant) { if (G) { G.y1 = t; t += vao; } G = { nome: nomes[k], y0: t }; grupos.push(G); ant = k; } y[i] = t; h[i] = hh; t += hh; }); G.y1 = t; }
    else if (tem) { let n1 = 0; for (let i = 0; i < N; i++) n1 += tem[i]; const f1 = n1 === N ? 1 : Math.max(n1 / N, .86), ha = f1 / Math.max(1, n1), hb = (1 - f1) / Math.max(1, N - n1); let t = 0; idx.forEach(i => { y[i] = t; h[i] = tem[i] ? ha : hb; t += h[i]; }); }
    else { if (nome === 'col') dest = idx.slice(0, 5).filter(i => mat.t[i * mat.cols + arg] >= 0);
      const D = new Set(dest || []), hd = (C.vert() ? 9 : 15) / Sl, ho = (1 - hd * D.size) / (N - D.size); let t = 0; idx.forEach(i => { y[i] = t; h[i] = D.has(i) ? hd : ho; t += h[i]; }); }
    return cacheOrd[chave] = { y, h, ord: Int32Array.from(idx), grupos, chave, dest: dest || [] };
  }

  /* ---------- estado → cena ---------- */
  function efetivo() {
    const q = Q[st.p]; let fio = st.f || q.fio || 'cal', tinta = st.t || q.tinta;
    if (fio === 'lojas') tinta = 'lojas'; else if (fio === 'meses12') tinta = 'cal12'; else if (tinta === 'lojas' || tinta === 'cal12') tinta = 'ano';
    let tr = st.m != null ? ['col', +st.m] : st.o ? [st.o] : typeof q.trama === 'function' ? q.trama() : [q.trama];
    return { q, fio, tinta, tr };
  }
  let pedido = 0; const forca = {};
  async function pinta(op = {}) {
    const meu = ++pedido, e = efetivo(), falta = T.precisa(e.tinta) || (/^loja|^spread/.test(e.tr[0]) && !T.temFichas ? T.fichas() : null);
    if (falta) { document.body.classList.add('tingindo'); await falta; document.body.classList.remove('tingindo'); if (meu !== pedido) return; }
    const mat = T.matriz(e.tinta, st.r);
    if (e.tr[0] === 'col' && e.tr[1] >= mat.cols) e.tr = [e.q.trama instanceof Function ? 'estreia' : e.q.trama];
    const tri = e.tr[0] === 'estreia' && mat.mensal, fichaLarga = st.s && !C.vert();
    const modo = fichaLarga || (tri && forca[innerWidth + 'x' + innerHeight + e.fio]) ? 'aperta' : tri && e.fio === 'cal' ? 'esq' : tri && e.fio === 'idade' && !C.vert() ? 'dir' : 'aperta';
    document.body.dataset.modo = modo; document.body.classList.toggle('com-ficha', !!st.s);
    // a geometria (e os vãos entre grupos) depende do modo: aplica o modo antes de pedir a trama
    let itens = st.m == null && !st.o && e.q.lista ? e.q.lista().filter((x, k, a) => x.skin && a.findIndex(z => z.skin === x.skin) === k) : null;
    const o = trama(e.tr[0], e.tr[1], mat, itens && !tri ? [...new Set(itens.map(x => x.skin.i))] : null);
    if (e.tr[0] === 'col') itens = o.dest.map(i => ({ skin: T.skins[i], nome: T.skins[i].titulo, val: descreveM(mat, e.fio, i, e.tr[1]) }));
    let R = e.q.regua ? e.q.regua() : null; if (e.fio === 'lojas') R = reguaLojas();
    if (R) { const cabe = R.tipo === 'col' ? R.quando === e.fio : (mat.mensal && e.fio === 'cal'); if (!cabe) R = null; }
    let grupos = o.grupos; if (grupos.length) { const val = e.q.valores && e.tr[0] === 'raridade' && !st.o ? e.q.valores() : e.tr[0] === 'arma' ? Object.fromEntries(A('27').dados.itens.map(x => [x.nome, fmt.pct(x.parte)])) : null; grupos = grupos.map(G => Object.assign({}, G, { valor: val && val[G.nome] ? val[G.nome] : null })); }
    vis = { mat, fio: e.fio, modo, y: o.y, h: o.h, ord: o.ord, grupos, chave: o.chave + '|' + e.fio, regua: R, rotulosDiag: e.tr[0] === 'estreia', colSel: st.m, marco: st.p === '24' ? marcoSel() : null, e, itens: modo === 'aperta' && itens ? itens.slice(0, 5) : null };
    C.aplica(vis, op);
    if (st.s && T.porId.has(st.s)) C.foca(T.porId.get(st.s).i); else if (!demoAtiva) C.solta();
    escreve(); encaixa();
  }

  /* ---------- texto ---------- */
  function frasePronta(id) {
    let s = A(id).resposta.replace(/\. (?=[A-ZÀ-Ú0-9])(.)/g, (_, c) => '; ' + c.toLowerCase()).replace(/\.$/, '') + '.';
    if (st.r) s = s.replace(/US\$ ([\d.]*\d(?:,\d+)?)( milhões| milhão| mil\b)?/g, (_, n, mult) => fmt.din(parseFloat(n.replace(/\./g, '').replace(',', '.')) * (mult ? (/milh/.test(mult) ? 1e6 : 1e3) : 1)));
    return s.replace(/((?:US\$|R\$) [\d.,]*\d(?: (?:milhões|milhão|mil)\b)?|[\d.,]*\d%|[\d.,]*\d (?:vezes|unidades))/g, '<b>$1</b>');
  }
  function escreve() {
    const e = vis.e, q = e.q, a = A(st.p);
    $('#pergunta').textContent = q.perg || a.pergunta;
    $('#resposta').innerHTML = q.frase ? q.frase() : frasePronta(st.p);
    $('#cuidado').textContent = a.aviso + (st.r ? ' Reais ao câmbio de dezembro de 2026.' : '');
    document.title = (q.perg || a.pergunta) + ' · Skinlytics';
    // palco: as cinco primeiras, com foto, ligadas ao seu fio
    const L = $('#palco'); L.textContent = '';
    (vis.itens || []).forEach((x, k) => { const bt = el('button'); bt.type = 'button'; bt.dataset.i = x.skin.i; const tx = el('span', 'tx'); tx.append(el('b', null, (k + 1) + ' · ' + x.nome), el('span', null, x.val));
      const ff = el('span', 'ff'), cvA = el('canvas'), im = el('img'); cvA.width = 168; cvA.height = 126; im.hidden = true; ff.append(cvA, im); bt.append(tx, ff);
      bt.onclick = () => vai({ s: x.skin.id }, true); bt.onmouseenter = bt.onfocus = () => C.foca(x.skin.i); bt.onmouseleave = bt.onblur = () => { if (!st.s) C.solta(); };
      L.append(bt); amostra(cvA, x.skin.i, vis.mat.mensal ? vis.mat : null); T.fichas().then(() => foto(im, x.skin)); });
    // passos (anos, marcos)
    const ps = $('#passos'); ps.textContent = ''; const p = q.passos && st.m == null ? q.passos() : null;
    if (p) { const mk = (t, alvo) => { const b = el('button', null, t); b.type = 'button'; b.disabled = !alvo; b.onclick = () => vai(alvo, true); return b; }; ps.append(mk('anterior', p.ant), el('b', null, p.rot), mk('seguinte', p.seg)); }
    // assuntos e perguntas
    document.querySelectorAll('#assuntos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.as === q.as));
    const np = $('#perguntas'); np.textContent = '';
    ORDEM.filter(id => Q[id].as === q.as).forEach(id => { const b = el('button', null, Q[id].rot); b.type = 'button'; b.setAttribute('aria-pressed', id === st.p); b.title = Q[id].perg || A(id).pergunta; b.onclick = () => { visto(); vai({ p: id, t: null, o: null, f: null, m: null, a: null, k: null }, true); }; np.append(b); });
    legenda();
    // ajustes
    const sel = (id, ops, v) => { const s = $(id); s.textContent = ''; for (const [k, t] of ops) { const o = el('option', null, t); o.value = k; s.append(o); } s.value = v; };
    sel('#s-tinta', Object.entries(T.TINTAS).filter(([k, d]) => !d.oculta || k === e.tinta).map(([k, d]) => [k, d.nome]), e.tinta); $('#s-tinta').disabled = !vis.mat.mensal;
    sel('#s-trama', Object.entries(TRAMAS).concat(TRAMAS[e.tr[0]] ? [] : [[e.tr[0], e.tr[0] === 'col' ? C.rotCol(+st.m) : e.tr[0] === 'ano' ? 'alta em ' + e.tr[1] : e.tr[0] === 'janela' ? 'o marco' : e.tr[0] === 'valor' ? 'quem tem a versão' : e.tr[0] === 'spread' ? 'diferença entre lojas' : 'preço nas lojas']]), e.tr[0]);
    sel('#s-fio', [['cal', 'calendário'], ['idade', 'idade da skin'], ['meses12', 'mês do ano'], ['lojas', 'lojas']], e.fio);
    document.querySelectorAll('#moeda button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.r === '1') === st.r));
    passeioTexto();
  }
  function legenda() {
    const mat = vis.mat, d = T.TINTAS[mat.tinta]; let esc = d.esc;
    if (mat.tinta === 'preco') esc = [fmt.din(T.tipica / 100), fmt.din(T.tipica) + ', a típica', fmt.din(T.tipica * 100)];
    if (mat.tinta === 'dinheiro') { const a = st.r ? 3.25 : 2.5; esc = [0, 1.75, 3.5].map(d => fmt.din(Math.pow(10, a + d), null, true)); }
    $('#leg-barra').style.background = T.css(d.lut); $('#leg-barra').title = d.tit + (vis.regua && vis.regua.nome ? ' · barras do alto: ' + vis.regua.nome : '');
    const sp = $('#leg-esc').children; esc.forEach((t, i) => sp[i].textContent = t);
    const un = mat.mensal ? 'um mês' : mat.cols === 12 ? 'um mês do ano' : 'uma loja';
    $('#leg-fala').innerHTML = (d.fala ? `<b class="ouro">Dourado</b>: ${d.fala[0]}. <b class="azul">Azul</b>: ${d.fala[1]}.` : d.fala1) + (vis.e.q.altura && vis.e.tr[1] === 'peso' ? ' <span>Altura da peça: a parte dela no dinheiro.</span>' : novato ? ` <span>Cada fio é uma skin; cada ponto, ${un}.</span>` : '');
  }
  /* o que dizer de uma célula */
  function descreveM(mat, fio, i, col) { const v = vis; vis = { mat, fio }; try { return descreve(i, col, true); } finally { vis = v; } }
  function descreve(i, col, curto) {
    const mat = vis.mat, s = T.skins[i], P = T.P;
    if (!mat.mensal) { if (mat.cols === 6) { const v = mat.bruto[i * 6 + col]; return v > 0 ? fmt.din(v) : 'sem anúncio'; } const t = mat.t[i * 12 + col]; return t < 0 ? 'sem dado' : fmt.pct(Math.pow(2, t - .5) - 1, 1) + (curto ? '' : ' contra a média do ano'); }
    const m = vis.fio === 'idade' ? col + T.ini[i] : col; if (m < T.ini[i] || m >= M) return ''; const p = P[i * M + m], c = st.r || mat.tinta === 'anoreal' ? T.cambio : null, pr = k => P[i * M + k] * (c ? c[k] : 1);
    switch (mat.tinta) {
      case 'ano': case 'anoreal': { if (m < 12 || !(p > 0) || !(P[i * M + m - 12] > 0)) return curto ? '' : 'sem preço um ano antes'; return fmt.pct(pr(m) / pr(m - 12) - 1, 1) + (curto ? '' : mat.tinta === 'anoreal' || st.r ? ' em um ano, em reais' : ' em um ano'); }
      case 'recorde': { if (!(p > 0)) return ''; let r = 0; for (let k = T.ini[i]; k < M; k++) r = Math.max(r, pr(k)); const f = pr(m) / r - 1; return f > -.005 ? 'no recorde' : fmt.pct(-f) + ' abaixo do recorde'; }
      case 'estreia': case 'nasc': case 'jan15': { const m0 = mat.tinta === 'estreia' ? T.ini[i] + 2 : mat.tinta === 'nasc' ? T.ini[i] : 17; if (!(p > 0) || m0 >= M || !(P[i * M + m0] > 0) || (mat.tinta !== 'jan15' && m < m0)) return ''; return fmt.vezes(pr(m) / pr(m0)) + (curto ? '' : mat.tinta === 'estreia' ? ' o preço do 3º mês' : mat.tinta === 'nasc' ? ' o preço de estreia' : ' o preço de jan 2015'); }
      case 'vendas': return fmt.int(T.V[i * M + m]) + ' vendidas';
      case 'dinheiro': return fmt.din(T.D[i * M + m], m) + (curto ? '' : ' no mês');
      case 'st': case 'fn': case 'sv': { const t = mat.t[i * M + m]; if (t < 0) return curto ? '' : 'sem essa versão no mês'; const div = mat.tinta === 'st' ? 2 : mat.tinta === 'fn' ? 6 : 4; return fmt.vezes(Math.pow(2, (t - .5) * div)) + (curto ? '' : mat.tinta === 'st' ? ' a normal' : mat.tinta === 'fn' ? ' a Testada em Campo' : ' a normal'); }
      default: return p > 0 ? fmt.din(p, m) : '';
    }
  }

  /* ---------- encaixe do texto no triângulo ---------- */
  function encaixa() { blocoR = null; setTimeout(() => { blocoR = null; }, 60);
    const modo = document.body.dataset.modo, W = innerWidth, dito = $('#dito'), mesa = $('#mesa'), bloco = $('#bloco');
    if (C.vert()) {
      C.folha(mesa.offsetHeight);
      const filhos = [...dito.children]; filhos.forEach(f => f.style.maxWidth = '');
      if (modo === 'esq') for (let v = 0; v < 2; v++) filhos.forEach(f => { if (!f.offsetHeight) return; const r = f.getBoundingClientRect(); f.style.maxWidth = Math.max(150, W - C.livreVert(r.bottom) - 64) + 'px'; });
      else C.apertoVert(Math.round(dito.getBoundingClientRect().bottom + 26));
      C.palco([]); return;
    }
    const filhos = [...dito.children, ...mesa.children]; filhos.forEach(f => f.style.maxWidth = ''); $('#ficha').style.bottom = (mesa.offsetHeight + 34) + 'px';
    const palco = $('#palco');
    if (modo === 'aperta') { bloco.style.width = (C.aperto() - 50) + 'px'; $('#ficha').style.width = (C.aperto() - 56) + 'px';
      const topo = C.topo + 10, base = bloco.getBoundingClientRect().top - 14, n = palco.children.length, passo = n ? Math.min(96, (base - topo) / n) : 0;
      palco.style.cssText = `left:28px;width:${C.aperto() - 50}px;top:${topo}px;height:${Math.max(0, passo * n)}px`; palco.classList.toggle('baixo', passo < 58); palco.hidden = passo < 34;
      C.palco(palco.hidden ? [] : [...palco.children].map(b => { const r = b.getBoundingClientRect(); return [+b.dataset.i, r.right + 4, r.top + r.height / 2]; })); return; }
    C.palco([]);
    bloco.style.width = '';
    let apertado = false;
    for (let v = 0; v < 3; v++) filhos.forEach(f => { if (!f.offsetHeight) return; const r = f.getBoundingClientRect(); const livre = (modo === 'dir' ? W - C.inicioEm(r.top, 'dir') : C.inicioEm(r.top)) - 32 - 72; if (v === 2 && livre < 225) apertado = true; f.style.maxWidth = Math.max(230, Math.min(livre, 640)) + 'px'; });
    if (apertado && !st.g) { const k = innerWidth + 'x' + innerHeight + vis.fio; if (!forca[k]) { forca[k] = true; pinta({ animar: false }); } } // tela baixa demais para o triângulo: o tecido cede a coluna ao texto
  }

  /* ---------- URL ---------- */
  const CHAVES = ['p', 't', 'o', 'f', 'm', 'a', 'k', 's', 'r', 'g'];
  function paraURL() { const u = new URLSearchParams(); for (const k of CHAVES) { const v = st[k]; if (v == null || v === false || (k === 'p' && v === '10')) continue; u.set(k, v === true ? '1' : v); } const s = u.toString(); return s ? '#' + s : location.pathname + location.search; }
  function daURL() { const u = new URLSearchParams(location.hash.slice(1)); for (const k of CHAVES) st[k] = null; st.p = Q[u.get('p')] ? u.get('p') : '10'; st.r = u.get('r') === '1';
    if (T.TINTAS[u.get('t')]) st.t = u.get('t'); if (TRAMAS[u.get('o')]) st.o = u.get('o'); if (['cal', 'idade', 'meses12', 'lojas'].includes(u.get('f'))) st.f = u.get('f');
    if (/^\d+$/.test(u.get('m') || '')) st.m = +u.get('m'); if (A('09').dados.grupos[u.get('a')]) st.a = u.get('a'); if (/^\d+$/.test(u.get('k') || '') && +u.get('k') < A('24').dados.itens.length) st.k = +u.get('k');
    if (T.porId.has(u.get('s'))) st.s = u.get('s'); if (/^[0-5]$/.test(u.get('g') || '')) st.g = +u.get('g'); }
  function vai(patch, push, op) { Object.assign(st, patch); const url = paraURL(); if (push) history.pushState(null, '', url); else history.replaceState(null, '', url); pinta(op); ficha(); }
  T.vai = vai; T.st = st;
  addEventListener('popstate', () => { daURL(); pinta(); ficha(); });

  /* ---------- ficha de bolso (junto ao cursor) e ficha da skin ---------- */
  function amostra(cv, i, mat) { // desenho de reserva: um retalho tecido com o próprio fio da skin
    const g = cv.getContext('2d'), w = cv.width, hh = cv.height, L = T.LUT[(mat || vis.mat).lut], m = mat && mat.mensal ? mat : T.matriz('ano', false), cols = [];
    for (let k = T.ini[i]; k < M; k++) { const t = m.t[i * M + k]; cols.push(t < 0 ? [236, 238, 241] : [L[((t * 255) | 0) * 3], L[((t * 255) | 0) * 3 + 1], L[((t * 255) | 0) * 3 + 2]]); }
    const n = 14, cw = w / n, ch = hh / 10; g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh);
    for (let a = 0; a < n; a++) for (let b = 0; b < 10; b++) { const c = cols[Math.min(cols.length - 1, Math.floor((a + (b % 2 ? .5 : 0)) / n * cols.length))] || [236, 238, 241], sob = (a + b) % 2; g.fillStyle = `rgb(${c.map(v => Math.round(sob ? v : v * .86 + 36)).join(',')})`; g.fillRect(a * cw + .5, b * ch + .5, cw - 1, ch - 1); }
  }
  function foto(img, s, tam) { img.hidden = true; img.onload = () => { img.hidden = false; }; img.onerror = () => { img.hidden = true; }; if (s.foto) img.src = s.foto + (tam || '/256fx192f'); else img.removeAttribute('src'); img.alt = s.titulo; }
  let dicaSkin = -1, demoAtiva = false, dicaT = 0, blocoR = null;
  C.on.foco = (i, col, x, yy, sA, sB, demo) => {
    const d = $('#dica'), mini = $('#mini');
    if (i < 0) { d.hidden = true; if (mini.dataset.i) { mini.hidden = true; delete mini.dataset.i; document.body.classList.remove('com-mini'); } $('#bloco').classList.remove('cede'); return; }
    if (!C.vert() && st.s && T.porId.get(st.s).i === i && !C.lente().mouse) { d.hidden = true; return; }
    const s = T.skins[i], m = vis.mat.mensal ? (vis.fio === 'idade' ? col + T.ini[i] : col) : -1, alvo = C.vert() ? mini : d;
    if (dicaSkin !== i || alvo.dataset.i !== String(i)) { dicaSkin = i; alvo.dataset.i = i; alvo.querySelector('.nm').textContent = s.titulo; alvo.querySelector('img').hidden = true; clearTimeout(dicaT); const cvA = alvo.querySelector('canvas'); cvA.style.visibility = 'hidden';
      dicaT = setTimeout(() => { if (dicaSkin !== i) return; amostra(cvA, i); cvA.style.visibility = ''; foto(alvo.querySelector('img'), s); }, 70); }
    let l1 = col >= 0 ? C.rotCol(vis.fio === 'idade' && m < M ? col : col) : '', l2 = '';
    if (vis.mat.mensal && col >= 0) { if (vis.fio === 'idade' && m < M && m >= 0) l1 = fmt.mes(m); if (m >= T.ini[i] && m < M) { const p = T.P[i * M + m]; l1 += ' · ' + (p > 0 ? fmt.din(p, m) + (T.REP[i * M + m] ? ' (repetido)' : '') : 'sem preço'); l2 = vis.mat.tinta === 'preco' ? s.rar : descreve(i, col); } else { l1 += ' · ainda não existia'; l2 = 'estreou em ' + fmt.mes(T.ini[i]); } }
    else if (col >= 0) { l1 += ' · ' + descreve(i, col); l2 = s.rar; }
    alvo.querySelector('.l1').textContent = l1; alvo.querySelector('.l2').textContent = demo ? (C.vert() ? 'arraste o dedo sobre o tecido' : 'mova o mouse sobre o tecido') : l2; alvo.classList.toggle('demo', !!demo);
    if (C.vert()) { if (mini.hidden) { mini.hidden = false; document.body.classList.add('com-mini'); } $('#mini-ord').textContent = col >= 0 ? 'ordenar por ' + C.rotCol(col) : ''; $('#mini-ord').hidden = col < 0; return; }
    d.hidden = false; const w = 372, hh = 111; let dx = x + 18, dy = yy + 20; if (dx + w > innerWidth - 8) dx = x - 18 - w; if (dy + hh > innerHeight - 8) dy = yy - 20 - hh; if (dx < 8) dx = 8;
    d.style.transform = `translate(${Math.round(dx)}px,${Math.round(dy)}px)`;
    // o texto cede quando os nomes da lupa precisam do lugar
    const b = blocoR || (blocoR = $('#bloco').getBoundingClientRect()); let bate = false; for (const [cx, cy, cw, ch] of C.caixas()) if (cx < b.right && cx + cw > b.left && cy < b.bottom && cy + ch > b.top) { bate = true; break; } if (dx < b.right && dx + w > b.left && dy < b.bottom && dy + hh > b.top) bate = true;
    $('#bloco').classList.toggle('cede', bate && !st.s && C.lente().mouse);
  };
  C.on.skin = i => vai({ s: T.skins[i].id }, true);
  C.on.coluna = c => { if (st.p === '09' && vis.mat.mensal && vis.fio === 'cal') { const a = T.meses[c].slice(0, 4); if (A('09').dados.grupos[a]) return vai({ a, m: null }, true); }
    if (st.p === '24' && vis.mat.mensal && vis.fio === 'cal') { const it = A('24').dados.itens; let best = -1, bd = 4; it.forEach((x, k) => { const d = Math.abs(mesCol(x.dia.slice(0, 7)) - c); if (d < bd) { bd = d; best = k; } }); if (best >= 0) return vai({ k: best, m: null }, true); }
    vai({ m: st.m === c ? null : c, o: null }, true, { dur: 1500 }); };
  C.on.assenta = () => encaixa();
  C.on.gesto = () => { visto(); if (demoAtiva) { demoAtiva = false; if (!st.s) C.solta(); } };
  C.on.fixo = () => !!st.s;
  C.on.toque = () => {};

  let fichaDe = null;
  async function ficha() {
    const f = $('#ficha'); if (!st.s) { f.hidden = true; fichaDe = null; return; }
    const s = T.porId.get(st.s); if (fichaDe === s.id + st.r) return; fichaDe = s.id + st.r;
    f.hidden = false; f.scrollTop = 0; await T.fichas(); if (fichaDe !== s.id + st.r) return;
    const i = s.i, mAno = T.matriz('ano', st.r);
    amostra($('#f-am'), i, mAno); foto($('#f-foto'), s, '/360fx360f');
    $('#f-nome').textContent = s.titulo;
    $('#f-meta').textContent = [s.rar, s.cat, s.origem, 'estreou em ' + fmt.mes(s.ini)].filter(Boolean).join(' · ');
    const hoje = $('#f-hoje'); hoje.textContent = '';
    if (s.preco != null) { hoje.append(el('b', null, fmt.din(s.preco)), ' hoje, ' + s.desg + (s.tipo !== 'Normal' ? ' ' + s.tipo : '')); if (s.var1 != null) { const v = el('span', s.var1 >= 0 ? 'sobe' : 'cai', fmt.pct(s.var1, 1) + ' em um ano'); hoje.append(' · ', v); } }
    else hoje.append(el('b', null, 'sem preço na Steam hoje'));
    const linhas = []; if (s.rec != null) linhas.push('recorde ' + fmt.din(s.rec, mesCol(s.recMes)) + ' em ' + fmt.mes(mesCol(s.recMes)));
    if (s.vendasMes != null) linhas.push(fmt.int(s.vendasMes) + (s.vendasMes === 1 ? ' vendida' : ' vendidas') + ' em dezembro, até o dia 23');
    $('#f-rec').textContent = linhas.join(' · ');
    vida($('#f-vida'), i);
    // lojas
    const lj = $('#f-lojas'); lj.textContent = ''; const precos = [s.preco].concat(s.lojas ? s.lojas.slice(0, 5) : [null, null, null, null, null]); const validos = precos.filter(x => x > 0), menor = validos.length ? Math.min(...validos) : null;
    T.lojasNomes.forEach((n, k) => { const li = el('li', precos[k] === menor ? 'menor' : null); li.append(el('span', null, n), el('b', null, precos[k] > 0 ? fmt.din(precos[k]) : 'sem anúncio')); lj.append(li); });
    $('#f-lojas-t').textContent = 'Steam e lojas em 22/12/2026, preço pedido' + (menor != null ? ' · menor em destaque' : '');
    // versões
    const vs = await T.versoes(s); if (fichaDe !== s.id + st.r) return; versoes($('#f-vers'), vs, s);
    $('#f-vers-t').textContent = (vs.length === 1 ? '1 versão' : vs.length + ' versões') + ' · dourado: mais cara que a mediana delas';
  }
  function tela(cv, w, hh) { const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = hh * d; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh); return g; }
  function vida(cv, i) { // a vida do preço: linha em escala log e, embaixo, o próprio fio
    const w = cv.parentElement.clientWidth, hh = 132, g = tela(cv, w, hh), P = T.P, ini = T.ini[i], x = m => (m - ini + .5) / (M - ini) * w, c = st.r ? T.cambio : null, pr = m => P[i * M + m] * (c ? c[m] : 1);
    let lo = Infinity, hi = 0, mh = -1; for (let m = ini; m < M; m++) { const p = pr(m); if (p > 0) { if (p < lo) lo = p; if (p > hi) { hi = p; mh = m; } } } if (!(hi > 0)) return;
    if (hi / lo < 1.5) { const md = Math.sqrt(hi * lo); lo = md / 1.25; hi = md * 1.25; } const y = p => 22 + (1 - (Math.log(p) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * (hh - 22 - 34);
    const mat = vis.mat.mensal ? vis.mat : T.matriz('ano', st.r), L = T.LUT[mat.lut];
    for (let m = ini; m < M; m++) { const t = mat.t[i * M + m]; g.fillStyle = t < 0 ? '#ECEEF1' : `rgb(${L[((t * 255) | 0) * 3]},${L[((t * 255) | 0) * 3 + 1]},${L[((t * 255) | 0) * 3 + 2]})`; g.fillRect((m - ini) / (M - ini) * w, hh - 26, w / (M - ini) + .6, 10); }
    g.strokeStyle = '#10131A'; g.lineWidth = 1.8; g.lineJoin = 'round'; g.beginPath(); let pen = false; for (let m = ini; m < M; m++) { const p = pr(m); if (!(p > 0)) { pen = false; continue; } pen ? g.lineTo(x(m), y(p)) : g.moveTo(x(m), y(p)); pen = true; } g.stroke();
    g.fillStyle = '#C66A00'; g.beginPath(); g.arc(x(mh), y(hi), 4, 0, 7); g.fill();
    g.font = '600 11.5px "Golos Text", sans-serif'; g.fillStyle = '#3B4252'; const tx = (s, px, py, a) => { g.textAlign = a; g.fillText(s, px, py); };
    tx(fmt.din(P[i * M + mh], mh) + ' · escala log', x(mh) > w / 2 ? x(mh) - 8 : x(mh) + 8, y(hi) - 6 < 12 ? 12 : y(hi) - 6, x(mh) > w / 2 ? 'right' : 'left');
    for (let m = ini; m < M; m++) if (T.meses[m].slice(5) === '01' && (M - ini < 100 || +T.meses[m].slice(0, 4) % 2 === 0)) tx(T.meses[m].slice(0, 4), (m - ini) / (M - ini) * w + 1, hh - 3, 'left');
    if (M - ini < 14) tx(fmt.mes(ini), 0, hh - 3, 'left');
  }
  function versoes(cv, vs, s) { // cada versão é um fio: preço contra a mediana das versões no mês
    const ORD = ['Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra', 'Sem desgaste'], TP = ['Normal', 'StatTrak', 'Souvenir'];
    vs = vs.slice().sort((a, b) => TP.indexOf(a.tipo) - TP.indexOf(b.tipo) || ORD.indexOf(a.desgaste) - ORD.indexOf(b.desgaste));
    const w = cv.parentElement.clientWidth, lh = 14, hh = vs.length * lh + 2, g = tela(cv, w, hh), ini = Math.min(...vs.map(v => v.ini)), xa = 150, xb = w - 70, L = T.LUT.div;
    const med = new Float32Array(M); for (let m = ini; m < M; m++) { const p = vs.map(v => v.preco[m]).filter(x => x > 0).sort((a, b) => a - b); med[m] = p.length ? (p.length % 2 ? p[(p.length - 1) / 2] : Math.sqrt(p[p.length / 2 - 1] * p[p.length / 2])) : 0; }
    g.font = '500 11.5px "Golos Text", sans-serif'; g.textBaseline = 'middle';
    vs.forEach((v, r) => { const yy = r * lh + 1; let ult = 0, um = -1;
      for (let m = v.ini; m < v.ini + v.n; m++) { const p = v.preco[m]; if (p > 0) { ult = p; um = m; } const t = p > 0 && med[m] > 0 ? Math.min(1, Math.max(0, .5 + Math.log2(p / med[m]) / 4)) : -1; g.fillStyle = t < 0 ? '#ECEEF1' : `rgb(${L[((t * 255) | 0) * 3]},${L[((t * 255) | 0) * 3 + 1]},${L[((t * 255) | 0) * 3 + 2]})`; g.fillRect(xa + (m - ini) / (M - ini) * (xb - xa), yy, (xb - xa) / (M - ini) + .6, lh - 3); }
      const ref = v.desgaste === s.desg && v.tipo === s.tipo; g.font = (ref ? '700' : '500') + ' 11.5px "Golos Text", sans-serif';
      g.fillStyle = '#10131A'; g.textAlign = 'left'; g.fillText((v.tipo === 'Normal' ? '' : v.tipo === 'StatTrak' ? 'ST · ' : 'Souv. · ') + v.desgaste, 0, yy + lh / 2 - 1);
      g.textAlign = 'right'; g.fillStyle = um === M - 1 ? '#10131A' : '#6B7180'; g.fillText(um < 0 ? 'sem preço' : fmt.din(ult, um), w, yy + lh / 2 - 1); });
  }

  /* ---------- busca ---------- */
  function busca() {
    const inp = $('#busca'), lst = $('#achados'); let sel = 0, achados = [];
    const mostra = () => { const q = T.sem(inp.value.trim()); lst.textContent = ''; achados = []; if (q.length < 2) { lst.hidden = true; inp.setAttribute('aria-expanded', 'false'); return; }
      const ps = q.split(/\s+/); achados = T.skins.filter(s => ps.every(p => s.busca.includes(p))).slice(0, 7); sel = 0;
      if (!achados.length) { const li = el('li', 'nada', 'nenhuma skin com esse nome'); lst.append(li); }
      achados.forEach((s, k) => { const li = el('li'); li.id = 'ach' + k; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', k === sel); li.append(el('span', null, s.titulo), el('b', null, s.preco != null ? fmt.din(s.preco) : 'sem preço')); li.onmousedown = e => { e.preventDefault(); escolhe(s); }; li.onmouseenter = () => C.foca(s.i); lst.append(li); });
      lst.hidden = false; inp.setAttribute('aria-expanded', 'true'); if (achados[0]) { C.foca(achados[0].i); inp.setAttribute('aria-activedescendant', 'ach0'); } };
    const escolhe = s => { inp.value = ''; lst.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.blur(); vai({ s: s.id }, true); };
    inp.addEventListener('input', mostra); inp.addEventListener('focus', mostra);
    inp.addEventListener('blur', () => { lst.hidden = true; if (!st.s && !demoAtiva) C.solta(); else if (st.s) C.foca(T.porId.get(st.s).i); });
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!achados.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : achados.length - 1)) % achados.length; [...lst.children].forEach((li, k) => li.setAttribute('aria-selected', k === sel)); inp.setAttribute('aria-activedescendant', 'ach' + sel); C.foca(achados[sel].i); }
      else if (e.key === 'Enter' && achados[sel]) { e.preventDefault(); escolhe(achados[sel]); } else if (e.key === 'Escape') { inp.value = ''; inp.blur(); } });
    addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); inp.focus(); } else if (e.key === 'Escape') { if ($('#como').open) return; if (st.g != null) vai({ g: null }, true); else if (st.s) vai({ s: null }, true); else if (st.m != null) vai({ m: null }, true); } });
  }

  /* ---------- passeio ---------- */
  const acha = nome => { const s = T.skins.find(x => x.titulo === nome); return s || T.skins[0]; };
  const PASSEIO = [
    { e: { p: '10' }, t: 'Cada fio é uma skin, da mais antiga, em cima, à mais nova. <b class="ouro">Dourado</b>: subiu em um ano. <b class="azul">Azul</b>: caiu.' },
    { e: { p: '10' }, foco: 'AK-47 | Redline', t: 'Passe o mouse: o tecido se abre e o fio ganha nome, foto e a linha do preço.' },
    { e: { p: '10', m: () => mesCol('2023-03') }, t: 'Toque num mês da régua: todos os fios se reordenam por ele. Aqui, o anúncio do Counter-Strike 2.' },
    { e: { p: '25' }, t: 'Alinhados pela estreia, os primeiros meses viram uma faixa azul: quase toda skin cai depois de lançada.' },
    { e: { p: '16' }, t: 'Separado por raridade e tingido pelo dinheiro: facas e luvas ficam com a maior parte.' },
    { e: { p: '10' }, foco: 'AWP | Asiimov', t: 'Ache a sua skin na busca ou clique num fio: a ficha nasce dele. Agora é com você.' },
  ];
  function passeioTexto() {
    const ps = $('#passeio'); if (st.g == null) { ps.hidden = true; document.body.classList.remove('em-passeio'); return; }
    const p = PASSEIO[st.g]; ps.hidden = false; document.body.classList.add('em-passeio'); $('#ps-n').textContent = (st.g + 1) + ' de ' + PASSEIO.length; $('#ps-t').innerHTML = p.t; $('#ps-seg').textContent = st.g === PASSEIO.length - 1 ? 'explorar' : 'seguinte'; $('#ps-ant').disabled = st.g === 0;
  }
  function passo(k) { if (k == null || k < 0 || k >= PASSEIO.length) { demoAtiva = false; return vai({ g: null, s: null }, true); } const p = PASSEIO[k], e = { t: null, o: null, f: null, m: null, a: null, k: null, s: null, g: k }; for (const n in p.e) e[n] = typeof p.e[n] === 'function' ? p.e[n]() : p.e[n];
    demoAtiva = false; vai(e, true); if (p.foco) { demoAtiva = true; C.foca(acha(p.foco).i, mesCol('2021-06'), false); } }

  /* ---------- início ---------- */
  async function inicio() {
    await T.carrega(); M = T.M; N = T.N; daURL();
    try { await Promise.all([document.fonts.load('700 30px Geologica'), document.fonts.load('600 12px "Golos Text"')]); } catch (e) { }
    C.init($('#tecido'));
    const na = $('#assuntos'); ASSUNTOS.forEach(([k, t]) => { const b = el('button', null, t); b.type = 'button'; b.dataset.as = k; b.onclick = () => vai({ p: ORDEM.find(id => Q[id].as === k), t: null, o: null, f: null, m: null, a: null, k: null }, true); na.append(b); });
    $('#s-tinta').onchange = e => vai({ t: e.target.value }, true); $('#s-trama').onchange = e => { if (TRAMAS[e.target.value]) vai({ o: e.target.value, m: null }, true); };
    $('#s-fio').onchange = e => vai({ f: e.target.value, m: null }, true);
    document.querySelectorAll('#moeda button').forEach(b => b.onclick = () => vai({ r: b.dataset.r === '1' }, true));
    $('#f-fechar').onclick = () => vai({ s: null }, true);
    $('#bt-passeio').onclick = () => passo(0); $('#ps-seg').onclick = () => passo(st.g + 1 >= PASSEIO.length ? null : st.g + 1); $('#ps-ant').onclick = () => passo(st.g - 1); $('#ps-sair').onclick = () => passo(null);
    $('#bt-como').onclick = () => $('#como').showModal(); $('#como-fechar').onclick = () => $('#como').close();
    $('#mini-abrir').onclick = () => { const i = +$('#mini').dataset.i; if (i >= 0) vai({ s: T.skins[i].id }, true); };
    $('#mini-ord').onclick = () => { const c = C.lente().col; if (c >= 0) { C.solta(); vai({ m: c, o: null }, true, { dur: 1500 }); } };
    $('#mini-fechar').onclick = () => C.solta();
    const barra = $('#leg-barra'); barra.addEventListener('pointermove', e => { const r = barra.getBoundingClientRect(), t = (e.clientX - r.left) / r.width; C.filtra([t - .1, t + .1]); }); barra.addEventListener('pointerleave', () => C.filtra(null));
    busca();
    const direto = location.hash.length > 1;
    await pinta({ animar: false });
    ficha(); pronto = true; document.body.classList.add('pronto');
    if (!direto && !C.reduz()) { C.abre(3400); setTimeout(convite, 3500); } else if (!direto) convite();
    T.fichas();
    let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { C.mede(); for (const k in cacheOrd) delete cacheOrd[k]; pinta({ animar: false }); fichaDe = null; ficha(); }, 120); });
    if (st.g != null && PASSEIO[st.g].foco) { demoAtiva = true; C.foca(acha(PASSEIO[st.g].foco).i, mesCol('2021-06'), false); }
  }
  function convite() { // os 5 segundos: a lupa se abre sozinha num fio conhecido
    if (st.s || st.g != null || C.lente().ativa) return; C.pulaAbertura(); encaixa();
    demoAtiva = true; T.fichas().then(() => { if (demoAtiva) C.foca(acha('AK-47 | Redline').i, mesCol('2021-06'), true); });
  }
  inicio().catch(e => { console.error(e); document.body.classList.add('erro'); $('#pergunta').textContent = 'Não foi possível carregar os dados.'; });
})();
