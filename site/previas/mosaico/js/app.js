/* Mosaico das Skins · interface: lentes, busca, filtros, ficha, tour, estado na URL */
(function () {
  'use strict';
  const M = window.M, $ = id => document.getElementById(id);
  let mos, lente = null, A = { W: 0, H: 0, mob: false };
  const est = { q: '', arma: '', rar: '', preco: '', skin: -1 };
  const FAIXAS = [['', 'Qualquer preço'], ['0-100', 'até US$ 1'], ['100-1000', 'US$ 1 a 10'], ['1000-10000', 'US$ 10 a 100'], ['10000-100000', 'US$ 100 a 1.000'], ['100000-', 'acima de US$ 1.000']];
  const ICONES = {
    parede: '<rect x="1" y="1" width="3" height="3"/><rect x="5.5" y="1" width="3" height="3"/><rect x="10" y="1" width="3" height="3"/><rect x="1" y="5.5" width="3" height="3"/><rect x="5.5" y="5.5" width="3" height="3"/><rect x="10" y="5.5" width="3" height="3"/><rect x="1" y="10" width="3" height="3"/><rect x="5.5" y="10" width="3" height="3"/><rect x="10" y="10" width="3" height="3"/>',
    colunas: '<rect x="1" y="8" width="3" height="5"/><rect x="5.5" y="2" width="3" height="11"/><rect x="10" y="5" width="3" height="8"/>',
    podio: '<rect x="1" y="1" width="5" height="5"/><rect x="8" y="1" width="5" height="5"/><rect x="1" y="9" width="2" height="2"/><rect x="4" y="9" width="2" height="2"/><rect x="7" y="9" width="2" height="2"/><rect x="10" y="9" width="2" height="2"/>',
    blocos: '<rect x="1" y="1" width="7" height="7"/><rect x="10" y="1" width="3" height="3"/><rect x="1" y="10" width="4" height="3"/><rect x="7" y="10" width="6" height="3"/>',
    pontos: '<circle cx="3" cy="11" r="1.6"/><circle cx="6" cy="7" r="1.6"/><circle cx="9" cy="8.5" r="1.6"/><circle cx="11.5" cy="3" r="1.6"/>'
  };
  const TIPO = { preco: 'parede', faixas: 'colunas', 'mais-caras': 'podio', tipo: 'colunas', armas: 'blocos', raridade: 'colunas', desgaste: 'colunas', stattrak: 'colunas', estado: 'colunas', 'sobe-desce': 'blocos', 'mais-valorizadas': 'podio', rendeu: 'colunas', 'ultimo-ano': 'colunas', barata: 'pontos', 'raridade-valor': 'colunas', ano: 'colunas', idade: 'pontos', 'mais-vendidas': 'podio', giro: 'colunas', 'caras-vendem': 'pontos', dinheiro: 'blocos', 'loja-barata': 'colunas', 'loja-cara': 'colunas', 'entre-lojas': 'colunas' };
  const FONTE = {
    'Preço': 'Preço = mediana do menor anúncio em cinco lojas, em 22/12/2026, na versão comum mais vendida de cada skin.',
    'Raridade e estado': 'Preços de 22/12/2026 nas cinco lojas. Comparações só entre versões da mesma skin anunciadas em 2 lojas ou mais.',
    'Valorização': 'Mercado da Comunidade Steam, preço mediano do mês. O histórico vai até maio de 2026 e cobre 521 skins (sem facas e luvas).',
    'Tempo': 'Ano de lançamento pelo catálogo do jogo e pela primeira venda na Steam. Preço de 22/12/2026.',
    'Liquidez': 'Vendas na Skinport nos últimos 90 dias, somando todas as versões da skin.',
    'Lojas': 'Menor anúncio de Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS em 22/12/2026. Preço pedido, sem taxas.'
  };
  const NOTA_TEMA = { 'Valorização': 'até mai/2026', 'Lojas': '22/12/2026', 'Liquidez': '90 dias' };

  /* ================= lentes ================= */
  function pintaLentes() {
    const html = M.temas.map(t => `<h2>${t}${NOTA_TEMA[t] ? ' <small>' + NOTA_TEMA[t] + '</small>' : ''}</h2>` + M.lentes.filter(l => l.tema === t).map(l =>
      `<button class="lente" data-l="${l.id}"><svg class="ic" viewBox="0 0 14 14" aria-hidden="true">${ICONES[TIPO[l.id]] || ICONES.parede}</svg><span>${l.q}</span></button>`).join('')).join('');
    $('lentes').innerHTML = html; $('lentesCel').innerHTML = html;
    document.querySelectorAll('.lente').forEach(b => b.addEventListener('click', () => { poeLente(b.dataset.l, true); gaveta(false); }));
  }
  function poeLente(id, anima, calado) {
    const l = M.lentePorId[id] || M.lentes[0]; lente = l;
    document.querySelectorAll('.lente').forEach(b => { const on = b.dataset.l === l.id; b.setAttribute('aria-current', on); });
    const at = document.querySelector('#lentes .lente[aria-current=true]'); if (at && at.scrollIntoView) at.scrollIntoView({ block: 'nearest' });
    $('tema').innerHTML = `<b>${l.tema}</b>${NOTA_TEMA[l.tema] ? ' · ' + NOTA_TEMA[l.tema] : ''} · lente ${l.k + 1} de ${M.lentes.length}`;
    $('pergunta').textContent = l.q; $('resposta').innerHTML = l.resp(); $('como').textContent = l.como;
    pintaResumo(l.resumo());
    mos.arranja(l.faz(A), anima);
    escondeDica();
    if (!calado) gravaURL();
  }
  function pintaResumo(r) {
    $('resumo').innerHTML = `<h3>${r.tit}</h3><div class="barras">` + r.linhas.map(x => {
      const tag = x.i != null ? 'button' : 'div';
      return `<${tag} class="barra"${x.i != null ? ' data-i="' + x.i + '"' : ''}><span class="r">${M.esc(x.r)}</span><span class="t">${x.t}</span><span class="tr"><i style="width:${Math.max(1.5, x.f * 100).toFixed(1)}%${x.cor ? ';background:' + x.cor : ''}"></i></span></${tag}>`;
    }).join('') + '</div>' + (r.nota ? `<p class="nota">${r.nota}</p>` : '');
    $('fonte').innerHTML = `<h3>Como ler</h3><p>${lente.como}</p><h3>De onde vem</h3><p>${FONTE[lente.tema]}</p>`;
    $('resumo').querySelectorAll('button.barra').forEach(b => b.addEventListener('click', () => abreFicha(+b.dataset.i, true)));
  }
  function passoLente(d) { const k = (lente.k + d + M.lentes.length) % M.lentes.length; poeLente(M.lentes[k].id, true); }

  /* ================= filtros e busca ================= */
  function aplicaFiltros() {
    const tk = M.norm(est.q).split(' ').filter(Boolean), ar = est.arma, rr = est.rar === '' ? -1 : +est.rar;
    let lo = -1, hi = Infinity; if (est.preco) { const p = est.preco.split('-'); lo = +p[0]; hi = p[1] ? +p[1] : Infinity; }
    const ativo = tk.length || ar || rr >= 0 || est.preco;
    const n = mos.destaca(ativo ? o => (!ar || o.arma === ar) && (rr < 0 || o.rar === rr) && o.preco >= lo && o.preco < hi && tk.every(t => o.busca.includes(t)) : null);
    $('limpar').hidden = !ativo; $('nDest').textContent = ativo ? M.n(n) + ' de ' + M.n(M.N) : '';
    $('fArma').classList.toggle('ativo', !!ar); $('fRar').classList.toggle('ativo', rr >= 0); $('fPreco').classList.toggle('ativo', !!est.preco);
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.r === String(est.rar)));
    $('btFiltros').textContent = ativo ? 'Buscar •' : 'Buscar';
  }
  function montaFiltros() {
    const armas = M.armas.slice().sort((a, b) => a.localeCompare(b, 'pt'));
    $('fArma').innerHTML = '<option value="">Todas as armas</option>' + armas.map(a => `<option>${M.esc(a)}</option>`).join('');
    $('fRar').innerHTML = '<option value="">Toda raridade</option>' + M.RAR.map((r, k) => `<option value="${k}">${r.nome}</option>`).join('');
    $('fPreco').innerHTML = FAIXAS.map(f => `<option value="${f[0]}">${f[1]}</option>`).join('');
    const cont = M.RAR.map((_, k) => M.S.filter(o => o.rar === k).length);
    $('legenda').innerHTML = M.RAR.map((r, k) => `<button class="chip" data-r="${k}" aria-pressed="false" style="--c:${r.cor}"><i></i>${r.nome}<em>${M.n(cont[k])}</em></button>`).join('');
    $('legenda').querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { est.rar = est.rar === c.dataset.r ? '' : c.dataset.r; $('fRar').value = est.rar; aplicaFiltros(); gravaURL(); }));
    $('fArma').addEventListener('change', e => { est.arma = e.target.value; aplicaFiltros(); gravaURL(); });
    $('fRar').addEventListener('change', e => { est.rar = e.target.value; aplicaFiltros(); gravaURL(); });
    $('fPreco').addEventListener('change', e => { est.preco = e.target.value; aplicaFiltros(); gravaURL(); });
    $('limpar').addEventListener('click', () => { est.q = est.arma = est.rar = est.preco = ''; $('busca').value = ''; $('fArma').value = $('fRar').value = $('fPreco').value = ''; sugere(''); aplicaFiltros(); gravaURL(); });
    // busca
    const b = $('busca'); let ativoS = -1, lista = [];
    function sugere(q) {
      const ul = $('sugestoes'), tk = M.norm(q).split(' ').filter(Boolean);
      if (!tk.length) { ul.hidden = true; lista = []; return; }
      lista = M.S.filter(o => tk.every(t => o.busca.includes(t))).sort((x, y) => (y.busca.startsWith(tk[0]) - x.busca.startsWith(tk[0])) || (y.vendas - x.vendas)).slice(0, 7);
      ativoS = -1;
      ul.innerHTML = lista.length ? lista.map((o, k) => `<li role="option" data-i="${o.i}" id="sg${k}"><i style="background:${M.RAR[o.rar].cor}"></i><span>${M.esc(o.nome)}</span><em>${M.usdC(o.preco)}</em></li>`).join('') : '<li><span>Nenhuma skin com esse nome</span></li>';
      ul.hidden = false;
      ul.querySelectorAll('li[data-i]').forEach(li => li.addEventListener('mousedown', e => { e.preventDefault(); escolhe(+li.dataset.i); }));
    }
    window.__sugere = sugere;
    function escolhe(i) { $('sugestoes').hidden = true; b.blur(); $('ferramentas').classList.remove('aberto'); abreFicha(i, true); }
    b.addEventListener('input', () => { est.q = b.value; aplicaFiltros(); sugere(b.value); gravaURL(); });
    b.addEventListener('focus', () => { if (b.value) sugere(b.value); });
    b.addEventListener('blur', () => setTimeout(() => { $('sugestoes').hidden = true; }, 120));
    b.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!lista.length) return; ativoS = (ativoS + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length; $('sugestoes').querySelectorAll('li').forEach((li, k) => li.setAttribute('aria-selected', k === ativoS)); b.setAttribute('aria-activedescendant', 'sg' + ativoS); }
      else if (e.key === 'Enter' && lista.length) { e.preventDefault(); escolhe(lista[Math.max(0, ativoS)].i); }
      else if (e.key === 'Escape') { $('sugestoes').hidden = true; }
    });
    $('btFiltros').addEventListener('click', () => { const ab = $('ferramentas').classList.toggle('aberto'); $('btFiltros').setAttribute('aria-expanded', ab); if (ab) b.focus(); });
  }
  function sugere(q) { window.__sugere && window.__sugere(q); }

  /* ================= dica (passar o mouse) ================= */
  let dicaI = -1;
  function mostraDica(i) {
    if (i === dicaI) return; dicaI = i; const d = $('dica'); if (i < 0) { d.hidden = true; return; }
    const o = M.S[i], cor = M.RAR[o.rar].cor;
    d.innerHTML = `<div class="mini" style="--c:${cor}">${o.img ? `<img alt="" src="${M.IMG + o.img}/128fx96f">` : ''}</div><div><b>${M.esc(o.nome)}</b><span>${M.esc(lente.val(o))}</span></div>`;
    const im = d.querySelector('img'); if (im) im.onerror = () => { im.remove(); d.querySelector('.mini').classList.add('sem'); };
    d.hidden = false;
    const t = mos.tela(i), W = A.W, H = A.H, w = 216, h = d.offsetHeight || 84;
    let x = t.x + t.s + 10, y = t.y + t.s / 2 - h / 2; if (x + w > W - 6) x = t.x - w - 10; if (x < 6) x = 6;
    d.style.left = x + 'px'; d.style.top = Math.max(6, Math.min(H - h - 6, y)) + 'px';
  }
  function escondeDica() { dicaI = -1; $('dica').hidden = true; mos && mos.passa(-1); }

  /* ================= ficha ================= */
  function serieSVG(arr, o) {
    const W = 320, H = 92, pl = 2, pb = 14, pt = 8; const pts = []; let mx = 0;
    for (let k = 0; k < arr.length; k += 2) { pts.push([arr[k], arr[k + 1]]); if (arr[k + 1] > mx) mx = arr[k + 1]; }
    if (pts.length < 3) return '';
    const m0 = pts[0][0], m1 = 148, X = m => pl + (m - m0) / Math.max(1, m1 - m0) * (W - pl - 4), Y = p => pt + (1 - p / mx) * (H - pt - pb);
    const d = pts.map((p, k) => (k ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const ult = pts[pts.length - 1], cor = M.RAR[o.rar].cor;
    let anos = ''; const a0 = Math.ceil(m0 / 12), passo = (12 - a0) > 7 ? 3 : 2;
    for (let a = a0; a <= 12; a += passo) anos += `<text class="eix" x="${X(a * 12).toFixed(1)}" y="${H - 2}" text-anchor="${a === 12 ? 'end' : 'middle'}">${2014 + a}</text><line x1="${X(a * 12).toFixed(1)}" x2="${X(a * 12).toFixed(1)}" y1="${pt}" y2="${H - pb}" stroke="#F0EEE7"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço mensal na Steam de ${2014 + Math.floor(m0 / 12)} a maio de 2026">${anos}<line x1="${pl}" x2="${W - 4}" y1="${H - pb}" y2="${H - pb}" stroke="#E6E3DA"/>` +
      `<path d="${d}L${X(ult[0]).toFixed(1)} ${H - pb}L${X(m0)} ${H - pb}Z" fill="${cor}" opacity=".13"/><path d="${d}" fill="none" stroke="${cor}" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<circle cx="${X(ult[0]).toFixed(1)}" cy="${Y(ult[1]).toFixed(1)}" r="3.2" fill="${cor}" stroke="#fff" stroke-width="1.5"/></svg>` +
      `<p>Pico de ${M.usd(mx)}; em maio/2026, ${M.usd(ult[1])}. Mediana mensal na Steam, outra fonte que não as lojas: não compare com o preço de hoje${o.serieDe ? ', versão ' + M.esc(String(o.serieDe).replace(/^.*\((.*)\)$/, '$1')) : ''}.</p>`;
  }
  function abreFicha(i, foca) {
    const o = M.S[i], f = $('ficha'), cor = M.RAR[o.rar].cor; est.skin = i;
    const kpi = (v, rot) => v == null ? `<div><b class="nd">s/ dado</b><span>${rot}</span></div>` : `<div><b class="${v > 0 ? 'sobe' : 'cai'}">${M.varia(v)}</b><span>${rot}</span></div>`;
    const mxL = Math.max.apply(null, o.lojas.map(p => p || 0));
    const lojas = M.LOJAS.map((n, k) => ({ n, p: o.lojas[k], k })).sort((a, b) => (a.p == null) - (b.p == null) || a.p - b.p)
      .map(l => l.p == null ? `<div class="lj nd"><span>${l.n}</span><span class="tr"></span><span class="v">sem anúncio</span></div>` : `<div class="lj${l.k === o.lojaMin ? ' menor' : ''}"><span>${l.n}</span><span class="tr"><i style="width:${(l.p / mxL * 100).toFixed(1)}%"></i></span><span class="v">${M.usd(l.p)}</span></div>`).join('');
    const rk = [`<li><b>${o.rkPreco}ª</b><span>mais cara das ${M.n(M.N)} skins</span></li>`,
      `<li><b>${o.rkArma}ª</b><span>mais cara das ${o.nArma} ${M.esc(o.arma)}</span></li>`,
      `<li><b>${o.rkVendas}ª</b><span>mais vendida em 90 dias</span></li>`];
    if (o.rkV5) rk.push(`<li><b>${o.rkV5}ª</b><span>que mais valorizou em 5 anos, de ${M.tot.v5} com histórico</span></li>`);
    f.innerHTML = `<button class="fechar" aria-label="Fechar ficha">✕</button>
      <div class="f-img" style="--c:${cor}">${o.img ? `<img alt="${M.esc(o.nome)}" src="${M.IMG + o.img}/360fx360f">` : ''}<div class="placa">${M.esc(o.arma)}<small>${M.esc(o.pintura)}</small></div></div>
      <p class="f-rar" style="--c:${cor}"><i></i>${M.RAR[o.rar].nome}${o.contrabando ? ' (contrabando)' : ''} · ${M.CAT[o.cat]}${o.ano ? ' · ' + o.ano : ''}</p>
      <h2>${M.esc(o.arma)} <span>${M.esc(o.pintura)}</span></h2>
      <p class="f-col">${o.col != null ? M.esc(M.colecoes[o.col]) : 'sem caixa ou coleção no catálogo'}</p>
      <div class="f-preco"><b>${M.usd(o.preco)}</b><span>≈ ${M.brl(o.preco)}</span>
        <small>${M.DESG[o.desg]}, a versão comum mais vendida. ${o.nver > 1 ? 'Entre as ' + o.nver + ' versões à venda vai de ' + M.usd(o.pmin) + ' a ' + M.usd(o.pmax) + '.' : ''}</small></div>
      <div class="f-kpi">${kpi(o.v5, 'em 5 anos<br>até mai/2026')}${kpi(o.v1, 'em 12 meses<br>até mai/2026')}<div><b>${M.n(o.vendas)}</b><span>vendas em<br>90 dias</span></div></div>
      <h3>Preço mês a mês <small>Steam, até mai/2026</small></h3><div class="serie" id="fSerie"><p>Carregando…</p></div>
      <h3>Nas cinco lojas <small>menor anúncio, 22/12/2026</small></h3>${lojas}
      ${o.espalha != null ? `<p class="f-obs">A mais cara pede ${M.pct(o.espalha, true)} sobre a mais barata.</p>` : ''}
      <h3>Posição nos rankings</h3><ul class="rk">${rk.join('')}</ul>
      <div class="f-acoes"><button class="cheio" id="fAchar">Achar no mosaico</button><button id="fCopiar">Copiar link</button></div>`;
    const im = f.querySelector('.f-img img');
    if (im) { let t = false; im.onerror = () => { if (!t) { t = true; im.src = M.IMG + o.img; return; } im.remove(); f.querySelector('.f-img').classList.add('sem'); }; } else f.querySelector('.f-img').classList.add('sem');
    f.hidden = false; f.scrollTop = 0;
    f.querySelector('.fechar').addEventListener('click', fechaFicha);
    $('fAchar').addEventListener('click', () => { if (A.mob) fechaFicha(true); mos.seleciona(i); mos.foca(i, A.mob ? 4 : 3); });
    $('fCopiar').addEventListener('click', e => { const u = location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { e.target.textContent = 'Link copiado'; }, () => { e.target.textContent = 'Copie da barra'; }); });
    M.carregaSeries().then(() => { if (est.skin !== i) return; const s = M.series[i]; $('fSerie').innerHTML = (s && serieSVG(s, o)) || '<p>Sem histórico na Steam para esta skin (facas, luvas e skins de coleção sem caixa não estão na base).</p>'; });
    mos.seleciona(i); escondeDica(); gravaURL();
    if (foca) f.querySelector('.fechar').focus({ preventScroll: true });
  }
  function fechaFicha(mantem) { $('ficha').hidden = true; est.skin = -1; if (mantem !== true) mos.seleciona(-1); gravaURL(); }

  /* ================= tour ================= */
  const PASSOS = [
    { l: 'preco', t: 'Cada ladrilho é uma skin', p: 'São 1.973 skins de Counter-Strike 2, da mais cara à mais barata. A cor é a raridade no jogo. {toque}' },
    { l: 'faixas', t: 'O mural se reorganiza', p: 'Cada lente é uma pergunta. Os mesmos ladrilhos mudam de lugar para responder: aqui, viram colunas por faixa de preço. A maioria é barata.' },
    { l: 'mais-caras', t: 'O topo do mercado', p: 'As dez mais caras sobem ao pódio: rifles lendários, luvas e uma faca, todas acima de US$ 2.500. As outras seguem embaixo, na mesma ordem.' },
    { l: 'sobe-desce', t: 'Cinco anos depois', p: 'Entre as skins com histórico na Steam, quase todas valiam mais em maio de 2026 do que em maio de 2021. As apagadas, embaixo, não têm histórico.' },
    { l: 'caras-vendem', t: 'Cara vende devagar', p: 'Para a direita, mais cara; para cima, mais vendida. O mural escorre ladeira abaixo: o volume está nas skins baratas.' },
    { l: 'loja-barata', t: 'Comparar compensa', p: 'A mesma skin muda de preço de loja para loja. Aqui cada ladrilho vai para a loja que tinha o menor anúncio em 22/12/2026.' },
    { l: 'preco', t: 'Agora é com você', p: 'São 24 perguntas na lista de lentes. Busque a sua skin, filtre por arma ou raridade e use o zoom para chegar perto das imagens.' }
  ];
  let passo = -1;
  function tour(k) {
    const t = $('tour'); passo = k;
    if (k < 0 || k >= PASSOS.length) { t.hidden = true; try { localStorage.setItem('mosaico-tour', '1'); } catch (e) { } return; }
    const p = Object.assign({}, PASSOS[k]); p.p = p.p.replace('{toque}', A.mob ? 'Toque num ladrilho para abrir a ficha; use dois dedos para aproximar.' : 'Passe o mouse para ver quem é quem; clique para abrir a ficha.'); if (!$('ficha').hidden) fechaFicha(); gaveta(false);
    if (lente.id !== p.l || k === 0) poeLente(p.l, true);
    t.innerHTML = `<div class="n">${PASSOS.map((_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}<span style="margin-left:6px">passo ${k + 1} de ${PASSOS.length}</span></div><h4>${p.t}</h4><p>${p.p.replace('24 perguntas', M.lentes.length + ' perguntas').replace('1.973', M.n(M.N))}</p>
      <div class="bt">${k ? '<button class="sec" data-a="-1">Voltar</button>' : ''}<button class="pri" data-a="1">${k === PASSOS.length - 1 ? 'Explorar' : 'Próximo'}</button>${k < PASSOS.length - 1 ? '<button class="pula" data-a="x">Pular tour</button>' : ''}</div>`;
    t.hidden = false;
    t.querySelectorAll('button').forEach(b => b.addEventListener('click', () => tour(b.dataset.a === 'x' ? -1 : k + (+b.dataset.a))));
    t.querySelector('.pri').focus({ preventScroll: true });
  }

  /* ================= gaveta (celular) ================= */
  function gaveta(ab) { const l = $('lado'); if (ab == null) ab = !l.classList.contains('aberto'); l.classList.toggle('aberto', ab); $('puxador').setAttribute('aria-expanded', ab); if (!ab) l.scrollTop = 0; }

  /* ================= URL ================= */
  let calaURL = false;
  function gravaURL() {
    if (calaURL || !lente) return; const p = new URLSearchParams();
    p.set('l', lente.id); if (est.skin >= 0) p.set('s', M.S[est.skin].slug);
    if (est.q) p.set('q', est.q); if (est.arma) p.set('a', est.arma); if (est.rar !== '') p.set('r', est.rar); if (est.preco) p.set('p', est.preco);
    history.replaceState(null, '', '#' + p.toString());
  }
  function leURL(anima) {
    const p = new URLSearchParams(location.hash.slice(1)); calaURL = true;
    est.q = p.get('q') || ''; est.arma = M.armas.includes(p.get('a')) ? p.get('a') : ''; est.rar = /^[0-6]$/.test(p.get('r') || '') ? p.get('r') : ''; est.preco = FAIXAS.some(f => f[0] === p.get('p')) ? p.get('p') : '';
    $('busca').value = est.q; $('fArma').value = est.arma; $('fRar').value = est.rar; $('fPreco').value = est.preco;
    poeLente(p.get('l') || 'preco', anima, true); aplicaFiltros();
    const s = p.get('s'); if (s && M.slug[s] != null) abreFicha(M.slug[s]); else if (!$('ficha').hidden) fechaFicha();
    calaURL = false;
  }

  /* ================= canvas: gestos ================= */
  function gestos(cv) {
    const pts = new Map(); let arrastou = false, ini = null, pin = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p); if (pts.size === 1) { arrastou = false; ini = { x: p.x, y: p.y, t: performance.now() }; } if (pts.size === 2) { const a = [...pts.values()]; pin = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; arrastou = true; } });
    cv.addEventListener('pointermove', e => {
      const p = pos(e);
      if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') { const i = mos.acha(p.x, p.y); mos.passa(i); mostraDica(i); cv.classList.toggle('mao', i >= 0); } return; }
      const ant = pts.get(e.pointerId); pts.set(e.pointerId, p);
      if (pts.size === 1) {
        if (!arrastou && Math.hypot(p.x - ini.x, p.y - ini.y) > 5) { arrastou = true; escondeDica(); cv.classList.add('arrasta'); }
        if (arrastou) mos.move(p.x - ant.x, p.y - ant.y);
      } else if (pts.size === 2 && pin) {
        const a = [...pts.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), cx = (a[0].x + a[1].x) / 2, cy = (a[0].y + a[1].y) / 2;
        if (pin.d > 0) mos.zoom(d / pin.d, cx, cy, false); pin.d = d;
      }
    });
    const solta = e => {
      if (!pts.has(e.pointerId)) return; const p = pos(e); pts.delete(e.pointerId); cv.classList.remove('arrasta'); if (pts.size < 2) pin = null;
      if (e.type === 'pointerup' && !arrastou && pts.size === 0) { const i = mos.acha(p.x, p.y); if (i >= 0) abreFicha(i); else if (!$('ficha').hidden && !A.mob) fechaFicha(); }
    };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pts.size) escondeDica(); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); mos.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022)), p.x, p.y, false); escondeDica(); }, { passive: false });
    cv.addEventListener('dblclick', e => { const p = pos(e); mos.zoom(2.4, p.x, p.y, true); });
    let cur = -1;
    cv.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) { e.preventDefault(); cur = mos.vizinho(cur, d[0], d[1]); mos.passa(cur); mostraDica(cur); }
      else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); abreFicha(cur, true); }
      else if (e.key === '+' || e.key === '=') mos.zoom(1.6, null, null, true); else if (e.key === '-') mos.zoom(1 / 1.6, null, null, true); else if (e.key === '0') mos.vista(1, 0, 0, true);
    });
    cv.addEventListener('blur', () => { cur = -1; escondeDica(); });
  }

  /* ================= início ================= */
  function mede() { const t = mos.mede(); A = { W: t.W, H: t.H, mob: window.innerWidth <= 760 }; }
  async function inicia() {
    await M.carrega(); M.montaLentes();
    $('nSkins').textContent = M.n(M.N); $('sobreN').textContent = M.n(M.N);
    $('sobreDolar').textContent = 'R$ ' + M.dolar[1].toFixed(2).replace('.', ',') + ' em ' + M.dolar[0].split('-').reverse().join('/');
    const cv = $('mosaico'); mos = new M.Mosaico(cv); M.mos = mos;
    pintaLentes(); montaFiltros(); mede(); gestos(cv);
    if (document.fonts && document.fonts.load) { try { await Promise.race([Promise.all([document.fonts.load('600 12px "Bricolage Grotesque Variable"'), document.fonts.load('400 10px "JetBrains Mono"')]), new Promise(r => setTimeout(r, 900))]); } catch (e) { } }
    leURL(true);
    $('app').classList.remove('carregando');
    let tr; window.addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { mede(); mos.arranja(lente.faz(A), false); }, 120); });
    window.addEventListener('hashchange', () => leURL(true));
    $('zMais').addEventListener('click', () => mos.zoom(1.7, null, null, true)); $('zMenos').addEventListener('click', () => mos.zoom(1 / 1.7, null, null, true)); $('zZero').addEventListener('click', () => mos.vista(1, 0, 0, true));
    $('ant').addEventListener('click', () => passoLente(-1)); $('prox').addEventListener('click', () => passoLente(1));
    $('puxador').addEventListener('click', () => gaveta());
    $('btTour').addEventListener('click', () => tour(0));
    $('btSobre').addEventListener('click', () => $('sobre').showModal()); $('fechaSobre').addEventListener('click', () => $('sobre').close());
    $('sobre').addEventListener('click', e => { if (e.target === $('sobre')) $('sobre').close(); });
    $('marca').addEventListener('click', e => { e.preventDefault(); $('limpar').click(); if (!$('ficha').hidden) fechaFicha(); poeLente('preco', true); });
    document.addEventListener('pointerdown', () => { document.body.dataset.modo = 'mouse'; }, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.body.dataset.modo = 'tecla';
      if (e.key === 'Escape') { if (passo >= 0) tour(-1); else if (!$('ficha').hidden) fechaFicha(); else gaveta(false); }
      else if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('ferramentas').classList.add('aberto'); $('busca').focus(); }
      else if ((e.key === '[' || e.key === ']') && document.activeElement.tagName !== 'INPUT') passoLente(e.key === ']' ? 1 : -1);
    });
    let viu = false; try { viu = localStorage.getItem('mosaico-tour') === '1'; } catch (e) { }
    const semTour = new URLSearchParams(location.search).has('semtour');
    if (!viu && !semTour && !location.hash) setTimeout(() => tour(0), 950);
  }
  inicia().catch(e => { console.error(e); $('carga').innerHTML = '<p>Não foi possível carregar os dados. Abra o site por um servidor (http), não direto do arquivo.</p>'; });
})();
