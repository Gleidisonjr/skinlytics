/* Skinlytics · estado, lentes, busca, filtros, URL, tour e "Sobre os dados" */
'use strict';
const FAIXAS_PRECO = [[0, 100, 'até {1}'], [100, 1000, '{0} a {1}'], [1000, 10000, '{0} a {1}'], [10000, 100000, '{0} a {1}'], [100000, Infinity, '{0} ou mais']];
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const app = {
  E: {lente: 'preco', skin: -1, arma: -1, dir: null, f: {cat: new Set(), rar: new Set(), preco: new Set(), arma: ''}},
  det: new Map(),

  async inicia() {
    const D = this.D = await (await fetch('dados/mapa.json')).json();
    F.dolar = D.geral.dolar;
    this.ativo = new Uint8Array(D.p.length).fill(1);
    this.leURL();
    this.mapa = new Mapa($('#mapa'), D, {
      util: () => this.util(), clique: i => i >= 0 ? this.abreSkin(i, false) : (this.E.skin >= 0 || this.E.arma >= 0) && !celular() ? this.fecha() : null,
      arma: a => this.abreArma(a, false), dica: (i, x, y) => this.dica(i, x, y), moveu: () => this.mapa && this.escala(),
    });
    this.montaLentes(); this.montaFiltros(); this.montaBusca(); this.liga();
    this.aplicaFiltros(false); this.pinta(); this.painel(); this.escala();
    if (this.E.skin >= 0) { this.mapa.sel = this.E.skin; this.mapa.voaPara(this.E.skin, 34); this.carregaDet(this.E.skin); }
    else if (this.E.arma >= 0) { this.mapa.armaSel = this.E.arma; this.enquadraArma(this.E.arma, false); }
    $('#carrega').classList.add('some'); setTimeout(() => $('#carrega').remove(), 500);
    document.fonts && document.fonts.ready.then(() => this.mapa.pede());
    fetch('dados/imgs.json').then(r => r.json()).then(j => { D.img = j; this.painel(true); this.mapa.pede(); }).catch(() => {});
    let visto = false; try { visto = localStorage.getItem('skinlytics-tour') === '1'; } catch (e) {}
    if (!visto && !location.hash.includes('l=') && !/[?&]tour=0/.test(location.search)) setTimeout(() => this.tour(0), 500);
  },
  lenteAtual() { return this.D.lentes.find(l => l.id === this.E.lente) || this.D.lentes[0]; },
  util() {
    const L = innerWidth, A = innerHeight, tour = document.body.classList.contains('em-tour');
    if (celular() && tour) return {x0: 6, y0: 112, x1: L - 6, y1: A - 250};
    if (tour) return {x0: 262, y0: 74, x1: L - 396, y1: A - 270};
    if (celular()) return {x0: 6, y0: 112, x1: L - 6, y1: A - ($('#painel').classList.contains('aberto') ? A * .62 : 150)};
    return {x0: 262, y0: 74, x1: L - 396, y1: A - 34};
  },

  /* ---------- lentes ---------- */
  montaLentes() {
    const D = this.D, grupos = [...new Set(D.lentes.map(l => l.grupo))];
    $('#lentes').innerHTML = `<h2 class="olho">Lentes <small>${D.lentes.length} perguntas</small></h2>` + grupos.map(g => `<section data-grupo="${esc(g)}"><h3><button class="g-t" aria-expanded="true">${esc(g)}<small>${D.lentes.filter(l => l.grupo === g).length}</small></button></h3><ul>` +
      D.lentes.filter(l => l.grupo === g).map(l => `<li><button class="lente" data-lente="${l.id}" aria-pressed="false"><i></i><span>${esc(l.titulo)}</span></button></li>`).join('') + `</ul></section>`).join('');
  },
  pinta() {
    const l = this.lenteAtual(), D = this.D; this.faixas = faixasDe(l); this.valores = D.c[l.campo];
    this.mapa.pinta(l, this.faixas, this.valores); this.resumoArmas();
    $$('#lentes .lente').forEach(b => { const s = b.dataset.lente === l.id; b.setAttribute('aria-pressed', s); if (s && celular()) b.scrollIntoView({inline: 'center', block: 'nearest', behavior: reduzMov() ? 'auto' : 'smooth'}); });
    $$('#lentes section').forEach(s => s.classList.toggle('atual', s.dataset.grupo === l.grupo));
  },
  resumoArmas() {                              // o número de cada placa: mediana (ou categoria mais comum) da arma
    const l = this.lenteAtual(), v = this.valores, fx = this.faixas;
    this.mapa.resumoArma = this.mapa.armas.map(a => {
      const vals = a.ids.map(i => v[i]).filter(x => x != null); if (!vals.length) return {txt: '', cor: null};
      if (l.tipo === 'cat') { const q = {}; vals.forEach(x => q[x] = (q[x] || 0) + 1); const m = +Object.keys(q).sort((x, y) => q[y] - q[x])[0]; return {txt: l.nomes[m], cor: fx.cores[m]}; }
      let m = mediana(vals); if (l.inteiro) m = Math.round(m); return {txt: F.val(l, m, true), cor: fx.cores[faixaDe(l, m)]};
    });
  },
  trocaLente(id, urlToo = true) {
    if (!this.D.lentes.some(l => l.id === id)) return; this.E.lente = id; this.E.dir = null; this.fixo = -2; this.mapa.realce = -2;
    this.pinta(); this.painel(); if (urlToo) this.gravaURL();
  },

  /* ---------- painel ---------- */
  painel(manterRolagem) {
    const el = $('#painel-c'), E = this.E, rol = el.scrollTop;
    el.innerHTML = E.skin >= 0 ? Painel.skin(this, E.skin) : E.arma >= 0 ? Painel.arma(this, E.arma) : Painel.lente(this);
    el.dataset.modo = E.skin >= 0 ? 'skin' : E.arma >= 0 ? 'arma' : 'lente';
    el.scrollTop = manterRolagem ? rol : 0;
    if (E.skin >= 0) { const a = this.D.armas[this.D.c.a[E.skin]]; if (this.det.has(a)) Painel.detalhe(this, E.skin, this.det.get(a)[this.D.p[E.skin]]); }
  },
  async carregaDet(i) {
    const a = this.D.armas[this.D.c.a[i]];
    if (!this.det.has(a)) { try { this.det.set(a, await (await fetch('dados/armas/' + slug(a) + '.json')).json()); } catch (e) { this.det.set(a, {}); } }
    if (this.E.skin === i) Painel.detalhe(this, i, this.det.get(a)[this.D.p[i]]);
  },
  abreSkin(i, voa = true) {
    this.E.skin = i; this.E.arma = -1; this.mapa.sel = i; this.mapa.armaSel = -1; this.painel(); this.carregaDet(i); this.gaveta(true);
    if (voa) this.mapa.voaPara(i, 34); else { this.garanteVisivel(i); this.mapa.pede(); }
    this.gravaURL();
  },
  garanteVisivel(i) {                          // se o hexágono ficou atrás de um painel, traz para a área livre
    const m = this.mapa, [px, py] = m.tela(m.x[i], m.y[i]), u = this.util();
    if (px < u.x0 + 20 || px > u.x1 - 20 || py < u.y0 + 20 || py > u.y1 - 20) m.voa(m.x[i], m.y[i], m.cam.k);
  },
  abreArma(a, voa = true) {
    this.E.arma = a; this.E.skin = -1; this.mapa.sel = -1; this.mapa.armaSel = a; this.painel(); this.gaveta(true);
    if (voa) this.enquadraArma(a); else this.mapa.pede(); this.gravaURL();
  },
  enquadraArma(a, anima = true) {
    const m = this.mapa, ids = m.armas[a].ids; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const i of ids) { x0 = Math.min(x0, m.x[i]); x1 = Math.max(x1, m.x[i]); y0 = Math.min(y0, m.y[i]); y1 = Math.max(y1, m.y[i]); }
    m.enquadra({x0: x0 - 4, x1: x1 + 4, y0: y0 - 5, y1: y1 + 3}, anima);
  },
  enquadraCont(t) { const c = this.mapa.conts[t]; this.mapa.enquadra({x0: c.x0 - 3, x1: c.x1 + 3, y0: c.y0 - 6, y1: c.y1 + 3}); },
  fecha() { this.E.skin = -1; this.E.arma = -1; this.mapa.sel = -1; this.mapa.armaSel = -1; this.mapa.pede(); this.painel(); this.gravaURL(); },
  gaveta(abre) { const p = $('#painel'); if (abre === undefined) abre = !p.classList.contains('aberto'); p.classList.toggle('aberto', abre); $('#alca').setAttribute('aria-expanded', abre); },

  /* ---------- filtros ---------- */
  montaFiltros() {
    const D = this.D;
    $('#f-cat').innerHTML = D.cats.slice(0, 6).map((n, i) => `<button class="chip" data-f="cat" data-v="${i}" aria-pressed="false">${esc(n)}</button>`).join('');
    $('#f-rar').innerHTML = D.rars.map((n, i) => `<button class="chip" data-f="rar" data-v="${i}" aria-pressed="false"><i style="background:${COR.raridade[i]}"></i>${esc(n)}</button>`).join('');
    $('#f-arma').innerHTML += D.cats.map((cn, t) => `<optgroup label="${esc(cn)}">` + D.armas.map((a, i) => D.arma_cat[i] === t ? `<option>${esc(a)}</option>` : '').join('') + `</optgroup>`).join('');
    this.rotulosPreco();
  },
  rotulosPreco() {
    $('#f-preco').innerHTML = FAIXAS_PRECO.map((f, i) => `<button class="chip" data-f="preco" data-v="${i}" aria-pressed="${this.E.f.preco.has(i)}">${f[2].replace('{0}', F.dinCurto(f[0])).replace('{1}', F.dinCurto(f[1]).replace(/^(US\$|R\$)\s/, f[0] ? '' : '$1 '))}</button>`).join('');
  },
  aplicaFiltros(redesenha = true) {
    const {D, E} = this, c = D.c, f = E.f, ai = f.arma ? D.armas.indexOf(f.arma) : -1; let n = 0;
    for (let i = 0; i < this.ativo.length; i++) {
      const ok = (!f.cat.size || f.cat.has(D.arma_cat[c.a[i]])) && (!f.rar.size || f.rar.has(c.g[i])) && (ai < 0 || c.a[i] === ai) &&
        (!f.preco.size || [...f.preco].some(j => c.preco[i] >= FAIXAS_PRECO[j][0] && c.preco[i] < FAIXAS_PRECO[j][1]));
      this.ativo[i] = ok ? 1 : 0; n += ok;
    }
    const nf = f.cat.size + f.rar.size + f.preco.size + (f.arma ? 1 : 0);
    $('#n-filtros').hidden = !nf; $('#n-filtros').textContent = nf; $('#f-conta').innerHTML = `<b>${F.n(n)}</b> de ${F.n(this.ativo.length)} skins`;
    $$('#filtros .chip').forEach(b => b.setAttribute('aria-pressed', f[b.dataset.f].has(+b.dataset.v))); $('#f-arma').value = f.arma;
    if (redesenha) { this.mapa.filtra(this.ativo); this.painel(true); this.gravaURL(); } else this.mapa.ativo = this.ativo;
  },

  /* ---------- busca ---------- */
  montaBusca() {
    const D = this.D, c = D.c, inp = $('#busca'), ul = $('#busca-lista');
    const idx = D.p.map((p, i) => semAcento(D.armas[c.a[i]] + ' ' + p)), arm = D.armas.map(semAcento); let res = [], at = -1;
    const fecha = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); at = -1; };
    const mostra = () => {
      const q = semAcento(inp.value.trim()).split(/[\s|]+/).filter(Boolean); if (!q.length) return fecha();
      const as = arm.map((a, i) => [a, i]).filter(x => q.every(t => x[0].includes(t))).slice(0, 3).map(x => ({a: x[1]}));
      const ss = []; for (let i = 0; i < idx.length; i++) if (q.every(t => idx[i].includes(t))) ss.push(i);
      ss.sort((a, b) => c.vendas[b] - c.vendas[a]); res = [...as, ...ss.slice(0, 8).map(i => ({s: i}))];
      ul.innerHTML = res.length ? res.map((r, j) => r.a !== undefined
        ? `<li role="option" id="bo${j}" data-j="${j}" class="b-arma"><span class="b-hex"></span><span><b>${esc(D.armas[r.a])}</b> <small>arma · ${this.mapa.armas[r.a].n} skins</small></span></li>`
        : `<li role="option" id="bo${j}" data-j="${j}">${mini(D, r.s)}<span><b>${esc(D.armas[c.a[r.s]])}</b> ${esc(D.p[r.s])}</span><em>${F.din(c.preco[r.s], true)}</em></li>`).join('') + (ss.length > 8 ? `<li class="b-mais" aria-hidden="true">+ ${F.n(ss.length - 8)} resultados: refine a busca</li>` : '')
        : `<li class="b-mais">Nada encontrado para “${esc(inp.value)}”.</li>`;
      ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); at = -1;
    };
    const vai = j => { const r = res[j]; if (!r) return; fecha(); inp.value = ''; inp.blur(); r.a !== undefined ? this.abreArma(r.a) : this.abreSkin(r.s); };
    inp.addEventListener('input', mostra); inp.addEventListener('focus', mostra);
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!res.length) return; at = (at + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length; $$('li[role=option]', ul).forEach((li, j) => li.setAttribute('aria-selected', j === at)); inp.setAttribute('aria-activedescendant', 'bo' + at); }
      else if (e.key === 'Enter') vai(at < 0 ? 0 : at); else if (e.key === 'Escape') { fecha(); inp.blur(); }
    });
    ul.addEventListener('pointerdown', e => { const li = e.target.closest('[data-j]'); if (li) { e.preventDefault(); vai(+li.dataset.j); } });
    inp.addEventListener('blur', () => setTimeout(fecha, 120));
  },

  /* ---------- dica (tooltip) ---------- */
  dica(i, x, y) {
    const d = $('#dica'); if (i < 0 || this.mapa.cam.k >= 40) { d.hidden = true; return; }
    const D = this.D, c = D.c, l = this.lenteAtual(), v = this.valores[i], f = faixaDe(l, v);
    d.innerHTML = `<b>${esc(D.armas[c.a[i]])} | ${esc(D.p[i])}</b><span><i style="background:${COR.raridade[c.g[i]]}"></i>${esc(D.rars[c.g[i]])} · ${F.din(c.preco[i])}</span>` +
      (l.id !== 'preco' && l.id !== 'raridade' ? `<span><i class="q" style="background:${f < 0 ? COR.semdado : this.faixas.cores[f]}"></i>${esc(l.titulo.replace(/\?$/, ''))}: <b>${l.tipo === 'cat' ? (v == null ? '–' : esc(l.nomes[v])) : F.val(l, v)}</b></span>` : '');
    d.hidden = false; const w = d.offsetWidth, h = d.offsetHeight; d.style.left = lim(x + 14, 8, innerWidth - w - 8) + 'px'; d.style.top = (y + h + 26 > innerHeight ? y - h - 12 : y + 18) + 'px';
  },
  escala() {                                   // régua: quantas skins cabem em 100 px
    const k = this.mapa.cam.k, n = 100 / (k * R3); $('#escala').innerHTML = `<i style="width:${Math.round((n >= 1 ? Math.round(n) : 1) * k * R3)}px"></i>${n >= 1 ? Math.round(n) : 1} ${n >= 1.5 ? 'skins lado a lado' : 'skin'}`;
  },

  /* ---------- URL ---------- */
  leURL() {
    const D = this.D, p = new URLSearchParams(location.hash.slice(1)), E = this.E;
    if (p.get('l') && D.lentes.some(l => l.id === p.get('l'))) E.lente = p.get('l');
    if (p.get('m') === 'brl') F.moeda = 'brl';
    const num = (k, mx) => new Set((p.get(k) || '').split('.').filter(x => x !== '').map(Number).filter(x => x >= 0 && x < mx));
    E.f.cat = num('c', 7); E.f.rar = num('g', 8); E.f.preco = num('p', 5); E.f.arma = D.armas.includes(p.get('fa')) ? p.get('fa') : '';
    E.skin = -1; E.arma = -1;
    if (p.get('s')) { const [a, ...r] = p.get('s').split('~'), ai = D.armas.indexOf(a), pn = r.join('~'); for (let i = 0; i < D.p.length; i++) if (D.c.a[i] === ai && D.p[i] === pn) { E.skin = i; break; } }
    else if (p.get('a')) E.arma = D.armas.indexOf(p.get('a'));
  },
  gravaURL() {
    const D = this.D, E = this.E, p = new URLSearchParams(); p.set('l', E.lente);
    if (E.skin >= 0) p.set('s', D.armas[D.c.a[E.skin]] + '~' + D.p[E.skin]); else if (E.arma >= 0) p.set('a', D.armas[E.arma]);
    if (E.f.cat.size) p.set('c', [...E.f.cat].join('.')); if (E.f.rar.size) p.set('g', [...E.f.rar].join('.')); if (E.f.preco.size) p.set('p', [...E.f.preco].join('.'));
    if (E.f.arma) p.set('fa', E.f.arma); if (F.moeda === 'brl') p.set('m', 'brl');
    history.replaceState(null, '', '#' + p.toString());
  },

  /* ---------- ligações de eventos ---------- */
  liga() {
    const E = this.E;
    $('#lentes').addEventListener('click', e => {
      const b = e.target.closest('[data-lente]'); if (b) { if (E.skin >= 0 || E.arma >= 0) { E.skin = E.arma = -1; this.mapa.sel = this.mapa.armaSel = -1; } return this.trocaLente(b.dataset.lente); }
      const g = e.target.closest('.g-t'); if (g) { const s = g.closest('section'); s.classList.toggle('aberto'); }
    });
    $('#painel').addEventListener('click', e => {
      const t = e.target, q = s => t.closest(s);
      let b;
      if ((b = q('[data-skin]'))) this.abreSkin(+b.dataset.skin);
      else if ((b = q('[data-arma]'))) this.abreArma(+b.dataset.arma);
      else if (q('[data-volta]')) this.fecha();
      else if ((b = q('[data-dir]'))) { E.dir = b.dataset.dir; this.painel(true); }
      else if ((b = q('[data-cont]'))) this.enquadraCont(+b.dataset.cont);
      else if ((b = q('[data-rar]'))) { const s = E.f.rar, r = +b.dataset.rar; s.has(r) ? s.delete(r) : s.add(r); this.aplicaFiltros(); }
      else if ((b = q('[data-lente-rel]'))) { const L = this.D.lentes, i = L.indexOf(this.lenteAtual()); this.trocaLente(L[(i + +b.dataset.lenteRel + L.length) % L.length].id); }
      else if ((b = q('[data-faixa]'))) { const f = +b.dataset.faixa; this.fixo = this.fixo === f ? -2 : f; this.mapa.realce = this.fixo; this.mapa.pede(); $$('[data-faixa]').forEach(x => x.classList.toggle('fixo', +x.dataset.faixa === this.fixo)); }
      else if ((b = q('[data-so-arma]'))) { const n = this.D.armas[+b.dataset.soArma]; E.f.arma = E.f.arma === n ? '' : n; this.aplicaFiltros(); }
      else if ((b = q('[data-enquadra]'))) this.enquadraArma(+b.dataset.enquadra);
      else if (q('[data-tour]')) this.tour(0);
      else if (q('[data-sobre]')) this.sobre();
      else if (q('[data-troca-moeda]')) $(`.moeda [data-moeda=${F.moeda === 'brl' ? 'usd' : 'brl'}]`).click();
      else if (q('[data-copia]')) { navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => { const x = q('[data-copia]'); x.textContent = '✓'; setTimeout(() => x.textContent = '⧉', 1200); }).catch(() => {}); }
    });
    // passar o mouse numa faixa da legenda destaca essas skins no mapa
    $('#painel').addEventListener('pointerover', e => { const b = e.target.closest('[data-faixa]'); if (b && e.pointerType === 'mouse') { this.mapa.realce = +b.dataset.faixa; this.mapa.pede(); } });
    $('#painel').addEventListener('pointerout', e => { const b = e.target.closest('[data-faixa]'); if (b && e.pointerType === 'mouse') { this.mapa.realce = this.fixo ?? -2; this.mapa.pede(); } });
    $('#painel').addEventListener('focusin', e => { const b = e.target.closest('[data-faixa]'); if (b) { this.mapa.realce = +b.dataset.faixa; this.mapa.pede(); } });
    $('#painel').addEventListener('focusout', e => { if (e.target.closest('[data-faixa]')) { this.mapa.realce = this.fixo ?? -2; this.mapa.pede(); } });
    $('#alca').addEventListener('click', () => this.gaveta());
    // filtros
    const pf = $('#filtros'), bf = $('#bt-filtros');
    bf.addEventListener('click', () => { pf.hidden = !pf.hidden; bf.setAttribute('aria-expanded', !pf.hidden); });
    pf.addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const s = E.f[b.dataset.f], v = +b.dataset.v; s.has(v) ? s.delete(v) : s.add(v); this.aplicaFiltros(); });
    $('#f-arma').addEventListener('change', e => { E.f.arma = e.target.value; this.aplicaFiltros(); if (E.f.arma) this.enquadraArma(this.D.armas.indexOf(E.f.arma)); });
    $('#f-limpa').addEventListener('click', () => { E.f.cat.clear(); E.f.rar.clear(); E.f.preco.clear(); E.f.arma = ''; this.aplicaFiltros(); });
    document.addEventListener('pointerdown', e => { if (!pf.hidden && !e.target.closest('#filtros,#bt-filtros')) { pf.hidden = true; bf.setAttribute('aria-expanded', 'false'); } });
    // moeda
    const moeda = () => $$('.moeda button').forEach(b => b.setAttribute('aria-pressed', b.dataset.moeda === F.moeda)); moeda();
    $('.moeda').addEventListener('click', e => { const b = e.target.closest('[data-moeda]'); if (!b) return; F.moeda = b.dataset.moeda; moeda(); this.rotulosPreco(); this.pinta(); this.painel(true); this.gravaURL(); });
    // zoom
    $('#z-mais').addEventListener('click', () => this.mapa.zoom(1.6, undefined, undefined, true));
    $('#z-menos').addEventListener('click', () => this.mapa.zoom(1 / 1.6, undefined, undefined, true));
    $('#z-tudo').addEventListener('click', () => this.mapa.enquadra());
    $('#bt-tour').addEventListener('click', () => this.tour(0)); $('#bt-sobre').addEventListener('click', () => this.sobre());
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('#sobre').hidden) return this.fechaSobre(); if (!$('#tour').hidden) return this.fimTour(); if (!pf.hidden) { pf.hidden = true; return; } if (E.skin >= 0 || E.arma >= 0) this.fecha(); }
      else if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#busca').focus(); }
    });
    addEventListener('hashchange', () => { this.leURL(); this.mapa.sel = E.skin; this.mapa.armaSel = E.arma; this.aplicaFiltros(false); this.mapa.filtra(this.ativo); this.pinta(); this.painel(); if (E.skin >= 0) { this.mapa.voaPara(E.skin, 34); this.carregaDet(E.skin); } });
    addEventListener('resize', () => { this.mapa.pede(); this.escala(); });
  },

  /* ---------- tour ---------- */
  passos() {
    const D = this.D, g = D.geral, L = id => D.lentes.find(l => l.id === id).frase, m = this.mapa;
    const cara = (() => { const ai = D.armas.indexOf(g.mais_cara[0]); return m.armas[ai].cap; })();
    return [
      {l: 'preco', t: 'O mercado de skins num mapa', x: `Cada hexágono é uma skin de CS2. São ${F.n(g.n)} skins de ${g.armas} armas. Os continentes são os tipos de arma, cada país é uma arma, e a skin mais cara de cada país fica no centro: é a capital.`, v: () => m.enquadra()},
      {l: 'preco', t: 'A cor responde uma pergunta', x: `${L('preco')} A mais cara do mapa é a ${g.mais_cara[0]} | ${g.mais_cara[1]}, por {usd:${Math.round(g.mais_cara[2])}}.`, v: () => m.voa(m.x[cara], m.y[cara], 20), s: cara},
      {l: 'raridade', t: 'Troque a lente, mude a história', x: L('raridade'), v: () => this.enquadraCont(0)},
      {l: 'ano1', t: 'Quem valorizou', x: `${L('ano1')} As áreas hachuradas não têm histórico: a fonte não cobre facas nem luvas.`, v: () => m.enquadra()},
      {l: 'steam', t: 'Onde comprar pesa no preço', x: `${L('steam')} ${L('barata')}`, v: () => this.enquadraCont(1)},
      {l: 'dinheiro', t: 'Onde o dinheiro circula', x: L('dinheiro'), v: () => this.enquadraCont(4)},
      {l: 'preco', t: 'Agora é com você', x: `Clique num hexágono para abrir a ficha da skin, numa placa para ver a arma, ou busque a sua skin favorita. São ${D.lentes.length} lentes para explorar.`, v: () => m.enquadra()},
    ];
  },
  tour(n) {
    const P = this.passos(), p = P[n], el = $('#tour'); this.tourN = n; this.E.skin = this.E.arma = -1; this.mapa.sel = p.s ?? -1; this.mapa.armaSel = -1;
    if (celular()) this.gaveta(false);
    document.body.classList.add('em-tour'); this.trocaLente(p.l, false); p.v();
    el.innerHTML = `<p class="olho">Tour · ${n + 1} de ${P.length}</p><h2 id="tour-t">${esc(p.t)}</h2><p>${F.frase(p.x)}</p>
      <div class="t-pe"><span class="pts">${P.map((_, i) => `<i class="${i === n ? 'at' : ''}"></i>`).join('')}</span><button class="link" data-t="fim">${n === P.length - 1 ? '' : 'Pular'}</button>
      ${n ? `<button class="bt" data-t="${n - 1}">Voltar</button>` : ''}<button class="bt cheio" data-t="${n === P.length - 1 ? 'fim' : n + 1}">${n === P.length - 1 ? 'Explorar o mapa' : 'Próximo'}</button></div>`;
    el.hidden = false; document.body.classList.add('em-tour');
    el.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; b.dataset.t === 'fim' ? this.fimTour() : this.tour(+b.dataset.t); };
    $('.cheio', el).focus({preventScroll: true});
  },
  fimTour() { $('#tour').hidden = true; document.body.classList.remove('em-tour'); this.mapa.sel = -1; this.mapa.enquadra(); try { localStorage.setItem('skinlytics-tour', '1'); } catch (e) {} this.gravaURL(); $('#mapa').focus({preventScroll: true}); },

  /* ---------- sobre os dados ---------- */
  sobre() {
    const g = this.D.geral, el = $('#sobre');
    el.innerHTML = `<div class="m-caixa cartao" tabindex="-1"><button class="ic m-x" aria-label="Fechar">×</button>
      <p class="olho">Sobre os dados</p><h2 id="sobre-t">De onde vêm os números deste mapa</h2>
      <div class="m-col">
      <section><h3>O que você está vendo</h3><p>${F.n(g.n)} skins de armas, facas e luvas de Counter-Strike 2 (${F.n(g.itens)} itens à venda, contando desgaste, StatTrak e Souvenir). Cada hexágono é uma skin; a posição no mapa é fixa e não muda com a lente.</p>
      <h3>Fontes</h3><ul>
        <li><b>Lojas, 22/12/2026.</b> Menor anúncio em cinco lojas (Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS) e vendas da Skinport em 7, 30 e 90 dias. Coleta própria.</li>
        <li><b>Steam, 2013 a maio/2026.</b> Histórico diário de vendas no Mercado da Comunidade (conjunto aberto <i>cs2-skin-market-price-history</i>), resumido aqui como preço mediano do mês.</li>
        <li><b>Catálogo.</b> Nomes, raridades, coleções e imagens: ByMykel/CSGO-API (licença MIT). Imagens servidas pela Steam.</li>
        <li><b>Câmbio.</b> US$ 1 = R$ ${F.n(g.dolar, 2)} (Federal Reserve, 18/12/2026).</li></ul></section>
      <section><h3>Como ler</h3><ul>
        <li><b>Preço de uma skin</b> = o da versão comum mais vendida (o desgaste aparece na ficha), pela mediana do menor anúncio de cada loja.</li>
        <li><b>Mediana</b> = o valor do meio: metade fica acima, metade abaixo. “Típico” quer dizer mediana.</li>
        <li><b>Placas</b> mostram a mediana da arma na lente escolhida.</li></ul>
      <h3>Limites</h3><ul>
        <li>As lojas são a foto de <b>um dia</b>: preço pedido, sem taxas.</li>
        <li>A valorização vale <b>até maio de 2026</b> e só para ${F.n(g.n_hist)} skins: o histórico não cobre facas, luvas nem parte das skins de coleção (Dragon Lore, Howl, Redline…).</li>
        <li>Histórico da Steam e preço das lojas são <b>fontes diferentes</b> e nunca entram na mesma conta. O preço da Steam em dez/2026 é bem menor que o de mai/2026 no histórico e não sabemos se é queda real ou diferença de fonte.</li>
        <li>As fases do Doppler aparecem juntas, como uma skin só.</li>
        <li>Isto é uma análise descritiva, não recomendação de compra.</li></ul></section></div>
      <p class="m-pe">Projeto de dados de <b>Gleidison Jr</b> · código e método em <a href="https://github.com/Gleidisonjr/skinlytics" target="_blank" rel="noopener">github.com/Gleidisonjr/skinlytics</a> · tipografia Barlow (SIL OFL)</p></div>`;
    el.hidden = false; this.focoAntes = document.activeElement; $('.m-caixa', el).focus();
    el.onclick = e => { if (e.target === el || e.target.closest('.m-x')) this.fechaSobre(); };
    el.onkeydown = e => { if (e.key !== 'Tab') return; const fs = $$('button,a', el), a = fs[0], z = fs[fs.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
  },
  fechaSobre() { $('#sobre').hidden = true; this.focoAntes && this.focoAntes.focus(); },
};
app.inicia().catch(e => { console.error(e); const c = $('#carrega p'); if (c) c.textContent = 'Não foi possível carregar os dados. Recarregue a página.'; });
