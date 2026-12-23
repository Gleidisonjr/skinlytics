'use strict';
/* Skinlytics · Inspect · montagem da página: carrega os dados, registra as histórias sob medida, cria as figuras
   descritas em dados/figuras.json, numera tudo por capítulo e cuida de navegação, links diretos e progresso de leitura. */
(async () => {
const {$, $$, esc, nf} = SK;
const ok = r => { if (!r.ok) throw new Error(r.status + ' ' + r.url); return r.json(); };
const AVISO = '<p class="aviso">Não foi possível carregar os dados desta figura.</p>';
let D, M;
try { [D, M] = await Promise.all([fetch('dados/dados.json').then(ok), fetch('dados/figuras.json').then(ok).catch(e => (console.error(e), {figuras: []}))]); }
catch (e) { $('#hero-plot').innerHTML = '<p class="aviso">Não foi possível carregar os dados. Abra a página por um servidor web (por exemplo, GitHub Pages).</p>'; return; }
SK.prefixo = D.prefixo;
const REPO = M.repo || 'https://github.com/Gleidisonjr/skinlytics', RAMO = M.ramo || 'main';

/* ---------- 1. histórias sob medida: [onde, desenho, altura reservada] ---------- */
const h = SK.historias(D);
const cache = new Map(), carrega = src => cache.get(src) || cache.set(src, fetch(src).then(ok)).get(src);
[['#hero-plot', h.hero, 0], ['#sim-linha', h.sim, 640], ['#float-plot', h.float, 400], ['#hed-regua', h.hedRegua, 520],
 ['#hed-aks', h.aks, 606], ['#garfo-plot', h.garfo, 392], ['#giro-plot', h.giro, 660]].forEach(([s, fn, r]) => SK.plota($(s), fn, r));
SK.agora($('#hero-plot'));
/* duas histórias sob medida usam séries dos modelos em R: a curva de lançamento (35 caixas) e a média por regressão ao lado da mediana */
const extras = [carrega('dados/analises/r_lancamento.json').then(A => SK.plota($('#safra-plot'), () => h.safra(A), 540), e => console.error(e)),
                carrega('dados/analises/r_indice.json').then(A => SK.plota($('#ind-plot'), () => h.indice(A), 540), e => { console.error(e); SK.plota($('#ind-plot'), () => h.indice(null), 540); })];

/* ---------- 2. figuras do manifesto ----------
   Uma figura tem um ou mais painéis (`paineis`), cada um com seu componente. Sem `paineis`, a própria entrada é o painel. */
const txt = v => v == null ? '' : typeof v === 'number' ? nf(v, Number.isInteger(v) ? 0 : 2) : Array.isArray(v) ? (v.length === 2 && v.every(x => typeof x === 'number') ? `de ${nf(v[0], 2)} a ${nf(v[1], 2)}` : v.map(txt).join('; ')) : typeof v === 'object' ? Object.entries(v).map(([k, x]) => k.replace(/_/g, ' ') + ': ' + txt(x)).join('; ') : String(v);
function preenche(fig, f, A, AP) {
  const t = f.titulo || A.conclusao || '', n = f.n ?? A.n, fonte = f.fonte ?? A.fonte, ic = f.ic ?? A.ic_texto ?? (typeof A.ic === 'string' ? A.ic : null), eq = f.equacao ?? A.equacao, P = f.paineis || [f], pri = f.nivel === 'principal';
  const olho = `<p class="olho"><a class="fg-num mono" href="#${fig.id}">${fig.dataset.n || ''}</a> ${esc(f.olho || A.pergunta || '')}</p>`, tit = `<h3 class="fg-t">${SK.titulo(t)}</h3>`, tx = f.texto ? `<p class="texto">${esc(f.texto)}</p>` : '';
  fig.innerHTML = (pri ? `<header class="fg-cab${f.texto ? ' cab' : ''}"><div>${olho}${tit}</div>${tx}</header>` : `<header class="fg-cab">${olho}${tit}${tx}</header><button type="button" class="fg-abre" aria-expanded="false">ver o gráfico</button>`) +
    `<div class="fg-dobra"><div class="paineis${P.length > 1 ? ' varios' : ''}" style="--gt:${f.colunas ? `repeat(${f.colunas}, minmax(0, 1fr))` : P.map(p => `minmax(0,${p.larg || 1}fr)`).join(' ')}">${P.map((p, i) => `<div class="painel">${p.rot ? `<p class="rot">${esc(p.rot)}</p>` : ''}<div class="plot" data-p="${i}" role="img" aria-label="${esc((p.rot ? p.rot + '. ' : '') + t.replace(/\*/g, ''))}"></div></div>`).join('')}</div>
    <footer class="fg-pe" data-cod="${esc(f.codigo ?? A.codigo ?? '')}" data-dados="${esc(f.src || '')}">
      <p class="fg-fonte">${n != null ? `<span><b class="n">n</b> = <span class="mono">${esc(txt(n))}</span></span>` : ''}${fonte ? `<span><b>Fonte</b> ${esc(txt(fonte))}</span>` : ''}${ic ? `<span><b>Incerteza</b> ${esc(txt(ic))}</span>` : ''}</p>
      <div class="fg-met" hidden>${A.pergunta ? `<p><b>Pergunta:</b> ${esc(A.pergunta)}</p>` : ''}${A.amostra ? `<p><b>Amostra:</b> ${esc(txt(A.amostra))}</p>` : ''}${A.metodo ? `<p><b>Método:</b> ${esc(txt(A.metodo))}</p>` : ''}${eq ? `<p class="eq">${esc(eq)}</p>` : ''}${A.identificacao ? `<p><b>O que seria preciso para ler como causa:</b> ${esc(A.identificacao)}</p>` : ''}${A.robustez ? `<p><b>Robustez:</b> ${esc(txt(A.robustez))}</p>` : ''}${A.limitacao ? `<p><b>Limite:</b> ${esc(txt(A.limitacao))}</p>` : ''}${A.confronto ? `<p><b>O que muda em relação à versão anterior:</b> ${esc(A.confronto)}</p>` : ''}${f.nota ? `<p><b>Nota:</b> ${esc(f.nota)}</p>` : ''}${A.fonte_completa ? `<p><b>Fonte completa:</b> ${esc(A.fonte_completa)}</p>` : ''}${A.software ? `<p><b>Software:</b> ${esc(A.software)}</p>` : ''}${(f.tabelas || A.tabelas || []).map(tb => `<details class="tab-c" data-src="${esc(tb.src)}"><summary>Tabela completa: ${esc(tb.t)}</summary><div class="tb-r"></div></details>`).join('')}</div>
    </footer></div>`;
  acoes(fig);
  P.forEach((p, i) => { const Ap = p.src ? AP[p.src] : A, R = SK.pega(Ap, p.dados); SK.plota($(`.plot[data-p="${i}"]`, fig), el => SK.tipos[p.tipo](el, p, Array.isArray(R) ? R : [], Ap), p.reserva || f.reserva || 300); });
}
/* linha de ações de toda figura: Método (abre o procedimento), código, dados e link direto */
function acoes(fig) {
  const pe = $('.fg-pe', fig); if (!pe || $('.fg-acoes', pe)) return;
  const met = $('.fg-met', pe), cod = pe.dataset.cod, dados = pe.dataset.dados, d = document.createElement('div'); d.className = 'fg-acoes';
  if (met) met.id = 'met-' + fig.id;
  d.innerHTML = (met ? `<button type="button" class="fg-b fg-met-b" aria-expanded="false" aria-controls="met-${fig.id}">Método</button>` : '') +
    `<a class="fg-b" href="${cod ? `${REPO}/blob/${RAMO}/${cod}` : REPO}" rel="noopener">${cod ? '<span class="lg">ver o </span>código' : 'código<span class="lg"> no GitHub</span>'}&nbsp;↗</a>` +
    (dados ? `<a class="fg-b" href="${dados}" download>dados<span class="lg"> (JSON)</span></a>` : '') + `<button type="button" class="fg-b fg-link" data-id="${fig.id}" aria-label="Copiar o link desta figura"><span class="lg">copiar </span>link</button>`;
  pe.insertBefore(d, met);
}
const espera = (M.figuras || []).map(f => {
  if (f.alvo) return carrega(f.src).then(A => SK.plota($(f.alvo), el => SK.tipos[f.tipo](el, f, SK.pega(A, f.dados) || [], A), f.reserva || 200), e => console.error(e));   // painel desenhado dentro de uma figura fixa da página
  const sec = $(`section.cap[data-cap="${f.cap}"]:not(.heroi)`) || $(`section.cap[data-cap="${f.cap}"]`), P = f.paineis || [f];
  const alvo = !sec ? null : f.nivel === 'apendice' ? $('[data-apendice] .apoios', sec) : f.nivel === 'principal' ? $('[data-principais]', sec) : $('[data-apoios]', sec);
  if (!alvo || P.some(p => !SK.tipos[p.tipo])) { console.warn('figura ignorada (capítulo, vaga ou tipo desconhecido):', f.id); return null; }
  const fig = document.createElement('figure'); fig.className = `figura n-${f.nivel || 'apoio'}${f.larga ? ' larga' : ''}`; fig.id = 'fig-' + f.id; fig.dataset.cap = f.cap; fig.dataset.curto = f.curto || f.olho || f.id;
  fig.innerHTML = `<header class="fg-cab"><p class="olho">${esc(f.olho || '')}</p><h3 class="fg-t">${f.titulo ? SK.titulo(f.titulo) : '<span class="esp-t"></span>'}</h3></header><div class="plot esp" style="min-height:${f.reserva || 300}px"></div>`;
  const antes = f.nivel === 'principal' && f.antes && $(f.antes, sec);   // `antes`: seletor de um bloco do capítulo; a figura entra logo antes dele
  antes ? antes.parentNode.insertBefore(fig, antes) : alvo.appendChild(fig);
  const outros = [...new Set(P.map(p => p.src).filter(Boolean))];
  return Promise.all([f.src ? carrega(f.src) : Promise.resolve(f.analise || f), ...outros.map(carrega)]).then(([A, ...O]) => preenche(fig, f, A, Object.fromEntries(outros.map((k, i) => [k, O[i]]))), e => { console.error(e); $('.plot', fig).classList.remove('esp'); $('.plot', fig).innerHTML = AVISO; });
}).filter(Boolean);

/* ---------- 3. capítulos visíveis, numeração, índice de cada capítulo e contagem no sumário ----------
   Capítulo sem nenhuma figura (por exemplo "Modelos", enquanto os modelos não chegam) some da página, da navegação e do sumário. */
const tem = c => c === 'metodo' || $(`.figura[data-cap="${c}"]`);
$$('.caps a').forEach(a => { if (!tem(a.dataset.cap)) { a.parentNode.hidden = true; $$(`section.cap[data-cap="${a.dataset.cap}"]`).forEach(x => x.hidden = true); const li = $(`.sum a[data-cap="${a.dataset.cap}"]`); if (li) li.parentNode.hidden = true; } });
$$('[data-principais], [data-apoios]').forEach(d => { if (!d.children.length) d.hidden = true; });
const CAPS = $$('.caps li:not([hidden]) a').map(a => a.dataset.cap); let total = 0;
CAPS.forEach((c, i) => { const figs = $$(`.figura[data-cap="${c}"]`), n2 = String(i + 1).padStart(2, '0'); total += figs.length;
  [$(`.caps a[data-cap="${c}"] .mono`), $(`.sum a[data-cap="${c}"] .sum-n`), ...$$(`section.cap[data-cap="${c}"] .cap-n .mono, section.cap[data-cap="${c}"] .olho-h > .mono:first-child`)].forEach(e => { if (e) e.textContent = n2; });
  const m = $(`section.cap[data-cap="${c}"] .divisor .marc`); if (m) m.style.setProperty('--p', (i / (CAPS.length - 1)).toFixed(3));
  figs.forEach((f, k) => { const n = `${i + 1}.${k + 1}`; f.dataset.n = n; const a = $('.fg-num', f); if (a) { a.textContent = n; a.setAttribute('aria-label', `Figura ${n}, link direto`); } });
  const ol = $(`#cap-${c} .cap-figs`); if (ol) ol.innerHTML = figs.map(f => `<li><a href="#${f.id}"${f.closest('.apendice') ? ' class="ap"' : ''}><span class="mono">${f.dataset.n}</span>${esc(f.dataset.curto || '')}</a></li>`).join('');
  const q = $(`.sum a[data-cap="${c}"] .sum-q`); if (q && figs.length) q.textContent = figs.length + (figs.length === 1 ? ' figura' : ' figuras'); });
if ($('#sum-total')) $('#sum-total').textContent = `· ${total} figuras em ${CAPS.length} capítulos`;
$$('.apendice').forEach(d => { const n = $$('.figura', d).length; d.hidden = !n; $('summary b', d).textContent = n === 1 ? '1 figura de consulta' : n + ' figuras de consulta'; });
$$('.figura').forEach(acoes);
if (M.relatorio && $('#lk-relatorio')) { const a = $('#lk-relatorio'); a.href = M.relatorio; a.removeAttribute('aria-disabled'); $('span', a).textContent = 'método completo, tabelas e robustez\u00a0↗'; }

/* ---------- 4. ações das figuras ---------- */
document.addEventListener('click', e => {
  const ab = e.target.closest('.fg-abre');   // no celular as figuras de apoio chegam dobradas: título à vista, gráfico a um toque
  if (ab) { const fg = ab.closest('.figura'), abre = !fg.classList.contains('aberta'); fg.classList.toggle('aberta', abre); ab.setAttribute('aria-expanded', abre); ab.textContent = abre ? 'recolher' : 'ver o gráfico'; return; }
  const m = e.target.closest('.fg-met-b');
  if (m) { const alvo = document.getElementById(m.getAttribute('aria-controls')), abre = alvo.hidden; alvo.hidden = !abre; m.setAttribute('aria-expanded', abre); return; }
  const b = e.target.closest('.fg-link');
  if (b) { const url = location.origin + location.pathname + '#' + b.dataset.id, rot = b.innerHTML, fim = t => { b.textContent = t; setTimeout(() => b.innerHTML = rot, 1800); };
    history.replaceState(null, '', '#' + b.dataset.id);
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => fim('copiado'), () => fim('na barra de endereço')); }
});
document.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details.tab-c') || !d.open || d.dataset.ok) return; d.dataset.ok = 1;
  fetch(d.dataset.src).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { $('.tb-r', d).innerHTML = t; $('table', d)?.classList.add('tb', 'tb-reg'); }, () => { $('.tb-r', d).innerHTML = AVISO; }); }, true);
