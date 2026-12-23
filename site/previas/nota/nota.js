/* Nota técnica "Um item, cinco preços": gráficos SVG desenhados no navegador a partir de dados.js (os mesmos números das figuras estáticas). Sem dependências. */
(function () {
  'use strict';
  var D = window.DADOS, NS = 'http://www.w3.org/2000/svg';
  var TINTA = '#1a1a1a', SEC = '#5f6368', FIO = '#c9cdd2', GRADE = '#e6e8eb', DEST = '#0072B2', CINZA = '#9aa0a6', LAR = '#D55E00';
  var COR = D.cores, NOME = D.nomes, LOJAS = ['csfloat', 'lis_skins', 'waxpeer', 'skinport', 'market_csgo'];

  function fmtN(x, d) { return x.toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d, sinal) { var s = fmtN(Math.abs(x) * 100, d == null ? 1 : d) + '%'; return (sinal ? (x > 0 ? '+' : x < 0 ? '−' : '') : (x < 0 ? '−' : '')) + s; }
  function usd(x, d) { return 'US$ ' + fmtN(x, d == null ? 2 : d); }
  function svg(tag, at, pai, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }
  function html(tag, at, pai, txt) { var e = document.createElement(tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e; }

  /* ---------- dica (tooltip): mesmo conteúdo no foco do teclado ---------- */
  var dica = document.getElementById('dica');
  function mostra(alvo, titulo, linhas, ev) {
    dica.textContent = ''; html('b', {}, dica, titulo);
    linhas.forEach(function (l) {
      if (typeof l === 'string') { html('small', {}, dica, l); html('br', {}, dica); return; }
      var d = html('div', { 'class': 'lin' }, dica), s = html('span', {}, d);
      if (l.cor) { var i = html('i', {}, s); i.style.background = l.cor; }
      s.appendChild(document.createTextNode(l.rot)); html('strong', {}, d, l.val);
    });
    dica.style.display = 'block';
    var r = alvo.getBoundingClientRect(), x = ev && ev.clientX != null ? ev.clientX : r.left + r.width / 2, y = ev && ev.clientY != null ? ev.clientY : r.top;
    var w = dica.offsetWidth, h = dica.offsetHeight, vx = window.innerWidth;
    var L = Math.min(Math.max(8, x + 14), vx - w - 8), T = y - h - 12; if (T < 8) T = y + 18;
    dica.style.left = L + 'px'; dica.style.top = T + 'px';
  }
  function esconde() { dica.style.display = 'none'; }
  function liga(el, titulo, linhas) {
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'img');
    el.setAttribute('aria-label', titulo + ': ' + linhas.map(function (l) { return typeof l === 'string' ? l : l.rot + ' ' + l.val; }).join('; '));
    el.addEventListener('pointermove', function (e) { mostra(el, titulo, linhas, e); });
    el.addEventListener('pointerleave', esconde);
    el.addEventListener('focus', function () { mostra(el, titulo, linhas); });
    el.addEventListener('blur', esconde);
  }
  window.addEventListener('scroll', esconde, { passive: true });

  function legenda(el, itens) {
    el.textContent = '';
    itens.forEach(function (it) { var s = html('span', {}, el), i = html('i', { 'class': it.tipo || '' }, s); i.style.background = it.cor; s.appendChild(document.createTextNode(it.rot)); });
  }
  function larguraTexto(s) { return s.length * 7.1; }

  /* ---------- eixo x comum ---------- */
  function escala(dom, a, b, log) {
    var f = log ? Math.log : function (v) { return v; }, d0 = f(dom[0]), d1 = f(dom[1]);
    return function (v) { return a + (f(v) - d0) / (d1 - d0) * (b - a); };
  }

  /* ---------- pontos com intervalo (linhas = categorias; uma ou mais séries por linha) ---------- */
  function pontos(el, c) {
    var W = el.clientWidth || 600, estreito = W < 560, nS = c.series ? c.series.length : 1;
    var esq = estreito ? 24 : Math.min(230, Math.max.apply(null, c.linhas.map(function (l) { return Math.max(larguraTexto(l.rot), larguraTexto(l.sub || '')); })) + 18);
    var dir = c.margemDir || 64, passo = 17, hL = (estreito ? 46 : 36) + (nS - 1) * passo + (c.linhas[0].sub && !estreito ? 8 : 0), topo = 8, H = topo + hL * c.linhas.length + 44;
    el.textContent = ''; var s = svg('svg', { height: H, role: 'group', 'aria-label': c.alt }, el);
    var x = escala(c.dom, esq, W - dir, c.log), y0 = topo, y1 = topo + hL * c.linhas.length;
    c.ticks.forEach(function (t) {
      svg('line', { x1: x(t), x2: x(t), y1: y0, y2: y1, stroke: t === c.zero ? SEC : GRADE, 'stroke-width': 1 }, s);
      svg('text', { x: x(t), y: y1 + 18, 'text-anchor': 'middle' }, s, c.fmtEixo(t));
    });
    svg('line', { x1: esq, x2: W - dir, y1: y1, y2: y1, stroke: FIO }, s);
    if (c.rotX) { var pr = c.rotX.split(' ('), duas = larguraTexto(c.rotX) > W - 8 && pr.length > 1, cxr = estreito ? W / 2 : (esq + W - dir) / 2;
      svg('text', { x: cxr, y: y1 + 38, 'text-anchor': 'middle' }, s, duas ? pr[0] : c.rotX); if (duas) { svg('text', { x: cxr, y: y1 + 55, 'text-anchor': 'middle' }, s, '(' + pr[1]); s.setAttribute('height', H + 17); } }
    c.linhas.forEach(function (l, i) {
      var yT = topo + i * hL, base = estreito ? yT + 30 : yT + hL / 2 - (nS - 1) * passo / 2;
      if (i > 0 && (nS > 1 || c.separa)) svg('line', { x1: 0, x2: W - dir, y1: yT, y2: yT, stroke: GRADE }, s);
      if (estreito) { svg('text', { x: 6, y: yT + 15, 'class': 'r' }, s, l.rot + (l.sub ? '  ·  ' + l.sub : '')); }
      else { svg('text', { x: esq - 12, y: yT + hL / 2 + (l.sub ? -3 : 4), 'text-anchor': 'end', 'class': 'r' }, s, l.rot); if (l.sub) svg('text', { x: esq - 12, y: yT + hL / 2 + 14, 'text-anchor': 'end' }, s, l.sub); }
      l.itens.forEach(function (it, j) {
        var cy = base + j * passo, cx = x(it.v), cor = it.cor || DEST;
        if (it.q1 != null) svg('line', { x1: x(Math.max(it.q1, c.dom[0])), x2: x(Math.min(it.q3, c.dom[1])), y1: cy, y2: cy, stroke: FIO, 'stroke-width': 7 }, s);
        if (it.lo != null && it.lo !== it.hi) svg('line', { x1: x(Math.max(it.lo, c.dom[0])), x2: x(Math.min(it.hi, c.dom[1])), y1: cy, y2: cy, stroke: it.q1 != null ? TINTA : cor, 'stroke-width': 1.6 }, s);
        svg('circle', { cx: cx, cy: cy, r: 6, fill: cor, stroke: it.borda || '#fff', 'stroke-width': it.borda ? 0.8 : 1.5 }, s);
        var fim = x(Math.min(Math.max(it.hi != null ? it.hi : it.v, it.q3 != null ? it.q3 : it.v), c.dom[1]));
        svg('text', { x: Math.max(fim, cx + 6) + 7, y: cy + 4.5, 'class': 'v' }, s, it.txt != null ? it.txt : c.fmt(it.v));
        var a = svg('rect', { x: estreito ? 0 : esq, y: cy - passo / 2, width: W - (estreito ? 0 : esq), height: passo, 'class': 'alvo' }, s);
        var linhas = [{ rot: c.rotValor || 'Valor', val: c.fmt(it.v), cor: nS > 1 ? cor : null }];
        if (it.lo != null && it.lo !== it.hi) linhas.push({ rot: 'IC 95%', val: c.fmt(it.lo) + ' a ' + c.fmt(it.hi) });
        if (it.q1 != null) linhas.push({ rot: '1º a 3º quartil', val: c.fmt(it.q1) + ' a ' + c.fmt(it.q3) });
        (it.extra || []).forEach(function (e) { linhas.push(e); });
        liga(a, l.rot + (it.serie ? ' · ' + it.serie : ''), linhas);
      });
    });
  }

  /* ---------- barras empilhadas a 100% ---------- */
  function empilhadas(el, c) {
    var W = el.clientWidth || 600, estreito = W < 560;
    var esq = estreito ? 0 : Math.min(190, Math.max.apply(null, c.linhas.map(function (l) { return Math.max(larguraTexto(l.rot), larguraTexto(l.sub || '')); })) + 18);
    var hL = estreito ? 56 : 44, topo = 4, H = topo + hL * c.linhas.length + 28, hB = 26;
    el.textContent = ''; var s = svg('svg', { height: H, role: 'group', 'aria-label': c.alt }, el);
    var x = escala([0, 1], esq, W - 2), y1 = topo + hL * c.linhas.length;
    [0, .25, .5, .75, 1].forEach(function (t) { svg('line', { x1: x(t), x2: x(t), y1: topo, y2: y1, stroke: GRADE }, s); svg('text', { x: x(t), y: y1 + 18, 'text-anchor': t === 0 ? 'start' : t === 1 ? 'end' : 'middle' }, s, fmtN(t * 100) + '%'); });
    c.linhas.forEach(function (l, i) {
      var yT = topo + i * hL, yB = estreito ? yT + 24 : yT + (hL - hB) / 2;
      if (estreito) svg('text', { x: 0, y: yT + 16, 'class': 'r' }, s, l.rot + (l.sub ? '  ·  ' + l.sub : ''));
      else { svg('text', { x: esq - 12, y: yT + hL / 2 - 2, 'text-anchor': 'end', 'class': 'r' }, s, l.rot); if (l.sub) svg('text', { x: esq - 12, y: yT + hL / 2 + 14, 'text-anchor': 'end' }, s, l.sub); }
      var ac = 0;
      l.partes.forEach(function (p) {
        var x0 = x(ac), w = x(ac + p.v) - x0; ac += p.v; if (w <= 0) return;
        var r = svg('rect', { x: x0 + 1, y: yB, width: Math.max(w - 2, 0.5), height: hB, fill: p.cor }, s);
        if (w > 30) svg('text', { x: x0 + w / 2, y: yB + hB / 2 + 4.5, 'text-anchor': 'middle', 'class': 'nb', style: 'fill:' + (p.claro ? TINTA : '#fff') + ';font-weight:500;pointer-events:none' }, s, fmtN(p.v * 100));
        liga(r, l.rot, [{ rot: p.nome, val: pct(p.v, 1), cor: p.cor }, l.sub || '']);
        r.addEventListener('pointerenter', function () { r.setAttribute('stroke', TINTA); }); r.addEventListener('pointerleave', function () { r.removeAttribute('stroke'); });
      });
    });
  }

  /* ---------- linhas com faixa de IC e régua vertical ---------- */
  function linhas(el, c) {
    var W = el.clientWidth || 600, H = W < 560 ? 320 : 400, m = { e: 46, d: 14, t: 10, b: 46 };
    el.textContent = ''; var s = svg('svg', { height: H, tabindex: 0, role: 'img', 'aria-label': c.alt }, el);
    var x = escala(c.domX, m.e, W - m.d, true), y = escala(c.domY, H - m.b, m.t);
    c.ticksY.forEach(function (t) { svg('line', { x1: m.e, x2: W - m.d, y1: y(t), y2: y(t), stroke: GRADE }, s); svg('text', { x: m.e - 8, y: y(t) + 4.5, 'text-anchor': 'end' }, s, fmtN(t * 100) + '%'); });
    c.ticksX.filter(function (t, i) { return W >= 560 || i % 2 === 0; }).forEach(function (t) { svg('line', { x1: x(t), x2: x(t), y1: m.t, y2: H - m.b, stroke: GRADE }, s); svg('text', { x: x(t), y: H - m.b + 18, 'text-anchor': 'middle' }, s, fmtN(t)); });
    svg('line', { x1: m.e, x2: W - m.d, y1: H - m.b, y2: H - m.b, stroke: FIO }, s);
    svg('text', { x: (m.e + W - m.d) / 2, y: H - 6, 'text-anchor': 'middle' }, s, W < 560 ? c.rotXcurto : c.rotX);
    c.series.forEach(function (q) {
      var cima = q.x.map(function (v, i) { return x(v) + ',' + y(q.hi[i]); }), baixo = q.x.map(function (v, i) { return x(v) + ',' + y(q.lo[i]); }).reverse();
      svg('polygon', { points: cima.concat(baixo).join(' '), fill: q.cor, opacity: .16 }, s);
      svg('polyline', { points: q.x.map(function (v, i) { return x(v) + ',' + y(q.y[i]); }).join(' '), fill: 'none', stroke: q.cor, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, s);
      q.px.forEach(function (v, i) { svg('circle', { cx: x(v), cy: y(q.py[i]), r: 3.2, fill: q.cor, stroke: '#fff', 'stroke-width': 1 }, s); });
    });
    var reg = svg('line', { y1: m.t, y2: H - m.b, stroke: TINTA, 'stroke-width': 1, visibility: 'hidden' }, s), marc = c.series.map(function (q) { return svg('circle', { r: 4.5, fill: q.cor, stroke: '#fff', 'stroke-width': 1.5, visibility: 'hidden' }, s); });
    var grade = [], n = 36, l0 = Math.log(c.domX[0]), l1 = Math.log(c.domX[1]); for (var i = 0; i <= n; i++) grade.push(Math.exp(l0 + (l1 - l0) * i / n));
    var pos = 12;
    function em(i, ev) {
      pos = Math.max(0, Math.min(n, i)); var v = grade[pos], lin = [];
      reg.setAttribute('x1', x(v)); reg.setAttribute('x2', x(v)); reg.setAttribute('visibility', 'visible');
      c.series.forEach(function (q, k) {
        if (v < q.x[0] * .97 || v > q.x[q.x.length - 1] * 1.03) { marc[k].setAttribute('visibility', 'hidden'); return; }
        var j = 0, best = 1e9; q.x.forEach(function (xx, a) { var d = Math.abs(Math.log(xx) - Math.log(v)); if (d < best) { best = d; j = a; } });
        marc[k].setAttribute('cx', x(v)); marc[k].setAttribute('cy', y(q.y[j])); marc[k].setAttribute('visibility', 'visible');
        lin.push({ rot: q.nome, val: pct(q.y[j], 1) + ' (' + pct(q.lo[j], 1) + ' a ' + pct(q.hi[j], 1) + ')', cor: q.cor });
      });
      var r = s.getBoundingClientRect();
      mostra(s, 'Item de ' + usd(v, v < 10 ? 2 : 0), lin.concat(['curva ajustada e IC 95%']), ev || { clientX: r.left + x(v), clientY: r.top + 60 });
    }
    function some() { reg.setAttribute('visibility', 'hidden'); marc.forEach(function (c) { c.setAttribute('visibility', 'hidden'); }); esconde(); }
    s.addEventListener('pointermove', function (e) { var r = s.getBoundingClientRect(), px = e.clientX - r.left, f = (px - m.e) / (W - m.d - m.e); em(Math.round(f * n), e); });
    s.addEventListener('pointerleave', some); s.addEventListener('blur', some);
    s.addEventListener('focus', function () { em(pos); });
    s.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { em(pos + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { em(pos - 1); e.preventDefault(); } });
  }

  /* ---------- tabelas de calor (HTML: todo valor está escrito na célula) ---------- */
  function mistura(a, b, t) { var o = [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }); return 'rgb(' + o.join(',') + ')'; }
  var AZ = [0, 114, 178], LJ = [213, 94, 0], NEU = [241, 241, 241], BR = [255, 255, 255];
  function calor(el, c) {
    el.textContent = ''; var w = html('div', { 'class': 'rolagem', tabindex: 0, role: 'region', 'aria-label': c.alt }, el), t = html('table', { 'class': 'calor' }, w);
    if (c.minW) t.style.minWidth = c.minW + 'px';
    var th = html('tr', {}, html('thead', {}, t)); html('th', { 'class': 'l' }, th, c.canto || '');
    c.colunas.forEach(function (k) { html('th', { scope: 'col' }, th, k); });
    var tb = html('tbody', {}, t);
    c.linhas.forEach(function (l) {
      var tr = html('tr', {}, tb); html('th', { 'class': 'l', scope: 'row' }, tr, l.rot);
      l.cel.forEach(function (v) {
        var td = html('td', {}, tr);
        if (v == null) { td.textContent = '–'; td.style.color = SEC; td.style.fontWeight = 400; return; }
        var f = c.cor(v.v); td.style.background = f.bg; td.style.color = f.fg; td.textContent = v.txt; if (v.sub) html('small', {}, td, v.sub);
      });
    });
  }

  /* ---------- alternadores ---------- */
  function alterna(id, opcoes, aoMudar) {
    var el = document.getElementById(id); el.textContent = ''; var atual = opcoes[0][0];
    opcoes.forEach(function (o) {
      var b = html('button', { type: 'button', 'aria-pressed': o[0] === atual ? 'true' : 'false' }, el, o[1]);
      b.addEventListener('click', function () { atual = o[0]; Array.prototype.forEach.call(el.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); aoMudar(atual); });
    });
    return function () { return atual; };
  }
  var redes = [];
  function registra(f) { redes.push(f); f(); }
  var tmr, ultW = window.innerWidth; window.addEventListener('resize', function () { if (window.innerWidth === ultW) return; ultW = window.innerWidth; clearTimeout(tmr); tmr = setTimeout(function () { redes.forEach(function (f) { f(); }); }, 120); });
  function G(id) { return document.getElementById(id); }
  var legLojas = LOJAS.map(function (l) { return { cor: COR[l], rot: NOME[l] }; });

  /* ===== Figura 1: efeito de loja ===== */
  (function () {
    var m = D.modelo, ordem = ['market_csgo', 'skinport', 'waxpeer', 'csfloat', 'lis_skins'];
    var rec = { 'Todas as faixas': m.geral }; D.faixas.forEach(function (f) { rec[f] = m.por_faixa.filter(function (r) { return r.recorte === f; }); });
    var sel = alterna('c1', [['Todas as faixas', 'Todas as faixas']].concat(D.faixas.map(function (f) { return [f, f]; })), des);
    function des() {
      var d = rec[sel()], n = d[0].itens;
      pontos(G('g1'), { alt: 'Diferença de preço de cada loja em relação à CSFloat, ' + sel(), dom: [-.04, .15], ticks: [0, .04, .08, .12], zero: 0, fmtEixo: function (t) { return pct(t, 0, true); }, fmt: function (v) { return pct(v, 1, true); },
        rotX: 'Diferença em relação à CSFloat (n = ' + fmtN(n) + ' itens)', rotValor: 'Diferença',
        linhas: ordem.map(function (l) { var r = d.filter(function (q) { return q.loja === l; })[0]; return { rot: NOME[l], itens: [{ v: r.dif, lo: r.lo, hi: r.hi, cor: COR[l], txt: l === 'csfloat' ? 'referência' : null }] }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 2: loja mais barata ===== */
  (function () {
    legenda(G('l2'), legLojas.map(function (x) { return { cor: x.cor, rot: x.rot, tipo: 'b' }; }));
    var sel = alterna('c2', [['por_faixa', 'Skins, por faixa de preço'], ['por_tipo', 'Por tipo de item']], des);
    function des() {
      empilhadas(G('g2'), { alt: 'Parte dos itens em que cada loja tem o menor anúncio', linhas: D.barata[sel()].map(function (r) {
        return { rot: r.grupo, sub: 'n = ' + fmtN(r.n), partes: LOJAS.map(function (l) { return { nome: NOME[l], v: r[l], cor: COR[l], claro: l === 'waxpeer' }; }) }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 3: matriz de pares ===== */
  (function () {
    var ord = D.pares.ordem, sel = alterna('c3', [['dif', 'Diferença mediana de preço'], ['vez', 'Parte dos itens em que a linha é mais barata']], des);
    function des() {
      var dif = sel() === 'dif';
      calor(G('g3'), { alt: 'Matriz de pares de lojas', minW: 520, canto: 'linha × coluna', colunas: ord.map(function (l) { return NOME[l]; }),
        cor: function (v) { var t = dif ? Math.max(-1, Math.min(1, v / .11)) : (0.5 - v) * 2; var bg = t < 0 ? mistura(NEU, AZ, -t) : mistura(NEU, LJ, t); return { bg: bg, fg: Math.abs(t) > .62 ? '#fff' : TINTA }; },
        linhas: ord.map(function (a) { return { rot: NOME[a], cel: ord.map(function (b) { if (a === b) return null; var c = D.pares.celulas.filter(function (q) { return q.linha === a && q.coluna === b; })[0];
          return dif ? { v: c.dif_mediana, txt: pct(c.dif_mediana, 1, true), sub: 'n = ' + fmtN(c.n) } : { v: c.linha_mais_barata, txt: pct(c.linha_mais_barata, 0), sub: 'n = ' + fmtN(c.n) }; }) }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 4: tipos de item ===== */
  (function () {
    legenda(G('l4'), [{ cor: DEST, rot: 'Mediana' }, { cor: FIO, rot: 'Do 1º ao 3º quartil dos itens', tipo: 'q' }]);
    var sel = alterna('c4', [['bruto', 'Amplitude bruta (mais caro ÷ mais barato − 1)'], ['tip', 'Diferença típica entre duas lojas']], des);
    function des() {
      var k = sel(), d = D.tipos.slice().sort(function (a, b) { return b.bruto_med - a.bruto_med; }), bruto = k === 'bruto';
      pontos(G('g4'), { alt: 'Diferença de preço entre lojas por tipo de item', log: bruto, dom: bruto ? [.07, 30] : [0, .85], ticks: bruto ? [.1, .3, 1, 3, 10] : [0, .2, .4, .6, .8], fmtEixo: function (t) { return fmtN(t * 100) + '%'; }, fmt: function (v) { return pct(v, 0); },
        rotX: bruto ? 'Amplitude entre lojas (escala logarítmica)' : 'Diferença típica entre duas lojas', rotValor: 'Mediana', separa: false,
        linhas: d.map(function (r) { return { rot: r.tipo, sub: 'n = ' + fmtN(bruto ? r.n : r.n_tip), itens: [{ v: r[k + '_med'], q1: r[k + '_q1'], q3: r[k + '_q3'], lo: r[k + '_lo'], hi: r[k + '_hi'], cor: DEST }] }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 5: curva preço × liquidez ===== */
  (function () {
    var CT = { 'Pouco anunciado': LAR, 'Médio': CINZA, 'Muito anunciado': DEST }, g = D.curva;
    var series = g.curvas.map(function (c, i) { var lim = g.cortes[c.terco]; return { nome: c.terco + ' (' + fmtN(lim.min) + ' a ' + fmtN(lim.max) + ' anúncios)', curto: c.terco, cor: CT[c.terco], x: c.x, y: c.y, lo: c.lo, hi: c.hi, px: g.pontos[i].x, py: g.pontos[i].y }; });
    legenda(G('l5'), series.map(function (q) { return { cor: q.cor, rot: q.nome, tipo: 'l' }; }));
    registra(function () { linhas(G('g5'), { alt: 'Diferença típica entre duas lojas conforme o preço, por terço de liquidez. Use as setas para percorrer os preços.', series: series.map(function (q) { return { nome: q.curto, cor: q.cor, x: q.x, y: q.y, lo: q.lo, hi: q.hi, px: q.px, py: q.py }; }),
      domX: [1, 3200], domY: [0, .32], ticksY: [0, .05, .1, .15, .2, .25, .3], ticksX: [1, 3, 10, 30, 100, 300, 1000, 3000], rotX: 'Preço mediano do item nas lojas (US$, escala logarítmica)', rotXcurto: 'Preço mediano do item (US$, escala log)' }); });
  })();

  /* ===== Figura 6: cobertura ===== */
  (function () {
    var TONS = ['#e3e6e9', '#c3cbd3', '#93a9bd', '#4f8fbf', DEST];
    legenda(G('l6a'), TONS.map(function (c, i) { return { cor: c, rot: (i + 1) + (i ? ' lojas' : ' loja'), tipo: 'b' }; }));
    legenda(G('l6b'), [{ cor: DEST, rot: 'Mesmo par de lojas' }, { cor: LAR, rot: 'Mesmo par, com preço e anúncios iguais' }]);
    registra(function () {
      empilhadas(G('g6a'), { alt: 'Em quantas lojas cada tipo de item é anunciado', linhas: D.cobertura.por_tipo.map(function (r) { return { rot: r.tipo, sub: 'n = ' + fmtN(r.n), partes: [1, 2, 3, 4, 5].map(function (k) { return { nome: k + (k > 1 ? ' lojas' : ' loja'), v: r[k], cor: TONS[k - 1], claro: k < 4 }; }) }; }) });
      var a = D.cobertura.mesmo_par, b = D.cobertura.mesmo_par_com_controles;
      pontos(G('g6b'), { alt: 'Diferença média entre duas lojas conforme o número de lojas que anunciam a skin', dom: [0, .32], ticks: [0, .1, .2, .3], fmtEixo: function (t) { return fmtN(t * 100) + '%'; }, fmt: function (v) { return pct(v, 1); }, rotX: 'Diferença média de preço entre duas lojas', rotValor: 'Diferença média', series: [1, 2],
        linhas: a.map(function (r, i) { return { rot: r.n_lojas + ' lojas' + (r.n_lojas === 5 ? ' (referência)' : ''), sub: 'n = ' + fmtN(D.cobertura.itens_por_n[r.n_lojas]), itens: [{ serie: 'mesmo par de lojas', v: r.valor, lo: r.lo, hi: r.hi, cor: DEST }, { serie: 'mesmo par, preço e anúncios iguais', v: b[i].valor, lo: b[i].lo, hi: b[i].hi, cor: LAR }] }; }) });
    });
  })();

  /* ===== Figura 7: prêmio da Steam ===== */
  (function () {
    legenda(G('l7'), [{ cor: TINTA, rot: 'Mediana e IC 95%' }, { cor: FIO, rot: 'Do 1º ao 3º quartil (só na comparação com a mediana das lojas)', tipo: 'q' }]);
    var sA = alterna('c7a', [['por_faixa', 'Por faixa de preço'], ['por_raridade', 'Por raridade']], des), sB = alterna('c7b', [['med', 'Steam × mediana das lojas'], ['menor', 'Steam × loja mais barata']], des);
    function des() {
      var d = [D.steam.geral].concat(D.steam[sA()]), med = sB() === 'med';
      pontos(G('g7'), { alt: 'Prêmio da Steam sobre as lojas de terceiros', dom: [-.2, .62], ticks: [-.2, 0, .2, .4, .6], zero: 0, fmtEixo: function (t) { return pct(t, 0, true); }, fmt: function (v) { return pct(v, 1, true); }, rotValor: 'Prêmio mediano', separa: false,
        rotX: med ? 'Menor anúncio na Steam ÷ mediana das lojas − 1' : 'Menor anúncio na Steam ÷ menor anúncio entre as lojas − 1',
        linhas: d.map(function (r) { var cor = r.chave ? D.cores_raridade[r.chave] : TINTA;
          return { rot: r.grupo, sub: 'n = ' + fmtN(r.n), itens: [med ? { v: r.sobre_mediana, lo: r.lo, hi: r.hi, q1: r.q1, q3: r.q3, cor: cor, borda: r.chave ? TINTA : null, extra: [{ rot: 'Steam acima da mediana em', val: pct(r.steam_mais_cara, 0) + ' dos itens' }] } : { v: r.sobre_menor, lo: r.lo_menor, hi: r.hi_menor, cor: cor, borda: r.chave ? TINTA : null }] }; }) });
    }
    registra(des);
  })();

  /* ===== Figura 8: líquido de taxa ===== */
  (function () {
    var S = [['bruto', 'Preço pedido (bruto)', CINZA], ['liq6', 'Líquido para quem vende, Waxpeer a 6%', DEST], ['liq2', 'Líquido para quem vende, Waxpeer a 2% (com aplicativo)', LAR]];
    legenda(G('l8'), S.map(function (q) { return { cor: q[2], rot: q[1] }; }));
    registra(function () {
      var d = [D.liquido.geral].concat(D.liquido.por_faixa);
      pontos(G('g8'), { alt: 'Skinport em relação à Waxpeer, bruto e líquido da taxa de venda', dom: [-.13, .1], ticks: [-.1, -.05, 0, .05, .1], zero: 0, fmtEixo: function (t) { return pct(t, 0, true); }, fmt: function (v) { return pct(v, 1, true); }, rotValor: 'Skinport ÷ Waxpeer − 1', series: S,
        rotX: 'Skinport ÷ Waxpeer − 1 (à direita do zero, Skinport maior)', linhas: d.map(function (r) { return { rot: r.grupo, sub: 'n = ' + fmtN(r.n), itens: S.map(function (q) { return { serie: q[1], v: r[q[0]], lo: r[q[0] + '_lo'], hi: r[q[0] + '_hi'], cor: q[2], extra: [{ rot: 'Skinport maior em', val: pct(r[q[0] + '_skinport_maior'], 0) + ' dos itens' }] }; }) }; }) });
    });
  })();

  /* ===== Figura 9: bootstrap do ranking ===== */
  (function () {
    var b = D.boot, ord = ['lis_skins', 'csfloat', 'waxpeer', 'skinport', 'market_csgo'];
    var sel = alterna('c9', [['Todas as faixas', 'Todas as faixas']].concat(D.faixas.map(function (f) { return [f, f]; })), des);
    function des() {
      var p = sel() === 'Todas as faixas' ? b.prob_posicao : b.por_faixa[sel()].prob_posicao;
      calor(G('g9'), { alt: 'Probabilidade de cada posição no ranking de preço, por loja', minW: 420, canto: '', colunas: ['1ª (mais barata)', '2ª', '3ª', '4ª', '5ª (mais cara)'],
        cor: function (v) { return { bg: mistura(BR, AZ, v), fg: v > .55 ? '#fff' : TINTA }; },
        linhas: ord.map(function (l) { return { rot: NOME[l], cel: p[l].map(function (v) { return { v: v, txt: v < .0005 ? '' : v > .9995 ? '100%' : pct(v, v < .01 || v > .99 ? 1 : 0) }; }) }; }) });
    }
    registra(des);
  })();
})();
