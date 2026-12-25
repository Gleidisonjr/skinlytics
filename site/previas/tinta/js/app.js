/* Skinlytics · Tinta fresca · estado na URL, cabeçalho, busca, ficha, passeio */
'use strict';
(function () {
  const $ = id => document.getElementById(id), C = T.cena, esc = T.esc;
  T.semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  T.est = { p: '01', m: 0, s: null, k: null, f: null, passo: null };
  T.on = {};
  let pronto = false, avisoAberto = false;

  /* ---------- URL ---------- */
  function leURL() {
    const q = new URLSearchParams(location.hash.slice(1)), e = { p: '01', m: null, s: null, k: null, f: null, passo: null, moeda: 'usd' };
    if (T.V[q.get('p')]) e.p = q.get('p');
    if (q.get('m') in T.mesIx) e.m = T.mesIx[q.get('m')];
    if (q.get('s') in T.porId) e.s = T.porId[q.get('s')];
    if (q.get('k') != null && +q.get('k') >= 0 && +q.get('k') < 13) e.k = +q.get('k');
    if (q.get('r') != null && +q.get('r') >= 0 && +q.get('r') < 7) e.f = +q.get('r');
    if (q.get('moeda') === 'brl') e.moeda = 'brl';
    if (q.get('passeio') && +q.get('passeio') >= 1 && +q.get('passeio') <= PASSEIO.length) e.passo = +q.get('passeio') - 1;
    if (e.m == null) e.m = T.V[e.p].mes0();
    return e;
  }
  function hash() {
    const e = T.est, v = T.V[e.p], q = ['p=' + e.p];
    if (v.tempo && e.m !== v.mes0()) q.push('m=' + T.meses[e.m]);
    if (e.s != null) q.push('s=' + T.skins[e.s].id);
    if (e.k != null && v.marcos) q.push('k=' + e.k);
    if (e.f != null) q.push('r=' + e.f);
    if (T.moeda === 'brl') q.push('moeda=brl');
    if (e.passo != null) q.push('passeio=' + (e.passo + 1));
    return '#' + q.join('&');
  }
  function grava(novo) { const h = hash(); if (h === location.hash) return; try { history[novo ? 'pushState' : 'replaceState'](null, '', h); } catch (_) { } }

  /* aplica um estado inteiro (carga, voltar do navegador, passeio) */
  function aplica(e, anima) {
    const mudouVista = e.p !== T.est.p, mudouMoeda = e.moeda !== T.moeda;
    T.moeda = e.moeda; $('moeda').dataset.moeda = T.moeda;
    Object.assign(T.est, { p: e.p, k: e.k, f: e.f, passo: e.passo });
    if (mudouMoeda) C.invalida();
    if (mudouVista || mudouMoeda) C.trocaVista(anima && pronto);
    C.play(false); C.setMes(e.m, anima && !mudouVista);
    C.rastro = e.rastro != null ? e.rastro : -1;
    escolhe(e.s, true);
    pinta();
  }

  /* ---------- cabeçalho ---------- */
  function pinta() {
    const e = T.est, v = T.V[e.p], ai = T.assuntoDe(e.p);
    $('assuntos').innerHTML = '<span class="linha">' + T.ASSUNTOS.map((a, k) => `<button class="ass" type="button" data-a="${k}" ${k === ai ? 'aria-current="true"' : ''}>${a.nome}</button>`).join('') + '<button type="button" class="bPasseio extra">passeio</button><button type="button" class="bFeito extra">como foi feito</button></span>' +
      `<span class="sub">${T.ASSUNTOS[ai].ids.map(id => `<button type="button" data-p="${id}" ${id === e.p ? 'aria-current="true"' : ''} title="${esc(T.V[id].pergunta)}">${T.V[id].curto}</button>`).join('')}</span>`;
    $('pergunta').textContent = v.pergunta;
    document.title = v.pergunta + ' · Skinlytics';
    frase(true);
    $('play').disabled = !v.tempo;
    const lg = $('legenda'); lg.classList.toggle('filtrando', e.f != null);
    lg.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', e.f == null || e.f === k ? 'true' : 'false'));
    bilhete();
    const at = $('assuntos').querySelector('.sub [aria-current]') || $('assuntos').querySelector('.ass[aria-current]');
    if (at && C.geo && C.geo.port) at.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  let fraseAnt = '';
  function frase(forca) {
    const e = T.est, v = T.V[e.p], m = Math.max(0, Math.min(T.M - 1, Math.round(C.abertura ? e.m : C.t)));
    let h = v.frase(v.tempo ? m : T.ULT, e);
    h += ` <button class="cuidado" type="button" aria-expanded="${avisoAberto}">leia com cuidado</button>`;
    if (avisoAberto) h += `<span class="aviso">${esc(T.aviso(e.p))}</span>`;
    if (h !== fraseAnt || forca) { fraseAnt = h; $('frase').innerHTML = h; }
  }
  $('frase').addEventListener('click', ev => { if (ev.target.closest('.cuidado')) { avisoAberto = !avisoAberto; frase(true); $('frase').querySelector('.cuidado').focus(); } });
  $('assuntos').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const id = b.dataset.p || T.ASSUNTOS[+b.dataset.a].ids[0];
    vaiPara(id); const novo = $('assuntos').querySelector(b.dataset.p ? `[data-p="${id}"]` : `[data-a="${b.dataset.a}"]`); if (novo) novo.focus();
  });
  function vaiPara(id, extra) {
    if (id === T.est.p && !extra) return;
    C.pulaAbertura(); avisoAberto = false;
    const v = T.V[id], ant = T.V[T.est.p];
    // o mês viaja junto quando as duas vistas têm tempo; senão vai para o mês padrão da nova
    const m = extra && extra.m != null ? extra.m : (v.tempo && ant.tempo && T.est.m !== ant.mes0() ? T.est.m : v.mes0());
    aplica(Object.assign({ p: id, m, s: T.est.s, k: null, f: T.est.f, passo: T.est.passo, moeda: T.moeda }, extra || {}), true);
    grava(true);
  }
  T.vaiPara = vaiPara;

  /* ---------- legenda que filtra ---------- */
  function legenda() {
    $('legenda').innerHTML = T.RAR.slice(0, 7).map((r, k) => `<button type="button" data-r="${k}" aria-pressed="true" class="r${k}"><u style="background:${r.c}"></u>${r.n}</button>`).join('');
    $('legenda').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const k = +b.dataset.r; T.est.f = T.est.f === k ? null : k; C.sujo = true; pinta(); grava(true); });
  }

  /* ---------- moeda ---------- */
  $('moeda').addEventListener('click', () => { T.moeda = T.moeda === 'usd' ? 'brl' : 'usd'; $('moeda').dataset.moeda = T.moeda; C.invalida(); C.trocaVista(true); pinta(); if (T.est.s != null) ficha(T.est.s, true); grava(true); });

  /* ---------- busca ---------- */
  let achados = [], cursor = -1;
  function procura() {
    const q = T.semAcento($('busca').value).split(/\s+/).filter(Boolean), ul = $('achados');
    if (!q.length) { ul.hidden = true; $('busca').setAttribute('aria-expanded', 'false'); achados = []; return; }
    achados = []; for (const s of T.skins) { if (q.every(t => s.busca.includes(t))) { achados.push(s.i); if (achados.length >= 7) break; } }
    cursor = achados.length ? 0 : -1;
    ul.innerHTML = achados.length ? achados.map((i, n) => { const s = T.skins[i]; return `<li role="option" id="ach${n}" data-i="${i}" aria-selected="${n === cursor}"><u style="background:${T.RAR[s.rar].c}"></u>${esc(s.rot)}<span>${s.preco ? T.din(s.preco, T.ULT) : 'sem preço'}</span></li>`; }).join('')
      : '<li class="nada">nenhuma skin com esse nome</li>';
    ul.hidden = false; $('busca').setAttribute('aria-expanded', 'true');
  }
  function marca() { $('achados').querySelectorAll('li[data-i]').forEach((li, n) => li.setAttribute('aria-selected', n === cursor)); $('busca').setAttribute('aria-activedescendant', cursor >= 0 ? 'ach' + cursor : ''); }
  function fechaBusca() { $('achados').hidden = true; $('busca').setAttribute('aria-expanded', 'false'); }
  $('busca').addEventListener('input', procura);
  $('busca').addEventListener('focus', () => { C.pulaAbertura(); if ($('busca').value) procura(); });
  $('busca').addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' && achados.length) { cursor = (cursor + 1) % achados.length; marca(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp' && achados.length) { cursor = (cursor - 1 + achados.length) % achados.length; marca(); ev.preventDefault(); }
    else if (ev.key === 'Enter' && cursor >= 0) { pega(achados[cursor]); ev.preventDefault(); }
    else if (ev.key === 'Escape') { fechaBusca(); $('busca').blur(); }
  });
  $('achados').addEventListener('pointerdown', ev => { const li = ev.target.closest('li[data-i]'); if (li) { ev.preventDefault(); pega(+li.dataset.i); } });
  $('busca').addEventListener('blur', () => setTimeout(fechaBusca, 120));
  function pega(i) { fechaBusca(); $('busca').value = T.skins[i].rot; $('busca').blur(); escolhe(i); grava(true); }

  /* ---------- ficha: a gota se abre ---------- */
  let fichas = null, versoes = null, fichaDe = -1;
  const carregaFichas = () => fichas || (fichas = fetch('dados/fichas.json').then(r => r.json()).catch(() => null));
  const carregaVersoes = () => versoes || (versoes = fetch('dados/versoes.json').then(r => r.json()).catch(() => null));
  function escolhe(i, calado) {
    T.est.s = i; C.sel = i == null ? -1 : i; C.sujo = true;
    if (i == null) { $('ficha').hidden = true; $('ficha').innerHTML = ''; T.fichaCx = null; fichaDe = -1; return; }
    C.rastro = -1; ficha(i);
  }
  function borrao(s) { // desenho de reserva: uma mancha própria de cada skin, na tinta da raridade
    let h = 0; for (const c of s.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296, cor = T.RAR[s.rar].c; let o = '';
    for (let k = 0; k < 7; k++) { const x = 40 + rnd() * 110, y = 34 + rnd() * 60, r = 12 + rnd() * 30; o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${cor}" fill-opacity=".5"/>`; }
    for (let k = 0; k < 5; k++) o += `<circle cx="${(20 + rnd() * 150).toFixed(1)}" cy="${(14 + rnd() * 100).toFixed(1)}" r="${(1.5 + rnd() * 4).toFixed(1)}" fill="${cor}" fill-opacity=".7"/>`;
    return `<svg viewBox="0 0 190 128" aria-hidden="true" style="mix-blend-mode:multiply">${o}</svg>`;
  }
  function mancha(s, tinta) { // o fundo da ficha é uma mancha própria da skin, não um cartão
    let h = 7; for (const c of s.id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296, f = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], pts = [], n = 48;
    for (let k = 0; k < n; k++) { const t = k / n * 6.2832, c = Math.cos(t), sn = Math.sin(t), e = 2 / 5.2;
      const w = 1 + 0.022 * Math.sin(3 * t + f[0]) + 0.016 * Math.sin(5 * t + f[1]) + 0.012 * Math.sin(9 * t + f[2]);
      pts.push([50 + 50 * Math.sign(c) * Math.pow(Math.abs(c), e) * w * 0.965, 50 + 50 * Math.sign(sn) * Math.pow(Math.abs(sn), e) * w * 0.965]); }
    let d = 'M' + pts[0][0].toFixed(2) + ' ' + pts[0][1].toFixed(2);
    for (let k = 0; k < n; k++) { const p0 = pts[(k - 1 + n) % n], p1 = pts[k], p2 = pts[(k + 1) % n], p3 = pts[(k + 2) % n];
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(2) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(2) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(2) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(2) + ' ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2); }
    return `<svg class="mancha" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}Z" fill="${tinta}"/></svg>`;
  }
  function vidaSVG(s) {
    const W = 300, H = 50, M = T.M, n = T.nas[s.i]; let mx = 0, mn = Infinity, rec = -1;
    for (let m = n; m < M; m++) { const p = T.P[s.i * M + m]; if (p > 0) { if (p > mx) { mx = p; rec = m; } if (p < mn) mn = p; } }
    if (rec < 0) return '';
    const lo = Math.log10(mn * 0.85), hi = Math.log10(mx * 1.1), x = m => (m - n) / Math.max(1, M - 1 - n) * W, y = p => H - (Math.log10(p) - lo) / (hi - lo) * H;
    let d = '', pen = false; for (let m = n; m < M; m++) { const p = T.P[s.i * M + m]; if (p > 0) { d += (pen ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(p).toFixed(1); pen = true; } else pen = false; }
    const cor = T.RAR[s.rar].e, ult = T.fim[s.i], a0 = T.meses[n].slice(0, 4), ancR = x(rec) > W * 0.7 ? 'end' : x(rec) < W * 0.3 ? 'start' : 'middle';
    return `<svg class="vida" viewBox="0 -14 ${W} ${H + 30}" role="img" aria-label="Preço mês a mês desde ${a0}">
      <path d="${d}" fill="none" stroke="${cor}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${x(rec).toFixed(1)}" cy="${y(mx).toFixed(1)}" r="4" fill="#16181D"/><text x="${x(rec).toFixed(1)}" y="${(y(mx) - 8).toFixed(1)}" text-anchor="${ancR}" style="font-weight:800;fill:#16181D">${T.din(mx, rec)} em ${T.mesNome(rec)}</text>
      <circle cx="${x(ult).toFixed(1)}" cy="${y(T.P[s.i * M + ult]).toFixed(1)}" r="4" fill="#FF5A1F" stroke="#16181D" stroke-width="1.5"/>
      <text x="0" y="${H + 14}">${a0}</text><text x="${W}" y="${H + 14}" text-anchor="end">${T.meses[M - 1].slice(0, 4)}</text></svg>`;
  }
  const SIG = { 'Nova de Fábrica': 'NF', 'Pouco Usada': 'PU', 'Testada em Campo': 'TC', 'Bem Desgastada': 'BD', 'Veterana de Guerra': 'VG' };
  async function versoesSVG(s) {
    const V = await carregaVersoes(); if (!V) return '';
    const sk = V.skins[s.i], M = T.M; if (!sk) return '';
    let buf; try { buf = await (await fetch(`dados/versoes/${String(sk.bloco).padStart(2, '0')}.bin`)).arrayBuffer(); } catch (_) { return ''; }
    const itens = [];
    for (const [des, tipo, ini, n, byte] of sk.versoes) { if (ini + n < M) continue; const q = new Uint16Array(buf, byte, n)[n - 1]; if (q) itens.push({ des, tipo, p: Math.exp(q / 4000) / 1000 }); }
    if (itens.length < 2) return '';
    const tipos = ['Normal', 'StatTrak', 'Souvenir'].filter(t => itens.some(i => i.tipo === t)), W = 300, LH = 26, X0 = 62;
    const lo = Math.log10(Math.min(...itens.map(i => i.p)) * 0.8), hi = Math.log10(Math.max(...itens.map(i => i.p)) * 1.25), x = p => X0 + (Math.log10(p) - lo) / (hi - lo) * (W - X0 - 8);
    const cor = T.RAR[s.rar]; let o = '';
    tipos.forEach((t, k) => { const yy = k * LH + 12; o += `<text x="0" y="${yy + 4}">${t}</text><line x1="${X0}" x2="${W}" y1="${yy}" y2="${yy}" stroke="#16181D" stroke-opacity=".18"/>`;
      let ux = -99; itens.filter(i => i.tipo === t).sort((a, b) => a.p - b.p).forEach((i, n) => { const cx = x(i.p), ref = i.des === s.desgaste && t === 'Normal', sg = SIG[i.des] || '';
        o += `<circle cx="${cx.toFixed(1)}" cy="${yy}" r="${ref ? 5.5 : 4.2}" fill="${ref ? '#FF5A1F' : cor.c}" ${ref ? 'stroke="#16181D" stroke-width="1.5"' : 'fill-opacity=".85"'}><title>${i.des} ${t}: ${T.din(i.p, T.ULT)}</title></circle>`;
        if (sg && cx - ux > 17) { o += `<text x="${cx.toFixed(1)}" y="${yy - 8}" text-anchor="middle" style="font-size:9.5px">${sg}</text>`; ux = cx; } }); });
    const mn = Math.min(...itens.map(i => i.p)), mx = Math.max(...itens.map(i => i.p));
    return `<h3>${itens.length} versões com preço <span>de ${T.din(mn, T.ULT)} a ${T.din(mx, T.ULT)}</span></h3><svg class="vers" viewBox="0 -4 ${W} ${tipos.length * LH + 4}" role="img" aria-label="Preço de cada versão">${o}</svg>`;
  }
  async function ficha(i, semAnim) {
    const s = T.skins[i], el = $('ficha'), cor = T.RAR[s.rar], M = T.M, ult = T.fim[i];
    fichaDe = i;
    const p = ult >= 0 ? T.P[i * M + ult] : null, lojas = T.extra.lojas[i];
    let lj = '';
    if (lojas && lojas.some(x => x)) { let mn = Infinity; lojas.forEach(x => { if (x && x < mn) mn = x; });
      lj = `<h3>Nas lojas <span>anúncio mais barato em ${T.extra.lojas_dia}</span></h3><ul class="lojas">${lojas.map((x, k) => x ? `<li class="${x === mn ? 'menor' : ''}">${T.extra.lojas_nomes[k]} <b>${T.din(x, T.ULT)}</b></li>` : '').join('')}</ul>`; }
    const v1 = s.var1 == null ? '' : `<span>${s.var1 >= 0 ? 'subiu' : 'caiu'} ${T.pct(s.var1, 0)} em um ano</span>`;
    const tinta = mistura(cor.c, 0.16); T.fichaCor = tinta;
    el.style.setProperty('--fundo', tinta);
    el.innerHTML = `${mancha(s, tinta)}<button class="fecha" type="button">fechar</button>
      <div class="topo"><div class="foto">${borrao(s)}</div><div><h2>${esc(s.rot)}</h2>
      <p class="de"><i class="r${s.rar}">${cor.n}</i> · ${esc(s.origem || s.cat)} · desde ${T.mesNome(Math.max(0, T.nas[i]))}</p></div></div>
      <p class="preco"><b>${p ? T.din(p, ult) : 'sem preço'}</b>${v1}</p>
      <p class="nota">${esc(s.desgaste || '')}${s.desgaste ? ', ' : ''}na Steam, ${T.mesNome(Math.max(0, ult))}</p>
      <h3>Vida do preço <span>recorde em preto, hoje em laranja</span></h3>${vidaSVG(s)}
      <div class="vs"></div>${lj}`;
    el.hidden = false;
    coloca(semAnim);
    el.querySelector('.fecha').addEventListener('click', () => { escolhe(null); grava(true); $('cena').focus(); });
    carregaFichas().then(F => { if (!F || fichaDe !== i || !F.fotos[i]) return; const img = new Image(); img.alt = 'Foto da ' + s.rot; img.decoding = 'async';
      img.onload = () => { if (fichaDe !== i) return; const cx = el.querySelector('.foto'); if (!cx) return; cx.appendChild(img); cx.classList.add('tem'); requestAnimationFrame(() => img.classList.add('ok')); };
      img.src = F.base + F.fotos[i] + '/256fx192f'; });
    versoesSVG(s).then(h => { if (fichaDe === i && h) { const d = el.querySelector('.vs'); if (d) d.innerHTML = h; coloca(true); } });
  }
  function mistura(hex, f) { const n = parseInt(hex.slice(1), 16), p = [250, 250, 247], c = [n >> 16, (n >> 8) & 255, n & 255]; return 'rgb(' + c.map((x, k) => Math.round(p[k] + (x - p[k]) * f)).join(',') + ')'; }
  function coloca(semAnim) { // a ficha nasce do lugar da gota e se acomoda no lado oposto ao rastro dela
    const el = $('ficha'), i = T.est.s; if (i == null || !C.geo || el.hidden) return;
    const g = C.geo, a = C.pos(i), w = el.offsetWidth, h = el.offsetHeight;
    if (semAnim) el.style.animation = 'none';
    if (g.port) { el.style.setProperty('--ox', Math.round(a.x) + 'px'); T.fichaCx = null; return; }
    const cm = C.centroDe ? C.centroDe(i) : a.x, meio = (g.X0 + g.X1) / 2;
    const esq = Math.abs(cm - meio) > 60 ? cm > meio : a.x > meio;
    const x = Math.max(8, esq ? g.X0 - 44 : g.X1 - w + 34), y = Math.round(Math.max(g.Y1 - 46, Math.min(innerHeight - h - 12, a.y - h * 0.45)));
    el.style.left = Math.round(x) + 'px'; el.style.top = y + 'px';
    el.style.setProperty('--ox', Math.round(a.x - x) + 'px'); el.style.setProperty('--oy', Math.round(a.y - y) + 'px');
    T.fichaCx = { x, y, w, h, esq }; C.sujo = true;
  }

  /* ---------- palco da fila: foto, nome e valor dos primeiros lugares ---------- */
  T.on.fila = async lista => {
    const el = $('palco'); if (!lista) { el.hidden = true; el.innerHTML = ''; return; }
    const port = C.geo.port;
    el.innerHTML = lista.map(x => { const s = T.skins[x.i], sl = x.s;
      return `<button type="button" class="pf" data-i="${x.i}" title="${esc(x.ver || s.desgaste || '')}" style="left:${sl.x.toFixed(0)}px;top:${sl.y.toFixed(0)}px;width:${sl.w.toFixed(0)}px;height:${sl.h.toFixed(0)}px;--fh:${sl.fh.toFixed(0)}px">
        <span class="foto">${borrao(s)}</span><span class="tx"><b>${x.k + 1}º ${esc(s.rot)}</b><span>${x.val}</span></span></button>`; }).join('');
    el.hidden = false;
    const F = await carregaFichas(); if (!F) return;
    el.querySelectorAll('.pf').forEach(b => { const i = +b.dataset.i; if (!F.fotos[i]) return; const img = new Image(); img.alt = ''; img.decoding = 'async';
      img.onload = () => { const cx = b.querySelector('.foto'); if (cx && b.isConnected) { cx.appendChild(img); cx.classList.add('tem'); } }; img.src = F.base + F.fotos[i] + '/256fx192f'; });
  };
  $('palco').addEventListener('click', ev => { const b = ev.target.closest('.pf'); if (b) { escolhe(+b.dataset.i); grava(true); } });

  /* ---------- passeio guiado ---------- */
  const PASSEIO = [
    { t: 'Cada gota é uma skin: à direita, as caras; no alto, as que mais vendem.', e: () => ({ p: '01', m: T.CHEIO }) },
    { t: 'Puxe uma gota: ela anda pelo próprio rastro e o mercado inteiro vai junto.', e: () => ({ p: '01', m: T.mesIx['2016-06'], rastro: T.skins.findIndex(s => s.rot === 'AK-47 Redline') }) },
    { t: 'Troque a pergunta e a mesma tinta escorre para outro lugar.', e: () => ({ p: '16', m: T.ULT }) },
    { t: 'Abaixo da linha, a skin vale menos que um ano antes.', e: () => ({ p: '11', m: T.ULT }) },
    { t: 'Na fila, as campeãs vão para a frente.', e: () => ({ p: '08', m: T.ULT }) },
    { t: 'Agora ache a sua.', e: () => ({ p: '01', m: T.CHEIO }), foco: true }];
  function bilhete() {
    const el = $('bilhete'), k = T.est.passo; document.body.classList.toggle('passeando', k != null); if (k == null) { el.hidden = true; return; }
    const ult = k === PASSEIO.length - 1;
    el.innerHTML = `<span class="n">${k + 1} de ${PASSEIO.length}</span>${PASSEIO[k].t}<span class="bt"><button type="button" class="segue">${ult ? 'terminar' : 'seguir'}</button>${ult ? '' : '<button type="button" class="sai">sair</button>'}</span>`;
    el.hidden = false;
  }
  function passo(k) {
    C.pulaAbertura(); $('convite').hidden = true;
    if (k == null || k >= PASSEIO.length) { T.est.passo = null; bilhete(); grava(true); if (k != null) $('busca').focus(); return; }
    const st = PASSEIO[k].e();
    aplica(Object.assign({ s: null, k: null, f: null, moeda: T.moeda, passo: k }, st), true); grava(true);
    const bt = $('bilhete').querySelector('.segue'); if (bt) bt.focus({ preventScroll: true });
  }
  $('bilhete').addEventListener('click', ev => { if (ev.target.closest('.segue')) passo(T.est.passo + 1); else if (ev.target.closest('.sai')) passo(null); });
  document.addEventListener('click', ev => { if (ev.target.closest('#bPasseio, .bPasseio')) passo(0); if (ev.target.closest('#bFeito, .bFeito')) $('feito').showModal(); });
  $('feito').addEventListener('click', ev => { if (ev.target === $('feito')) $('feito').close(); });

  /* ---------- recado curto ---------- */
  let recT = 0;
  function recado(txt) { const el = $('recado'); el.textContent = txt; el.hidden = false; clearTimeout(recT); recT = setTimeout(() => el.hidden = true, 2200); }

  /* ---------- ligações com a cena ---------- */
  T.on.mes = () => { if (pronto) frase(); };
  T.on.soltou = () => grava(false);
  T.on.escolhe = i => { escolhe(i); grava(true); };
  T.on.vazio = () => { if (T.est.s != null) { escolhe(null); grava(true); } };
  T.on.marco = k => { T.est.k = k; C.setMes(T.mesIx[T.A['24'].dados.itens[k].ate], true); frase(true); grava(true); };
  T.on.semTempo = () => recado('aqui o tempo está parado: a conta é de um dia só');
  T.on.pegou = () => { $('convite').hidden = true; try { sessionStorage.setItem('tinta-puxou', '1'); } catch (_) { } };
  T.on.toque = () => { if (convT) { clearTimeout(convT); convT = 0; } };
  let convT = 0, convI = -1;
  T.on.abriu = () => convida();
  function convida() {
    let ja = false; try { ja = sessionStorage.getItem('tinta-puxou'); } catch (_) { }
    if (ja || T.est.p !== '01' || T.est.s != null || T.est.passo != null) return;
    const m = T.est.m, cand = []; // a gota do convite: antiga, das que mais giram, com o rastro mais comprido
    for (let i = 0; i < T.N; i++) if (T.nas[i] < m - 96 && T.P[i * T.M + m] > 0) cand.push(i);
    cand.sort((x, y) => T.D[y * T.M + m] - T.D[x * T.M + m]);
    let best = -1, bl = 0; for (const i of cand.slice(0, 40)) { const l = C.extensao(i); if (l > bl) { bl = l; best = i; } }
    if (best < 0) return;
    convI = best; C.rastro = best; C.sujo = true; $('convite').hidden = false; posConvite();
  }
  function posConvite() { if ($('convite').hidden || convI < 0) return; const p = C.pos(convI), port = C.geo.port; $('convite').style.transform = `translate(${Math.round(p.x - (port ? 120 : 4))}px, ${Math.round(p.y + p.r + (port ? 14 : 10))}px)`; }
  T.on.quadro = () => { posConvite(); if (T.est.s != null && !$('ficha').hidden && C.trans) coloca(true); };

  /* ---------- teclado ---------- */
  document.addEventListener('keydown', ev => {
    if (ev.target.tagName === 'INPUT' || $('feito').open) return;
    const v = T.V[T.est.p];
    if (ev.key === '/') { $('busca').focus(); ev.preventDefault(); }
    else if (ev.key === 'Escape') { if (T.est.s != null) { escolhe(null); grava(true); } else if (T.est.passo != null) passo(null); }
    else if (ev.target.tagName === 'BUTTON' && (ev.key === ' ' || ev.key === 'Enter')) return;
    else if (ev.key === ' ') { C.pulaAbertura(); if (v.tempo) C.play(!C.tocando); else T.on.semTempo(); ev.preventDefault(); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      C.pulaAbertura(); if (!v.tempo) { T.on.semTempo(); return; }
      const d = (ev.key === 'ArrowLeft' ? -1 : 1) * (ev.shiftKey || v.porAno ? 12 : 1); C.play(false); C.setMes(T.est.m + d, true); grava(false); ev.preventDefault();
    }
  });
  $('play').addEventListener('click', () => { C.pulaAbertura(); C.play(!C.tocando); if (!C.tocando) grava(false); });
  addEventListener('popstate', () => { aplica(leURL(), true); });
  addEventListener('hashchange', () => { if (hash() !== location.hash) aplica(leURL(), true); });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { C.redimensiona(); coloca(true); }, 60); });

  /* ---------- começo ---------- */
  (async function () {
    try {
      await T.carrega(); T.montaVistas();
      await Promise.all([document.fonts.load('800 60px Bricolage'), document.fonts.load('600 12px Hanken'), document.fonts.load('700 13px Hanken')]).catch(() => { });
    } catch (err) { $('pergunta').textContent = 'Não deu para carregar os dados.'; $('frase').textContent = 'Recarregue a página.'; console.error(err); return; }
    legenda();
    const e = leURL(), limpo = !location.hash;
    T.moeda = e.moeda; $('moeda').dataset.moeda = T.moeda;
    Object.assign(T.est, { p: e.p, m: e.m, k: e.k, f: e.f, passo: e.passo });
    pinta();
    C.inicia($('cena'));
    C.t = e.m;
    pronto = true;
    if (e.s != null) requestAnimationFrame(() => requestAnimationFrame(() => escolhe(e.s)));
    if (limpo && !T.semMovimento) C.abre(); else if (limpo) convida();
    document.documentElement.dataset.pronto = '1';
    carregaFichas();
  })();
  T.passo = passo; T.escolhe = escolhe;
})();