addEventListener('beforeprint', () => { $$('.figura').forEach(f => f.classList.add('aberta')); $$('.fg-met').forEach(m => m.hidden = false); $$('details').forEach(d => d.open = true); });

/* ---------- 5. capítulo atual na navegação e progresso na barra de float ---------- */
const nav = $('.caps'), links = new Map($$('.caps a').map(a => [a.dataset.cap, a]));
function atual(c) { links.forEach((a, k) => { if (k === c) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const a = links.get(c), ol = $('ol', nav); if (a && ol.scrollWidth > ol.clientWidth) ol.scrollTo({left: a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2, behavior: SK.calmo ? 'auto' : 'smooth'}); }
if ('IntersectionObserver' in window) { const vis = new Set(), secs = $$('section[data-cap]');
  const o = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); const s = secs.find(x => vis.has(x)); if (s) atual(s.dataset.cap); }, {rootMargin: '-35% 0px -55% 0px'});
  secs.forEach(s => o.observe(s)); }
const barra = $('#leitura'), marc = $('.marc', barra); let quadro = 0;
function leitura() { quadro = 0; const e = document.documentElement, p = Math.max(0, Math.min(1, e.scrollTop / Math.max(1, e.scrollHeight - innerHeight))); marc.style.setProperty('--p', p.toFixed(4)); barra.setAttribute('aria-valuenow', Math.round(p * 100)); }
addEventListener('scroll', () => { if (!quadro) quadro = requestAnimationFrame(leitura); }, {passive: true}); leitura();

/* ---------- 6. links diretos: abre o apêndice se a figura estiver nele e espera o desenho antes de rolar ---------- */
function mostra(hash, tudo) { let el; try { el = hash && document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) {} if (!el) return;
  const d = el.closest('details'); if (d && !d.open) d.open = true;
  if (el.matches('.figura')) { el.classList.add('aberta'); const b = $('.fg-abre', el); if (b) { b.setAttribute('aria-expanded', true); b.textContent = 'recolher'; } }
  if (tudo) SK.tudo();
  const vai = () => el.scrollIntoView({block: 'start', behavior: tudo ? 'instant' : 'auto'}); requestAnimationFrame(vai); if (tudo) setTimeout(vai, 500); // de novo depois que fontes e figuras assentam
  el.classList.add('alvo'); setTimeout(() => el.classList.remove('alvo'), 2600); }
addEventListener('hashchange', () => mostra(location.hash));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => SK.redesenha());
SK.pronto = Promise.allSettled([...espera, ...extras]).then(() => {
  if (new URLSearchParams(location.search).has('tudo')) SK.tudo();
  if (location.hash.length > 1) mostra(location.hash, true);
});
})();
