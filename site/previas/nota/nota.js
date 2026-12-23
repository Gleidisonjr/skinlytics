/* "Um item, cinco preços": gráficos simples (barras) desenhados em SVG no navegador com os mesmos números das figuras estáticas. Sem dependências.
   Regra visual: uma cor de destaque (azul) e o resto em cinza; rótulo direto em toda barra; valor também ao passar o mouse ou focar com o teclado. */
(function () {
  'use strict';
  var D = window.DADOS, NS = 'http://www.w3.org/2000/svg';
  var TINTA = '#1a1a1a', FIO = '#c9cdd2', GRADE = '#e6e8eb', DEST = '#0072B2', CINZA = '#b9bdc3';
  var NOME = D.nomes, LOJAS = D.lojas;

  function fmtN(x, d) { return x.toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d, sinal) { return (sinal && x > 0 ? '+' : x < 0 ? '−' : '') + fmtN(Math.abs(x) * 100, d == null ? 0 : d) + '%'; }
  function usd(x, d) { return 'US$ ' + fmtN(x, d == null ? 2 : d); }
  function svg(tag, at, pai, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }
  function html(tag, at, pai, txt) { var e = document.createElement(tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }
  function G(id) { return document.getElementById(id); }
  function larg(s) { return s.length * 7.1; }

  /* ----- dica: aparece no mouse e no foco do teclado ----- */
  var dica = G('dica');
  function mostra(alvo, titulo, linhas, ev) {
    dica.textContent = ''; html('b', {}, dica, titulo);
    linhas.forEach(function (l) { var d = html('div', { 'class': 'lin' }, dica); html('span', {}, d, l[0]); html('strong', {}, d, l[1]); });
    dica.style.display = 'block';
    var r = alvo.getBoundingClientRect(), x = ev && ev.clientX != null ? ev.clientX : r.left + r.width / 2, y = ev && ev.clientY != null ? ev.clientY : r.top;
    var w = dica.offsetWidth, h = dica.offsetHeight, L = Math.min(Math.max(8, x + 14), window.innerWidth - w - 8), T = y - h - 12; if (T < 8) T = y + 18;
    dica.style.left = L + 'px'; dica.style.top = T + 'px';
  }
  function esconde() { dica.style.display = 'none'; }
  function liga(el, titulo, linhas) {
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', titulo + ': ' + linhas.map(function (l) { return l[0] + ' ' + l[1]; }).join('; '));
    el.addEventListener('pointermove', function (e) { mostra(el, titulo, linhas, e); }); el.addEventListener('pointerleave', esconde);
    el.addEventListener('focus', function () { mostra(el, titulo, linhas); }); el.addEventListener('blur', esconde);
  }
  window.addEventListener('scroll', esconde, { passive: true });

  /* ----- barras horizontais: linhas = [{rot, sub, v, cor, forte, txt, dica:[[rótulo, valor]]}] ----- */
  function barrasH(el, c) {
    var W = el.clientWidth || 600, estreito = W < 560;
    var esq = estreito ? 0 : Math.min(250, Math.max.apply(null, c.linhas.map(function (l) { return larg(l.rot + (l.sub ? '  ' + l.sub : '')); })) + 16);
    var hL = estreito ? 50 : 38, hB = 22, topo = 6, H = topo + hL * c.linhas.length + (c.rotX ? 46 : 28);
    var max = c.max || Math.max.apply(null, c.linhas.map(function (l) { return l.v; })), folga = Math.max.apply(null, c.linhas.map(function (l) { return larg(l.txt); })) + 16;
    el.textContent = ''; var s = svg('svg', { height: H, role: 'group', 'aria-label': c.alt }, el);
    var x1 = W - folga, y1 = topo + hL * c.linhas.length, x = function (v) { return esq + v / max * (x1 - esq); };
    (c.ticks || []).forEach(function (t) { if (t > max * 1.001) return; svg('line', { x1: x(t), x2: x(t), y1: topo, y2: y1, stroke: GRADE }, s); svg('text', { x: x(t), y: y1 + 18, 'text-anchor': t === 0 && estreito ? 'start' : 'middle' }, s, c.fmtEixo(t)); });
    svg('line', { x1: esq, x2: x1, y1: y1, y2: y1, stroke: FIO }, s);
    if (c.rotX) svg('text', { x: estreito ? 0 : (esq + x1) / 2, y: y1 + 38, 'text-anchor': estreito ? 'start' : 'middle' }, s, c.rotX);
    c.linhas.forEach(function (l, i) {
      var yT = topo + i * hL, yB = estreito ? yT + 22 : yT + (hL - hB) / 2;
      if (estreito) svg('text', { x: 0, y: yT + 15, 'class': 'r' }, s, l.rot + (l.sub ? '  ' + l.sub : ''));
      else { var t = svg('text', { x: esq - 10, y: yB + hB / 2 + 4.5, 'text-anchor': 'end', 'class': 'r' }, s, l.sub ? null : l.rot); if (l.sub) { svg('tspan', {}, t, l.rot + '  '); svg('tspan', { 'class': 's' }, t, l.sub); } }
      svg('rect', { x: esq, y: yB, width: Math.max(x(l.v) - esq, 1.5), height: hB, fill: l.cor || CINZA }, s);
      svg('text', { x: x(l.v) + 7, y: yB + hB / 2 + 4.5, 'class': l.forte ? 'v' : 'r' }, s, l.txt);
      var a = svg('rect', { x: 0, y: yT, width: W, height: hL, 'class': 'alvo' }, s); liga(a, l.rot, l.dica || [[c.rotValor || 'Valor', l.txt]]);
    });
  }

  /* ----- colunas (uma ou duas séries por grupo): grupos = [{rot, barras:[{v, cor, forte, txt, nome}]}] ----- */
  function colunas(el, c) {
    var W = el.clientWidth || 600, estreito = W < 560, H = estreito ? (c.quebra ? 310 : 340) : 360, m = { e: 44, d: 6, t: 34, b: estreito ? (c.quebra ? 72 : 96) : 50 };
    el.textContent = ''; var s = svg('svg', { height: H, role: 'group', 'aria-label': c.alt }, el);
    var y = function (v) { return H - m.b - v / c.max * (H - m.b - m.t); }, lg = (W - m.e - m.d) / c.grupos.length, nb = c.grupos[0].barras.length, lb = Math.min(lg * .82 / nb, 64);
    c.ticks.forEach(function (t) { svg('line', { x1: m.e, x2: W - m.d, y1: y(t), y2: y(t), stroke: GRADE }, s); svg('text', { x: m.e - 8, y: y(t) + 4.5, 'text-anchor': 'end' }, s, pct(t)); });
    svg('line', { x1: m.e, x2: W - m.d, y1: y(0), y2: y(0), stroke: FIO }, s);
    c.grupos.forEach(function (g, i) {
      var cx = m.e + lg * (i + .5), x0 = cx - nb * lb / 2;
      g.barras.forEach(function (b, j) {
        var r = svg('rect', { x: x0 + j * lb + 1, y: y(b.v), width: lb - 2, height: Math.max(y(0) - y(b.v), 1), fill: b.cor }, s);
        if (lb > 30 || b.forte || (nb > 1 && lb > 22)) svg('text', { x: x0 + (j + .5) * lb, y: y(b.v) - 6, 'text-anchor': 'middle', 'class': b.forte ? 'v' : 'r' }, s, b.txt);
        liga(r, g.rotLongo || g.rot, [[b.nome || c.rotValor, b.txt]].concat(b.extra || []));
      });
      var partes = estreito && c.quebra ? c.quebra(g.rot) : [g.rot];
      if (estreito && !c.quebra) svg('text', { x: cx + 4, y: y(0) + 12, 'text-anchor': 'end', transform: 'rotate(-55 ' + (cx + 4) + ' ' + (y(0) + 12) + ')' }, s, g.rot);
      else partes.forEach(function (p, k) { svg('text', { x: cx, y: y(0) + 18 + k * 16, 'text-anchor': 'middle' }, s, p); });
    });
    svg('text', { x: W - m.d, y: H - 4, 'text-anchor': 'end' }, s, c.rotX); svg('text', { x: 0, y: 13 }, s, c.rotY);
  }

  function alterna(id, opcoes, aoMudar) {
    var el = G(id), atual = opcoes[0][0]; el.textContent = '';
    opcoes.forEach(function (o) { var b = html('button', { type: 'button', 'aria-pressed': o[0] === atual ? 'true' : 'false' }, el, o[1]);
      b.addEventListener('click', function () { atual = o[0]; Array.prototype.forEach.call(el.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); aoMudar(atual); }); });
    return function () { return atual; };
  }
  var redes = []; function registra(f) { redes.push(f); f(); }
  var tmr, ultW = window.innerWidth; window.addEventListener('resize', function () { if (window.innerWidth === ultW) return; ultW = window.innerWidth; clearTimeout(tmr); tmr = setTimeout(function () { redes.forEach(function (f) { f(); }); }, 120); });
  function ticks(max, n) { var bruto = max / n, p = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10)), k = bruto / p, passo = (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10) * p, o = []; for (var t = 0; t <= max * 1.001; t += passo) o.push(+t.toFixed(6)); return o; }

  /* ===== Figura 1: escolha uma skin conhecida e veja os cinco preços ===== */
  (function () {
    var sel = G('skin'), lista = D.conhecidas;
    lista.forEach(function (s, i) { html('option', { value: i }, sel, s.skin + ' (' + s.desgaste + ')'); });
    function des() {
      var s = lista[+sel.value], ordem = LOJAS.slice().sort(function (a, b) { return s.precos[a] - s.precos[b]; });
      var linhas = ordem.map(function (l, i) { return { rot: NOME[l], v: s.precos[l], cor: i === 0 ? DEST : CINZA, forte: i === 0, txt: usd(s.precos[l]), dica: [['Menor anúncio', usd(s.precos[l])], ['Acima da mais barata', pct(s.precos[l] / s.menor - 1, 1)]] }; });
      var st = s.steam_22dez, dia = '22/12';      // só mostra a Steam quando o preço é do mesmo dia das lojas
      if (st) linhas.push({ rot: 'Steam', sub: '(' + dia + ')', v: st, cor: TINTA, txt: usd(st), dica: [['Menor anúncio na Steam em ' + dia, usd(st)], ['Acima da loja mais barata', pct(st / s.menor - 1, 1)]] });
      var max = Math.max.apply(null, linhas.map(function (l) { return l.v; }));
      barrasH(G('g1'), { alt: 'Menor anúncio de ' + s.nome + ' em cada loja', linhas: linhas, ticks: ticks(max, 5), fmtEixo: function (t) { return fmtN(t); }, rotX: 'Menor preço anunciado (US$)' });
      var img = G('mini'); img.style.visibility = s.imagem ? 'visible' : 'hidden'; if (s.imagem) img.src = s.imagem;
      G('frase1').textContent = 'Mais barata na ' + NOME[s.loja_menor] + ' (' + usd(s.menor) + '), mais cara na ' + NOME[s.loja_maior] + ' (' + usd(s.maior) + '): ' + usd(s.diferenca_usd) + ' de diferença, ou ' + pct(s.diferenca) + '.' +
        (st ? ' Na Steam, ' + usd(st) + '.' : ' Sem consulta à Steam no dia para esta skin.');
    }
    sel.addEventListener('change', des); registra(des);
  })();

  /* ===== Figura 2: quanto o mais caro passa do mais barato ===== */
  registra(function () {
    var curto = function (r) { return r.replace(' a ', '–').replace('mais de ', '> ').replace('até ', '< '); };
    colunas(G('g2'), { alt: 'Parte das skins em cada faixa de diferença entre a loja mais cara e a mais barata', max: .21, ticks: [0, .05, .1, .15, .2], rotX: 'Quanto o anúncio mais caro passa do mais barato', rotY: 'Parte das skins', rotValor: 'Parte das skins',
      grupos: D.hist.map(function (f) { var dest = f.rot === '20 a 25%'; return { rot: curto(f.rot), rotLongo: 'Diferença de ' + f.rot, barras: [{ v: f.parte, cor: dest ? DEST : CINZA, forte: dest, txt: pct(f.parte), extra: [['Skins', fmtN(f.n)]] }] }; }) });
  });

  /* ===== Figura 3: quanto cada loja fica acima do menor preço ===== */
  registra(function () {
    var R = D.lojas_res;
    barrasH(G('g3'), { alt: 'Quanto cada loja costuma ficar acima do menor preço da skin', ticks: [0, .04, .08, .12], fmtEixo: function (t) { return pct(t); }, rotX: 'Acima do menor preço entre as cinco lojas (mediana das skins)',
      linhas: D.ordem.map(function (l, i) { return { rot: NOME[l], v: R[l].mediana, cor: i === 0 ? DEST : CINZA, forte: i === 0, txt: pct(R[l].mediana, 1),
        dica: [['Mediana', pct(R[l].mediana, 1)], ['Metade das skins fica entre', pct(R[l].p25) + ' e ' + pct(R[l].p75)], ['Tem o menor preço em', pct(R[l].mais_barata) + ' das skins']] }; }) });
  });

  /* ===== Figura 4: em quantas skins cada loja é a mais barata ===== */
  (function () {
    var todas = { faixa: 'Todas as skins', n: D.n_base }; LOJAS.forEach(function (l) { todas[l] = D.lojas_res[l].mais_barata; });
    var recortes = [todas].concat(D.barata_faixa), ordem = LOJAS.slice().sort(function (a, b) { return todas[b] - todas[a]; });
    var sel = alterna('c4', recortes.map(function (r) { return [r.faixa, r.faixa]; }), des);
    function des() {
      var r = recortes.filter(function (q) { return q.faixa === sel(); })[0], top = ordem.slice().sort(function (a, b) { return r[b] - r[a]; })[0];
      barrasH(G('g4'), { alt: 'Parte das skins em que cada loja tem o menor preço, ' + r.faixa, max: .6, ticks: [0, .2, .4, .6], fmtEixo: function (t) { return pct(t); }, rotX: 'Parte das skins em que a loja tem o menor preço (' + fmtN(r.n) + ' skins)',
        linhas: ordem.map(function (l) { return { rot: NOME[l], v: r[l], cor: l === top ? DEST : CINZA, forte: l === top, txt: pct(r[l]), dica: [['Tem o menor preço em', pct(r[l], 1) + ' das skins'], ['Skins na faixa', fmtN(r.n)]] }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 5: barata ou cara, pouco ou muito anunciada ===== */
  registra(function () {
    var c = fmtN(D.corte_anuncios);
    colunas(G('g5'), { alt: 'Diferença mediana entre lojas por faixa de preço e quantidade de anúncios', max: .42, ticks: [0, .1, .2, .3, .4], rotX: 'Faixa de preço da skin', rotY: 'Diferença mediana entre a loja mais cara e a mais barata',
      quebra: function (r) { var i = r.indexOf(' a '); return i > 0 ? [r.slice(0, i), 'a ' + r.slice(i + 3)] : ['mais de', r.replace('mais de ', '')]; },
      grupos: D.faixa_anuncios.map(function (f) { return { rot: f.faixa, barras: [
        { v: f.dif_pouco, cor: CINZA, txt: pct(f.dif_pouco), nome: 'Até ' + c + ' anúncios', extra: [['Skins', fmtN(f.n_pouco)]] },
        { v: f.dif_muito, cor: DEST, forte: true, txt: pct(f.dif_muito), nome: 'Mais de ' + c + ' anúncios', extra: [['Skins', fmtN(f.n_muito)]] }] }; }) });
  });

  /* ===== Figura 6: tipos de item ===== */
  registra(function () {
    barrasH(G('g6'), { alt: 'Diferença mediana entre lojas por tipo de item', ticks: [0, .2, .4, .6], fmtEixo: function (t) { return pct(t); }, rotX: 'Diferença mediana entre a loja mais cara e a mais barata',
      linhas: D.tipos.map(function (t) { var d = t.chave === 'Skin'; return { rot: t.tipo, sub: '(' + fmtN(t.n) + ')', v: t.dif, cor: d ? DEST : CINZA, forte: d, txt: pct(t.dif),
        dica: [['Diferença mediana', pct(t.dif)], ['Metade dos itens fica entre', pct(t.p25) + ' e ' + pct(t.p75)], ['Itens', fmtN(t.n)]] }; }) });
  });

  /* ===== Figura 7: Steam ===== */
  registra(function () {
    var f = D.steam.faixas, max = Math.max.apply(null, f.map(function (q) { return q.premio; }));
    var linhas = [{ rot: 'Todas as skins', sub: '(' + fmtN(D.steam.n) + ')', v: D.steam.geral, cor: TINTA, forte: true, txt: pct(D.steam.geral, 0, true), dica: [['Steam acima do preço típico das lojas', pct(D.steam.geral, 1, true)]] }]
      .concat(f.map(function (q) { var d = q.premio === max; return { rot: q.faixa, sub: '(' + fmtN(q.n) + ')', v: q.premio, cor: d ? DEST : CINZA, forte: d, txt: pct(q.premio, 0, true),
        dica: [['Acima do preço típico das lojas', pct(q.premio, 1, true)], ['Acima da loja mais barata', pct(q.premio_menor, 1, true)], ['Steam acima do típico em', pct(q.mais_cara) + ' das skins']] }; }));
    barrasH(G('g7'), { alt: 'Quanto a Steam fica acima do preço típico das lojas por faixa de preço', ticks: [0, .1, .2, .3], fmtEixo: function (t) { return pct(t, 0, true); }, rotX: 'Steam acima do preço típico das lojas (mediana das skins)', linhas: linhas });
  });

  /* ===== Figura 8: economia em dólares ===== */
  registra(function () {
    var e = D.economia, max = Math.max.apply(null, e.map(function (q) { return q.econ_usd; }));
    barrasH(G('g8'), { alt: 'Economia mediana em dólares ao comprar na loja mais barata, por faixa de preço', ticks: ticks(max, 5), fmtEixo: function (t) { return fmtN(t); }, rotX: 'Economia por skin (US$, mediana)',
      linhas: e.map(function (q) { var d = q.econ_usd === max; return { rot: q.faixa, sub: '(' + fmtN(q.n) + ')', v: q.econ_usd, cor: d ? DEST : CINZA, forte: d, txt: usd(q.econ_usd),
        dica: [['Economia contra o preço típico', usd(q.econ_usd) + ' (' + pct(q.econ) + ')'], ['Da mais barata à mais cara', usd(q.max_usd)]] }; }) });
  });
})();
