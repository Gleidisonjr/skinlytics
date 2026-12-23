/* Mosaico das Skins · arranjos (parede, colunas, blocos, dispersão, pódio) e as 23 lentes */
(function () {
  'use strict';
  const M = window.M;
  let N, S;

  /* =================== arranjos =================== */
  function novo() { return { x: new Float32Array(N), y: new Float32Array(N), s: new Float32Array(N), a: new Float32Array(N), rot: [], eixos: null }; }
  function fecha(L) {
    const idx = Array.from({ length: N }, (_, i) => i);
    idx.sort((p, q) => (L.a[p] - L.a[q]) || (q - p));       // apagados atrás; mais caros por cima
    L.ordem = idx; return L;
  }
  function area(A, extra) {
    const px = A.mob ? 8 : 20, topo = A.mob ? 8 : 12, pe = A.mob ? 46 : 34;
    return Object.assign({ x: px, y: topo, w: A.W - 2 * px, h: A.H - topo - pe }, extra || {});
  }
  // separa uma faixa inferior para os ladrilhos sem dado
  function comBanco(R, n, A) {
    if (!n) return [R, null];
    const hb = Math.max(A.mob ? 34 : 44, Math.min(R.h * .16, Math.ceil(n / (R.w / 5)) * 5 + 22));
    return [{ x: R.x, y: R.y, w: R.w, h: R.h - hb - 10 }, { x: R.x, y: R.y + R.h - hb, w: R.w, h: hb }];
  }
  function grade(L, itens, R, alfa, opt) {
    opt = opt || {}; const n = itens.length; if (!n) return { s: 0, h: 0 };
    let s = Math.min(opt.smax || 80, Math.sqrt(R.w * R.h / n)), cols, lin;
    for (let g = 0; g < 400; g++) { cols = Math.max(1, Math.floor(R.w / s)); lin = Math.ceil(n / cols); if (lin * s <= R.h + .01) break; s *= .99; }
    const ox = R.x + (opt.esq ? 0 : (R.w - Math.min(cols, n) * s) / 2);
    for (let j = 0; j < n; j++) { const i = itens[j]; L.x[i] = ox + (j % cols) * s; L.y[i] = R.y + Math.floor(j / cols) * s; L.s[i] = s; L.a[i] = alfa; }
    return { s, cols, lin, h: lin * s, x: ox, w: Math.min(cols, n) * s };
  }
  function banco(L, itens, R, texto, A) {
    if (!R || !itens.length) return;
    L.rot.push({ x: R.x, y: R.y, l: [A.mob ? texto.replace(/ \(.*\)$/, '') : texto], al: 'left', fraco: true, p: A.mob });
    grade(L, itens, { x: R.x, y: R.y + 16, w: R.w, h: R.h - 16 }, .26, { smax: A.mob ? 5 : 7, esq: true });
  }
  // colunas de ladrilhos empilhados (um histograma em que cada unidade é uma skin)
  function colunas(L, G, R, A, opt) {
    opt = opt || {}; const g = G.length, nl = 3, rh = A.mob ? 12 * nl + 4 : 14 * nl + 6;
    const vao = Math.min(A.mob ? 6 : 22, R.w * .025), cw = (R.w - vao * (g - 1)) / g, hc = R.h - rh - 4;
    const nmax = Math.max.apply(null, G.map(q => q.itens.length));
    let s = Math.min(opt.smax || (A.mob ? 16 : 26), cw), c;
    for (let k = 0; k < 600; k++) { c = Math.max(1, Math.floor(cw / s + .001)); if (Math.ceil(nmax / c) * s <= hc) break; s *= .985; }
    const base = R.y + hc + 2, peq = A.mob || cw < 78;
    G.forEach((q, k) => {
      const x0 = R.x + k * (cw + vao) + (cw - c * s) / 2;
      q.itens.forEach((i, j) => { L.x[i] = x0 + (j % c) * s; L.y[i] = base - (Math.floor(j / c) + 1) * s; L.s[i] = s; L.a[i] = 1; });
      L.rot.push({ x: R.x + k * (cw + vao) + cw / 2, y: base + 6, l: [(peq && q.curto) || q.nome].concat(cw < 40 ? (q.subC || q.sub).slice(0, 1) : peq && q.subC ? q.subC : q.sub), p: peq });
    });
    L.eixos = { x0: R.x, x1: R.x + R.w, y0: base, y1: base, y: [{ p: base, t: '' }] };
  }
  // blocos: cada grupo vira um retângulo de ladrilhos com rótulo em cima
  function blocos(L, G, R, A, opt) {
    opt = opt || {}; const lh = A.mob ? 26 : 32, hg = A.mob ? 8 : 16, minw = opt.minw || (A.mob ? 46 : 78), prop = opt.prop || 1.7;
    let s = opt.smax || (A.mob ? 16 : 28), linhas;
    for (let k = 0; k < 500; k++) {
      linhas = []; let lin = { w: 0, h: 0, b: [] };
      for (const q of G) {
        const n = q.itens.length, c = Math.max(1, Math.min(Math.floor(R.w / s), Math.ceil(Math.sqrt(n * prop)))), bw = Math.max(c * s, minw), bh = Math.ceil(n / c) * s;
        if (lin.b.length && lin.w + hg + bw > R.w) { linhas.push(lin); lin = { w: 0, h: 0, b: [] }; }
        lin.b.push({ q, c, bw, bh }); lin.w += (lin.b.length > 1 ? hg : 0) + bw; lin.h = Math.max(lin.h, bh);
      }
      linhas.push(lin);
      const tot = linhas.reduce((t, l) => t + l.h + lh + (A.mob ? 6 : 10), 0);
      if (tot <= R.h) break; s *= .975;
    }
    let y = R.y;
    const sobra = R.h - linhas.reduce((t, l) => t + l.h + lh + (A.mob ? 6 : 10), 0);
    y += Math.min(sobra / 2, opt.centro ? 1e9 : 0);
    for (const lin of linhas) {
      let x = R.x + (opt.esq ? 0 : (R.w - lin.w) / 2);
      for (const b of lin.b) {
        L.rot.push({ x, y, l: [opt.corta && b.q.nome.length > opt.corta ? b.q.nome.slice(0, opt.corta - 1) + '…' : b.q.nome].concat(opt.corta && A.mob ? [M.n(b.q.n)] : b.q.sub.slice(0, 1)), al: 'left', p: A.mob || opt.peq, g: opt.grande && !A.mob });
        b.q.itens.forEach((i, j) => { L.x[i] = x + (j % b.c) * s; L.y[i] = y + lh + Math.floor(j / b.c) * s; L.s[i] = s; L.a[i] = b.q.apagado ? .26 : 1; });
        x += b.bw + hg;
      }
      y += lin.h + lh + (A.mob ? 6 : 10);
    }
  }
  function ruido(i) { let h = (i + 1) * 2654435761 >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h % 10000) / 10000 - .5; }
  function dispersao(L, itens, R, fx, fy, A, opt) {
    const ml = A.mob ? 42 : 58, mb = 36, mt = 20, mr = 12, s = opt.s || (A.mob ? 5.5 : 8.5);
    const x0 = R.x + ml, x1 = R.x + R.w - mr, y0 = R.y + mt, y1 = R.y + R.h - mb;
    for (const i of itens) {
      const o = S[i]; L.x[i] = x0 + fx(o) * (x1 - x0) - s / 2; L.y[i] = y1 - fy(o) * (y1 - y0) - s / 2; L.s[i] = s; L.a[i] = opt.alfa ? opt.alfa(o) : .9;
    }
    L.eixos = {
      x0, x1, y0, y1, tx: opt.tx, ty: opt.ty,
      x: opt.xt.filter((t, k) => !A.mob || !opt.xralo || k % 2 === 0).map(t => ({ p: x0 + t[0] * (x1 - x0), t: t[1] })), y: opt.yt.map(t => ({ p: y1 - t[0] * (y1 - y0), t: t[1] }))
    };
  }
  const lg = (v, a, b) => Math.max(0, Math.min(1, (Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a))));
  function podio(L, lista, R, A, valor) {
    const por = R.w >= 880 ? 10 : 5, lin = 10 / por, slot = R.w / por, rh = A.mob ? 40 : 48;
    const t = Math.min(slot * .8, A.mob ? 62 : 104, (R.h * (A.mob ? .56 : .5)) / lin - rh);
    const car = Math.floor(slot / (A.mob ? 5.9 : 6.6));
    const cut = s => s.length > car ? s.slice(0, car - 1) + '…' : s;
    lista.slice(0, 10).forEach((i, k) => {
      const cxk = R.x + (k % por) * slot + slot / 2, y = R.y + Math.floor(k / por) * (t + rh + 8) + 4;
      L.x[i] = cxk - t / 2; L.y[i] = y; L.s[i] = t; L.a[i] = 1;
      L.rot.push({ x: cxk, y: y + t + 5, l: [cut((k + 1) + 'º ' + S[i].arma), cut(S[i].pintura), valor(S[i])], p: A.mob || slot < 110 });
    });
    const y2 = R.y + lin * (t + rh + 8) + (A.mob ? 14 : 22);
    L.rot.push({ x: R.x, y: y2, l: ['as outras ' + M.n(lista.length - 10) + ', na mesma ordem'], al: 'left', fraco: true, p: A.mob });
    grade(L, lista.slice(10), { x: R.x, y: y2 + 16, w: R.w, h: R.y + R.h - y2 - 16 }, .34, { smax: A.mob ? 10 : 22, esq: true });
  }

  /* =================== lentes =================== */
  const RC = ['Cons.', 'Indust.', 'Militar', 'Restrito', 'Secreto', 'Oculto', '★ Rara'];
  const FX = [[0, 'até US$ 1', '<$1'], [100, 'US$ 1 a 5', '$1–5'], [500, 'US$ 5 a 20', '$5–20'], [2000, 'US$ 20 a 100', '$20–100'], [10000, 'US$ 100 a 500', '$100–500'], [50000, 'US$ 500 a 2 mil', '$500–2k'], [200000, 'US$ 2 mil ou mais', '$2k+']];
  const faixa = (v, cortes) => { let k = 0; for (let j = 0; j < cortes.length; j++) if (v >= cortes[j]) k = j; return k; };
  const sk = n => M.n(n) + (n === 1 ? ' skin' : ' skins');
  const mk = t => '<mark>' + t + '</mark>';
  const todos = () => S.map(o => o.i);
  const por = (campo, desc) => (a, b) => desc ? S[b][campo] - S[a][campo] : S[a][campo] - S[b][campo];

  function grupos(itens, chave, nomes, opt) {       // devolve grupos na ordem dos nomes; vazios saem
    opt = opt || {}; const G = nomes.map((n, k) => ({ k, nome: Array.isArray(n) ? n[0] : n, curto: Array.isArray(n) ? n[1] : null, itens: [] }));
    for (const i of itens) { const k = chave(S[i]); if (k != null && G[k]) G[k].itens.push(i); }
    const tot = itens.length;
    return G.filter(g => g.itens.length).map(g => {
      if (opt.ordem) g.itens.sort(opt.ordem);
      g.n = g.itens.length; g.pct = g.n / tot;
      g.med = M.mediana(g.itens.map(i => (opt.valor || (o => o.preco))(S[i])).filter(v => v != null));
      const tv = opt.fmt ? opt.fmt(g.med) : M.usd(g.med), tc = opt.fmtC ? opt.fmtC(g.med) : M.usdC(g.med);
      g.sub = opt.soConta ? [sk(g.n), M.pct(g.pct)] : [sk(g.n), 'mediana ' + tv];
      g.subC = opt.soConta ? [M.n(g.n), M.pct(g.pct)] : [M.n(g.n), tc];
      return g;
    });
  }
  function resumoG(tit, G, modo, fmt) {             // barras por grupo: contagem ou mediana
    const mx = Math.max.apply(null, G.map(g => modo === 'med' ? g.med : g.n));
    return { tit, linhas: G.map(g => ({ r: g.nome, f: (modo === 'med' ? g.med : g.n) / mx, t: modo === 'med' ? (fmt || M.usd)(g.med) : M.n(g.n) + ' · ' + M.pct(g.pct), cor: g.cor })) };
  }
  function resumoTop(tit, lista, valor, campo) {
    const mx = S[lista[0]][campo];
    return { tit, linhas: lista.slice(0, 5).map((i, k) => ({ r: (k + 1) + '. ' + S[i].nome, f: S[i][campo] / mx, t: valor(S[i]), i, cor: M.RAR[S[i].rar].cor })) };
  }

  M.montaLentes = function () {
    N = M.N; S = M.S;
    const T = todos(), precos = S.map(o => o.preco);
    const med = M.mediana(precos), q1 = M.quantil(precos, .25), q3 = M.quantil(precos, .75);
    const com5 = T.filter(i => S[i].v5 != null), sem5 = T.filter(i => S[i].v5 == null);
    const com1 = T.filter(i => S[i].v1 != null), sem1 = T.filter(i => S[i].v1 == null);
    const mult = o => o.v5 + 1;
    const fogo = T.filter(i => !S[i].faca);
    const LZ = [];
    const L_ = d => { LZ.push(d); return d; };

    /* ---------- PREÇO ---------- */
    const gFaixa = grupos(T, o => faixa(o.preco, FX.map(f => f[0])), FX.map(f => [f[1], f[2]]), { soConta: true, ordem: por('preco') });
    const ate5 = S.filter(o => o.preco < 500).length, mil = S.filter(o => o.preco >= 100000).length;
    L_({
      id: 'preco', tema: 'Preço', q: 'Quanto custa uma skin?',
      como: 'Da mais cara (no alto, à esquerda) à mais barata. Cada ladrilho é uma skin.',
      val: o => M.usd(o.preco),
      resp: () => `Metade das ${M.n(N)} skins custa menos de ${mk(M.usd(med))}. Uma em cada quatro sai por menos de ${M.usd(q1)}; uma em cada quatro passa de ${M.usd(q3)}.`,
      faz: A => { const L = novo(), R = area(A); R.y += 16; R.h -= 30; const g = grade(L, T, R, 1);
        L.rot.push({ x: g.x, y: R.y - 15, l: ['↓ mais caras'], al: 'left', fraco: true, p: A.mob });
        L.rot.push({ x: g.x + g.w, y: R.y + g.h + 3, l: ['mais baratas ↑'], al: 'right', fraco: true, p: A.mob }); return fecha(L); },
      resumo: () => resumoG('Skins por faixa de preço', gFaixa)
    });
    L_({
      id: 'faixas', tema: 'Preço', q: 'Em que faixa de preço ficam?',
      como: 'Cada coluna é uma faixa de preço; a altura é o número de skins.',
      val: o => M.usd(o.preco),
      resp: () => `${mk(M.pct(ate5 / N))} das skins custam menos de US$ 5. No outro extremo, ${sk(mil)} passam de US$ 1.000.`,
      faz: A => { const L = novo(); colunas(L, gFaixa, area(A), A); return fecha(L); },
      resumo: () => resumoG('Skins por faixa de preço', gFaixa)
    });
    const topPreco = T.slice().sort(por('preco', true));
    L_({
      id: 'mais-caras', tema: 'Preço', q: 'Quais são as mais caras?',
      como: 'As dez mais caras em destaque; as outras seguem em ordem de preço.',
      val: o => M.usd(o.preco) + ' · ' + o.rkPreco + 'ª mais cara',
      resp: () => { const a = S[topPreco[0]], b = S[topPreco[9]]; const nf = topPreco.slice(0, 10).filter(i => S[i].faca).length;
        return `A ${a.nome} lidera: ${mk(M.usd(a.preco))} (${M.brl(a.preco)}). Para entrar no top 10 é preciso passar de ${M.usd(b.preco)}; ${nf} das dez são facas ou luvas.`; },
      faz: A => { const L = novo(); podio(L, topPreco, area(A), A, o => M.usd(o.preco)); return fecha(L); },
      resumo: () => resumoTop('As cinco mais caras', topPreco, o => M.usd(o.preco), 'preco')
    });
    const gTipo = grupos(T, o => o.cat, M.CAT.map((c, k) => [c, M.CATC[k]]), { ordem: por('preco') }).sort((a, b) => a.med - b.med);
    L_({
      id: 'tipo', tema: 'Preço', q: 'Que tipo de arma custa mais?',
      como: 'Uma coluna por tipo, da mediana mais baixa para a mais alta.',
      val: o => M.CAT[o.cat] + ' · ' + M.usd(o.preco),
      resp: () => { const a = gTipo[gTipo.length - 1], b = gTipo[gTipo.length - 2], r = gTipo.find(g => g.nome === 'Rifles');
        return `${a.nome} e ${b.nome.toLowerCase()} jogam em outra liga: mediana de ${mk(M.usd(a.med))} e ${M.usd(b.med)}. Um rifle típico custa ${M.usd(r.med)}.`; },
      faz: A => { const L = novo(); colunas(L, gTipo, area(A), A, { smax: 22 }); return fecha(L); },
      resumo: () => resumoG('Preço mediano por tipo', gTipo, 'med')
    });
    const gArma = grupos(T, o => o.armaIdx, M.armas, { ordem: por('preco', true) }).sort((a, b) => b.n - a.n);
    L_({
      id: 'armas', tema: 'Preço', q: 'E arma por arma?',
      como: 'Um bloco por arma, da que tem mais skins para a que tem menos.',
      val: o => o.rkArma + 'ª mais cara das ' + o.nArma + ' ' + o.arma,
      resp: () => { const a = gArma[0]; const fg = gArma.filter(g => !S[g.itens[0]].faca && g.n >= 10).sort((x, y) => y.med - x.med)[0];
        const fc = gArma.filter(g => S[g.itens[0]].cat === 4).sort((x, y) => y.med - x.med)[0];
        return `A ${a.nome} é a arma com mais skins: ${mk(M.n(a.n))}. Entre as armas de fogo, a mediana mais alta é a da ${fg.nome} (${M.usd(fg.med)}); entre as facas, a da ${fc.nome} (${M.usd(fc.med)}).`; },
      faz: A => { const L = novo(); blocos(L, gArma, area(A), A, { peq: true, smax: 14, minw: A.mob ? 56 : 108, prop: 2.2, corta: A.mob ? 10 : 17 }); return fecha(L); },
      resumo: () => { const G = gArma.filter(g => g.n >= 10).slice().sort((a, b) => b.med - a.med).slice(0, 6); return resumoG('Armas com maior preço mediano', G, 'med'); }
    });

    /* ---------- RARIDADE E ESTADO ---------- */
    const gRar = grupos(T, o => o.rar, M.RAR.map((r, k) => [r.nome, RC[k]]), { ordem: por('preco') });
    gRar.forEach(g => { g.cor = M.RAR[g.k].cor; });
    L_({
      id: 'raridade', tema: 'Raridade e estado', q: 'Mais rara é mais cara?',
      como: 'Uma coluna por raridade, da mais comum à mais rara.',
      val: o => M.RAR[o.rar].nome + ' · ' + M.usd(o.preco),
      resp: () => { const a = gRar[0], o = gRar.find(g => g.k === 5), e = gRar.find(g => g.k === 6);
        return `Sim, degrau por degrau: a mediana sai de ${M.usd(a.med)} em ${a.nome} e chega a ${mk(M.usd(o.med))} em ${o.nome}. Facas e luvas (★) ficam em ${M.usd(e.med)}.`; },
      faz: A => { const L = novo(); colunas(L, gRar, area(A), A, { smax: 22 }); return fecha(L); },
      resumo: () => resumoG('Preço mediano por raridade', gRar, 'med')
    });
    const cFN = T.filter(i => S[i].premFN != null), sFN = T.filter(i => S[i].premFN == null);
    const FN = [[0, 'quase igual', '<1,1×'], [1.1, '1,1× a 1,5×', '1,1–1,5×'], [1.5, '1,5× a 2×', '1,5–2×'], [2, '2× a 3×', '2–3×'], [3, '3× a 5×', '3–5×'], [5, '5× ou mais', '5×+']];
    const gFN = grupos(cFN, o => faixa(o.premFN, FN.map(f => f[0])), FN.map(f => [f[1], f[2]]), { soConta: true, ordem: por('premFN') });
    const medFN = M.mediana(cFN.map(i => S[i].premFN));
    L_({
      id: 'desgaste', tema: 'Raridade e estado', q: 'Quanto vale ser nova de fábrica?',
      como: 'Preço da Nova de Fábrica dividido pelo da Testada em Campo, na mesma skin.',
      val: o => o.premFN == null ? 'sem as duas condições à venda' : 'Nova de Fábrica custa ' + M.vezes(o.premFN) + ' a Testada em Campo',
      resp: () => `Na mediana, a mesma skin Nova de Fábrica custa ${mk(M.vezes(medFN))} o preço da Testada em Campo. Em ${sk(cFN.filter(i => S[i].premFN >= 5).length)}, passa de cinco vezes.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sFN.length, A); colunas(L, gFN, R[0], A); banco(L, sFN, R[1], sk(sFN.length) + ' sem as duas condições à venda', A); return fecha(L); },
      resumo: () => resumoG('Nova de Fábrica ÷ Testada em Campo', gFN)
    });
    const cST = T.filter(i => S[i].premST != null), sST = T.filter(i => S[i].premST == null);
    const ST = [[0, 'mais barato', '<1×'], [1, 'até +25%', '+0–25%'], [1.25, '+25% a +50%', '+25–50%'], [1.5, '+50% a 2×', '+50–100%'], [2, '2× a 3×', '2–3×'], [3, '3× ou mais', '3×+']];
    const gST = grupos(cST, o => faixa(o.premST, ST.map(f => f[0])), ST.map(f => [f[1], f[2]]), { soConta: true, ordem: por('premST') });
    const medST = M.mediana(cST.map(i => S[i].premST)), stBar = cST.filter(i => S[i].premST < 1).length;
    L_({
      id: 'stattrak', tema: 'Raridade e estado', q: 'Quanto custa a mais o StatTrak?',
      como: 'Preço da versão StatTrak (que conta abates) contra a comum, no mesmo desgaste.',
      val: o => o.premST == null ? 'sem StatTrak à venda para comparar' : 'StatTrak: ' + M.pct(o.premST - 1, true) + ' sobre a comum',
      resp: () => `O contador de abates encarece a skin em ${mk(M.pct(medST - 1, true))} na mediana. Mas em ${M.pct(stBar / cST.length)} das ${M.n(cST.length)} skins comparadas a StatTrak está mais barata que a comum.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sST.length, A); colunas(L, gST, R[0], A); banco(L, sST, R[1], sk(sST.length) + ' sem StatTrak para comparar', A); return fecha(L); },
      resumo: () => resumoG('StatTrak contra a versão comum', gST)
    });
    const DN = [['Nova de Fábrica', 'Nova'], ['Pouco Usada', 'Pouco us.'], ['Testada em Campo', 'Testada'], ['Bem Desgastada', 'Bem desg.'], ['Veterana de Guerra', 'Veterana'], ['Sem desgaste', 's/ desg.']];
    const gEst = grupos(T, o => o.desg ? o.desg - 1 : 5, DN, { soConta: true, ordem: por('preco') });
    L_({
      id: 'estado', tema: 'Raridade e estado', q: 'Em que estado elas mais vendem?',
      como: 'Cada skin vai para o desgaste da sua versão comum mais vendida em 90 dias.',
      val: o => 'mais vendida: ' + M.DESG[o.desg],
      resp: () => { const o = gEst.slice().sort((a, b) => b.n - a.n), nf = gEst.find(g => g.k === 0);
        const gastas = gEst.filter(g => g.k === 3 || g.k === 4).reduce((t, g) => t + g.n, 0);
        return `Em ${mk(M.pct(o[0].pct))} das skins, a versão que mais vende é a ${o[0].nome}; em ${M.pct(o[1].pct)}, a ${o[1].nome}; em ${M.pct(o[2].pct)}, a ${o[2].nome}. As duas condições mais gastas lideram em só ${M.pct(gastas / N)}.`; },
      faz: A => { const L = novo(); colunas(L, gEst, area(A), A); return fecha(L); },
      resumo: () => resumoG('Desgaste da versão mais vendida', gEst)
    });

    /* ---------- VALORIZAÇÃO ---------- */
    const ord5 = com5.slice().sort(por('v5', true));
    const sub = com5.filter(i => S[i].v5 > 0).sort(por('v5', true)), cai = com5.filter(i => S[i].v5 <= 0).sort(por('v5', true));
    const med5 = M.mediana(com5.map(i => S[i].v5));
    const txtSem = 'sem histórico de 5 anos: ' + M.n(sem5.length) + ' skins (facas, luvas, lançamentos recentes)';
    L_({
      id: 'sobe-desce', tema: 'Valorização', q: 'Quem subiu e quem caiu em 5 anos?',
      como: 'Maio de 2021 contra maio de 2026, no Mercado Steam. Só skins com histórico.',
      val: o => o.v5 == null ? 'sem histórico de 5 anos' : M.varia(o.v5) + ' em 5 anos (' + M.usd(o.p21) + ' → ' + M.usd(o.p26) + ')',
      resp: () => `${mk(M.n(sub.length) + ' de ' + M.n(com5.length))} skins com histórico (${M.pct(sub.length / com5.length)}) valiam mais em maio de 2026 do que cinco anos antes. Só ${M.n(cai.length)} caíram.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sem5.length, A);
        blocos(L, [{ nome: 'Subiram', sub: [sk(sub.length) + ' · ' + M.pct(sub.length / com5.length)], itens: sub }, { nome: 'Caíram', sub: [sk(cai.length) + ' · ' + M.pct(cai.length / com5.length)], itens: cai }], R[0], A, { grande: true, smax: 30, centro: true, prop: 1.3 });
        banco(L, sem5, R[1], txtSem, A); return fecha(L); },
      resumo: () => ({ tit: 'Maio/2021 → maio/2026', linhas: [{ r: 'Subiram', f: sub.length / com5.length, t: M.n(sub.length) + ' · ' + M.pct(sub.length / com5.length), cor: '#1F9D6B' }, { r: 'Caíram', f: cai.length / com5.length, t: M.n(cai.length) + ' · ' + M.pct(cai.length / com5.length), cor: '#C8452F' }], nota: 'Valorização mediana: ' + M.varia(med5) + '.' })
    });
    L_({
      id: 'mais-valorizadas', tema: 'Valorização', q: 'Quais mais valorizaram?',
      como: 'Quantas vezes o preço de maio/2021 coube no de maio/2026.',
      val: o => o.v5 == null ? 'sem histórico de 5 anos' : M.varia(o.v5) + ' em 5 anos · ' + o.rkV5 + 'ª de ' + M.tot.v5,
      resp: () => { const a = S[ord5[0]]; return `A ${a.nome} foi de ${M.usd(a.p21)} a ${M.usd(a.p26)}: ${mk(M.vezes(a.v5 + 1))} em cinco anos. Todas as dez primeiras multiplicaram o preço por ${M.n(Math.floor(S[ord5[9]].v5 + 1))} ou mais.`; },
      faz: A => { const L = novo(), R = comBanco(area(A), sem5.length, A); podio(L, ord5, R[0], A, o => M.vezes(o.v5 + 1)); banco(L, sem5, R[1], txtSem, A); return fecha(L); },
      resumo: () => resumoTop('Top 5 em cinco anos', ord5, o => M.vezes(o.v5 + 1), 'v5')
    });
    const V5 = [[-9, 'caiu', 'caiu'], [0, 'até dobrar', '<2×'], [1, '2× a 4×', '2–4×'], [3, '4× a 10×', '4–10×'], [9, '10× ou mais', '10×+']];
    const gV5 = grupos(com5, o => faixa(o.v5, V5.map(f => f[0])), V5.map(f => [f[1], f[2]]), { soConta: true, ordem: por('v5') });
    L_({
      id: 'rendeu', tema: 'Valorização', q: 'Quanto renderam em 5 anos?',
      como: 'Cada coluna é uma faixa de valorização entre maio/2021 e maio/2026.',
      val: o => o.v5 == null ? 'sem histórico de 5 anos' : M.varia(o.v5) + ' em 5 anos',
      resp: () => `Na mediana, o preço foi multiplicado por ${mk(M.vezes(med5 + 1))} em cinco anos. ${sk(com5.filter(i => S[i].v5 >= 9).length)} valem dez vezes mais ou além disso.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sem5.length, A); colunas(L, gV5, R[0], A); banco(L, sem5, R[1], txtSem, A); return fecha(L); },
      resumo: () => resumoG('Skins por faixa de valorização', gV5)
    });
    const V1 = [[-9, 'caiu', 'caiu'], [0, 'até +50%', '<+50%'], [.5, '+50% a 2×', '+50–100%'], [1, '2× a 4×', '2–4×'], [3, '4× ou mais', '4×+']];
    const gV1 = grupos(com1, o => faixa(o.v1, V1.map(f => f[0])), V1.map(f => [f[1], f[2]]), { soConta: true, ordem: por('v1') });
    const med1 = M.mediana(com1.map(i => S[i].v1)), sub1 = com1.filter(i => S[i].v1 > 0).length;
    L_({
      id: 'ultimo-ano', tema: 'Valorização', q: 'E no último ano?',
      como: 'Maio de 2025 contra maio de 2026, no Mercado Steam.',
      val: o => o.v1 == null ? 'sem histórico no período' : M.varia(o.v1) + ' em 12 meses',
      resp: () => `De maio/2025 a maio/2026 a alta foi geral: ${mk(M.n(sub1) + ' de ' + M.n(com1.length))} skins subiram, e a mediana ${med1 >= 1 ? 'chegou a ' + M.vezes(med1 + 1) + ' o preço de um ano antes' : 'foi de ' + M.pct(med1, true)}.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sem1.length, A); colunas(L, gV1, R[0], A); banco(L, sem1, R[1], 'sem histórico no período: ' + M.n(sem1.length) + ' skins', A); return fecha(L); },
      resumo: () => resumoG('Skins por variação em 12 meses', gV1)
    });
    const b1 = com5.filter(i => S[i].p21 < 100), b2 = com5.filter(i => S[i].p21 >= 100 && S[i].p21 < 1000), b3 = com5.filter(i => S[i].p21 >= 1000);
    const mB = [b1, b2, b3].map(b => M.mediana(b.map(i => S[i].v5 + 1)));
    L_({
      id: 'barata', tema: 'Valorização', q: 'Skin barata valoriza mais?',
      como: 'Para a direita, mais cara em 2021; para cima, valorizou mais até 2026.',
      val: o => o.v5 == null ? 'sem histórico de 5 anos' : M.usd(o.p21) + ' em 2021 → ' + M.varia(o.v5),
      resp: () => `Sim. Quem custava menos de US$ 1 em 2021 multiplicou o preço por ${mk(M.vezes(mB[0]))} na mediana; de US$ 1 a 10, por ${M.vezes(mB[1])}; acima de US$ 10, por ${M.vezes(mB[2])}.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sem5.length, A);
        dispersao(L, com5, R[0], o => lg(o.p21, 3, 30000), o => lg(mult(o), .15, 60), A, { s: A.mob ? 7 : 11, tx: 'preço em maio/2021', ty: 'vezes o preço em 5 anos',
          xt: [[lg(10, 3, 30000), 'US$ 0,10'], [lg(100, 3, 30000), 'US$ 1'], [lg(1000, 3, 30000), 'US$ 10'], [lg(10000, 3, 30000), 'US$ 100']],
          yt: [[lg(.5, .15, 60), '0,5×'], [lg(1, .15, 60), '1× (igual)'], [lg(2, .15, 60), '2×'], [lg(5, .15, 60), '5×'], [lg(10, .15, 60), '10×'], [lg(30, .15, 60), '30×']] });
        banco(L, sem5, R[1], txtSem, A); return fecha(L); },
      resumo: () => ({ tit: 'Multiplicação mediana por preço em 2021', linhas: [['menos de US$ 1', b1], ['US$ 1 a 10', b2], ['US$ 10 ou mais', b3]].map((p, k) => ({ r: p[0] + ' (' + p[1].length + ')', f: mB[k] / Math.max.apply(null, mB), t: M.vezes(mB[k]) })) })
    });
    const gRV = grupos(com5, o => o.rar, M.RAR.map((r, k) => [r.nome, RC[k]]), { ordem: por('v5'), valor: o => o.v5 + 1, fmt: M.vezes, fmtC: M.vezes });
    gRV.forEach(g => { g.cor = M.RAR[g.k].cor; });
    L_({
      id: 'raridade-valor', tema: 'Valorização', q: 'Que raridade valorizou mais?',
      como: 'Só as skins com histórico de 5 anos, separadas por raridade.',
      val: o => o.v5 == null ? 'sem histórico de 5 anos' : M.RAR[o.rar].nome + ' · ' + M.varia(o.v5),
      resp: () => { const o = gRV.slice().sort((a, b) => b.med - a.med); return `As pontas ganharam mais: mediana de ${mk(M.vezes(o[0].med))} em cinco anos nas de raridade ${o[0].nome} e de ${M.vezes(o[1].med)} nas ${o[1].nome}. As ${o[o.length - 1].nome} ficaram em ${M.vezes(o[o.length - 1].med)}.`; },
      faz: A => { const L = novo(), R = comBanco(area(A), sem5.length, A); colunas(L, gRV, R[0], A); banco(L, sem5, R[1], txtSem, A); return fecha(L); },
      resumo: () => resumoG('Multiplicação mediana em 5 anos', gRV, 'med', M.vezes)
    });

    /* ---------- TEMPO ---------- */
    const anos = []; for (let a = 2013; a <= 2026; a++) anos.push(a);
    const comAno = T.filter(i => S[i].ano != null), semAno = T.filter(i => S[i].ano == null);
    const gAno = grupos(comAno, o => o.ano - 2013, anos.map(a => [String(a), "'" + String(a).slice(2)]), { ordem: por('preco') });
    L_({
      id: 'ano', tema: 'Tempo', q: 'Quando cada uma foi lançada?',
      como: 'Uma coluna por ano de lançamento da skin.',
      val: o => o.ano ? 'lançada em ' + o.ano : 'sem data de lançamento',
      resp: () => { const o = gAno.slice().sort((a, b) => b.n - a.n), u = o[o.length - 1], p = o[o.length - 2];
        return `${mk(o[0].nome)} ainda é o ano mais cheio: ${sk(o[0].n)} daquela leva seguem à venda. ${u.nome} e ${p.nome} foram os mais magros, com ${u.n} e ${p.n}.`; },
      faz: A => { const L = novo(), R = comBanco(area(A), semAno.length, A); colunas(L, gAno, R[0], A, { smax: 18 }); banco(L, semAno, R[1], sk(semAno.length) + ' sem data de lançamento', A); return fecha(L); },
      resumo: () => resumoG('Skins lançadas por ano', gAno)
    });
    const fogoAno = fogo.filter(i => S[i].ano != null);
    const eras = [['2013 a 2015', 2013, 2015], ['2016 a 2019', 2016, 2019], ['2020 a 2023', 2020, 2023], ['2024 a 2026', 2024, 2026]].map(e => { const b = fogoAno.filter(i => S[i].ano >= e[1] && S[i].ano <= e[2]); return { nome: e[0], n: b.length, med: M.mediana(b.map(i => S[i].preco)) }; });
    L_({
      id: 'idade', tema: 'Tempo', q: 'Skin antiga é mais cara?',
      como: 'Para a direita, mais nova; para cima, mais cara. Facas e luvas ficam apagadas.',
      val: o => (o.ano || 's/ data') + ' · ' + M.usd(o.preco),
      resp: () => { const mx = eras.slice().sort((a, b) => b.med - a.med)[0], mn = eras.slice().sort((a, b) => a.med - b.med)[0];
        return `Em geral, sim. Entre as armas de fogo, as lançadas de ${mx.nome} têm a mediana mais alta: ${mk(M.usd(mx.med))}. As de ${mn.nome} têm a mais baixa: ${M.usd(mn.med)}.`; },
      faz: A => { const L = novo(), R = comBanco(area(A), semAno.length, A);
        dispersao(L, comAno, R[0], o => (o.ano - 2012.5 + ruido(o.i) * .78) / 14, o => lg(o.preco, 1.5, 900000), A, { tx: 'ano de lançamento', ty: 'preço hoje', xralo: true, alfa: o => o.faca ? .2 : .92,
          xt: anos.map(a => [(a - 2012.5) / 14, A.mob ? "'" + String(a).slice(2) : String(a)]),
          yt: [[lg(10, 1.5, 900000), 'US$ 0,10'], [lg(100, 1.5, 900000), 'US$ 1'], [lg(1000, 1.5, 900000), 'US$ 10'], [lg(10000, 1.5, 900000), 'US$ 100'], [lg(100000, 1.5, 900000), 'US$ 1 mil']] });
        banco(L, semAno, R[1], sk(semAno.length) + ' sem data de lançamento', A); return fecha(L); },
      resumo: () => ({ tit: 'Preço mediano por época (armas de fogo)', linhas: eras.map(e => ({ r: e.nome + ' (' + e.n + ')', f: e.med / Math.max.apply(null, eras.map(x => x.med)), t: M.usd(e.med) })) })
    });

    /* ---------- LIQUIDEZ ---------- */
    const ordV = T.slice().sort(por('vendas', true));
    L_({
      id: 'mais-vendidas', tema: 'Liquidez', q: 'Quais vendem mais?',
      como: 'Unidades vendidas na Skinport em 90 dias, somando todas as versões.',
      val: o => M.n(o.vendas) + ' vendas em 90 dias · ' + o.rkVendas + 'ª mais vendida',
      resp: () => { const a = S[ordV[0]]; const nf = ordV.slice(0, 10).filter(i => S[i].preco < 5000).length;
        return `A ${a.nome} vendeu ${mk(M.n(a.vendas))} unidades em 90 dias: ${M.n(Math.round(a.vendas / 90))} por dia. ${nf === 10 ? 'Todas as dez campeãs' : nf + ' das dez campeãs'} custam menos de US$ 50.`; },
      faz: A => { const L = novo(); podio(L, ordV, area(A), A, o => M.n(o.vendas) + ' vendas'); return fecha(L); },
      resumo: () => resumoTop('As cinco mais vendidas (90 dias)', ordV, o => M.n(o.vendas), 'vendas')
    });
    const VD = [[0, 'nenhuma venda', '0'], [1, '1 a 9', '1–9'], [10, '10 a 89', '10–89'], [90, '90 a 499', '90–499'], [500, '500 a 1.999', '500–2k'], [2000, '2.000 ou mais', '2k+']];
    const gVD = grupos(T, o => faixa(o.vendas, VD.map(f => f[0])), VD.map(f => [f[1], f[2]]), { soConta: true, ordem: por('vendas') });
    const diaria = S.filter(o => o.vendas >= 90).length, zero = S.filter(o => o.vendas === 0).length;
    L_({
      id: 'giro', tema: 'Liquidez', q: 'Quantas vendem todo dia?',
      como: 'Colunas por número de vendas em 90 dias. De 90 para cima: ao menos uma por dia.',
      val: o => M.n(o.vendas) + ' vendas em 90 dias',
      resp: () => `${mk(M.pct(diaria / N))} das skins vendem pelo menos uma unidade por dia na Skinport. No fundo da fila, ${sk(zero)} não tiveram nenhuma venda em 90 dias.`,
      faz: A => { const L = novo(); colunas(L, gVD, area(A), A); return fecha(L); },
      resumo: () => resumoG('Skins por vendas em 90 dias', gVD)
    });
    const comV = T.filter(i => S[i].vendas > 0), semV = T.filter(i => S[i].vendas === 0);
    const pv = [['até US$ 5', 0, 500], ['US$ 5 a 50', 500, 5000], ['US$ 50 a 500', 5000, 50000], ['US$ 500 ou mais', 50000, 1e12]].map(e => { const b = S.filter(o => o.preco >= e[1] && o.preco < e[2]); return { nome: e[0], n: b.length, med: M.mediana(b.map(o => o.vendas)) }; });
    L_({
      id: 'caras-vendem', tema: 'Liquidez', q: 'As caras vendem menos?',
      como: 'Para a direita, mais cara; para cima, mais vendas. 90 vendas = uma por dia.',
      val: o => M.usd(o.preco) + ' · ' + M.n(o.vendas) + ' vendas em 90 dias',
      resp: () => `Sim. Uma skin de até US$ 5 vende ${mk(M.n(pv[0].med))} unidades em 90 dias na mediana; uma de US$ 500 ou mais, ${M.n(pv[3].med)}. Quanto mais cara, mais tempo parada.`,
      faz: A => { const L = novo(), R = comBanco(area(A), semV.length, A);
        dispersao(L, comV, R[0], o => lg(o.preco, 1.5, 900000), o => lg(o.vendas, .8, 8000), A, { tx: 'preço', ty: 'vendas em 90 dias',
          xt: [[lg(10, 1.5, 900000), 'US$ 0,10'], [lg(100, 1.5, 900000), 'US$ 1'], [lg(1000, 1.5, 900000), 'US$ 10'], [lg(10000, 1.5, 900000), 'US$ 100'], [lg(100000, 1.5, 900000), 'US$ 1 mil']],
          yt: [[lg(1, .8, 8000), '1'], [lg(10, .8, 8000), '10'], [lg(90, .8, 8000), '90'], [lg(1000, .8, 8000), '1.000'], [lg(5000, .8, 8000), '5.000']] });
        banco(L, semV, R[1], sk(semV.length) + ' sem nenhuma venda em 90 dias', A); return fecha(L); },
      resumo: () => ({ tit: 'Vendas medianas em 90 dias, por preço', linhas: pv.map(e => ({ r: e.nome + ' (' + M.n(e.n) + ')', f: e.med / Math.max.apply(null, pv.map(x => x.med)), t: M.n(e.med) })) })
    });
    const ordG = T.slice().sort(por('giro', true)), totG = S.reduce((t, o) => t + o.giro, 0);
    let ac = 0, k50 = 0; for (; k50 < N && ac < totG / 2; k50++) ac += S[ordG[k50]].giro;
    L_({
      id: 'dinheiro', tema: 'Liquidez', q: 'Onde gira o dinheiro?',
      como: 'Dinheiro movimentado = vendas × preço mediano, Skinport, 90 dias.',
      val: o => 'US$ ' + M.n(o.giro) + ' movimentados em 90 dias',
      resp: () => `${mk(sk(k50))}, ou ${M.pct(k50 / N)} do mural, concentram metade dos US$ ${M.n1(totG / 1e6)} milhões movimentados em 90 dias na Skinport.`,
      faz: A => { const L = novo();
        blocos(L, [{ nome: 'Metade do dinheiro', sub: [sk(k50)], itens: ordG.slice(0, k50) }, { nome: 'A outra metade', sub: [sk(N - k50)], itens: ordG.slice(k50) }], area(A), A, { grande: true, smax: 30, centro: true, prop: 1.2 }); return fecha(L); },
      resumo: () => resumoTop('Quem mais movimenta (US$, 90 dias)', ordG, o => 'US$ ' + M.usdC(o.giro * 100).slice(1), 'giro')
    });

    /* ---------- LOJAS ---------- */
    const gLoja = grupos(T, o => o.lojaMin, M.LOJAS.map(l => [l, l.replace('Market.CSGO', 'Mkt.CSGO').replace('LIS-SKINS', 'LIS')]), { soConta: true, ordem: por('preco') }).sort((a, b) => b.n - a.n);
    L_({
      id: 'loja-barata', tema: 'Lojas', q: 'Em qual loja está mais barato?',
      como: 'Cada skin vai para a coluna da loja com o menor anúncio em 22/12/2026.',
      val: o => 'mais barata na ' + M.LOJAS[o.lojaMin] + ': ' + M.usd(o.lojas[o.lojaMin]),
      resp: () => `A ${mk(gLoja[0].nome)} tem o menor anúncio em ${M.pct(gLoja[0].pct)} das skins; a ${gLoja[1].nome}, em ${M.pct(gLoja[1].pct)}. Na ${gLoja[gLoja.length - 1].nome} isso acontece em só ${M.pct(gLoja[gLoja.length - 1].pct)}.`,
      faz: A => { const L = novo(); colunas(L, gLoja, area(A), A, { smax: 20 }); return fecha(L); },
      resumo: () => resumoG('Vezes em que a loja é a mais barata', gLoja)
    });
    const gCara = grupos(T, o => o.lojaMax, M.LOJAS.map(l => [l, l.replace('Market.CSGO', 'Mkt.CSGO').replace('LIS-SKINS', 'LIS')]), { soConta: true, ordem: por('preco') }).sort((a, b) => b.n - a.n);
    L_({
      id: 'loja-cara', tema: 'Lojas', q: 'E em qual está mais caro?',
      como: 'Agora cada skin vai para a loja com o anúncio mais alto entre as cinco.',
      val: o => 'mais cara na ' + M.LOJAS[o.lojaMax] + ': ' + M.usd(o.lojas[o.lojaMax]),
      resp: () => `A ${mk(gCara[0].nome)} é a mais cara em ${M.pct(gCara[0].pct)} das skins, longe da segunda, a ${gCara[1].nome} (${M.pct(gCara[1].pct)}). Preço pedido, sem contar taxas.`,
      faz: A => { const L = novo(); colunas(L, gCara, area(A), A, { smax: 20 }); return fecha(L); },
      resumo: () => resumoG('Vezes em que a loja é a mais cara', gCara)
    });
    const cE = T.filter(i => S[i].espalha != null), sE = T.filter(i => S[i].espalha == null);
    const ES = [[0, 'até 5%', '<5%'], [.05, '5% a 10%', '5–10%'], [.1, '10% a 20%', '10–20%'], [.2, '20% a 50%', '20–50%'], [.5, '50% ou mais', '50%+']];
    const gES = grupos(cE, o => faixa(o.espalha, ES.map(f => f[0])), ES.map(f => [f[1], f[2]]), { soConta: true, ordem: por('espalha') });
    const medE = M.mediana(cE.map(i => S[i].espalha));
    L_({
      id: 'entre-lojas', tema: 'Lojas', q: 'Quanto muda o preço entre lojas?',
      como: 'Diferença entre o anúncio mais caro e o mais barato da mesma skin.',
      val: o => o.espalha == null ? 'menos de 3 lojas' : 'loja mais cara pede ' + M.pct(o.espalha, true) + ' sobre a mais barata',
      resp: () => `Vale comparar: na mediana, a loja mais cara pede ${mk(M.pct(medE, true))} sobre a mais barata pela mesma skin. Em ${sk(cE.filter(i => S[i].espalha >= .5).length)}, a diferença passa de 50%.`,
      faz: A => { const L = novo(), R = comBanco(area(A), sE.length, A); colunas(L, gES, R[0], A); banco(L, sE, R[1], sk(sE.length) + ' em menos de 3 lojas', A); return fecha(L); },
      resumo: () => resumoG('Skins por diferença entre lojas', gES)
    });

    M.lentes = LZ; M.temas = [];
    LZ.forEach((l, k) => { l.k = k; if (!M.temas.includes(l.tema)) M.temas.push(l.tema); });
    M.lentePorId = {}; LZ.forEach(l => { M.lentePorId[l.id] = l; });
    return LZ;
  };
})();
