/* Skinlytics · painel lateral: resposta da lente, ficha da skin e resumo da arma */
'use strict';
const Painel = {
  /* ---------- LENTE ---------- */
  lente(app) {
    const {D, E} = app, l = app.lenteAtual(), fx = app.faixas, c = D.c, v = app.valores, at = app.ativo;
    const k = fx.cores.length, conta = new Array(k).fill(0); let sd = 0, tot = 0;
    for (let i = 0; i < v.length; i++) if (at[i]) { tot++; const f = faixaDe(l, v[i]); if (f < 0) sd++; else conta[f]++; }
    const mx = Math.max(...conta, 1), filtrado = tot < v.length, idx = D.lentes.indexOf(l);
    let h = `<div class="p-cab"><span class="olho">${esc(l.grupo)} · lente ${idx + 1} de ${D.lentes.length}</span>
      <div class="p-nav"><button class="ic" data-lente-rel="-1" aria-label="Lente anterior">‹</button><button class="ic" data-lente-rel="1" aria-label="Próxima lente">›</button></div></div>
      <h2>${esc(l.titulo)}</h2><p class="resposta">${F.frase(l.frase)}</p>`;
    if (filtrado) h += `<p class="aviso">Filtro ativo: os gráficos abaixo contam ${F.n(tot)} de ${F.n(v.length)} skins. A frase vale para o mapa inteiro.</p>`;
    // legenda que também é histograma
    if (l.tipo === 'cat') {
      h += `<h3>Legenda <small>skins por categoria${l.resumo === 'preco' ? ' e preço mediano' : ''}</small></h3><div class="leg-cat">`;
      const ordem = l.cores === 'raridade' ? [...fx.cores.keys()].filter(f => conta[f] || f < 7) : [...fx.cores.keys()];
      for (const f of ordem) {
        let extra = '';
        if (l.resumo === 'preco') { const ps = []; for (let i = 0; i < v.length; i++) if (at[i] && v[i] === f) ps.push(c.preco[i]); extra = ps.length ? F.din(mediana(ps), true) : '–'; }
        else extra = tot ? F.pct(conta[f] / tot, 0, false) : '–';
        h += `<button class="lc" data-faixa="${f}"><i style="background:${fx.cores[f]}"></i><span>${esc(fx.rotulos[f])}</span><em><u style="width:${conta[f] / mx * 100}%;background:${fx.cores[f]}"></u></em><b>${F.n(conta[f])}</b><s>${extra}</s></button>`;
      }
      h += `</div>`;
    } else {
      h += `<h3>Legenda <small>quantas skins em cada faixa${fx.un ? ' · ' + fx.un : ''}</small></h3><div class="histo" style="--k:${k}">`;
      for (let f = 0; f < k; f++) h += `<button class="hc" data-faixa="${f}" aria-label="${esc(fx.rotulos[f])}: ${F.n(conta[f])} skins"><b>${F.n(conta[f])}</b><i style="height:${Math.max(conta[f] / mx * 100, conta[f] ? 2 : 0)}%;background:${fx.cores[f]}"></i><span>${esc(fx.rotulos[f])}</span></button>`;
      h += `</div><p class="unidade">${esc(l.unidade)}${sd ? ` · <span class="sd"><i></i>${F.n(sd)} sem dado${l.hist ? ' (sem histórico na Steam)' : ''}</span>` : ''}</p>`;
    }
    if (l.tipo === 'cat') h += `<p class="unidade">${esc(l.unidade)}</p>`;
    // top 5
    const dir = l.tipo === 'cat' ? 'preco' : (E.dir || l.top), campo = dir === 'preco' ? c.preco : v, piso = dir === 'preco' ? 0 : (l.piso_vendas || 0), pisoP = dir === 'preco' ? 0 : (l.piso_preco || 0);
    let ids = []; for (let i = 0; i < v.length; i++) if (at[i] && campo[i] != null && v[i] != null && c.vendas[i] >= piso && c.preco[i] >= pisoP) ids.push(i);
    ids.sort((a, b) => dir === 'menores' ? campo[a] - campo[b] : campo[b] - campo[a]); const top = ids.slice(0, 5);
    const troca = l.tipo !== 'cat' && l.top !== 'preco';
    h += `<h3>${dir === 'preco' ? 'As 5 mais caras' : dir === 'menores' ? 'As 5 menores' : 'As 5 maiores'}${filtrado ? ' <small>no filtro</small>' : ''}
      ${troca ? `<span class="seg"><button data-dir="maiores" aria-pressed="${dir === 'maiores'}">maiores</button><button data-dir="menores" aria-pressed="${dir === 'menores'}">menores</button></span>` : ''}</h3><ol class="top">`;
    const vmax = Math.max(...top.map(i => Math.abs(campo[i])), 1e-9);
    for (const i of top) {
      const f = faixaDe(l, v[i]);
      h += `<li><button data-skin="${i}">${mini(D, i)}<span class="t-n"><b>${esc(D.armas[c.a[i]])}</b> ${esc(D.p[i])}</span><span class="t-v">${dir === 'preco' ? F.din(c.preco[i], true) : F.val(l, v[i], true)}</span><em><u style="width:${Math.abs(campo[i]) / vmax * 100}%;background:${fx.cores[f] || COR.semdado}"></u></em></button></li>`;
    }
    if (!top.length) h += `<li class="vazio">Nenhuma skin com dado neste filtro.</li>`;
    h += `</ol>`;
    if (piso && dir !== 'preco') h += `<p class="unidade">Ranking só com skins de ${piso} vendas ou mais em 90 dias${pisoP ? ' e preço de ' + F.din(pisoP) + ' ou mais' : ''}, para evitar preços soltos.</p>`;
    // por tipo de arma e por raridade: mediana (ou composição) de cada grupo
    const cs = l.cortes || [1], d0 = Math.log(cs[0] / 4), d1 = Math.log(cs[cs.length - 1] * 4), pl = x => lim((Math.log(Math.max(x, 1e-9)) - d0) / (d1 - d0), 0, 1) * 100;
    const fita = fx.log ? fx.cores.map((cor, f) => { const a = f ? pl(cs[f - 1]) : 0, b = f < k - 1 ? pl(cs[f]) : 100; return `<u style="left:${a}%;width:${b - a}%;background:${cor}"></u>`; }).join('') : '';
    const grupos = (titulo, de, nomes, attr, ponto) => {
      const G = nomes.map(() => []); for (let i = 0; i < v.length; i++) if (at[i] && v[i] != null) { const g = de(i); if (G[g]) G[g].push(v[i]); }
      let s = `<h3>${titulo} <small>${l.tipo === 'cat' ? 'composição' : 'mediana'}</small></h3><div class="tipos">`;
      const rot = (g) => `<span>${ponto ? `<i style="background:${ponto[g]}"></i>` : ''}${esc(nomes[g])}</span>`;
      if (l.tipo === 'cat') {
        G.forEach((vals, g) => { if (!vals.length) return; const cc = new Array(k).fill(0); vals.forEach(x => cc[x]++);
          s += `<button class="tp" ${attr}="${g}">${rot(g)}<em class="pilha">${cc.map((q, f) => q ? `<u title="${esc(fx.rotulos[f])}: ${F.n(q)}" style="flex:${q};background:${fx.cores[f]}"></u>` : '').join('')}</em><b>${F.n(vals.length)}</b></button>`; });
        return s + `</div>`;
      }
      const meds = G.map(a => a.length >= 3 ? mediana(a) : null), ok = meds.filter(m => m != null), lo = Math.min(0, ...ok), hi = Math.max(0, ...ok), ano = l.fmt === 'ano';
      const esc_ = m => ano ? (m - 2012) / 14 : (m - lo) / ((hi - lo) || 1), z = ano ? 0 : esc_(0);
      meds.forEach((m, g) => {
        if (m == null) { if (!ponto || G[g].length || g < 7) s += `<button class="tp" ${attr}="${g}">${rot(g)}<em class="sdl"></em><b class="mudo">sem dado</b></button>`; return; }
        if (fx.log) { s += `<button class="tp" ${attr}="${g}">${rot(g)}<em class="fita">${fita}<q class="bola" style="left:${pl(m)}%"></q></em><b>${F.val(l, m, true)}</b></button>`; return; }
        const p = esc_(m), a = Math.min(p, z), w = Math.abs(p - z);
        s += `<button class="tp" ${attr}="${g}">${rot(g)}<em><u style="left:${a * 100}%;width:${Math.max(w * 100, .8)}%;background:${fx.cores[faixaDe(l, m)]}"></u>${lo < 0 ? `<q style="left:${z * 100}%"></q>` : ''}</em><b>${F.val(l, ano ? Math.round(m) : m, true)}</b></button>`;
      });
      return s + `</div>`;
    };
    h += grupos('Por tipo de arma', i => D.arma_cat[c.a[i]], D.cats.slice(0, 6), 'data-cont');
    if (l.id !== 'raridade') h += grupos('Por raridade', i => c.g[i], D.rars.slice(0, 7), 'data-rar', COR.raridade);
    if (fx.log) h += `<p class="unidade">A fita repete as faixas da legenda; o ponto marca a mediana do grupo.</p>`;
    h += `<p class="unidade">Toque num tipo para ir até ele no mapa, ou numa raridade para filtrar.</p>`;
    h += `<p class="p-links"><button class="link" data-tour>Refazer o tour</button><button class="link" data-sobre>Sobre os dados</button><button class="link so-cel" data-troca-moeda>Ver em ${F.moeda === 'brl' ? 'US$' : 'R$'}</button></p>`;
    return h;
  },

  /* ---------- FICHA DA SKIN ---------- */
  skin(app, i) {
    const {D} = app, c = D.c, l = app.lenteAtual(), a = c.a[i], rar = c.g[i], cor = COR.raridade[rar];
    const mesma = app.mapa.armas[a].ids, rk = (campo, ids) => 1 + ids.filter(j => c[campo][j] > c[campo][i]).length, todos = [...c.preco.keys()];
    const u = D.img ? D.img.pre + D.img.u[i] : '';
    let h = `<div class="p-cab"><button class="volta" data-volta>‹ ${esc(l.titulo)}</button><button class="ic" data-copia aria-label="Copiar link desta skin" title="Copiar link">⧉</button></div>
      <div class="f-img" style="--rar:${cor}">${u ? `<img src="${u}/360fx360f" data-b="${u}" alt="Imagem da skin ${esc(D.armas[a])} ${esc(D.p[i])}" onerror="if(this.dataset.b&&this.src!==this.dataset.b){this.src=this.dataset.b;this.dataset.b=''}else{this.remove()}">` : ''}<span class="f-sub" aria-hidden="true"><i></i></span></div>
      <p class="f-rar"><i style="background:${cor}"></i>${esc(D.rars[rar])}<span> · ${esc(D.cats[D.arma_cat[a]])}${c.ano[i] ? ' · lançada em ' + c.ano[i] : ''}</span></p>
      <h2 class="f-nome"><button class="link-arma" data-arma="${a}">${esc(D.armas[a])}</button> <span>|</span> ${esc(D.p[i])}</h2>
      ${c.col[i] != null ? `<p class="f-col">${esc(D.colecoes[c.col[i]].replace(/^The /, '').replace(/ Collection$/, ''))} · coleção</p>` : ''}
      <div class="f-preco"><div><b>${F.din(c.preco[i])}</b><span>${esc(DESG[c.des[i]])} · mediana das lojas em 22/12/2026</span></div></div>
      <div class="selos">
        ${c.var30[i] != null ? `<span class="selo ${c.var30[i] < 0 ? 'neg' : 'pos'}"><b>${F.pct(c.var30[i], 1)}</b> 30 dias</span>` : ''}
        ${c.h1[i] != null ? `<span class="selo ${c.h1[i] < 0 ? 'neg' : 'pos'}"><b>${F.pct(c.h1[i])}</b> mai/25 a mai/26</span>` : ''}
        ${c.h5[i] != null ? `<span class="selo ${c.h5[i] < 0 ? 'neg' : 'pos'}"><b>${F.pct(c.h5[i])}</b> em 5 anos</span>` : ''}
        <span class="selo"><b>${F.n(c.vendas[i])}</b> vendas em 90 dias</span>
      </div>`;
    if (l.id !== 'preco' && l.tipo !== 'cat') h += `<p class="f-lente"><i style="background:${app.valores[i] == null ? COR.semdado : app.faixas.cores[faixaDe(l, app.valores[i])]}"></i><span>${esc(l.titulo)}</span><b>${F.val(l, app.valores[i])}</b></p>`;
    h += `<h3>Posição nos rankings</h3><ul class="rk">
        <li><b>${F.ord(rk('preco', mesma))}</b> mais cara das ${F.n(mesma.length)} ${esc(D.armas[a])}</li>
        <li><b>${F.ord(rk('preco', todos))}</b> mais cara das ${F.n(todos.length)} skins do mapa</li>
        <li><b>${F.ord(rk('vendas', todos))}</b> mais vendida do mapa <small>(Skinport, 90 dias)</small></li>
        ${c.h1[i] != null ? `<li><b>${F.ord(1 + todos.filter(j => c.h1[j] != null && c.h1[j] > c.h1[i]).length)}</b> que mais valorizou em 1 ano, entre ${F.n(todos.filter(j => c.h1[j] != null).length)} com histórico</li>` : ''}
      </ul>
      <h3>Preço em cada loja <small id="f-qual">${esc(DESG[c.des[i]])}</small></h3><div id="f-lojas">${this.lojas(app, [c.sk[i], c.cf[i], c.mc[i], c.wx[i], c.ls[i]], c.steam[i])}</div>
      <h3>Todas as versões <small>toque para comparar as lojas</small></h3><div id="f-versoes" class="esqueleto">carregando versões…</div>
      <h3>Histórico de preço <small>Steam, mediana do mês, até mai/2026</small></h3><div id="f-serie" class="esqueleto">carregando histórico…</div>
      <p class="unidade">Lojas: menor anúncio de cada uma em 22/12/2026, sem taxas. O histórico vem de outra fonte (vendas na Steam) e não deve ser comparado ao preço das lojas.</p>`;
    return h;
  },
  lojas(app, precos, steam) {
    const D = app.D, linhas = precos.map((p, j) => [D.lojas[j], p]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
    if (!linhas.length) return `<p class="vazio">Sem anúncio nas lojas para esta versão.</p>`;
    const mx = Math.max(...linhas.map(x => x[1]), steam || 0), mn = linhas[0][1];
    let h = `<div class="lojas">` + linhas.map((x, j) => `<div class="lj${j === 0 ? ' menor' : ''}"><span>${esc(x[0])}</span><em><u style="width:${x[1] / mx * 100}%"></u></em><b>${F.din(x[1])}</b><s>${j === 0 ? 'menor' : '+' + F.n((x[1] / mn - 1) * 100) + '%'}</s></div>`).join('');
    if (steam) h += `<div class="lj steam"><span>Steam</span><em><u style="width:${steam / mx * 100}%"></u></em><b>${F.din(steam)}</b><s>${'+' + F.n((steam / mn - 1) * 100) + '%'}</s></div>`.replace('+-', '−');
    return h + `</div>`;
  },
  /* preenchido depois que o arquivo da arma chega */
  detalhe(app, i, det) {
    const D = app.D, c = D.c, elV = $('#f-versoes'), elS = $('#f-serie'); if (!elV) return;
    elV.classList.remove('esqueleto'); elS.classList.remove('esqueleto');
    const vs = det ? det.v : [];
    if (!vs.length) elV.innerHTML = `<p class="vazio">Não foi possível carregar as versões.</p>`;
    else {
      const dsg = [...new Set(vs.map(x => x[0]))].sort(), vers = [...new Set(vs.map(x => x[1]))].sort(), pm = Math.max(...vs.map(x => x[2] || 0));
      const nomeV = ['Comum', 'StatTrak', 'Souvenir'];
      let h = `<table class="vers"><thead><tr><th></th>${dsg.map(d => `<th title="${DESG[d]}"><abbr title="${DESG[d]}">${DESG_C[d]}</abbr></th>`).join('')}</tr></thead><tbody>`;
      for (const ve of vers) h += `<tr><th>${nomeV[ve]}</th>${dsg.map(d => { const x = vs.find(y => y[0] === d && y[1] === ve); if (!x || x[2] == null) return `<td class="nt">·</td>`;
        const t = Math.sqrt(x[2] / pm), ref = d === c.des[i] && ve === 0;
        return `<td><button class="cv${ref ? ' at' : ''}" data-ver="${d},${ve}" style="background:${mistura('#F6F3FC', '#B9A1EC', t)}" aria-label="${nomeV[ve]} ${DESG[d]}: ${F.din(x[2])}">${F.din(x[2], true).replace(/^(US\$|R\$)\s/, '')}</button></td>`; }).join('')}</tr>`;
      elV.innerHTML = h + `</tbody></table><p class="unidade">${dsg.filter(d => d).map(d => DESG_C[d] + ' ' + DESG[d]).join(' · ')}. Valores em ${F.moeda === 'brl' ? 'R$' : 'US$'}.</p>`;
      elV.onclick = e => { const b = e.target.closest('[data-ver]'); if (!b) return; const [d, ve] = b.dataset.ver.split(',').map(Number), x = vs.find(y => y[0] === d && y[1] === ve);
        $$('.cv', elV).forEach(q => q.classList.toggle('at', q === b)); $('#f-qual').textContent = (ve ? nomeV[ve] + ' · ' : '') + DESG[d];
        $('#f-lojas').innerHTML = this.lojas(app, x.slice(3, 8), d === c.des[i] && ve === 0 ? c.steam[i] : null); };
    }
    const s = det && det.s;
    if (!s) { elS.innerHTML = `<p class="vazio">Sem série histórica para esta skin. A fonte do histórico não cobre facas, luvas nem parte das skins de coleção.</p>`; return; }
    const m0 = s[0], pts = s.slice(1).map((p, j) => [m0 + j, p]).filter(p => p[1] != null);
    const W = elS.clientWidth || 300, H = 120, mg = [8, 6, 18, 6], x0 = pts[0][0], x1 = Math.max(pts[pts.length - 1][0], x0 + 1), ymax = Math.max(...pts.map(p => p[1]));
    const X = m => mg[3] + (m - x0) / (x1 - x0) * (W - mg[1] - mg[3]), Y = p => H - mg[2] - p / ymax * (H - mg[0] - mg[2]);
    const dl = 'M' + pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('L'), ult = pts[pts.length - 1], pico = pts.reduce((a, b) => b[1] > a[1] ? b : a);
    const anos = []; for (let m = x0; m <= x1; m++) if ((m + 7) % 12 === 0) anos.push(m); const pula = Math.ceil(anos.length / 6);
    elS.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Preço mensal na Steam de ${mesDe(x0)} a ${mesDe(ult[0])}">
      <line x1="${mg[3]}" x2="${W - mg[1]}" y1="${H - mg[2]}" y2="${H - mg[2]}" class="eixo"/>
      ${anos.filter((_, j) => j % pula === 0).map(m => `<line x1="${X(m)}" x2="${X(m)}" y1="${mg[0]}" y2="${H - mg[2]}" class="grade"/><text x="${X(m)}" y="${H - 5}" text-anchor="middle">${2013 + Math.floor((m + 7) / 12)}</text>`).join('')}
      <path d="${dl}L${X(ult[0])},${H - mg[2]}L${X(x0)},${H - mg[2]}Z" class="area"/><path d="${dl}" class="linha"/>
      <circle cx="${X(ult[0])}" cy="${Y(ult[1])}" r="3.5" class="ponto"/><line class="mira" y1="${mg[0]}" y2="${H - mg[2]}" style="display:none"/><circle class="ponto mira-p" r="4" style="display:none"/></svg>
      <p class="serie-l"><span>Pico: <b>${F.din(pico[1])}</b> em ${mesDe(pico[0])}</span><span>${mesDe(ult[0])}: <b>${F.din(ult[1])}</b></span></p><p class="serie-h" aria-live="off">&nbsp;</p>`;
    const svg = $('svg', elS), mira = $('.mira', elS), mp = $('.mira-p', elS), leg = $('.serie-h', elS);
    const move = e => { const r = svg.getBoundingClientRect(), px = e.clientX - r.left; let b = pts[0]; for (const p of pts) if (Math.abs(X(p[0]) - px) < Math.abs(X(b[0]) - px)) b = p;
      mira.setAttribute('x1', X(b[0])); mira.setAttribute('x2', X(b[0])); mira.style.display = ''; mp.setAttribute('cx', X(b[0])); mp.setAttribute('cy', Y(b[1])); mp.style.display = ''; leg.innerHTML = `${mesDe(b[0])}: <b>${F.din(b[1])}</b>`; };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => { mira.style.display = mp.style.display = 'none'; leg.innerHTML = '&nbsp;'; });
  },

  /* ---------- RESUMO DA ARMA ---------- */
  arma(app, a) {
    const {D} = app, c = D.c, l = app.lenteAtual(), ar = app.mapa.armas[a], ids = ar.ids, v = app.valores, fx = app.faixas;
    const soma = campo => ids.reduce((s, i) => s + (c[campo][i] || 0), 0), totD = c.dolares.reduce((s, x) => s + x, 0);
    const rr = D.rars.map((_, r) => ids.filter(i => c.g[i] === r).length), cap = ar.cap, maisV = ids.reduce((p, i) => c.vendas[i] > c.vendas[p] ? i : p, ids[0]);
    const so = app.E.f.arma === D.armas[a];
    let h = `<div class="p-cab"><button class="volta" data-volta>‹ ${esc(l.titulo)}</button><button class="ic" data-copia aria-label="Copiar link desta arma" title="Copiar link">⧉</button></div>
      <p class="olho">${esc(D.cats[D.arma_cat[a]])} · território</p><h2 class="a-nome">${esc(D.armas[a])}</h2>
      <div class="kpis"><div><b>${F.n(ids.length)}</b><span>skins</span></div><div><b>${F.din(mediana(ids.map(i => c.preco[i])), true)}</b><span>preço mediano</span></div>
        <div><b>${F.n(soma('vendas'))}</b><span>vendas em 90 dias</span></div><div><b>${F.pct(soma('dolares') / totD, 1, false)}</b><span>do dinheiro do mapa</span></div></div>
      <h3>Capital <small>a skin mais cara</small></h3><ol class="top"><li><button data-skin="${cap}">${mini(D, cap)}<span class="t-n"><b>${esc(D.armas[a])}</b> ${esc(D.p[cap])}</span><span class="t-v">${F.din(c.preco[cap], true)}</span></button></li></ol>
      <h3>Mais vendida</h3><ol class="top"><li><button data-skin="${maisV}">${mini(D, maisV)}<span class="t-n"><b>${esc(D.armas[a])}</b> ${esc(D.p[maisV])}</span><span class="t-v">${F.n(c.vendas[maisV])} vendas</span></button></li></ol>
      <h3>Raridades <small>${F.n(ids.length)} skins</small></h3><div class="pilha grande">${rr.map((q, r) => q ? `<u style="flex:${q};background:${COR.raridade[r]}" title="${esc(D.rars[r])}: ${q}"></u>` : '').join('')}</div>
      <p class="leg-l">${rr.map((q, r) => q ? `<span><i style="background:${COR.raridade[r]}"></i>${esc(D.rars[r])} ${q}</span>` : '').join('')}</p>`;
    if (l.tipo !== 'cat') {
      const com = ids.filter(i => v[i] != null).sort((p, q) => l.top === 'menores' ? v[p] - v[q] : v[q] - v[p]), top = com.slice(0, 5), vmax = Math.max(...top.map(i => Math.abs(v[i])), 1e-9);
      h += `<h3>Nesta lente <small>${esc(l.titulo)}</small></h3>`;
      h += com.length ? `<p class="a-med">Mediana da arma: <b>${F.val(l, l.inteiro ? Math.round(mediana(com.map(i => v[i]))) : mediana(com.map(i => v[i])))}</b> <small>(${F.n(com.length)} skins com dado)</small></p><ol class="top">` + top.map(i => `<li><button data-skin="${i}">${mini(D, i)}<span class="t-n">${esc(D.p[i])}</span><span class="t-v">${F.val(l, v[i], true)}</span><em><u style="width:${Math.abs(v[i]) / vmax * 100}%;background:${fx.cores[faixaDe(l, v[i])]}"></u></em></button></li>`).join('') + `</ol>` : `<p class="vazio">Nenhuma skin desta arma tem dado nesta lente.</p>`;
    }
    h += `<div class="a-bts"><button class="bt cheio" data-so-arma="${a}">${so ? 'Mostrar todas as armas' : 'Destacar só esta arma'}</button><button class="bt" data-enquadra="${a}">Centralizar</button></div>`;
    return h;
  },
};
