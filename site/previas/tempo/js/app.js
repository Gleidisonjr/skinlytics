/* Estado, linha do tempo, painel, ficha, busca, filtros, tour e endereço */
(function () {
  const K = window.K, S = K.S, P = K.palco;
  const $ = s => document.querySelector(s), el = (t, a, h) => { const e = document.createElement(t); if (a) for (const k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  Object.assign(S, { t: 0, tocando: false, vel: 1, ate: null, velEp: 0, lente: null, brl: false, pins: [], fix: [], fixH: [], sel: -1, filtro: { arma: -1, rar: new Set(), versao: -1, preco: null }, ep: null });
  const VELS = [0.5, 1, 2, 4], MESES_SEG = 5;
  K.temFiltro = () => { const f = S.filtro; return f.arma >= 0 || f.rar.size > 0 || f.versao >= 0 || !!f.preco; };
  const celular = () => matchMedia('(max-width:760px)').matches;
  let ultT = 0, ultUI = 0, ultURL = 0, tourN = -1;

  /* ================= tempo ================= */
  K.avanca = function (agora) {
    const dt = Math.min(80, agora - (ultT || agora)); ultT = agora;
    if (S.tocando) {
      const fim = S.ate != null ? S.ate : K.ULT; S.t += (S.velEp || S.vel * MESES_SEG) * dt / 1000;
      if (S.t >= fim) { S.t = fim; S.tocando = false; const eraEp = S.ate != null; S.ate = null; S.velEp = 0; icone(); if (!eraEp && S.t >= K.ULT - .001 && !S.lente.hoje && tourN < 0) $('#fimHist').hidden = false; }
      tempoUI(agora);
    }
  };
  function vaiPara(t, manter) { S.t = Math.max(0, Math.min(K.ULT, t)); if (!manter) { S.tocando = false; S.ate = null; S.velEp = 0; icone(); } $('#fimHist').hidden = true; if (S.lente && S.lente.hoje) lente(S.antes || 'mercado', true); tempoUI(performance.now(), true); P.suja(); }
  function toca(v) { S.tocando = v == null ? !S.tocando : v; if (S.tocando) { if (S.lente.hoje) lente(S.antes || 'mercado', true); if (S.t >= K.ULT - .01) S.t = S.lente.de || 0; $('#fimHist').hidden = true; if (S.ate != null && S.t >= S.ate) { S.ate = null; S.velEp = 0; } } else { S.ate = null; S.velEp = 0; } ultT = 0; icone(); P.suja(); }
  function icone() { $('#icoPlay').setAttribute('d', S.tocando ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'); $('#play').setAttribute('aria-label', S.tocando ? 'Pausar' : 'Tocar a linha do tempo'); }
  function tempoUI(agora, forca) {
    const hoje = S.lente && S.lente.hoje, m = Math.min(K.ULT, Math.floor(S.t + 1e-6)), [a, b] = K.base.meses[m].split('-');
    $('#cabeca').style.left = (S.t / K.ULT * 100) + '%';
    const rel = $('#relogio'); const txt = hoje ? 'dez|2026' : K.MESES[+b - 1] + '|' + a; if (rel.dataset.v !== txt) { rel.dataset.v = txt; rel.innerHTML = '<b>' + txt.split('|')[0] + '</b><span>' + txt.split('|')[1] + '</span>'; $('#trilho').setAttribute('aria-valuenow', m); $('#trilho').setAttribute('aria-valuetext', hoje ? '22 de dezembro de 2026' : K.mesNome(m, true)); }
    if (forca || agora - ultUI > 140) { ultUI = agora; vivo(); }
    if (forca || agora - ultURL > 700) { ultURL = agora; if (!S.tocando) endereco(); }
  }
  function montaTempo() {
    const svg = $('#trilhoSvg'), d = K.A.dinheiro, mx = Math.max(...d); svg.setAttribute('viewBox', '0 0 ' + K.ULT + ' 24');
    let p = 'M0,24'; d.forEach((v, m) => { p += 'L' + m + ',' + (24 - Math.sqrt(v / mx) * 21).toFixed(2); }); p += 'L' + K.ULT + ',24Z';
    let g = ''; for (let a = 2014; a <= 2026; a++) { const m = (a - 2013) * 12 - 7; g += `<line x1="${m}" x2="${m}" y1="0" y2="24" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/>`; }
    svg.innerHTML = `<path d="${p}" fill="#C9CED6"/>` + g;
    const an = $('#anosT'); for (let a = 2014; a <= 2026; a++) { const m = (a - 2013) * 12 - 7 + 6; if (m > K.ULT) { const s = el('span', { style: `left:${((a - 2013) * 12 - 7 + 2.5) / K.ULT * 100}%` }, a); an.append(s); continue; } an.append(el('span', { style: `left:${m / K.ULT * 100}%` }, a)); }
    const bd = $('#bandeiras'); const lado = { nascem: 0, gratis: 0, anuncio: 1, cs2: 0, facas: 1 }, alt = { cs2: 21, anuncio: 21 };
    for (const z of K.marcos) { const x = (z.m + (+z.dia.slice(8) - 1) / 30) / K.ULT * 100; const liq = z.tipo === 'liquidacao';
      const bt = el('button', { style: `left:${x}%;--alt:${alt[z.id] || 2}px`, class: (liq ? 'liq' : '') + (lado[z.id] ? ' esq' : ''), 'data-id': z.id, title: z.titulo + ' · ' + dataBR(z.dia), 'aria-label': 'Episódio: ' + z.titulo + ', ' + dataBR(z.dia) }, liq ? '' : esc(z.curto));
      bt.onclick = () => episodio(z); bd.append(bt); }
    const tr = $('#trilho'); let arr = false; const pos = e => { const r = tr.getBoundingClientRect(); return (e.clientX - r.left) / r.width * K.ULT; };
    tr.addEventListener('pointerdown', e => { arr = true; tr.setPointerCapture(e.pointerId); fechaEp(); vaiPara(pos(e)); });
    tr.addEventListener('pointermove', e => { if (arr) vaiPara(pos(e)); });
    tr.addEventListener('pointerup', () => { arr = false; endereco(); }); tr.addEventListener('pointercancel', () => { arr = false; });
    tr.addEventListener('keydown', e => { const k = e.key; let d2 = 0; if (k === 'ArrowRight') d2 = e.shiftKey ? 12 : 1; else if (k === 'ArrowLeft') d2 = e.shiftKey ? -12 : -1; else if (k === 'PageUp') d2 = 12; else if (k === 'PageDown') d2 = -12; else if (k === 'Home') d2 = -999; else if (k === 'End') d2 = 999; else return; e.preventDefault(); vaiPara(Math.round(S.t) + d2); });
    $('#play').onclick = () => { fechaEp(); toca(); };
    $('#vel').onclick = () => { S.vel = VELS[(VELS.indexOf(S.vel) + 1) % VELS.length]; $('#vel').textContent = String(S.vel).replace('.', ',') + '×'; };
    $('#btHoje').onclick = () => lente(S.lente.hoje ? (S.antes || 'mercado') : 'hoje');
    $('#fimHist').onclick = () => lente('hoje');
  }
  const dataBR = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);

  /* ================= episódios ================= */
  const EXPL = { nascem: 'A atualização Arms Deal cria as skins e o mercado.', gratis: 'O jogo passa a ser gratuito.', anuncio: 'A Valve anuncia o Counter-Strike 2.', cs2: 'O CS2 chega e substitui o CS:GO.', facas: 'O contrato de troca passa a aceitar cinco Ocultas por uma faca ou luva.' };
  function fraseEp(z) {
    const sobe = v => (v >= 0 ? 'subiu ' : 'caiu ') + K.pct(Math.abs(v), false), rel = v => K.pct(Math.abs(v), false) + (v >= 0 ? ' acima' : ' abaixo');
    if (z.id === 'nascem') return `${EXPL.nascem} Em dezembro de 2013 já havia <b>${K.A.itens[4]} versões</b> à venda; hoje são ${K.num(K.N)}.`;
    if (z.id === 'facas') return `${EXPL.facas} De setembro a dezembro de 2025 a Oculta típica <b>${sobe(z.ocultas)}</b>; o conjunto das outras raridades, ${K.pct(z.outras)} (só as Secretas, ${K.pct(z.secretas)}).`;
    if (z.tipo === 'liquidacao') return `De ${dataBR(z.dia).slice(0, 5)} a ${dataBR(z.fim).slice(0, 5)}. Entre ${K.mesNome(z.de)} e ${K.mesNome(z.ate)} a skin típica <b>${sobe(z.preco)}</b>. Nos dois meses da liquidação, as unidades vendidas ficaram ${rel(z.unid2)} dos dois meses anteriores.`;
    let s = `${EXPL[z.id] || ''} Entre ${K.mesNome(z.de)} e ${K.mesNome(z.ate)} a skin típica <b>${sobe(z.preco)}</b> e ${K.pct(z.subiu, false)} das skins ficaram mais caras. No mês do evento as vendas ficaram ${rel(z.unid)} do mês anterior.`;
    if (z.id === 'anuncio') s = `${EXPL.anuncio} No mês do anúncio as vendas saltaram <b>${K.pct(z.unid, false)}</b>. Entre ${K.mesNome(z.de)} e ${K.mesNome(z.ate)} a skin típica ${sobe(z.preco)}.`;
    return s;
  }
  function episodio(z, quieto) {
    if (S.lente.hoje || S.lente.modo === 'colunas') lente('mercado', true);
    S.ep = z; const e = $('#episodio'); e.hidden = false;
    e.innerHTML = `<button aria-label="Fechar episódio">×</button><small>${dataBR(z.dia)}${z.verificacao === 'uma fonte' ? ' · data conferida em uma fonte' : ''}</small><h3>${esc(z.titulo)}</h3><p>${fraseEp(z)}</p>`;
    e.querySelector('button').onclick = fechaEp;
    document.querySelectorAll('#bandeiras button').forEach(b => b.setAttribute('aria-current', b.dataset.id === z.id));
    $('#fimHist').hidden = true;
    const de = Math.max(S.lente.de || 0, z.toca[0]);
    if (P.reduz) { S.t = Math.min(K.ULT, z.m + 1); S.tocando = false; } else { S.t = de; S.ate = z.toca[1]; S.velEp = 1.6; S.tocando = true; ultT = 0; }
    icone(); tempoUI(performance.now(), true); P.suja();
  }
  function fechaEp() { if (!S.ep) return; S.ep = null; $('#episodio').hidden = true; document.querySelectorAll('#bandeiras button').forEach(b => b.removeAttribute('aria-current')); }

  /* ================= lentes ================= */
  function montaLentes() {
    const nav = $('#lentes'); for (const t of K.TEMAS) { nav.append(el('h2', null, t.n)); for (const l of K.LENTES.filter(x => x.tema === t.id)) { const b = el('button', { 'data-l': l.id }, celular() ? l.curto : l.q); b.onclick = () => { fechaEp(); lente(l.id); }; nav.append(b); } }
  }
  async function lente(id, quieto) {
    const nova = K.LENTE[id] || K.LENTE.mercado, ant = S.lente; if (ant === nova) return;
    if (nova.hoje && !K.H) { $('#carga').textContent = 'Buscando a foto das lojas…'; $('#app').classList.add('carregando'); await K.carregaHoje(); $('#app').classList.remove('carregando'); sincPins(); }
    if (nova.hoje) { S.tocando = false; S.ate = null; icone(); if (ant && !ant.hoje) S.antes = ant.id; fechaEp(); }
    if (nova.forcaBrl && !S.brl) moeda(true, true);
    if (nova.de && S.t < nova.de) S.t = K.ULT;
    S.lente = nova; P.trocaLente(ant, nova); $('#fimHist').hidden = true;
    document.querySelectorAll('#lentes button').forEach(b => { const on = b.dataset.l === nova.id; b.setAttribute('aria-current', on); if (on) { const nav = $('#lentes'); if (celular()) nav.scrollLeft = b.offsetLeft - nav.clientWidth / 2 + b.offsetWidth / 2; else if (!quieto) { const r = b.getBoundingClientRect(), n = nav.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - n.height / 2; } } });
    $('#tempo').classList.toggle('hoje', !!nova.hoje); $('#btHoje').setAttribute('aria-pressed', !!nova.hoje);
    $('#fPre').parentElement.style.display = nova.modo === 'bolhas' ? '' : 'none';
    painelLente(); chips(); tempoUI(performance.now(), true); endereco();
  }
  function moeda(brl, quieto) { S.brl = brl; document.querySelectorAll('.moeda button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.m === 'brl') === brl)); if (!quieto) { painelLente(); if (S.sel >= 0) ficha(); } P.suja(); endereco(); }

  /* ================= painel da lente ================= */
  function painelLente() {
    const L = S.lente, tema = K.TEMAS.find(t => t.id === L.tema), k = K.LENTES.indexOf(L), box = $('#pLente');
    const ler = typeof L.ler === 'function' ? L.ler() : L.ler;
    box.innerHTML = `<div class="tema"><span>${tema.n} · lente ${k + 1} de ${K.LENTES.length}</span><span class="passa"><button aria-label="Lente anterior" data-d="-1">‹</button><button aria-label="Próxima lente" data-d="1">›</button></span></div>
      <h1>${L.q}</h1><p class="achado">${L.achado()}</p><div class="agora" id="agora"></div>
      <figure class="mini" id="mini"></figure><div class="legenda" id="legenda"></div><p class="ler">${ler}</p>
      <p class="ler" style="margin-top:10px"><button class="bt" id="lkTour">Refazer o tour</button> <button class="bt" id="lkDados">Sobre os dados</button></p>`;
    box.querySelectorAll('.passa button').forEach(b => b.onclick = () => { fechaEp(); lente(K.LENTES[(k + +b.dataset.d + K.LENTES.length) % K.LENTES.length].id); });
    $('#lkTour').onclick = () => tour(0); $('#lkDados').onclick = abreDados;
    legenda(); mini(); vivo();
  }
  function legenda() {
    const L = S.lente, box = $('#legenda'); let h = '';
    if (L.modo === 'bolhas' || L.modo === 'corrida') {
      if (L.cor === 'raridade' || L.modo === 'corrida') { const ks = L.hoje ? [0, 1, 2, 3, 4, 5, 6] : [2, 3, 4, 5]; h += '<h3>Cor: raridade (toque para filtrar)</h3><div class="chaves">' + ks.map(q => `<button data-r="${q}" aria-pressed="${!S.filtro.rar.size || S.filtro.rar.has(q)}"><i style="background:${K.RAR[q].cor}"></i>${K.RAR[q].n}</button>`).join('') + '</div>'; }
      else { const pal = P.paleta(L); h += `<h3>Cor: ${L.cor === 'loja' ? 'loja com o menor preço' : L.cor === 'doze' ? 'contra 12 meses antes' : 'no ano'}</h3><div class="chaves">` + pal.map(c => `<span><i style="background:${c.cor}"></i>${c.n}</span>`).join('') + '</div>'; }
      if (L.modo === 'bolhas') h += `<div class="tam"><i style="width:7px;height:7px"></i><i style="width:15px;height:15px"></i><i style="width:25px;height:25px"></i> Tamanho: dinheiro movimentado ${L.hoje ? 'na Skinport' : 'no mês'}</div>`;
    } else if (L.modo !== 'colunas') { const se = L.series(); if (se.length > 1) h += '<h3>Séries</h3><div class="chaves">' + se.map(s => `<span><i style="background:${s.cor}"></i>${s.n}</span>`).join('') + '</div>'; }
    else h += '<div class="chaves">' + [K.SOBE[0], K.SOBE[2]].map((c, q) => `<span><i style="background:${c.cor}"></i>${q ? 'Ano de queda' : 'Ano de alta'}</span>`).join('') + '</div>';
    box.innerHTML = h;
    box.querySelectorAll('button[data-r]').forEach(b => b.onclick = () => { const q = +b.dataset.r, r = S.filtro.rar; if (!r.size) r.add(q); else if (r.has(q)) r.delete(q); else r.add(q); if (r.size === (S.lente.hoje ? 7 : 4)) r.clear(); filtrosUI(); });
  }
  let miniEst = null;
  function mini() {
    const L = S.lente, M = L.mini, box = $('#mini'); miniEst = null; if (!M) { box.hidden = true; return; } box.hidden = false;
    if (M.tipo === 'serie') { const d = M.dados(), de = d.findIndex(v => v != null); let mx = -Infinity, mn = Infinity; d.forEach(v => { if (v != null) { if (v > mx) mx = v; if (v < mn) mn = v; } }); if (mn > 0 && M.meio == null) mn = 0; const w = 300, h = 62, X = m => (m - de) / (K.ULT - de) * w, Y = v => h - 3 - (v - mn) / (mx - mn || 1) * (h - 8);
      let p = '', ini = false; d.forEach((v, m) => { if (v == null) { ini = false; return; } p += (ini ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(v).toFixed(1); ini = true; });
      box.innerHTML = `<figcaption>${M.titulo}<span id="miniV"></span></figcaption><svg viewBox="0 0 ${w} ${h + 14}" role="img" aria-label="${M.titulo}">${M.meio != null ? `<line x1="0" x2="${w}" y1="${Y(M.meio)}" y2="${Y(M.meio)}" stroke="#14181F" stroke-dasharray="3 3" stroke-width="1"/>` : `<line x1="0" x2="${w}" y1="${h - 3}" y2="${h - 3}" stroke="#DCE0E6"/>`}<path d="${p}" fill="none" stroke="#14181F" stroke-width="1.8" stroke-linejoin="round"/><line id="miniC" y1="0" y2="${h}" stroke="#E5A800" stroke-width="2"/><circle id="miniP" r="4" fill="#FFC21A" stroke="#14181F" stroke-width="1.5"/><text x="0" y="${h + 12}" font-size="10.5" fill="#5A6472">${K.base.meses[de].slice(0, 4)}</text><text x="${w}" y="${h + 12}" font-size="10.5" fill="#5A6472" text-anchor="end">mai/2026</text></svg>`;
      miniEst = { tipo: 'serie', d, X, Y, de, fmt: M.fmt }; }
    else if (M.tipo === 'top') { box.innerHTML = `<figcaption>${M.titulo}<span id="miniV"></span></figcaption><ol class="tops" id="miniL"></ol>`; miniEst = { tipo: 'top', M, m: -1 }; }
    else { const it = M.itens(), mx = Math.max(...it.map(z => z.v));
      if (M.vertical) { box.innerHTML = `<figcaption>${M.titulo}</figcaption><div class="colunas">` + it.map(z => `<div data-ano="${z.ano || ''}" title="${z.n}: ${M.fmt(z.v)}"><em>${it.length <= 14 ? M.fmt(z.v).replace('%', '') : ''}</em><i style="height:${Math.max(3, z.v / mx * 62)}px;background:${z.cor}"></i>${z.n}</div>`).join('') + '</div>'; miniEst = { tipo: 'col' }; }
      else box.innerHTML = `<figcaption>${M.titulo}</figcaption><div class="barras">` + it.map(z => `<span class="${z.sub ? 'sub' : ''}">${z.n}</span><span class="b" style="width:${Math.max(1, z.v / mx * 100)}%;background:${z.cor}"></span><span class="v">${M.fmt(z.v)}</span>`).join('') + '</div>'; }
  }
  function vivo() {
    const L = S.lente; if (!L) return; const m = Math.min(K.ULT, Math.round(S.t)), ag = $('#agora'); if (!ag) return;
    if (L.hoje) ag.innerHTML = `<b>22/12/2026</b> ${K.num(K.F.hoje.n)} versões nas lojas, ${K.num(K.F.hoje.rara_n)} delas facas ou luvas`;
    else ag.innerHTML = `<b>${K.mesNome(m)}</b> ${K.num(K.A.itens[m])} versões à venda · preço do meio ${K.dinheiro(K.A.preco_meio[m], m)}`;
    const e = miniEst; if (!e) return;
    if (e.tipo === 'serie') { const mm = Math.max(e.de, L.hoje ? K.ULT : m), v = e.d[mm]; if (v != null) { $('#miniC').setAttribute('x1', e.X(mm)); $('#miniC').setAttribute('x2', e.X(mm)); $('#miniP').setAttribute('cx', e.X(mm)); $('#miniP').setAttribute('cy', e.Y(v)); $('#miniV').textContent = K.mesNome(mm) + ': ' + e.fmt(v); } }
    else if (e.tipo === 'top' && e.m !== m) { e.m = m; const c = []; for (let i = 0; i < K.N; i++) { const v = e.M.val(i, m); if (v > 0) c.push([v, i]); } c.sort((a, b) => b[0] - a[0]); const top = c.slice(0, 5), mx = top.length ? top[0][0] : 1;
      $('#miniV').textContent = K.mesNome(m); $('#miniL').innerHTML = top.map(([v, i]) => `<li data-i="${i}"><u style="width:${v / mx * 100}%;background:${K.RAR[K.RARI[i]].cor}"></u><span>${esc(K.nomeTodo(i))}</span><b>${e.M.fmt(v, m)}</b></li>`).join('');
      $('#miniL').querySelectorAll('li').forEach(li => li.onclick = () => fixa({ i: +li.dataset.i })); }
    else if (e.tipo === 'col') { const ano = K.base.meses[m].slice(0, 4); document.querySelectorAll('#mini .colunas div').forEach(d => d.classList.toggle('at', d.dataset.ano === ano)); }
  }

  /* ================= fixar skins e ficha ================= */
  function sincPins() { for (const p of S.pins) { if (K.H && p.j < 0 && p.i >= 0) p.j = K.H2I[p.i]; } S.fix = S.pins.map(p => p.i).filter(i => i >= 0); S.fixH = S.pins.map(p => p.j).filter(j => j >= 0); }
  function fixa(o, semFicha) { // o: {i} ou {j}
    let p = { i: o.i != null ? o.i : -1, j: o.j != null ? o.j : -1 }; if (p.i < 0 && p.j >= 0 && K.H.nome_hist[p.j] >= 0) p.i = K.H.nome_hist[p.j];
    let k = S.pins.findIndex(q => (p.i >= 0 && q.i === p.i) || (p.j >= 0 && q.j === p.j));
    if (k < 0) { if (S.pins.length >= 4) S.pins.shift(); S.pins.push(p); k = S.pins.length - 1; }
    S.sel = k; sincPins(); chips(); if (!semFicha) ficha(); P.suja(); endereco();
    if (!K.H) K.carregaHoje().then(() => { sincPins(); if (S.sel >= 0) ficha(); });
  }
  function solta(k) { S.pins.splice(k, 1); if (S.sel >= S.pins.length) S.sel = S.pins.length - 1; sincPins(); chips(); if (S.sel >= 0 && !$('#pFicha').hidden) ficha(); else fechaFicha(); P.suja(); endereco(); }
  function chips() { const box = $('#fixadas'); box.innerHTML = '';
    S.pins.forEach((p, k) => { const nm = p.i >= 0 ? K.nomeCurto(p.i) : K.hNomeTodo(p.j), r = p.i >= 0 ? K.RARI[p.i] : K.H.rar[p.j]; const b = el('button', { title: 'Abrir a ficha' }, `<i style="background:${K.RAR[r].cor}"></i><span>${esc(nm)}</span><b role="button" aria-label="Soltar ${esc(nm)}">×</b>`);
      b.onclick = e => { if (e.target.tagName === 'B') solta(k); else { S.sel = k; ficha(); } }; box.append(b); });
    if (S.pins.length > 1) { const b = el('button', { class: 'limpa' }, 'soltar todas'); b.onclick = () => { S.pins = []; S.sel = -1; sincPins(); chips(); fechaFicha(); P.suja(); endereco(); }; box.append(b); } }
  function fechaFicha() { $('#pFicha').hidden = true; $('#pLente').hidden = false; S.sel = -1; endereco(); }
  function posicao(vals, i) { let r = 1, n = 0; const v = vals(i); if (!(v === v)) return null; for (const q of vals.lista) { const w = vals(q); if (w === w) { n++; if (w > v) r++; } } return [r, n]; }
  function ficha() {
    const p = S.pins[S.sel]; if (!p) return fechaFicha(); const box = $('#pFicha'); box.hidden = false; $('#pLente').hidden = true; if (celular()) $('#painel').classList.add('aberto');
    const i = p.i, j = p.j, s = i >= 0 ? K.SK[i] : K.H.s[j], sk = K.base.skins[s], rar = K.RAR[sk[2]], w = i >= 0 ? K.W[i] : K.H.w[j], st = i >= 0 ? K.ST[i] : K.H.v[j];
    const U = K.ULT, M = K.M, img = K.img(s);
    let h = `<button class="volta">‹ voltar à lente</button>
      <div class="cartao${img ? '' : ' sem'}" style="--rar:${rar.cor}"><span class="arma">${esc(K.base.armas[sk[0]])}</span>${st === 1 ? '<span class="st">StatTrak™</span>' : st === 2 ? '<span class="st" style="background:#C9930C">Souvenir</span>' : ''}${img ? `<img src="${img}" alt="${esc(K.skinNome(s))}" loading="lazy" referrerpolicy="no-referrer">` : ''}<span class="forma"></span></div>
      <h1>${esc(K.skinNome(s))}</h1>
      <div class="etiq"><span class="rar" style="background:${rar.esc}">${rar.n}</span>${w ? `<span>${K.DESG[w]}</span>` : ''}${sk[3] ? `<span>estreia: ${K.MESES[+sk[3].slice(5, 7) - 1]}/${sk[3].slice(0, 4)}</span>` : ''}${sk[4] ? `<span>${esc(sk[4])}</span>` : ''}</div>`;
    if (i >= 0) {
      const vs = K.VERS.get(s).slice().sort((a, b) => K.ST[a] - K.ST[b] || K.W[a] - K.W[b]);
      if (vs.length > 1) h += '<div class="vers">' + vs.map(q => `<button data-i="${q}" class="${K.ST[q] ? 'st' : ''}" aria-current="${q === i}" title="${K.DESG[K.W[q]]}${K.ST[q] ? ', StatTrak' : ''}">${K.DESG_AB[K.W[q]]}</button>`).join('') + '<small>Outras versões no histórico (borda laranja: StatTrak)</small></div>';
      const pu = K.P[i * M + U], p12 = K.P[i * M + U - 12], v12 = pu / p12 - 1, mu = U > K.NAS[i] ? pu / K.P0[i] : NaN, viva = pu === pu, uf = K.FIM[i];
      h += `<div class="nums"><div><small>Preço na Steam, ${viva ? 'mai/2026' : K.mesNome(uf)}</small><b>${K.dinheiro(viva ? pu : K.P[i * M + uf], viva ? U : uf)}</b></div><div><small>Em 12 meses</small><b class="${v12 > 0 ? 'up' : v12 < 0 ? 'dn' : ''}">${v12 === v12 ? K.pct(v12) : 'nova'}</b></div><div><small>Desde a estreia</small><b>${mu === mu ? K.vezes(mu) : 'nova'}</b></div></div>`;
      // série
      const d = []; let mx = 0; for (let m = K.NAS[i]; m <= K.FIM[i]; m++) { const v = K.P[i * M + m] * (S.brl ? K.FX[m] : 1); d.push(v); if (v > mx) mx = v; } const de = K.NAS[i], ate = Math.max(K.FIM[i], de + 1), W2 = 300, H2 = 70, X = m => (m - de) / (ate - de) * W2, Y = v => H2 - 2 - v / mx * (H2 - 10);
      const pm = d.indexOf(mx); let pa = ''; d.forEach((v, q) => { pa += (q ? 'L' : 'M') + X(de + q).toFixed(1) + ',' + Y(v).toFixed(1); });
      h += `<div class="bloco"><h3>Preço mês a mês na Steam<span id="fichaV"></span></h3><svg id="fichaS" viewBox="0 0 ${W2} ${H2 + 14}" style="display:block;width:100%;overflow:visible;cursor:crosshair"><path d="${pa}L${X(de + d.length - 1)},${H2}L0,${H2}Z" fill="${rar.cor}" opacity=".14"/><path d="${pa}" fill="none" stroke="${rar.esc}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${X(de + pm)}" cy="${Y(mx)}" r="3" fill="#fff" stroke="${rar.esc}" stroke-width="1.5"/><line id="fichaC" y1="0" y2="${H2}" stroke="#14181F" stroke-width="1.2"/><text x="0" y="${H2 + 12}" font-size="10.5" fill="#5A6472">${K.mesNome(de)}</text><text x="${W2}" y="${H2 + 12}" font-size="10.5" fill="#5A6472" text-anchor="end">${K.mesNome(K.FIM[i])}</text></svg><p>Recorde: ${K.simb()} ${K.num(mx, mx >= 1000 ? 0 : 2)} em ${K.mesNome(de + pm)}. Preço típico (mediana) de cada mês.</p></div>`;
      // posições (mai/2026, só o histórico)
      const arma = K.ARMA[i], todos = [...Array(K.N).keys()], daArma = todos.filter(q => K.ARMA[q] === arma);
      const vp = q => K.P[q * M + U]; vp.lista = daArma; const vg = q => K.P[q * M + U] * K.V[q * M + U]; vg.lista = todos; const vm = q => U >= K.NAS[q] + 12 ? K.P[q * M + U] / K.P0[q] : NaN; vm.lista = todos;
      const r1 = posicao(vp, i), r2 = posicao(vg, i), r3 = posicao(vm, i);
      if (r1) h += `<div class="bloco"><h3>Posição nos rankings<span>Steam, mai/2026</span></h3><ul class="pos"><li><b>${r1[0]}ª</b> mais cara das ${K.num(r1[1])} versões de ${esc(K.base.armas[arma])}</li>${r2 ? `<li><b>${K.num(r2[0])}ª</b> em dinheiro movimentado entre ${K.num(r2[1])}</li>` : ''}${r3 ? `<li><b>${K.num(r3[0])}ª</b> que mais multiplicou desde a estreia, de ${K.num(r3[1])}</li>` : ''}</ul></div>`;
    }
    // lojas hoje
    if (K.H && j >= 0) { const H = K.H, fxh = S.brl ? K.base.fx_hoje : 1; const ps = K.LOJAS.map(l => H[l.k][j]); const mxp = Math.max(...ps.filter(v => v != null)), mnp = Math.min(...ps.filter(v => v != null));
      if (i < 0) { let r = 1, n = 0; for (let q = 0; q < H.n; q++) if (H.arma[q] === H.arma[j]) { n++; if (H.menor[q] > H.menor[j]) r++; }
        h += `<div class="nums"><div><small>Menor preço pedido hoje</small><b>${K.dinheiro(H.menor[j] / 100, 'hoje')}</b></div><div><small>Vendas na Skinport, 90 dias</small><b>${K.num(H.v90[j] || 0)}</b></div><div><small>Lojas com oferta</small><b>${H.nl[j]} de 5</b></div></div>
        <div class="bloco"><h3>Posição nos rankings<span>lojas, 22/12/2026</span></h3><ul class="pos"><li><b>${r}ª</b> mais cara das ${K.num(n)} versões de ${esc(K.base.armas[H.arma[j]])} à venda</li></ul><p>Sem série histórica: facas, luvas e skins de coleções sem caixa não estão no histórico da Steam que usamos.</p></div>`; }
      h += `<div class="bloco"><h3>Menor anúncio em cada loja<span>22/12/2026</span></h3><div class="lojas">` + K.LOJAS.map((l, q) => ps[q] == null ? `<span class="sem">${l.n}</span><span></span><span class="v sem">sem oferta</span>` : `<span class="${ps[q] === mnp ? 'm' : ''}">${l.n}</span><span class="b ${ps[q] === mnp ? 'm' : ''}" style="width:${ps[q] / mxp * 100}%"></span><span class="v">${K.simb()} ${K.num(ps[q] / 100 * fxh, ps[q] * fxh >= 1e5 ? 0 : 2)}</span>`).join('') + `</div><p>${i >= 0 ? `Vendas na Skinport em 90 dias: ${K.num(H.v90[j] || 0)}. ` : ''}Preço pedido, sem taxas. É outra fonte e outra data: não compare com o preço da Steam acima.${S.brl ? ' Convertido pelo dólar de ' + K.base.fx_hoje_mes.slice(5) + '/' + K.base.fx_hoje_mes.slice(0, 4) + '.' : ''}</p></div>`; }
    else if (!K.H) h += `<div class="bloco"><p>Buscando os preços das lojas…</p></div>`;
    else h += `<div class="bloco"><p>Sem oferta nas cinco lojas em 22/12/2026.</p></div>`;
    h += `<div class="acoes"><button class="bt" id="fSolta">Soltar skin</button><button class="bt" id="fLink">Copiar link</button></div>`;
    box.innerHTML = h; $('#painel').scrollTop = 0;
    box.querySelector('.volta').onclick = fechaFicha;
    const im = box.querySelector('.cartao img'); if (im) im.onerror = () => im.parentElement.classList.add('sem');
    box.querySelectorAll('.vers button').forEach(b => b.onclick = () => { const q = +b.dataset.i; S.pins[S.sel] = { i: q, j: K.H ? K.H2I[q] : -1 }; sincPins(); chips(); ficha(); P.suja(); endereco(); });
    $('#fSolta').onclick = () => solta(S.sel);
    $('#fLink').onclick = () => { endereco(); navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => { $('#fLink').textContent = 'Link copiado'; }, () => { $('#fLink').textContent = location.href; }); };
    const sv = $('#fichaS'); if (sv && i >= 0) { const de = K.NAS[i], ate = Math.max(K.FIM[i], de + 1); const mostra = m => { m = Math.max(de, Math.min(K.FIM[i], m)); const x = (m - de) / (ate - de) * 300; $('#fichaC').setAttribute('x1', x); $('#fichaC').setAttribute('x2', x); $('#fichaV').textContent = K.mesNome(m) + ': ' + K.dinheiro(K.P[i * M + m], m); };
      fichaCursor = () => mostra(Math.round(S.t)); fichaCursor(); sv.onpointermove = e => { const r = sv.getBoundingClientRect(); mostra(Math.round(de + (e.clientX - r.left) / r.width * (ate - de))); }; sv.onpointerleave = () => fichaCursor(); sv.onclick = e => { const r = sv.getBoundingClientRect(); vaiPara(Math.round(de + (e.clientX - r.left) / r.width * (ate - de))); }; } else fichaCursor = null;
    endereco();
  }
  let fichaCursor = null; const vivo0 = vivo; // a ficha acompanha o cursor do tempo
  setInterval(() => { if (fichaCursor && !$('#pFicha').hidden && S.tocando) fichaCursor(); }, 200);

  /* ================= ponteiro no palco ================= */
  function dica(a, cx, cy) {
    const d = $('#dica'); if (!a) { d.hidden = true; return; } let h = '';
    const L = S.lente, m = Math.round(S.t);
    if (a.tipo === 'item') { const i = a.i;
      if (a.hoje) { const H = K.H; h = `<b>${esc(K.hNome(i))}</b><small>${[K.DESG[H.w[i]], ['', 'StatTrak', 'Souvenir'][H.v[i]], K.RAR[H.rar[i]].n].filter(Boolean).join(' · ')}</small><table><tr><td>Menor preço</td><td>${K.dinheiro(H.menor[i] / 100, 'hoje')}</td></tr><tr><td>Vendas, 90 dias</td><td>${K.num(H.v90[i] || 0)}</td></tr>${L.id === 'lojas' ? `<tr><td>Mais barata</td><td>${K.LOJAS[H.bar[i]].n}</td></tr><tr><td>Mais cara pede</td><td>${K.pct(H.esp[i] - 1)}</td></tr>` : ''}</table>`; }
      else { h = `<b>${esc(K.nome(i))}</b><small>${K.DESG[K.W[i]]}${K.ST[i] ? ' · StatTrak' : ''} · ${K.RAR[K.RARI[i]].n}</small><table>`;
        if (L.modo === 'bolhas') { const xv = L.x.f(i, m), yv = L.y.f(i, m); h += `<tr><td>${L.x.rot().replace(/ \(.*\)$/, '')}</td><td>${xv === xv ? L.x.fmtV(xv) : 'sem dado'}</td></tr><tr><td>${L.y.rot().replace(/ \(.*\)$/, '')}</td><td>${yv === yv ? L.y.fmtV(yv) : 'sem dado'}</td></tr>`; }
        const pp = K.P[i * K.M + m]; h += `${L.modo === 'bolhas' && /^preço típico/.test(L.x.rot()) ? '' : `<tr><td>Preço em ${K.mesNome(m)}</td><td>${K.dinheiro(pp, m)}</td></tr>`}<tr><td>Dinheiro no mês</td><td>${K.dinheiro(pp * K.V[i * K.M + m], m, true)}</td></tr></table>`; }
      const u = K.img(a.hoje ? K.H.s[i] : K.SK[i]); if (u) h = `<img src="${u}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` + h; h += '<small>Clique para fixar e abrir a ficha</small>'; }
    else if (a.tipo === 'mes') { const se = P._serie.se, LL = P._serie.L; h = `<b>${K.mesNome(a.m, true)}</b><table>` + se.map(s => [s, s.d[a.m]]).filter(z => z[1] != null).sort((x, y) => LL.modo === 'area' ? 0 : y[1] - x[1]).map(([s, v]) => `<tr><td><i style="background:${s.cor}"></i>${s.n}</td><td>${LL.fmtV(v)}</td></tr>`).join('') + '</table>'; const z = K.marcos.find(q => q.tipo === 'marco' && q.m === a.m); if (z) h += `<small>${esc(z.titulo)}, ${dataBR(z.dia)}</small>`; }
    else if (a.tipo === 'ano') { const z = K.F.ano.anos[a.k]; h = `<b>${z.ano}${z.ano === 2026 ? ' (até maio)' : ''}</b><table><tr><td>Skin típica</td><td>${K.pct(z.meio)}</td></tr><tr><td>Skins que subiram</td><td>${K.pct(z.subiu, false)}</td></tr><tr><td>Skins acompanhadas</td><td>${K.num(z.n)}</td></tr></table><small>Clique para levar o tempo a esse ano</small>`; }
    d.innerHTML = h; d.hidden = false; const r = $('#palco').getBoundingClientRect(), w = d.offsetWidth, hh = d.offsetHeight; let x = cx + 14, y = cy - hh - 10; if (x + w > r.width - 6) x = cx - w - 14; if (x < 6) x = 6; if (y < 6) y = cy + 16; d.style.left = x + 'px'; d.style.top = y + 'px';
  }
  function montaPonteiro() {
    const cv = $('#tela'); let baixo = null, arrasta = false;
    const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const tempoModo = () => S.lente.modo === 'linhas' || S.lente.modo === 'area';
    cv.addEventListener('pointermove', e => { const [x, y] = xy(e), a = P.acerta(x, y);
      if (baixo && tempoModo() && (arrasta || Math.abs(x - baixo[0]) > 4)) { arrasta = true; if (a && a.tipo === 'mes') { fechaEp(); vaiPara(a.m); } }
      if (e.pointerType === 'touch' && !tempoModo()) return;
      const hv = a && a.tipo === 'item' ? a.i : a && a.tipo === 'ano' ? a.k : -1, hm = a && a.tipo === 'mes' ? a.m : -1;
      if (hv !== P.hover || hm !== P.hoverM) { P.hover = hv; P.hoverM = hm; P.suja(); }
      cv.style.cursor = a ? (a.tipo === 'mes' ? 'ew-resize' : 'pointer') : 'crosshair'; dica(a, a ? (a.tipo === 'item' && !a.barra ? a.x : x) : 0, a ? (a.tipo === 'item' && !a.barra ? a.y : y) : 0); });
    cv.addEventListener('pointerleave', () => { P.hover = -1; P.hoverM = -1; dica(null); P.suja(); });
    cv.addEventListener('pointerdown', e => { baixo = xy(e); arrasta = false; try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
    cv.addEventListener('pointerup', e => { const [x, y] = xy(e); const era = baixo; baixo = null; if (!era || arrasta || Math.hypot(x - era[0], y - era[1]) > 8) return; const a = P.acerta(x, y);
      if (!a) { if (celular()) $('#painel').classList.remove('aberto'); return; }
      if (a.tipo === 'item') { fixa(a.hoje ? { j: a.i } : { i: a.i }); dica(null); } else if (a.tipo === 'mes') { fechaEp(); vaiPara(a.m); } else if (a.tipo === 'ano') { vaiPara(K.F.ano.anos[a.k].ate); } });
    cv.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toca(); } else if (e.key === 'ArrowRight') vaiPara(Math.round(S.t) + (e.shiftKey ? 12 : 1)); else if (e.key === 'ArrowLeft') vaiPara(Math.round(S.t) - (e.shiftKey ? 12 : 1)); });
    document.addEventListener('keydown', e => { if (e.target.matches('input,select,textarea,button,[role=slider],canvas') || e.metaKey || e.ctrlKey) { if (e.key === 'Escape') { $('#filtros').hidden = true; $('#achou').hidden = true; if (tourN >= 0 && e.target.closest('#tour')) fimTour(); } return; } if (e.key === ' ') { e.preventDefault(); toca(); } else if (e.key === 'Escape') { if (tourN >= 0) fimTour(); else if (!$('#filtros').hidden) $('#filtros').hidden = true; else if (!$('#pFicha').hidden) fechaFicha(); } });
    new ResizeObserver(() => { P.resize(); }).observe($('#palco'));
    $('#puxador').onclick = () => $('#painel').classList.toggle('aberto');
    $('#painel').addEventListener('click', e => { if (celular() && !$('#painel').classList.contains('aberto') && !e.target.closest('button')) $('#painel').classList.add('aberto'); });
  }

  /* ================= busca ================= */
  function montaBusca() {
    const inp = $('#busca'), ul = $('#achou'); let res = [], at = -1, idx = null;
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f™★|()]/g, '').replace(/\s+/g, ' ');
    const indice = () => { idx = []; for (let i = 0; i < K.N; i++) idx.push([norm(K.nome(i) + ' ' + K.DESG_AB[K.W[i]] + ' ' + K.DESG[K.W[i]] + (K.ST[i] ? ' stattrak st' : '')), i, -1]);
      if (K.H) for (let j = 0; j < K.HN; j++) if (K.H.nome_hist[j] < 0) idx.push([norm(K.hNome(j) + ' ' + K.DESG_AB[K.H.w[j]] + ' ' + K.DESG[K.H.w[j]] + ['', ' stattrak st', ' souvenir'][K.H.v[j]]), -1, j]); idx.temH = !!K.H; };
    const mostra = () => { ul.innerHTML = res.length ? res.map((r, k) => { const i = r[1], j = r[2], rr = i >= 0 ? K.RARI[i] : K.H.rar[j]; return `<li role="option" data-k="${k}" aria-selected="${k === at}"><i style="background:${K.RAR[rr].cor}"></i><span>${esc(i >= 0 ? K.nome(i) : K.hNome(j))} <small>${i >= 0 ? K.DESG_AB[K.W[i]] + (K.ST[i] ? ' ST' : '') : K.hSufixo(j)}</small></span><small>${i >= 0 ? K.dinheiro(K.P[i * K.M + K.FIM[i]], K.FIM[i]) : 'só hoje · ' + K.dinheiro(K.H.menor[j] / 100, 'hoje')}</small></li>`; }).join('') : '<li class="nada">Nenhuma skin com esse nome. Tente só a pintura, como “Vulcan”.</li>'; ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); };
    const busca = () => { const q = norm(inp.value).trim(); if (q.length < 2) { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); return; } if (!idx || (K.H && !idx.temH)) indice(); const ps = q.split(' '); res = []; for (const r of idx) { if (ps.every(p => r[0].includes(p))) { res.push(r); if (res.length >= 40) break; } } at = res.length ? 0 : -1; mostra(); };
    const escolhe = k => { const r = res[k]; if (!r) return; ul.hidden = true; inp.value = ''; inp.blur(); if (r[1] >= 0) { if (S.lente.modo !== 'bolhas' && S.lente.modo !== 'corrida') lente('mercado'); if (S.t < K.NAS[r[1]]) vaiPara(K.ULT); fixa({ i: r[1] }); } else { lente('hoje').then(() => fixa({ j: r[2] })); } };
    inp.addEventListener('input', busca); inp.addEventListener('focus', () => { K.carregaHoje().then(() => { sincPins(); if (inp.value) busca(); }); if (inp.value) busca(); });
    inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { at = Math.min(res.length - 1, at + 1); mostra(); e.preventDefault(); } else if (e.key === 'ArrowUp') { at = Math.max(0, at - 1); mostra(); e.preventDefault(); } else if (e.key === 'Enter') { escolhe(at); } else if (e.key === 'Escape') { ul.hidden = true; } const s = ul.querySelector('[aria-selected=true]'); if (s) s.scrollIntoView({ block: 'nearest' }); });
    ul.addEventListener('pointerdown', e => { const li = e.target.closest('li[data-k]'); if (li) { e.preventDefault(); escolhe(+li.dataset.k); } });
    document.addEventListener('pointerdown', e => { if (!e.target.closest('.busca')) ul.hidden = true; if (!e.target.closest('#filtros,#btFiltros,#legenda')) { $('#filtros').hidden = true; $('#btFiltros').setAttribute('aria-expanded', 'false'); } });
  }

  /* ================= filtros ================= */
  function montaFiltros() {
    const sel = $('#fArma'); K.base.armas.forEach((a, k) => sel.append(el('option', { value: k }, esc(a)))); sel.onchange = () => { S.filtro.arma = +sel.value; filtrosUI(); };
    $('#fRar').innerHTML = K.RAR.map((r, q) => `<button data-r="${q}" aria-pressed="false"><i style="background:${r.cor}"></i>${r.n}</button>`).join('');
    $('#fRar').querySelectorAll('button').forEach(b => b.onclick = () => { const q = +b.dataset.r; S.filtro.rar.has(q) ? S.filtro.rar.delete(q) : S.filtro.rar.add(q); filtrosUI(); });
    $('#fVer').querySelectorAll('button').forEach(b => b.onclick = () => { S.filtro.versao = +b.dataset.v; filtrosUI(); });
    $('#fPre').querySelectorAll('button').forEach(b => b.onclick = () => { S.filtro.preco = b.dataset.p ? b.dataset.p.split(',').map(Number) : null; filtrosUI(); });
    $('#fLimpa').onclick = () => { S.filtro = { arma: -1, rar: new Set(), versao: -1, preco: null }; filtrosUI(); };
    $('#btFiltros').onclick = () => { const f = $('#filtros'); f.hidden = !f.hidden; $('#btFiltros').setAttribute('aria-expanded', !f.hidden); if (!f.hidden) { const r = $('#btFiltros').getBoundingClientRect(); if (!celular()) { f.style.left = Math.max(8, Math.min(innerWidth - 350, r.left - 120)) + 'px'; f.style.right = 'auto'; } contaF(); } };
  }
  function filtrosUI() { const f = S.filtro; $('#fArma').value = f.arma; $('#fRar').querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', f.rar.has(+b.dataset.r)); b.hidden = !S.lente.hoje && (+b.dataset.r < 2 || +b.dataset.r > 5); });
    $('#fVer').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === f.versao)); $('#fPre').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.p || '') === (f.preco ? f.preco.join(',').replace('1000000000', '1e9') : '')));
    const n = (f.arma >= 0) + (f.rar.size > 0) + (f.versao >= 0) + (!!f.preco); $('#nFiltros').hidden = !n; $('#nFiltros').textContent = n; legenda(); P.suja(); setTimeout(contaF, 60); endereco(); }
  function contaF() { const L = S.lente; $('#fConta').textContent = L.modo === 'bolhas' ? K.num(P.visiveis()) + ' bolhas no gráfico' : L.modo === 'corrida' ? 'A corrida usa arma, raridade e versão' : 'Esta lente mostra o mercado inteiro'; const v = $('#vazio'); if (L.modo === 'bolhas' && K.temFiltro() && P.visiveis() === 0) { v.hidden = false; v.innerHTML = 'Nenhuma skin passa por esses filtros neste mês.<br><button class="bt" style="margin-top:8px">Limpar filtros</button>'; v.querySelector('button').onclick = () => $('#fLimpa').click(); } else v.hidden = true; }

  /* ================= tour ================= */
  const acha = nome => { for (let i = 0; i < K.N; i++) if (K.nomeTodo(i) === nome) return i; return 0; };
  const PASSOS = [
    { t: 'Cada bolha é uma skin', p: () => `São <b>${K.num(K.N)} versões de ${K.F.nascimentos.skins} skins</b> de Counter-Strike vendidas na Steam de 2013 a 2026. Para a direita, mais cara. Para cima, vende mais. Cada uma nasce quando chega ao mercado.`, f: async () => { await lente('mercado'); soltaTudo(); S.t = 0; S.ate = 41; S.velEp = 6; S.tocando = !P.reduz; if (P.reduz) S.t = 41; } },
    { t: 'As bandeiras contam os episódios', p: () => `Na linha do tempo, cada bandeira é um momento que mexeu com o mercado. Esta é a do <b>anúncio do CS2</b>, em março de 2023: toque nelas para rever.`, f: async () => { await lente('mercado'); episodio(K.marcos.find(z => z.id === 'anuncio')); } },
    { t: 'As lentes mudam a pergunta', p: () => { const a = K.F.anos.melhor; return `À esquerda, ${K.LENTES.length} perguntas. Nesta, as bolhas mostram quem subiu no ano: em ${a.ano}, <b>${K.pct(a.subiu, false)} das skins</b> ficaram mais caras. A resposta de cada lente está no painel.`; }, f: async () => { fechaEp(); await lente('ano'); S.t = 136.2; S.ate = 148; S.velEp = 2.4; S.tocando = !P.reduz; if (P.reduz) S.t = 148; } },
    { t: 'Outubro de 2025 virou o jogo', p: () => { const f = K.F.raridade; return `Quando cinco Ocultas passaram a valer uma faca, a Oculta típica foi de <b>${K.num(f.oculto_set25, 1)} para ${K.num(f.oculto_dez25, 1)} vezes</b> o preço de 2015 em três meses.`; }, f: async () => { await lente('raridade'); S.t = 140; S.ate = K.ULT; S.velEp = 2.2; S.tocando = !P.reduz; if (P.reduz) S.t = K.ULT; } },
    { t: 'Nem toda skin valoriza', p: () => `Acima da linha tracejada, vale mais que na estreia. Abaixo, vale menos: é o caso de <b>${K.pct(K.F.multiplo.abaixo, false)} delas</b>.`, f: async () => { await lente('multiplo'); S.tocando = false; S.t = K.ULT; } },
    { t: 'Clique numa skin', p: () => `O rastro mostra o caminho dela no tempo. A ficha traz preço, posição nos rankings e o menor anúncio em cinco lojas. A busca lá em cima acha qualquer uma.`, f: async () => { await lente('mercado'); S.tocando = false; S.t = K.ULT; fixa({ i: acha('AK-47 | Vulcan (TC)') }, celular()); } },
    { t: 'E hoje?', p: () => `O histórico acaba em maio de 2026. A foto de dezembro vem de cinco lojas e inclui <b>facas e luvas</b>, que a Steam não registra. Agora é com você.`, f: async () => { soltaTudo(); await lente('hoje'); } },
  ];
  function soltaTudo() { S.pins = []; S.sel = -1; sincPins(); chips(); $('#pFicha').hidden = true; $('#pLente').hidden = false; }
  async function tour(n) {
    tourN = n; const box = $('#tour'), ps = PASSOS[n]; $('#fimHist').hidden = true; if (celular()) $('#painel').classList.remove('aberto');
    S.tocando = false; S.ate = null; S.velEp = 0; if (n !== 1) fechaEp(); await ps.f(); ultT = 0; icone(); tempoUI(performance.now(), true); P.suja();
    box.hidden = false; box.innerHTML = `<h3>${ps.t}</h3><p>${ps.p()}</p><div class="pe"><span class="pts">${PASSOS.map((_, k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span><button class="pula">${n === PASSOS.length - 1 ? '' : 'Pular'}</button>${n ? '<button class="volt">Voltar</button>' : ''}<button class="prox">${n === PASSOS.length - 1 ? 'Explorar' : 'Próximo'}</button></div>`;
    box.querySelector('.prox').onclick = () => n === PASSOS.length - 1 ? fimTour() : tour(n + 1); box.querySelector('.pula').onclick = fimTour; const v = box.querySelector('.volt'); if (v) v.onclick = () => tour(n - 1); box.querySelector('.prox').focus({ preventScroll: true });
  }
  function fimTour() { tourN = -1; $('#tour').hidden = true; try { localStorage.setItem('skinlytics-tempo-tour', '1'); } catch (_) { } endereco(); }

  /* ================= sobre os dados ================= */
  function abreDados() {
    const f = K.F; $('#dadosCorpo').innerHTML = `
      <p>Projeto de portfólio de <b>Gleidison Jr</b>, analista e cientista de dados. Código e scripts: <a href="https://github.com/Gleidisonjr/skinlytics" target="_blank" rel="noopener">github.com/Gleidisonjr/skinlytics</a>.</p>
      <h3>O que se move no tempo</h3>
      <ul><li><b>Histórico de vendas na Steam</b>, de 14/08/2013 a 15/06/2026 (conjunto aberto <i>cs2-skin-market-price-history-2013-2026</i>): ${K.num(K.N)} versões de ${f.nascimentos.skins} skins.</li>
      <li>Usamos o <b>preço do meio de cada mês</b> (mediana dos dias) e a soma das unidades vendidas. Junho de 2026 ficou de fora por estar incompleto: o último mês é maio de 2026.</li>
      <li><b>Não tem facas nem luvas</b>, nem skins de coleções sem caixa (Dragon Lore, Howl, Redline, AWP Asiimov). Só raridades de Militar a Oculta, versões normal e StatTrak.</li>
      <li>Cerca de 0,10% dos preços diários da fonte são saltos de erro. A mediana do mês protege contra eles; meses com menos de 3 dias de venda repetem o último preço.</li></ul>
      <h3>O que é de hoje</h3>
      <ul><li><b>Lojas em 22/12/2026</b>, coleta própria: menor anúncio na Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS, e vendas da Skinport em 90 dias. ${K.num(f.hoje.n)} versões, agora com facas e luvas.</li>
      <li>É <b>um único dia</b>, preço pedido (não é preço de venda) e sem as taxas de cada loja.</li>
      <li><b>As duas fontes nunca entram na mesma conta.</b> O preço da Steam em dezembro de 2026 é cerca de 47% do preço de maio de 2026 no histórico, e não sabemos se é queda real ou diferença entre as fontes. Por isso toda valorização aqui vale <b>até maio de 2026</b>, e entre junho e dezembro a linha do tempo mostra um trecho sem dados.</li></ul>
      <h3>Como ler as contas</h3>
      <ul><li><b>Skin típica</b> ou <b>do meio</b>: a mediana. Metade das skins fica acima, metade abaixo.</li>
      <li><b>Dinheiro movimentado</b>: preço típico do mês × unidades vendidas no mês.</li>
      <li><b>Múltiplo desde a estreia</b>: preço dividido pelo preço do primeiro mês da skin na Steam.</li>
      <li><b>Vezes o preço de 2015</b>: seguimos sempre as mesmas ${K.A.cesta_n} versões que já eram vendidas em janeiro de 2015.</li>
      <li><b>Em reais</b>: cada mês convertido pelo dólar médio daquele mês (Federal Reserve, tabela H.10).</li></ul>
      <h3>Marcos da linha do tempo</h3>
      <p>Anúncio do CS2 (22/03/2023), lançamento (27/09/2023) e a troca de cinco Ocultas por faca (22/10/2025) foram conferidos em duas fontes. As liquidações de verão da Steam aparecem só nos anos em que a data foi conferida em pelo menos uma fonte (2016, 2017, 2019, 2023, 2024 e 2025). Como os dados são mensais, um evento de duas semanas aparece suavizado.</p>
      <h3>Créditos</h3>
      <p>Catálogo e imagens: ByMykel/CSGO-API (licença MIT); as imagens são da Valve e vêm do CDN da Steam. Fontes tipográficas: Saira Condensed e IBM Plex Sans (licença OFL). Este site não é afiliado à Valve.</p>`;
    $('#dados').showModal();
  }

  /* ================= endereço ================= */
  function endereco() { if (!S.lente || tourN >= 0) return; const q = new URLSearchParams(); q.set('lente', S.lente.id); if (!S.lente.hoje) q.set('t', K.base.meses[Math.round(S.t)]); if (S.brl) q.set('moeda', 'brl');
    if (S.pins.length) q.set('skin', S.pins.map(p => p.i >= 0 ? 'i' + p.i : 'h' + p.j).join('.')); if (S.sel >= 0 && !$('#pFicha').hidden) q.set('ficha', S.sel);
    const f = S.filtro; if (f.arma >= 0) q.set('arma', K.base.armas[f.arma]); if (f.rar.size) q.set('rar', [...f.rar].join('.')); if (f.versao >= 0) q.set('versao', f.versao);
    const h = '#' + q.toString(); if (location.hash !== h) history.replaceState(null, '', h); }
  async function leEndereco() { const q = new URLSearchParams(location.hash.slice(1)); if (!q.has('lente')) return false;
    if (q.get('moeda') === 'brl') moeda(true, true); const t = K.base.meses.indexOf(q.get('t')); S.t = t >= 0 ? t : K.ULT;
    const f = S.filtro; if (q.has('arma')) f.arma = K.base.armas.indexOf(q.get('arma')); if (q.has('rar')) q.get('rar').split('.').forEach(r => f.rar.add(+r)); if (q.has('versao')) f.versao = +q.get('versao');
    const sk = (q.get('skin') || '').split('.').filter(Boolean); if (sk.some(s => s[0] === 'h')) await K.carregaHoje();
    for (const s of sk) { const n = +s.slice(1); if (s[0] === 'i' && n >= 0 && n < K.N) S.pins.push({ i: n, j: -1 }); else if (s[0] === 'h' && n >= 0 && n < K.HN) S.pins.push({ i: K.H.nome_hist[n], j: n }); }
    sincPins(); await lente(q.get('lente'), true); filtrosUI(); if (q.has('ficha') && S.pins[+q.get('ficha')]) { S.sel = +q.get('ficha'); ficha(); if (!K.H) K.carregaHoje().then(() => { sincPins(); ficha(); }); } return true; }

  /* ================= início ================= */
  (async function () {
    try { await K.carrega(); } catch (e) { $('#carga').textContent = 'Não foi possível carregar os dados. Abra o site por um servidor (http), não direto do arquivo.'; console.error(e); return; }
    P.init($('#tela')); montaLentes(); montaTempo(); montaPonteiro(); montaBusca(); montaFiltros();
    document.querySelectorAll('.moeda button').forEach(b => b.onclick = () => moeda(b.dataset.m === 'brl'));
    $('#btTour').onclick = () => tour(0); $('#btDados').onclick = abreDados;
    const tinha = await leEndereco();
    if (!tinha) { S.t = K.ULT; await lente('mercado', true); }
    $('#app').classList.remove('carregando'); K.pronto = true;
    let viu = false; try { viu = !!localStorage.getItem('skinlytics-tempo-tour'); } catch (_) { }
    if (!tinha && !viu) tour(0);
    K.carregaHoje().then(() => { sincPins(); });
    K.api = { lente, vaiPara, toca, fixa, tour, fimTour, episodio };
  })();
})();
