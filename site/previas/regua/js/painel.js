/* Régua de Preços · painel: navegação das lentes, legenda, resumo, faixa medida, ficha, busca, filtros, tour e URL. */
'use strict';
(function () {
  const A = R.A, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AZ5 = ['#84B9F3', '#519CED', '#257DE0', '#1757AC', '#0E3D7E'], AZ7 = ['#0E3D7E', '#1757AC', '#2370CD', '#338CED', '#519CED', '#6AABF1', '#84B9F3'];
  const ERA_ROT = ['2013–14', '2015–16', '2017–18', '2019–20', '2021–22', '2023–24', '2025–26'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let series = null, seriesPedido = null;

  /* ---------- navegação ---------- */
  function montaNav() {
    const t = $('#temas');
    R.TEMAS.forEach(tm => {
      const b = el('button', 'tema', esc(tm.n)); b.setAttribute('role', 'tab'); b.dataset.tema = tm.id;
      b.onclick = () => { const atual = A.lente.tema === tm.id; if (!atual) vaiLente(R.LENTES.find(l => l.tema === tm.id).id); };
      t.appendChild(b);
    });
  }
  function pintaNav() {
    const L = A.lente;
    document.querySelectorAll('.tema').forEach(b => { const on = b.dataset.tema === L.tema; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const p = $('#perguntas'); p.innerHTML = '';
    R.LENTES.filter(l => l.tema === L.tema).forEach(l => {
      const b = el('button', 'lente' + (l === L ? ' on' : ''), esc(l.q)); b.setAttribute('aria-pressed', l === L); b.onclick = () => vaiLente(l.id);
      p.appendChild(b); if (l === L && p.scrollWidth > p.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }
  function vaiLente(id) { R.setLente(id); gravaURL(); }

  /* ---------- legenda e resumo ---------- */
  function coresMini(m) {
    const r = m.itens.map(x => x.r);
    switch (m.cores) {
      case 'raridade': return r.map(n => R.COR_RAR[R.RARIDADES.indexOf(n)]);
      case 'faixa': return AZ5;
      case 'desgaste': return AZ5.slice().reverse();
      case 'versao': return ['#7C8795', '#F47230', '#E0A800'];
      case 'ano': return r.map(n => AZ7[ERA_ROT.indexOf(n)]);
      case 'loja': return R.COR_LOJA;
    }
    return r.map((_, k) => m.destaque && m.destaque.includes(k) ? '#D79A1E' : '#4A5361');
  }
  function pintaLente(L) {
    const z = R.LZ[L.id], e = R.esquema;
    $('#pergunta').textContent = L.q; $('#resposta').innerHTML = z.frase;
    document.title = L.q + ' · Régua de Preços';
    pintaNav();
    // legenda
    $('#leg-titulo').textContent = e.t;
    const ul = $('#legenda'); ul.innerHTML = '';
    e.rot.forEach((r, k) => {
      if (!e.n[k] && !temFiltro()) return;
      const li = el('li');
      const filtravel = L.cor === 'raridade';
      const b = el(filtravel ? 'button' : 'span', 'leg-item' + (filtravel && A.filtro.rar !== '' && +A.filtro.rar === k ? ' on' : ''), '<i style="background:' + e.cores[k] + '"></i><span>' + esc(r) + '</span><em>' + R.fNum(e.n[k]) + '</em>');
      if (filtravel) { b.title = 'Mostrar só ' + r; b.setAttribute('aria-pressed', A.filtro.rar !== '' && +A.filtro.rar === k); b.onclick = () => { const v = A.filtro.rar !== '' && +A.filtro.rar === k ? '' : String(k); $('#f-rar').value = v; R.setFiltro({ rar: v }); pintaFiltros(); gravaURL(); }; }
      li.appendChild(b); ul.appendChild(li);
    });
    let nota = e.nota || '';
    const visiveis = e.n.reduce((a, b) => a + b, 0);
    if (visiveis < R.N && !temFiltro()) nota = (nota ? nota + ' ' : '') + R.fNum(visiveis) + ' dos ' + R.fNum(R.N) + ' itens têm esse dado.';
    if (temFiltro()) nota = (nota ? nota + ' ' : '') + 'Com filtro: os itens fora dele ficam em cinza.';
    if (R.linhas) nota = (nota ? nota + ' ' : '') + 'O traço preto em cada linha marca a mediana.';
    if (L.cor === 'raridade') nota = (nota ? nota + ' ' : '') + 'Clique numa raridade para isolar.';
    $('#leg-nota').textContent = nota;
    // gráfico-resumo
    const m = z.mini, box = $('#mini'); box.innerHTML = '';
    if (m.nota) box.appendChild(el('p', 'mini-t', esc(m.nota)));
    if (m.tipo === 'barras') {
      const mx = Math.max(...m.itens.map(x => x.v)), cores = coresMini(m), tb = el('div', 'barras'); tb.setAttribute('role', 'table');
      m.itens.forEach((x, k) => {
        const l = el('div', 'barra'); l.setAttribute('role', 'row');
        l.innerHTML = '<span class="barra-r" role="cell">' + esc(x.r) + '</span><span class="barra-f" role="presentation"><i style="width:' + Math.max(1.5, x.v / mx * 100).toFixed(1) + '%;background:' + cores[k] + '"></i></span><span class="barra-v" role="cell">' + esc(x.t) + '</span>';
        tb.appendChild(l);
      });
      box.appendChild(tb);
    } else if (m.tipo === 'lista') {
      const tb = el('dl', 'lista'); m.itens.forEach(x => { tb.appendChild(el('dt', '', esc(x.r))); tb.appendChild(el('dd', '', esc(x.t))); }); box.appendChild(tb);
    } else {
      const ol = el('ol', 'ranking');
      m.itens.forEach((x, k) => {
        const li = el('li'), b = el('button', 'rank', '<span class="rank-n">' + (k + 1) + '</span><span class="mini-img"></span><span class="rank-nome">' + esc(R.nomeItem(x.i, true)) + '</span><b>' + esc(x.t) + '</b>');
        if (L.id === 'semana') b.querySelector('.rank-n').textContent = k < 3 ? '▲' : '▼';
        R.poeImagem(b.querySelector('.mini-img'), x.i); b.onclick = () => { R.seleciona(x.i); gravaURL(); };
        li.appendChild(b); ol.appendChild(li);
      });
      box.appendChild(ol);
    }
    $('#puxador-txt').textContent = A.sel >= 0 ? R.nomeItem(A.sel, true) : 'Legenda e resumo · ' + L.c;
  }
  function temFiltro() { return A.filtro.arma !== '' || A.filtro.rar !== '' || A.filtro.ver !== ''; }

  /* ---------- faixa medida ---------- */
  let vistaPend = false;
  function pintaVista() { if (vistaPend) return; vistaPend = true; requestAnimationFrame(() => { vistaPend = false; fazVista(); }); }
  function fazVista() {
    const s = R.estatisticas(), box = $('#selecao');
    $('#sel-titulo').textContent = s.pincel ? 'Faixa medida' : s.tudo ? 'A régua inteira' : 'Faixa à vista';
    const fx = v => v < 1 ? R.fUSD(v) : 'US$ ' + R.fNum(v);
    let h = '<p class="sel-faixa">' + fx(s.de) + ' <span>a</span> ' + fx(s.ate) + '</p>';
    if (!s.n) h += '<p class="nota">Nenhum item nesta faixa.</p>';
    else {
      h += '<dl class="sel-nums"><div><dt>itens</dt><dd>' + R.fNum(s.n) + '</dd><small>' + R.fPct(s.n / R.N, s.n / R.N < 0.02 ? 1 : 0) + ' do mercado</small></div>' +
        '<div><dt>preço mediano</dt><dd>' + R.fUSD(s.med) + '</dd><small>metade abaixo, metade acima</small></div>' +
        '<div><dt>vendas em 90 dias</dt><dd>' + R.fNum(s.vendas) + '</dd><small>unidades na Skinport</small></div>' +
        '<div><dt>parte do dinheiro</dt><dd>' + R.fPct(s.parteDinheiro, s.parteDinheiro < 0.02 ? 1 : 0) + '</dd><small>' + R.fMil(s.dinheiro) + '</small></div></dl>';
      h += '<div class="mix" role="img" aria-label="Itens por raridade nesta faixa">' + s.rar.map((n, k) => n ? '<i style="flex:' + n + ';background:' + R.COR_RAR[k] + '" title="' + R.RARIDADES[k] + ': ' + R.fNum(n) + '"></i>' : '').join('') + '</div>';
      const maior = s.rar.indexOf(Math.max(...s.rar));
      h += '<p class="nota">Mais comum aqui: ' + R.RARIDADES[maior] + ' (' + R.fPct(s.rar[maior] / s.n) + ').</p>';
    }
    if (s.pincel) h += '<div class="sel-bts"><button class="bt bt-mini" id="sel-amplia">Ampliar esta faixa</button><button class="bt bt-linha" id="sel-limpa">Soltar</button></div>';
    else h += '<p class="nota">' + (A.movel ? 'Pinça para ampliar, arraste para andar.' : 'Role para ampliar, arraste para andar.') + ' Arraste sobre a régua amarela para medir uma faixa de preço.</p>';
    box.innerHTML = h;
    if (s.pincel) {
      $('#sel-amplia').onclick = () => { const p = A.pincel; A.pincel = null; R.vista(p[0] - (p[1] - p[0]) * 0.04, p[1] + (p[1] - p[0]) * 0.04, true); gravaURL(); };
      $('#sel-limpa').onclick = () => { A.pincel = null; R.pede(); fazVista(); gravaURL(); };
    }
  }

  /* ---------- ficha ---------- */
  function pintaFicha(i) {
    const f = $('#ficha'), pl = $('#painel-lente');
    if (i < 0) { f.hidden = true; pl.hidden = false; $('#puxador-txt').textContent = 'Legenda e resumo · ' + A.lente.c; return; }
    pl.hidden = true; f.hidden = false; f.scrollTop = 0;
    const k = R.D.skins[R.S[i]], arma = R.D.armas[k[0]], P = R.P;
    const irm = R.POR_SKIN[R.S[i]];
    let maisCaros = 0, total = 0, abaixo = 0, posDin = 1;
    for (let j = 0; j < R.N; j++) { if (R.ARM[j] === R.ARM[i]) { total++; if (P[j] > P[i]) maisCaros++; } if (P[j] < P[i]) abaixo++; if (R.MONEY[j] > R.MONEY[i]) posDin++; }
    const d7 = R.D7[i], v5 = R.V5[i], ve = R.VE[i];
    let h = '<button class="ficha-volta bt bt-linha" id="ficha-volta">← Voltar ao resumo</button>' +
      '<div class="ficha-topo"><span class="mini-img ficha-img"></span></div>' +
      '<p class="ficha-rar"><i style="background:' + R.COR_RAR[R.RAR[i]] + '"></i>' + esc(R.rotuloRaridade(i)) + ' · ' + esc(R.D.cats[k[3]]) + (k[4] ? ' · lançada em ' + k[4] : '') + '</p>' +
      '<h2>' + esc(R.nomeSkin(R.S[i])) + '</h2>' +
      '<p class="ficha-sub">' + esc(R.W[i] ? R.DESGASTES[R.W[i]] : 'Sem pintura') + ' · ' + R.VERSOES[R.V[i]] + '</p>' +
      '<div class="ficha-preco"><strong>' + R.fUSD(P[i]) + '</strong><span>preço típico de venda<br>Skinport · 22/12/2026</span></div>' +
      '<ul class="ficha-fatos">' +
      '<li><b>' + R.fNum(R.Q[i]) + '</b><span>vendas em 90 dias</span></li>' +
      '<li><b>' + R.fMil(R.MONEY[i]) + '</b><span>movimentados</span></li>' +
      '<li><b>' + (d7 === d7 ? R.fSinal(d7, 1) : '–') + '</b><span>' + (d7 === d7 ? 'semana contra 90 dias' : 'poucas vendas na semana') + '</span></li></ul>' +
      '<ul class="ficha-rank">' +
      '<li><b>' + (maisCaros + 1) + 'ª</b> mais cara entre ' + R.fNum(total) + ' itens de ' + esc(arma) + '</li>' +
      '<li>Mais cara que <b>' + R.fPct(abaixo / R.N) + '</b> do mercado</li>' +
      '<li><b>' + R.fNum(posDin) + 'ª</b> em dinheiro movimentado, de ' + R.fNum(R.N) + '</li></ul>';
    // irmãos: desgaste × versão
    const vers = [0, 1, 2].filter(v => irm.some(j => R.V[j] === v)), desg = [1, 2, 3, 4, 5].filter(w => irm.some(j => R.W[j] === w));
    if (irm.length > 1) {
      h += '<h3>A escada de preços desta skin</h3><div class="grade-rolo"><table class="grade"><thead><tr><th></th>' + (desg.length ? desg.map(w => '<th title="' + R.DESGASTES[w] + '">' + R.DESG_AB[w] + '</th>').join('') : '<th>–</th>') + '</tr></thead><tbody>';
      for (const v of vers) {
        h += '<tr><th>' + R.VERSOES[v] + '</th>';
        for (const w of (desg.length ? desg : [0])) { const j = irm.find(q => R.V[q] === v && R.W[q] === w); h += j == null ? '<td class="vazio">·</td>' : '<td><button data-i="' + j + '"' + (j === i ? ' class="on" aria-current="true"' : '') + '>' + (P[j] < 100 ? P[j].toFixed(2).replace('.', ',') : R.fNum(P[j])) + '</button></td>'; }
        h += '</tr>';
      }
      h += '</tbody></table></div><p class="nota">Em US$. FN = Nova de Fábrica, MW = Pouco Usada, FT = Testada em Campo, WW = Bem Desgastada, BS = Veterana de Guerra. Vazio: menos de 3 vendas em 90 dias.</p>';
    }
    // lojas
    const lj = R.LJ.map(a => a[i]), tem = lj.filter(x => x === x);
    if (tem.length) {
      const mn = Math.min(...tem), mx = Math.max(...tem);
      h += '<h3>Nas cinco lojas</h3><div class="barras">';
      lj.forEach((x, j) => { h += '<div class="barra"><span class="barra-r"><i class="pt" style="background:' + R.COR_LOJA[j] + '"></i>' + R.LOJAS[j] + '</span><span class="barra-f">' + (x === x ? '<i style="width:' + (x / mx * 100).toFixed(1) + '%;background:' + R.COR_LOJA[j] + '"></i>' : '') + '</span><span class="barra-v">' + (x === x ? R.fUSD(x) + (x === mn && tem.length > 1 ? ' <em>menor</em>' : '') : 'sem anúncio') + '</span></div>'; });
      h += '</div><p class="nota">Menor anúncio de cada loja em 22/12/2026, sem taxas.' + (tem.length > 1 ? ' Do menor ao maior: ' + R.fPct(mx / mn - 1) + ' de diferença.' : '') + '</p>';
    }
    h += '<h3>Histórico na Steam</h3><div id="ficha-serie" class="serie">' + (R.HIST[i] ? '<p class="nota">carregando a série…</p>' : '<p class="nota">Este item não tem série: o histórico não cobre facas, luvas nem skins de coleções sem caixa de armas.</p>') + '</div>';
    if (v5 === v5 || ve === ve) h += '<ul class="ficha-rank">' + (v5 === v5 ? '<li>De mai/2021 a mai/2026: <b>' + R.fSinal(v5) + '</b></li>' : '') + (ve === ve ? '<li>Em mai/2026 valia <b>' + R.fVezes(ve) + '</b> o preço de estreia</li>' : '') + '</ul>';
    f.innerHTML = h;
    R.poeImagem(f.querySelector('.ficha-img'), i);
    $('#ficha-volta').onclick = () => { R.seleciona(-1); gravaURL(); };
    f.querySelectorAll('.grade button').forEach(b => b.onclick = () => { R.seleciona(+b.dataset.i); gravaURL(); });
    $('#puxador-txt').textContent = R.nomeItem(i, true) + ' · ' + R.fUSD(P[i]);
    if (A.movel) abreGaveta(true);
    if (R.HIST[i]) pegaSeries().then(() => { if (A.sel === i) pintaSerie(i); });
  }
  function pegaSeries() { if (!seriesPedido) seriesPedido = fetch('dados/series.json').then(r => r.json()).then(j => { series = j; }); return seriesPedido; }
  function pintaSerie(i) {
    const box = $('#ficha-serie'), s = series[i]; if (!box) return;
    if (!s) { box.innerHTML = '<p class="nota">Sem série para este item.</p>'; return; }
    const m0 = s[0], v = s.slice(1), W_ = 300, H_ = 120, pe = 18, pd = 6, pt = 14, pb = 18;
    const mx = Math.max(...v), M0 = 0, M1 = 153;  // ago/2013 a mai/2026
    const X = m => pe + (m - M0) / (M1 - M0) * (W_ - pe - pd), Y = c => pt + (1 - c / mx) * (H_ - pt - pb);
    let d = '', aberto = false;
    v.forEach((c, k) => { if (!c) { aberto = false; return; } d += (aberto ? 'L' : 'M') + X(m0 + k).toFixed(1) + ' ' + Y(c).toFixed(1); aberto = true; });
    const anos = []; for (let a = 2014; a <= 2026; a += 3) anos.push(a);
    const ult = v.length - 1, kmx = v.indexOf(mx);
    const mesTxt = m => MESES[(m + 7) % 12] + '/' + (2013 + Math.floor((m + 7) / 12));
    box.innerHTML = '<svg viewBox="0 0 ' + W_ + ' ' + H_ + '" role="img" aria-label="Preço mensal na Steam, de ' + mesTxt(m0) + ' a ' + mesTxt(m0 + ult) + '">' +
      '<line x1="' + pe + '" x2="' + (W_ - pd) + '" y1="' + (H_ - pb) + '" y2="' + (H_ - pb) + '" stroke="#C9C5BA"/>' +
      anos.map(a => { const x = X((a - 2013) * 12 - 7); return '<line x1="' + x + '" x2="' + x + '" y1="' + pt + '" y2="' + (H_ - pb) + '" stroke="#EEEBE4"/><text x="' + x + '" y="' + (H_ - 5) + '" text-anchor="middle">' + a + '</text>'; }).join('') +
      '<path d="' + d + '" fill="none" stroke="#15181D" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<circle cx="' + X(m0 + ult) + '" cy="' + Y(v[ult]) + '" r="3.2" fill="#15181D" stroke="#fff" stroke-width="1.5"/>' +
      '<text class="sv-max" x="' + Math.min(W_ - 60, Math.max(pe + 4, X(m0 + kmx))) + '" y="' + (pt - 3) + '">máx. ' + R.fUSD(mx / 100) + '</text>' +
      '<g id="sv-cur" hidden><line y1="' + pt + '" y2="' + (H_ - pb) + '" stroke="#5F6570" stroke-dasharray="2 2"/><circle r="3.5" fill="#FFDD3C" stroke="#15181D" stroke-width="1.5"/></g>' +
      '<rect id="sv-area" x="0" y="0" width="' + W_ + '" height="' + H_ + '" fill="transparent"/></svg>' +
      '<p class="serie-leg" id="sv-leg"></p><p class="nota">Mediana do mês na Steam, até mai/2026. É outra fonte e outra data: não compare com o preço de hoje da Skinport.</p>';
    const leg = $('#sv-leg'), padrao = mesTxt(m0) + ': ' + R.fUSD((v.find(c => c) || 0) / 100) + '  →  ' + mesTxt(m0 + ult) + ': ' + R.fUSD(v[ult] / 100);
    leg.textContent = padrao;
    const area = $('#sv-area'), cur = $('#sv-cur');
    const move = e => { const r = area.getBoundingClientRect(), xr = (e.clientX - r.left) / r.width * W_; let k = Math.round((xr - pe) / (W_ - pe - pd) * (M1 - M0)) - m0; k = Math.max(0, Math.min(ult, k)); while (k > 0 && !v[k]) k--; if (!v[k]) return; cur.removeAttribute('hidden'); const x = X(m0 + k), y = Y(v[k]); cur.children[0].setAttribute('x1', x); cur.children[0].setAttribute('x2', x); cur.children[1].setAttribute('cx', x); cur.children[1].setAttribute('cy', y); leg.textContent = mesTxt(m0 + k) + ': ' + R.fUSD(v[k] / 100); };
    area.addEventListener('pointermove', move); area.addEventListener('pointerdown', move);
    area.addEventListener('pointerleave', () => { cur.setAttribute('hidden', ''); leg.textContent = padrao; });
  }

  /* ---------- busca ---------- */
  let indice = null, achados = [], cursor = -1;
  const limpa = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[|★™()\-]/g, ' ').replace(/\s+/g, ' ').trim();
  function fazIndice() {
    indice = R.POR_SKIN.map((it, s) => { let d = 0, rep = it[0], melhor = -1; for (const i of it) { d += R.MONEY[i]; const nota = (R.V[i] === 0 ? 1e12 : 0) + R.Q[i]; if (nota > melhor) { melhor = nota; rep = i; } } return { s, t: limpa(R.nomeSkin(s)), d, rep, n: it.length }; });
  }
  function busca(q) {
    if (!indice) fazIndice();
    const lista = $('#busca-lista'), p = limpa(q).split(' ').filter(Boolean);
    if (!p.length) { lista.hidden = true; $('#busca').setAttribute('aria-expanded', 'false'); return; }
    achados = indice.filter(x => p.every(t => x.t.includes(t))).sort((a, b) => b.d - a.d).slice(0, 8); cursor = achados.length ? 0 : -1;
    lista.innerHTML = achados.length ? '' : '<li class="vazio">Nenhuma skin com esse nome entre os itens com preço.</li>';
    achados.forEach((x, k) => {
      const li = el('li', k === cursor ? 'on' : '', '<i style="background:' + R.COR_RAR[R.RAR[x.rep]] + '"></i><span>' + esc(R.nomeSkin(x.s)) + '</span><em>' + x.n + (x.n > 1 ? ' versões' : ' versão') + ' · ' + R.fUSD(R.P[x.rep]) + '</em>');
      li.setAttribute('role', 'option'); li.id = 'bo-' + k; li.onpointerdown = e => { e.preventDefault(); escolhe(k); }; lista.appendChild(li);
    });
    lista.hidden = false; $('#busca').setAttribute('aria-expanded', 'true');
  }
  function escolhe(k) { const x = achados[k]; if (!x) return; $('#busca-lista').hidden = true; $('#busca').value = R.nomeSkin(x.s); $('#busca').blur(); R.seleciona(x.rep); gravaURL(); }
  function ligaBusca() {
    const inp = $('#busca');
    inp.addEventListener('input', () => busca(inp.value));
    inp.addEventListener('focus', () => { if (inp.value) busca(inp.value); });
    inp.addEventListener('blur', () => setTimeout(() => { $('#busca-lista').hidden = true; }, 120));
    inp.addEventListener('keydown', e => {
      const n = achados.length; if (e.key === 'Escape') { $('#busca-lista').hidden = true; return; }
      if (!n) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cursor = (cursor + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; [...$('#busca-lista').children].forEach((li, k) => li.classList.toggle('on', k === cursor)); inp.setAttribute('aria-activedescendant', 'bo-' + cursor); }
      else if (e.key === 'Enter') { e.preventDefault(); escolhe(cursor); }
    });
  }

  /* ---------- filtros ---------- */
  function montaFiltros() {
    const sa = $('#f-arma'); sa.innerHTML = '<option value="">Todas as armas</option>';
    const g0 = el('optgroup'); g0.label = 'Por tipo'; R.D.cats.slice(0, 7).forEach((c, k) => { const o = el('option', '', esc(c) + ' (todas)'); o.value = 'c' + k; g0.appendChild(o); }); sa.appendChild(g0);
    const conta = new Map(); for (let i = 0; i < R.N; i++) conta.set(R.ARM[i], (conta.get(R.ARM[i]) || 0) + 1);
    R.D.cats.forEach((c, k) => {
      const g = el('optgroup'); g.label = c; const armas = [...conta.keys()].filter(a => R.D.skins.find(s => s[0] === a)[3] === k).sort((a, b) => R.D.armas[a].localeCompare(R.D.armas[b]));
      armas.forEach(a => { const o = el('option', '', esc(R.D.armas[a]) + ' · ' + conta.get(a)); o.value = a; g.appendChild(o); }); if (armas.length) sa.appendChild(g);
    });
    const sr = $('#f-rar'); sr.innerHTML = '<option value="">Todas</option>' + R.RARIDADES.map((r, k) => '<option value="' + k + '">' + r + '</option>').join('');
    sa.value = A.filtro.arma; sr.value = A.filtro.rar; $('#f-ver').value = A.filtro.ver;
    const muda = () => { R.setFiltro({ arma: sa.value, rar: sr.value, ver: $('#f-ver').value }); pintaFiltros(); gravaURL(); };
    sa.onchange = sr.onchange = $('#f-ver').onchange = muda;
    $('#f-aplica').onclick = e => {
      e.preventDefault(); const [l0, l1] = R.limites(); let a = parseFloat($('#f-min').value), b = parseFloat($('#f-max').value);
      a = a > 0 ? Math.log10(a) : l0; b = b > 0 ? Math.log10(b) : l1; if (b <= a) return;
      A.pincel = [Math.max(l0, a), Math.min(l1, b)]; const m = (b - a) * 0.25; R.vista(Math.min(A.d0, A.pincel[0] - m), Math.max(A.d1, A.pincel[1] + m), true); pintaFiltros(); gravaURL();
    };
    $('#f-limpa').onclick = () => { sa.value = sr.value = $('#f-ver').value = ''; $('#f-min').value = $('#f-max').value = ''; A.pincel = null; R.setFiltro({ arma: '', rar: '', ver: '' }); pintaFiltros(); gravaURL(); };
    const bt = $('#bt-filtros'), pop = $('#filtros');
    bt.onclick = () => { pop.hidden = !pop.hidden; bt.setAttribute('aria-expanded', !pop.hidden); if (!pop.hidden) sa.focus(); };
    document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !bt.contains(e.target)) { pop.hidden = true; bt.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; bt.setAttribute('aria-expanded', 'false'); bt.focus(); } });
  }
  function pintaFiltros() { const n = (A.filtro.arma !== '') + (A.filtro.rar !== '') + (A.filtro.ver !== '') + (A.pincel ? 1 : 0), b = $('#filtros-n'); b.hidden = !n; b.textContent = n; }

  /* ---------- gaveta (celular) ---------- */
  function abreGaveta(on) { const p = $('#painel'); p.classList.toggle('aberto', on); $('#puxador').setAttribute('aria-expanded', on); }

  /* ---------- tour ---------- */
  const PASSOS = [
    { l: 'tudo', t: 'Esta é a régua do mercado', p: () => 'Cada ponto é um item à venda: uma skin, num estado de desgaste. Quanto mais à direita, mais caro, de US$ 0,02 a US$ 10 mil. ' + R.LZ.tudo.frase },
    { l: 'tipos', t: 'Facas e luvas moram na ponta cara', p: () => R.LZ.tipos.frase + ' Cada linha é uma régua própria; o triângulo marca a mediana.' },
    { l: 'desgaste', t: 'A mesma skin, cinco preços', p: () => R.LZ.desgaste.frase + ' As linhas pretas ligam os desgastes de skins conhecidas, como a AK-47 | Redline.', sel: 2 },
    { l: 'dinheiro', t: 'O dinheiro fica na ponta', p: () => R.LZ.dinheiro.frase },
    { l: 'cinco', t: 'Quem valorizou em cinco anos', p: () => R.LZ.cinco.frase + ' Vale até maio de 2026, só para itens com histórico na Steam.' },
    { l: 'economia', t: 'Pesquisar preço compensa', p: () => R.LZ.economia.frase + ' Passe o mouse num ponto para ver a mesma skin nas cinco lojas.' },
    { l: 'tudo', t: 'Agora é com você', p: () => 'Role para ampliar a régua e descobrir mais skins. Arraste na faixa amarela para medir uma faixa de preço. Clique num ponto para abrir a ficha, ou busque uma skin pelo nome.' },
  ];
  let passo = -1;
  function tour(k) {
    const t = $('#tour');
    if (k < 0 || k >= PASSOS.length) { t.hidden = true; passo = -1; try { localStorage.setItem('regua-tour', '1'); } catch (e) { } document.body.classList.remove('em-tour'); return; }
    passo = k; const p = PASSOS[k]; document.body.classList.add('em-tour'); abreGaveta(false);
    if (A.sel >= 0) R.seleciona(-1);
    if (A.lente.id !== p.l || k === PASSOS.length - 1) R.setLente(p.l);
    $('#tour-n').textContent = (k + 1) + ' de ' + PASSOS.length; $('#tour-t').textContent = p.t; $('#tour-p').innerHTML = p.p();
    $('#tour-volta').disabled = k === 0; $('#tour-vai').textContent = k === PASSOS.length - 1 ? 'Explorar' : 'Próximo';
    t.hidden = false; $('#tour-vai').focus({ preventScroll: true }); gravaURL();
  }

  /* ---------- URL ---------- */
  let urlT = 0;
  function gravaURL() {
    clearTimeout(urlT); urlT = setTimeout(() => {
      const p = new URLSearchParams(), [l0, l1] = R.limites();
      p.set('l', A.lente.id);
      if (A.sel >= 0) p.set('i', R.nomeMercado(A.sel));
      if (A.d0 > l0 + 1e-4 || A.d1 < l1 - 1e-4) p.set('z', Math.pow(10, A.d0).toPrecision(4) + '_' + Math.pow(10, A.d1).toPrecision(4));
      if (A.pincel) p.set('m', Math.pow(10, A.pincel[0]).toPrecision(4) + '_' + Math.pow(10, A.pincel[1]).toPrecision(4));
      if (A.filtro.arma !== '') p.set('a', A.filtro.arma); if (A.filtro.rar !== '') p.set('r', A.filtro.rar); if (A.filtro.ver !== '') p.set('v', A.filtro.ver);
      history.replaceState(null, '', '#' + p.toString());
    }, 250);
  }
  function leURL() {
    const p = new URLSearchParams(location.hash.slice(1)); if (![...p.keys()].length) return false;
    const L = R.LENTES.find(l => l.id === p.get('l')); if (L) A.lente = L;
    if (p.get('a')) A.filtro.arma = p.get('a'); if (p.get('r')) A.filtro.rar = p.get('r'); if (p.get('v')) A.filtro.ver = p.get('v');
    const par = k => { const v = (p.get(k) || '').split('_').map(Number); return v.length === 2 && v[0] > 0 && v[1] > v[0] ? [Math.log10(v[0]), Math.log10(v[1])] : null; };
    const z = par('z'), m = par('m');
    if (z) { A.d0 = z[0]; A.d1 = z[1]; } else if (A.lente.zoom) { A.d0 = Math.log10(A.lente.zoom[0]); if (A.lente.zoom[1]) A.d1 = Math.log10(A.lente.zoom[1]); }
    if (m) A.pincel = m;
    if (p.get('i')) { const i = R.buscaIndice(p.get('i')); if (i >= 0) A.sel = i; }
    return true;
  }

  /* ---------- liga tudo ---------- */
  let veioDeLink = false;
  R.ao.antes = () => { veioDeLink = leURL(); };
  R.ao.lente = pintaLente;
  R.ao.vista = pintaVista;
  R.ao.sel = i => { pintaFicha(i); };
  R.ao.url = gravaURL;
  R.ao.pronto = () => {
    montaNav(); montaFiltros(); ligaBusca(); pintaLente(A.lente); fazVista(); pintaFiltros();
    $('#d-n').textContent = R.fNum(R.N); $('#d-s').textContent = R.fNum(R.D.skins.length);
    if (A.sel >= 0) pintaFicha(A.sel);
    $('#bt-dados').onclick = () => $('#dados').showModal();
    $('#dados').addEventListener('click', e => { if (e.target === $('#dados')) $('#dados').close(); });
    $('#bt-tour').onclick = () => tour(0);
    $('#tour-pula').onclick = () => tour(-1); $('#tour-vai').onclick = () => tour(passo + 1 >= PASSOS.length ? -1 : passo + 1); $('#tour-volta').onclick = () => tour(passo - 1);
    document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (passo >= 0) tour(-1); else if (A.sel >= 0 && $('#filtros').hidden && !$('#dados').open && document.activeElement !== $('#busca')) { R.seleciona(-1); gravaURL(); } });
    $('#puxador').onclick = () => abreGaveta(!$('#painel').classList.contains('aberto'));
    let visto = false; try { visto = !!localStorage.getItem('regua-tour'); } catch (e) { }
    if (!visto && !veioDeLink && !/[?&]tour=0/.test(location.search)) setTimeout(() => tour(0), 900);
  };
})();
