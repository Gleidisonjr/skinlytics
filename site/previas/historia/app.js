/* Skinlytics. Sem biblioteca. Cada gráfico: uma função que desenha na largura real do contêiner. */
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const br = (x, d = 0) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = x => 'US$ ' + br(x, x < 100 ? 2 : 0);
const mesT = s => MES[+s.slice(5) - 1] + ' de ' + s.slice(0, 4);
const pc = x => (x > 0 ? '+' : x < 0 ? '−' : '') + br(Math.abs(x * 100)) + '%';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COR = { 'Consumidor': '#7e8c94', 'Industrial': '#2aa9c9', 'Militar': '#2456e6', 'Restrito': '#702daa', 'Secreto': '#c04cc6', 'Oculto': '#cf3a31', 'Faca ou luva': '#b98a0c', 'Contrabando': '#8a5a12' };
const PRE = 'https://community.akamai.steamstatic.com/economy/image/';
const cel = () => innerWidth <= 760;
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
// foto: <img> por cima do desenho de reserva; se falhar, o desenho fica
const foto = (k, alt = '', tam = '360fx270f', cls = '', lazy = true) =>
  `<span class="ft ${cls}" style="--k:${COR[k.r] || '#9aa3af'}">${k.f ? `<img src="${PRE}${k.f}/${tam}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : ''}</span>`;

/* dica: mouse, toque e foco */
const dicaEl = $('#dica');
const mostra = (t, x, y) => { if (!t) return dicaEl.style.opacity = 0; dicaEl.innerHTML = t; dicaEl.style.opacity = 1; const w = dicaEl.offsetWidth, h = dicaEl.offsetHeight; dicaEl.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, x + 14))}px,${Math.max(8, y - h - 12)}px)`; };
const dica = (el, f) => {
  const m = e => mostra(f(e), e.clientX, e.clientY);
  el.addEventListener('pointermove', m); el.addEventListener('pointerdown', m);
  el.addEventListener('pointerleave', () => dicaEl.style.opacity = 0);
};
addEventListener('scroll', () => dicaEl.style.opacity = 0, { passive: true });

/* seções */
const secs = [];
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { threshold: .28 }) : null;
function sec(cap, o) {
  const s = document.createElement('section');
  s.className = 'an ' + (o.cls || ''); if (o.id) s.id = o.id;
  const tx = `<h3 class="q">${o.q}</h3><p class="r">${o.r || ''}</p>`;
  s.innerHTML = (o.cls || '').includes('lado') ? `<div class="tx">${tx}</div><div class="g"></div>` : `${tx}<div class="g"></div>${o.nota ? `<p class="nota">${o.nota}</p>` : ''}`;
  $('#g' + cap).append(s);
  const g = $('.g', s), r = $('.r', s);
  const d = { s, g, r, des: () => o.des(g, s, r), w: 0 };
  d.w = g.clientWidth; d.des(); secs.push(d);
  if (io) io.observe(s); else s.classList.add('vis');
  return d;
}
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => secs.forEach(d => { const w = d.g.clientWidth; if (w !== d.w) { d.w = w; d.des(); } }), 160); });
const chips = (itens, at, cls = '', rot = 'Escolha') => `<div class="chips ${cls}" role="group" aria-label="${rot}">${itens.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === at}">${t}</button>`).join('')}</div>`;
const ligaChips = (el, f) => el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); f(+b.dataset.i); });

/* navegação e progresso */
const links = $$('#nav ol a'), caps = links.map(a => $(a.getAttribute('href')));
const rola = () => {
  const y = scrollY, H = document.documentElement.scrollHeight - innerHeight;
  $('#prog').style.transform = `scaleX(${H > 0 ? Math.min(1, y / H) : 0})`;
  let at = -1; caps.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * .5) at = i; });
  links.forEach((a, i) => { a.classList.toggle('at', i === at); if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
};
addEventListener('scroll', rola, { passive: true }); rola();

const J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });

/* ───────── abertura: a corrida ───────── */
function corrida(A) {
  const C = A.corrida, cx = $('#cor'), N = C.meses.length - 1, rg = $('#rg'), pl = $('#pl');
  $('[data-n=total]').textContent = 'US$ ' + br(A.total.dinheiro / 1e9, 1) + ' bilhões';
  rg.max = N;
  const usadas = [...new Set(C.skins.map(k => k.r))].sort((a, b) => Object.keys(COR).indexOf(a) - Object.keys(COR).indexOf(b));
  $('#rar-leg').innerHTML = 'cor da barra: raridade ' + usadas.map(r => `<span><i style="background:${COR[r]}"></i>${r}</span>`).join('');
  const el = C.skins.map(k => { const d = document.createElement('div'); d.className = 'b'; d.innerHTML = `<span class="ft" style="--k:${COR[k.r]}"></span><div class="q"><i style="background:${COR[k.r]}"></i><span></span></div>`; d.style.opacity = 0; d.hidden = true; cx.append(d); k.y = 11; k.i = $('.q i', d); k.t = $('.q span', d); return d; });
  let t = N, toca = false, ant = 0, H = 54, wmax = 300, visivel = true;
  const mede = () => { H = cel() ? 44 : Math.max(40, Math.min(58, Math.floor((innerHeight - (innerWidth > 1100 ? 250 : 330)) / 10))); cx.style.setProperty('--h', H + 'px'); wmax = cx.clientWidth - H * 1.5 - (cel() ? 150 : 300); };
  const des = dt => {
    const a = Math.floor(t), b = Math.min(a + 1, N), f = t - a, v = C.skins.map(k => k.v[a] * (1 - f) + k.v[b] * f), o = v.map((x, i) => i).sort((i, j) => v[j] - v[i]), mx = v[o[0]] || 1; let mexe = false;
    o.forEach((i, p) => {
      const k = C.skins[i], alvo = Math.min(p, 11); k.y += (alvo - k.y) * (dt ? Math.min(1, dt / 130) : 1); if (Math.abs(alvo - k.y) > .01) mexe = true;
      const d = el[i], some = k.y >= 10; if (d.hidden !== some) { d.hidden = some; if (!some && !k.img && k.f) { k.img = 1; d.firstChild.innerHTML = `<img src="${PRE}${k.f}/256fx192f" alt="" decoding="async" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">`; } } if (some) return;
      d.style.transform = `translateY(${k.y * H}px)`; d.style.opacity = Math.max(0, Math.min(1, 10 - k.y));
      k.i.style.width = Math.max(4, wmax * v[i] / mx) + 'px'; k.t.innerHTML = `${k.n} <em>US$ ${br(v[i], 1)} mi</em>`;
    });
    $('#an').textContent = C.meses[Math.round(t)].slice(0, 4); rg.value = t; rg.setAttribute('aria-valuetext', mesT(C.meses[Math.round(t)])); return mexe;
  };
  const rot = () => pl.textContent = toca ? 'Pausar' : t >= N ? 'Ver de novo' : 'Dar play';
  const loop = x => { const dt = ant ? Math.min(60, x - ant) : 16; ant = x; if (toca && visivel) { t += dt / 1000 * 8; if (t >= N) { t = N; toca = false; rot(); } } const mexe = des(dt); if ((toca && visivel) || mexe) requestAnimationFrame(loop); else ant = 0; };
  const anda = () => { ant = 0; requestAnimationFrame(loop); };
  pl.onclick = () => { if (!toca && t >= N) t = 0; toca = !toca; rot(); anda(); };
  rg.oninput = e => { toca = false; t = +e.target.value; rot(); anda(); };
  dica(cx, e => { const b = e.target.closest('.b'); if (!b) return ''; const k = C.skins[el.indexOf(b)]; return `<b>${k.n}</b><br>${k.r} · 12 meses até ${mesT(C.meses[Math.round(t)])}`; });
  if (io) new IntersectionObserver(es => { visivel = es[0].isIntersecting; if (visivel && toca) anda(); }).observe(cx);
  addEventListener('resize', () => { mede(); des(0); });
  mede();
  if (parado) { toca = false; t = N; } else { toca = true; t = 0; }
  rot(); des(0); if (toca) anda();
}

/* ───────── capítulo 1 ───────── */
function cap1(D, A) {
  { // dinheiro por mês
    const top = D.din.reduce((a, b) => b[1] > a[1] ? b : a), ul = D.din[D.din.length - 1], p23 = D.din.filter(d => d[0].startsWith('2023')).reduce((a, b) => b[1] > a[1] ? b : a);
    sec(1, { id: 'dinheiro', q: 'Quanto dinheiro gira por mês?', r: `Em um mês comum, dezenas de milhões de dólares. No recorde, <b>${mesT(top[0])}</b>, foram <b data-n="din_top">US$ ${br(top[1])} milhões</b>.`,
      nota: 'Soma das vendas na Steam em cada mês completo. Fonte: análise 03.',
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 330 : Math.min(470, W * .42), b = H - 30, t = c ? 64 : 58, mx = top[1], X = i => i / (D.din.length - 1) * W, Y = v => b - v / mx * (b - t), p = D.din.map((d, i) => X(i).toFixed(1) + ',' + Y(d[1]).toFixed(1)).join(' ');
        const nota = (m, l1, an, dx) => { const i = D.din.findIndex(d => d[0] === m), y = Y(D.din[i][1]), x = X(i); return `<g class="ap" style="--d:1500ms"><line x1="${x}" x2="${x}" y1="${y - 6}" y2="${y - 20}" stroke="#14171c" stroke-width="2"/><text x="${x + dx}" y="${y - 44}" text-anchor="${an}" font-size="${c ? 13.5 : 17}" class="f8">${l1}</text><text x="${x + dx}" y="${y - 26}" text-anchor="${an}" font-size="${c ? 13 : 15}" class="e">${mesT(m)} · US$ ${br(D.din[i][1])} mi</text></g>`; };
        const gr = [100, 200].map(v => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e4e7ec"/><text class="e" x="0" y="${Y(v) - 6}" font-size="13">US$ ${v} mi</text>`).join('');
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dinheiro por mês, de 2013 a 2026. Dois picos: ${mesT(p23[0])}, com US$ ${br(p23[1])} milhões, e ${mesT(top[0])}, com US$ ${br(top[1])} milhões.">${gr}<polygon class="ap" style="--d:900ms" points="0,${b} ${p} ${W},${b}" fill="#2456e6" opacity=".13"/><polyline class="tz" pathLength="1" points="${p}" fill="none" stroke="#2456e6" stroke-width="${c ? 2.5 : 3.5}" stroke-linejoin="round"/>${nota(p23[0], 'anúncio do Counter-Strike 2', c ? 'end' : 'middle', c ? 8 : 0)}${nota(top[0], 'skins Ocultas passam a virar faca', 'end', 10)}<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="2"/>${D.din.map((d, i) => d[0].endsWith('-01') && (!c || +d[0].slice(2, 4) % 3 === 2) ? `<text class="e" x="${X(i)}" y="${b + 22}" font-size="${c ? 13 : 15}">${d[0].slice(0, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), i = Math.max(0, Math.min(D.din.length - 1, Math.round((e.clientX - r.left) / r.width * (D.din.length - 1)))); return `<b>${mesT(D.din[i][0])}</b><br>US$ ${br(D.din[i][1], 1)} milhões`; });
      } });
  }
  { // armas
    const L = D.armas, CAT = { 'Rifle': '#1b3a8f', 'Rifle de precisão': '#2456e6', 'Pistola': '#0b7a75', 'Submetralhadora': '#a23f22', 'Faca': '#7a5a06', 'Luva': '#702daa', 'Pesada': '#3b4a5e' }, cats = [...new Set(L.map(z => z.c))];
    sec(1, { id: 'armas', q: 'Em que armas esse dinheiro vai parar?', r: `De cada US$ 100 gastos em 12 meses, <b data-n="ak">US$ ${br(L[0].p * 100)}</b> foram para skins de <b>${L[0].a}</b>. Quadro maior, mais dinheiro.`,
      nota: 'As 14 armas que mais movimentaram de dezembro de 2025 a novembro de 2026, em milhões de dólares. A foto é da skin que mais gira em cada arma. Fonte: análise 27.',
      des: g => {
        g.innerHTML = '<div id="map"></div><div class="cl">' + cats.map(c => `<span><i style="background:${CAT[c]}"></i>${c}</span>`).join('') + '</div>'; const box = $('#map', g); let n = 0;
        const qd = (it, x, y, w, h) => {
          if (!it.length) return; let s = it.reduce((a, b) => a + b.d, 0), me = 1e9, k = 0, ac = 0; const cu = Math.min(w, h);
          for (let i = 0; i < it.length; i++) { const a2 = ac + it[i].d, es = a2 / s * Math.max(w, h), pior = Math.max(...it.slice(0, i + 1).map(q => { const l = q.d / a2 * cu; return Math.max(l / es, es / l); })); if (pior > me) break; me = pior; ac = a2; k = i + 1; }
          const es = ac / s * Math.max(w, h); let q = 0;
          it.slice(0, k).forEach(z => {
            const l = z.d / ac * cu, r = w >= h ? [x, y + q, es, l] : [x + q, y, l, es]; q += l; const d = document.createElement('div'), gr = Math.min(r[2], r[3]);
            d.className = 'mp cx' + (gr < 80 ? ' pq' : ''); d.tabIndex = 0; d.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px;background:${CAT[z.c] || '#3b4a5e'};--i:${n++};transform-origin:0 0`;
            d.setAttribute('aria-label', `${z.a}: US$ ${br(z.d)} milhões`);
            d.innerHTML = (r[3] > 170 && r[2] > 150 ? foto({ ...z, r: '' }, '', r[2] > 300 ? '512fx384f' : '360fx270f') : '') + `<b style="font-size:${Math.max(gr < 80 ? 11 : 13, Math.min(36, gr / 6))}px">${z.a}</b><i${gr < 80 ? ' style="font-size:11px"' : ''}>US$ ${br(z.d)} mi</i>`; box.append(d);
            const tx = `<b>${z.a}</b>: US$ ${br(z.d, 1)} milhões (${br(z.p * 100, 1)}%)<br>A que mais gira: ${z.n}`; dica(d, () => tx); d.onfocus = () => { const b = d.getBoundingClientRect(); mostra(tx, b.left, b.top + 60); }; d.onblur = () => mostra('');
          });
          w >= h ? qd(it.slice(k), x + es, y, w - es, h) : qd(it.slice(k), x, y + es, w, h - es);
        }; qd(L, 0, 0, box.clientWidth, box.clientHeight);
      } });
  }
  { // raridade: vendas × dinheiro
    const td = D.rar.reduce((a, b) => a + b[1], 0), tu = D.rar.reduce((a, b) => a + b[2], 0), L = [...D.rar].reverse(), f = L[0];
    sec(1, { id: 'raridade', cls: 'lado', q: 'Quem vende muito é quem fatura muito?', r: `Não. <b>Facas e luvas</b> são <b data-n="faca_un">${br(f[2] / tu * 100, 1)}%</b> das vendas e ficam com <b data-n="faca_din">${br(f[1] / td * 100)}%</b> do dinheiro. As skins comuns fazem o contrário.`,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 470 : 540, e = H - 50, bl = c ? 44 : 110, m = c ? 104 : 170, xa = m, xb = W - m - bl, z = c ? 13 : 17; let ya = 34, yb = 34, o = '';
        L.forEach(([r, d, u]) => {
          const ha = u / tu * e, hb = d / td * e, k = COR[r], esq = ha > hb;
          o += `<path class="ap" style="--d:500ms" d="M${xa + bl},${ya} C${(xa + bl + xb) / 2},${ya} ${(xa + bl + xb) / 2},${yb} ${xb},${yb} V${yb + hb} C${(xa + bl + xb) / 2},${yb + hb} ${(xa + bl + xb) / 2},${ya + ha} ${xa + bl},${ya + ha}Z" fill="${k}" opacity=".26"/><rect x="${xa}" y="${ya}" width="${bl}" height="${Math.max(1.5, ha - 2)}" fill="${k}"/><rect x="${xb}" y="${yb}" width="${bl}" height="${Math.max(1.5, hb - 2)}" fill="${k}"/>`;
          if (ha > 15) o += `<text x="${xa - 8}" y="${ya + ha / 2 + 5}" text-anchor="end" font-size="${z}"><tspan class="${esq ? 'f8' : 'e'}">${esq ? r + ' ' : ''}${br(u / tu * 100)}%</tspan></text>`;
          if (hb > 15) o += `<text x="${xb + bl + 8}" y="${yb + hb / 2 + 5}" font-size="${z}"><tspan class="${!esq ? 'f8' : 'e'}">${br(d / td * 100)}%${!esq ? ' ' + r.replace('Faca ou luva', c ? 'Faca, luva' : 'Faca ou luva') : ''}</tspan></text>`;
          ya += ha; yb += hb;
        });
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="De cada 100 vendas e de cada 100 dólares, a parte de cada raridade. ${L.map(r => `${r[0]}: ${br(r[2] / tu * 100, 1)}% das vendas, ${br(r[1] / td * 100)}% do dinheiro`).join('. ')}."><text x="${xa + bl / 2}" y="18" text-anchor="middle" font-size="${z}" class="f8">${c ? 'vendas' : 'de cada 100 vendas'}</text><text x="${xb + bl / 2}" y="18" text-anchor="middle" font-size="${z}" class="f8">${c ? 'dinheiro' : 'de cada US$ 100'}</text>${o}</svg>`;
      } });
  }
  { // concentração
    const p = Math.round(D.conc.parte * 100);
    sec(1, { id: 'concentracao', q: 'E o dinheiro se espalha entre as skins?', r: `Pouco. De cada 100 skins, <b>10</b> ficam com <b data-n="conc">${p}%</b> do dinheiro.`,
      nota: `Em ${mesT(D.conc.mes)}. Aqui cada nível de desgaste de uma skin conta como uma. Fonte: análise 02.`,
      des: g => {
        const wf = n => `<div class="wf">${Array.from({ length: 100 }, (_, i) => `<i class="${i < n ? 's ap' : ''}" style="--i:${i}"></i>`).join('')}</div>`;
        g.innerHTML = `<div class="conc" role="img" aria-label="10 de cada 100 skins ficam com ${p} de cada 100 dólares"><figure><figcaption>10 de cada 100 skins<span>as que mais movimentam</span></figcaption>${wf(10)}</figure><div class="seta" aria-hidden="true">=</div><figure><figcaption>US$ ${p} de cada US$ 100<span>gastos no mês</span></figcaption>${wf(p)}</figure></div>`;
      } });
  }
  $('#f1').innerHTML = `Em 13 anos passaram US$ ${br(A.total.dinheiro / 1e9, 1)} bilhões pela Steam, e 10% das skins ficam com ${p0(D.conc.parte)} do dinheiro.`;
}
const p0 = x => br(x * 100) + '%';

/* ───────── capítulo 2 ───────── */
function cap2(D) {
  { // faixas de preço
    const tot = D.faixas.reduce((a, b) => a + b.n, 0), mx = Math.max(...D.faixas.map(f => f.n)), ate10 = (D.faixas[0].n + D.faixas[1].n) / tot;
    sec(2, { id: 'faixas', q: 'Quanto custa uma skin?', r: `A maioria custa pouco: <b data-n="ate10">${br(ate10 * 100)}%</b> saem por menos de US$ 10. Só <b data-n="mil">${D.faixas[4].n}</b> passam de US$ 1.000.`,
      nota: `${br(tot)} skins com preço na Steam em dezembro de 2026, contando cada desgaste. A foto é da mais negociada de cada faixa. Fonte: tabela mensal.`,
      des: g => {
        g.innerHTML = `<div class="lns">${D.faixas.map((f, i) => `<div class="ln">${foto(f.ex, f.ex.n)}<b>${f.t}<small>ex.: ${f.ex.n}</small></b><div class="tr"><i class="cx" style="width:${f.n / mx * (cel() ? 58 : 72)}%;--i:${i * 2};background:${['#9db4f5', '#6f90ee', '#2456e6', '#1b3a8f', '#14171c'][i]}"></i><strong>${br(f.n)}<small>${br(f.n / tot * 100)}%</small></strong></div></div>`).join('')}</div>`;
      } });
  }
  { // pódio
    const C = D.caras, mx = C[0].p, hb = 190;
    const pd = (k, i) => `<div class="pd">${foto(k, k.n, '512fx384f')}<div><b>${k.n}</b><small>${k.d}</small><strong${i === 0 ? ' data-n="cara"' : ''}>US$ ${br(k.p)}</strong></div><div class="deg cy" style="height:${Math.round(k.p / mx * hb)}px;--i:${[0, 3, 6][i]}">${i + 1}</div></div>`;
    sec(2, { id: 'caras', q: 'E as mais caras?', r: `Na ponta de cima, uma <b>${C[0].n}</b> é anunciada por <b>US$ ${br(C[0].p)}</b>.`,
      nota: 'Menor preço pedido entre cinco lojas em 22/12/2026, uma versão por skin, só as que estão em três lojas ou mais. É anúncio, não venda. Fonte: análise 23.',
      des: g => { g.innerHTML = `<div class="podio">${pd(C[1], 1)}${pd(C[0], 0)}${pd(C[2], 2)}</div><div class="resto">${C.slice(3).map((k, i) => `<div><span>${i + 4}º</span>${foto(k, k.n)}<b>${k.n}</b><strong>US$ ${br(k.p)}</strong></div>`).join('')}</div>`; } });
  }
  { // desgaste
    let at = 0; const N = ['Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
    const frase = k => `A mesma pintura, cinco estados. Uma <b>${k.n}</b> Nova de Fábrica custa <b data-n="desg">${br(k.p[0] / k.p[4], 1)} vezes</b> a Veterana de Guerra.`;
    const d = sec(2, { id: 'desgaste', q: 'Por que a mesma skin tem vários preços?', r: frase(D.desg[0]),
      nota: `Oito skins conhecidas, escolha nossa. Preço na Steam em dezembro de 2026. No conjunto das skins, a Nova de Fábrica típica custa ${br(D.desg_tipico[0], 1)} vezes a Testada em Campo (análise 18).`,
      des: (g, s, r) => {
        const k = D.desg[at], mx = Math.max(...k.p);
        if (!$('.esc', g)) {
          g.innerHTML = chips(D.desg.map(x => foto(x, '', '256fx192f') + x.n), at, '', 'Skin') + `<div class="esc-g"><div class="fg"></div><div><div class="esc">${N.map((_, i) => `<div><strong></strong><i class="cy" style="--i:${i * 2}"></i></div>`).join('')}</div><div class="esc-r">${N.map(n => `<span>${n}</span>`).join('')}</div></div></div>`;
          ligaChips($('.chips', g), i => { at = i; d.des(); });
        }
        $('.fg', g).innerHTML = foto(k, k.n, '512fx384f', 'gd');
        $$('.esc div', g).forEach((e, i) => { $('strong', e).textContent = usd(k.p[i]); $('i', e).style.height = (k.p[i] / mx * 84) + '%'; });
        $('.esc', g).setAttribute('role', 'img'); $('.esc', g).setAttribute('aria-label', N.map((n, i) => `${n}: ${usd(k.p[i])}`).join('; '));
        r.innerHTML = frase(k);
      } });
  }
  { // StatTrak e Souvenir
    const T = D.tipos, L = [['Normal', 1, '#9aa3af', 'a skin comum'], ['StatTrak', T.stattrak, '#cf6a1c', 'conta as eliminações'], ['Souvenir', T.souvenir, '#b98a0c', 'vem de campeonato']];
    sec(2, { id: 'tipos', cls: 'lado', q: 'E as versões especiais, quanto a mais?', r: `Onde a normal custa US$ 100, a <b>StatTrak</b> custa <b data-n="st">US$ ${br(T.stattrak * 100)}</b> e a <b>Souvenir</b>, <b data-n="so">US$ ${br(T.souvenir * 100)}</b>. É o típico: em ${br(T.so_barata * 100)}% dos casos a Souvenir sai mais barata.`,
      des: g => { g.innerHTML = `<div class="lns" role="img" aria-label="Normal 100, StatTrak ${br(T.stattrak * 100)}, Souvenir ${br(T.souvenir * 100)} dólares">${L.map(([n, v, c, t], i) => `<div class="ln" style="grid-template-columns:${cel() ? '1fr' : '170px 1fr'};height:${cel() ? 64 : 84}px"><b>${n}<small>${t}</small></b><div class="tr"><i class="cx" style="width:${v / T.souvenir * 74}%;background:${c};--i:${i * 3};height:${cel() ? 22 : 44}px"></i><strong>US$ ${br(v * 100)}</strong></div></div>`).join('')}</div><p class="nota">Mediana de ${br(T.pares_st)} pares StatTrak e ${br(T.pares_so)} pares Souvenir da mesma skin e desgaste, dezembro de 2026. Fonte: análises 17 e 26.</p>`; } });
  }
}

/* ───────── capítulo 3 ───────── */
function cap3(D) {
  { // anos
    const mx = D.ano.reduce((a, b) => b[1] > a[1] ? b : a), mn = D.ano.reduce((a, b) => b[1] < a[1] ? b : a), sub = D.ano.filter(a => a[1] > 0).length;
    sec(3, { id: 'anos', q: 'Em que anos as skins subiram?', r: `Em <b>${sub} de ${D.ano.length}</b>. O melhor foi <b>${mx[0]}</b>, com <b data-n="ano_max">${pc(mx[1])}</b>; o pior é <b>${mn[0]}</b>, com <b data-n="ano_min">${pc(mn[1])}</b>.`,
      nota: 'Mudança do preço típico da mesma skin, de dezembro a dezembro. 2026 vai até 23 de dezembro. Fonte: análise 10.',
      des: g => {
        const W = g.clientWidth, al = `Variação do preço por ano. ${D.ano.map(a => a[0] + ': ' + pc(a[1])).join('; ')}`;
        if (cel()) { const lh = 30, H = D.ano.length * lh + 6, x0 = 44 + (W - 44) * .46, e = (W - 44) * .54 / .4; g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${al}"><line x1="${x0}" x2="${x0}" y1="0" y2="${H}" stroke="#14171c" stroke-width="1.5"/>${D.ano.map(([a, v], i) => { const w = Math.max(2, Math.abs(v) * e * .78), y = i * lh + 4, x = v > 0 ? x0 : x0 - w; return `<text class="e" x="0" y="${y + 17}" font-size="14">${a}</text><rect class="cx" style="--i:${i};transform-box:fill-box;transform-origin:${v > 0 ? 0 : 100}% 50%" x="${x}" y="${y}" width="${w}" height="${lh - 8}" rx="3" fill="${v > 0 ? 'var(--sobe)' : 'var(--cai)'}"/><text x="${v > 0 ? x + w + 6 : x - 6}" y="${y + 17}" text-anchor="${v > 0 ? 'start' : 'end'}" font-size="14" class="f8">${pc(v)}</text>`; }).join('')}</svg>`; return; }
        const H = 440, z = 250, e = 520, bw = W / D.ano.length;
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${al}">${D.ano.map(([a, v], i) => { const h = Math.max(3, Math.abs(v) * e), y = v > 0 ? z - h : z, x = i * bw + 7, c = x + (bw - 14) / 2; return `<rect class="cy" style="--i:${i};transform-origin:50% ${v > 0 ? 100 : 0}%" x="${x}" y="${y}" width="${bw - 14}" height="${h}" rx="4" fill="${v > 0 ? 'var(--sobe)' : 'var(--cai)'}"/><text x="${c}" y="${v > 0 ? y - 10 : y + h + 24}" text-anchor="middle" font-size="20" class="f8">${pc(v)}</text><text class="e" x="${c}" y="${v > 0 ? z + 24 : z - 10}" text-anchor="middle" font-size="16">${a}</text>`; }).join('')}<line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="#14171c" stroke-width="1.5"/></svg>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), a = D.ano[Math.max(0, Math.min(D.ano.length - 1, Math.floor((e.clientX - r.left) / r.width * D.ano.length)))]; return `<b>${a[0]}</b>: preço típico ${pc(a[1])}<br>${br(a[2] * 100)}% das skins subiram`; });
      } });
  }
  { // calendário
    const A = {}; D.cal.forEach(([m, v]) => A[m] = v); const cor = v => { const a = Math.min(1, Math.abs(v) / .1); return `background:color-mix(in srgb,${v > 0 ? '#0b8457' : '#cf3a31'} ${Math.round(8 + a * 92)}%,#fff);color:${a > .9 ? '#fff' : '#14171c'}`; };
    const anos = Array.from({ length: 13 }, (_, i) => 2014 + i), pos = MES.map((_, i) => anos.filter(a => A[a + '-' + String(i + 1).padStart(2, '0')] > 0).length), mi = pos.indexOf(Math.max(...pos)), pi = pos.indexOf(Math.min(...pos));
    const MC = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    sec(3, { id: 'calendario', q: 'E dentro do ano, tem mês bom?', r: `Tem padrão, não regra: <b>${MC[mi]}</b> subiu em <b data-n="mes_bom">${pos[mi]} dos 13</b> anos; <b>${MC[pi]}</b>, só em ${pos[pi]}.`,
      nota: 'Cada quadro é um mês: quanto mudou o preço típico da mesma skin em relação ao mês anterior, em %. Fonte: tabela mensal.',
      des: g => {
        g.innerHTML = `<table><caption class="pular">Variação mensal do preço típico, em %</caption><tr><td></td>${MES.map(m => `<th scope="col">${cel() ? m[0].toUpperCase() : m}</th>`).join('')}</tr>${anos.map(a => `<tr><th scope="row">${cel() ? "'" + String(a).slice(2) : a}</th>${MES.map((_, i) => { const k = a + '-' + String(i + 1).padStart(2, '0'), v = A[k]; return v == null ? '<td></td>' : `<td data-m="${k}" style="${cor(v)}">${pc(v).replace('%', '')}</td>`; }).join('')}</tr>`).join('')}</table><div class="esc-cor"><span>−10% ou pior</span>${[-.1, -.05, -.01, .01, .05, .1].map(v => `<i style="${cor(v)}"></i>`).join('')}<span>+10% ou mais</span></div>`;
        dica($('table', g), e => { const t = e.target.closest('td[data-m]'); return t ? `<b>${mesT(t.dataset.m)}</b>: ${pc(A[t.dataset.m])}` : ''; });
      } });
  }
  { // depois da estreia
    const E = D.estreia, m1 = E[1][1], m6 = E[6][1], fim = E[E.length - 1][1];
    sec(3, { id: 'estreia', cls: 'lado inv', q: 'Skin nova é mais cara?', r: `É. US$ 100 pagos no mês de estreia viram <b data-n="est1">US$ ${br(m1 * 100)}</b> um mês depois e <b data-n="est6">US$ ${br(m6 * 100)}</b> em seis. Depois o preço para de cair.`,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 300 : 400, b = H - 34, t = 36, bw = W / E.length, Y = v => b - v * (b - t), rot = [0, 1, 3, 6, 12, 24];
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Quanto valem 100 dólares pagos na estreia: ${rot.map(i => `mês ${i}, ${br(E[i][1] * 100)}`).join('; ')}">${E.map(([m, v], i) => { const x = i * bw + (c ? 1.5 : 3), w = bw - (c ? 3 : 6), y = Y(v); return `<rect class="cy" style="--i:${i};transform-origin:50% 100%" x="${x}" y="${y}" width="${w}" height="${b - y}" rx="${c ? 2 : 3}" fill="${i === 0 ? '#14171c' : '#2456e6'}" opacity="${i === 0 || rot.includes(i) ? 1 : .45}"/>${rot.includes(i) ? `<text x="${i === 0 ? x : x + w / 2}" y="${y - 8}" text-anchor="${i === 0 ? 'start' : i === 24 ? 'end' : 'middle'}" font-size="${c ? 13 : 17}" class="f8">${i === 0 ? 'US$ 100' : (i === 24 && !c ? 'US$ ' : '') + br(v * 100)}</text><text class="e" x="${i === 0 ? x : x + w / 2}" y="${b + 22}" text-anchor="${i === 0 ? 'start' : i === 24 ? 'end' : 'middle'}" font-size="${c ? 12.5 : 15}">${i === 0 ? 'estreia' : i === 1 ? '' : i === 24 ? '2 anos' : i === 12 ? '1 ano' : c && i === 3 ? '' : i + ' meses'}</text>` : ''}`; }).join('')}<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/></svg><p class="nota">Preço típico de ${br(D.estreia_n)} skins (cada desgaste conta) que têm 24 meses de Steam, sem Souvenir. Fonte: análise 25.</p>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), x = E[Math.max(0, Math.min(E.length - 1, Math.floor((e.clientX - r.left) / r.width * E.length)))]; return `<b>${x[0] === 0 ? 'Mês de estreia' : x[0] + (x[0] === 1 ? ' mês' : ' meses') + ' depois'}</b>: US$ ${br(x[1] * 100, 1)}`; });
      } });
  }
  { // Ocultas viram faca
    const O = D.ocultas, n = O.meses.length, ip = O.oculto.indexOf(Math.max(...O.oculto)), ult = n - 1;
    sec(3, { id: 'ocultas', q: 'Uma regra do jogo mexe no preço?', r: `Muito. Em 22 de outubro de 2025 o jogo passou a trocar cinco skins <b>Ocultas</b> por uma faca. US$ 100 nelas viraram <b data-n="oc_pico">US$ ${br(O.oculto[ip] * 100)}</b> em ${mesT(O.meses[ip])}. Hoje são <b data-n="oc_hoje">US$ ${br(O.oculto[ult] * 100)}</b>.`,
      nota: `Preço típico de ${br(O.n_oculto)} skins Ocultas e de ${br(O.n_outras)} outras (cada desgaste conta), sempre as mesmas, com setembro de 2025 valendo US$ 100. A coincidência de datas não prova a causa. Fonte: tabela mensal, regra da análise 24.`,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 340 : 440, l = 0, r = c ? 86 : 150, t = 58, b = H - 30, X = i => l + i / (n - 1) * (W - l - r), lo = .6, hi = 1.75, Y = v => b - (v - lo) / (hi - lo) * (b - t), pts = a => a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' '), i0 = O.meses.indexOf('2025-09'), z = c ? 13 : 16, ev = X(i0 + 22 / 31);
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço das Ocultas e das outras skins desde setembro de 2025. Ocultas: pico de ${br(O.oculto[ip] * 100)}, hoje ${br(O.oculto[ult] * 100)}. Outras: hoje ${br(O.outras[ult] * 100)}.">
<line x1="${l}" x2="${W - r}" y1="${Y(1)}" y2="${Y(1)}" stroke="#9aa3af" stroke-dasharray="4 4"/><text class="e" x="${l}" y="${Y(1) + 18}" font-size="${z - 1}">${c ? 'US$ 100' : 'US$ 100 em set de 2025'}</text>
<line x1="${ev}" x2="${ev}" y1="20" y2="${b}" stroke="#14171c" stroke-width="1.5"/><text x="${ev}" y="13" font-size="${z - 1}" class="f8" text-anchor="${c ? 'start' : 'middle'}" ${c ? `dx="-40"` : ''}>22 de outubro: a troca começa</text>
<polyline class="tz" pathLength="1" points="${pts(O.outras)}" fill="none" stroke="#5d6470" stroke-width="3" stroke-linejoin="round"/><polyline class="tz" pathLength="1" points="${pts(O.oculto)}" fill="none" stroke="${COR.Oculto}" stroke-width="${c ? 3.5 : 4.5}" stroke-linejoin="round"/>
<g class="ap" style="--d:1500ms"><circle cx="${X(ip)}" cy="${Y(O.oculto[ip])}" r="6" fill="${COR.Oculto}" stroke="#fff" stroke-width="2"/><text x="${X(ip)}" y="${Y(O.oculto[ip]) - 14}" text-anchor="middle" font-size="${z + 2}" class="f8">US$ ${br(O.oculto[ip] * 100)}</text>
<circle cx="${X(ult)}" cy="${Y(O.oculto[ult])}" r="6" fill="${COR.Oculto}" stroke="#fff" stroke-width="2"/><text x="${X(ult) + 12}" y="${Y(O.oculto[ult]) - 2}" font-size="${z + 2}" class="f8">US$ ${br(O.oculto[ult] * 100)}</text><text x="${X(ult) + 12}" y="${Y(O.oculto[ult]) + z + 1}" font-size="${z - 1}" class="f8">Ocultas</text>
<circle cx="${X(ult)}" cy="${Y(O.outras[ult])}" r="6" fill="#5d6470" stroke="#fff" stroke-width="2"/><text x="${X(ult) + 12}" y="${Y(O.outras[ult]) + 2}" font-size="${z + 2}" class="f8" data-n="oc_outras">US$ ${br(O.outras[ult] * 100)}</text><text class="e" x="${X(ult) + 12}" y="${Y(O.outras[ult]) + z + 5}" font-size="${z - 1}">${c ? 'as outras' : 'todas as outras'}</text></g>
<line x1="${l}" x2="${W - r}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/>${O.meses.map((m, i) => (c ? i % 6 === 0 : i % 3 === 0) ? `<text class="e" x="${X(i)}" y="${b + 20}" font-size="${z - 2}" text-anchor="${i === 0 ? 'start' : 'middle'}">${MES[+m.slice(5) - 1]} ${m.slice(2, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const q = g.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - q.left - l) / (q.width - l - r) * (n - 1)))); return `<b>${mesT(O.meses[i])}</b><br>Ocultas: US$ ${br(O.oculto[i] * 100)}<br>Outras: US$ ${br(O.outras[i] * 100)}`; });
      } });
  }
  const mn = D.ano.reduce((a, b) => b[1] < a[1] ? b : a);
  $('#f2').innerHTML = `US$ 100 pagos na estreia viram US$ ${br(D.estreia[6][1] * 100)} em seis meses, no caso típico.`;
  $('#f3').innerHTML = `O preço subiu em ${D.ano.filter(a => a[1] > 0).length} de ${D.ano.length} anos, e ${mn[0]} foi o pior da série: ${pc(mn[1])}.`;
}

/* ───────── capítulo 4 ───────── */
const TETO = 1700; // perto do teto da Steam: fora da conta de valorização
function cap4(D) {
  const HOJE = '2026-12', anosC = Array.from({ length: 12 }, (_, i) => 2014 + i);
  let ANO = 2016;
  const conta = (k, a) => { const p = k.p[a + '-12'], h = k.p[HOJE]; return !p ? { m: 'ainda não tinha preço' } : (p >= TETO || h >= TETO) ? { m: 'no teto da Steam, fora da conta' } : { v: h / p * 100, p }; };
  { // US$ 100
    const H = () => cel() ? 76 : 70;
    const frase = () => { const L = D.fam.map(k => ({ k, ...conta(k, ANO) })).filter(x => x.v).sort((a, b) => b.v - a.v), g = L.filter(x => x.v > 100).length; return `US$ 100 em cada uma destas oito famosas, em dezembro de <b>${ANO}</b>. Hoje, <b>${g} de ${L.length}</b> valem mais. A <b>${L[0].k.n}</b> viraria <b data-n="cem">US$ ${br(L[0].v)}</b>.`; };
    const d = sec(4, { id: 'cem', q: 'E se você tivesse guardado US$ 100 em uma skin?', r: frase(),
      nota: 'Oito skins famosas, escolha nossa, cada uma no desgaste mais negociado. Preço de dezembro do ano escolhido contra dezembro de 2026, sem descontar a taxa de 15% da Steam. Fonte: tabela mensal.',
      des: (g, s, r) => {
        if (!$('.lns', g)) {
          g.innerHTML = chips(anosC.map(a => a), anosC.indexOf(ANO), 'anos', 'Ano da compra') + `<div class="lns abs">${D.fam.map((k, i) => `<div class="ln">${foto(k, k.n)}<b>${k.n}<small>${k.d}</small></b><div class="tr"><i class="cx" style="--i:${i}"></i><strong></strong></div></div>`).join('')}<div class="marca100"><span>os US$ 100 da compra</span></div></div>`;
          ligaChips($('.chips', g), i => { ANO = anosC[i]; d.des(); document.dispatchEvent(new CustomEvent('ano', { detail: ANO })); });
        }
        const L = D.fam.map((k, i) => ({ i, ...conta(k, ANO) })), o = [...L].sort((a, b) => (b.v || -1) - (a.v || -1)), mx = Math.max(100, ...L.map(x => x.v || 0)), h = H(), els = $$('.ln', g), esc = cel() ? 62 : 76;
        $('.lns', g).style.height = L.length * h + 'px';
        o.forEach((x, p) => { const e = els[x.i], b = $('.tr i', e), st = $('.tr strong', e); e.style.transform = `translateY(${p * h}px)`; e.classList.toggle('fora', !x.v); if (x.v) { b.style.width = x.v / mx * esc + '%'; b.style.background = x.v >= 100 ? 'var(--sobe)' : 'var(--cai)'; st.innerHTML = `US$ ${br(x.v)}`; e.dataset.t = `<b>${D.fam[x.i].n}</b><br>dez de ${ANO}: ${usd(x.p)}<br>dez de 2026: ${usd(D.fam[x.i].p[HOJE])}`; } else { st.textContent = x.m; e.dataset.t = ''; } });
        const tr = $('.tr', els[0]), m = $('.marca100', g); m.style.left = (tr.offsetLeft + tr.clientWidth * (100 / mx * esc / 100)) + 'px';
        r.innerHTML = frase();
      } });
    dica(d.g, e => { const l = e.target.closest('.ln'); return l ? l.dataset.t : ''; });
  }
  { // de cada 10
    const Z = D.doze, hi = Z.hist, melhor = hi.reduce((a, b) => b[1] > a[1] ? b : a);
    const fila = (v, t, n) => `<div><p><b data-n="${n}">${br(v * 10, 1)}</b>${t}</p><div class="fila">${Array.from({ length: 10 }, (_, i) => `<i>${v * 10 > i ? `<u class="cx" style="--i:${i * 4};width:${Math.min(1, v * 10 - i) * 100}%"></u>` : ''}</i>`).join('')}</div></div>`;
    sec(4, { id: 'doze', cls: 'lado', q: 'Guardar por um ano costuma dar certo?', r: `Depende do ano. Nos últimos 12 meses, <b>${br(Z.subiu * 10, 1)}</b> de cada 10 skins subiu, e só <b>${br(Z.lucrou * 10, 1)}</b> daria lucro depois da taxa de 15% da Steam. Em ${melhor[0].slice(0, 4)}, ${Math.round(melhor[1] * 10)} de cada 10 subiram.`,
      des: g => {
        g.innerHTML = `<div class="dez" role="img" aria-label="De cada 10 skins, ${br(Z.subiu * 10, 1)} subiram em 12 meses e ${br(Z.lucrou * 10, 1)} dariam lucro depois da taxa">${fila(Z.subiu, 'de cada 10 subiram em 12 meses', 'subiu')}${fila(Z.lucrou, 'dariam lucro depois da taxa', 'lucrou')}<div><p class="hist-t">De cada 10, quantas subiram em cada ano</p><div class="hist">${hi.map(([m, v], i) => { const q = Math.round(v * 10); return `<div class="${i === hi.length - 1 ? 'hoje' : ''}"><b>${q}</b>${Array.from({ length: 10 }, (_, j) => `<i class="${9 - j < q ? 's' : ''}"></i>`).join('')}<span>${cel() ? "'" + m.slice(2, 4) : m.slice(0, 4)}</span></div>`; }).join('')}</div></div></div><p class="nota">${br(Z.versoes)} skins com preço em dezembro de 2025 e de 2026 (cada desgaste conta). Lucro: preço de hoje dividido por 1,15 maior que o pago. Fonte: análises 10 e 11.</p>`;
      } });
  }
  { // campeãs
    const C = D.campeas, top = C.reduce((a, b) => b.x > a.x ? b : a);
    sec(4, { id: 'campeas', q: 'Qual foi a campeã de cada ano?', r: `Quase nunca a famosa. A maior alta de um ano só foi da <b>${top.n}</b>, em ${top.ano}: de ${usd(top.de)} para ${usd(top.ate)}, <b data-n="camp">${br(top.ate / top.de)} vezes</b> o preço.`,
      nota: 'A que mais subiu de dezembro a dezembro entre as que custavam US$ 1 ou mais e venderam 10 unidades ou mais nos dois meses, sem Souvenir. Fonte: análise 09.',
      des: g => { g.innerHTML = `<div class="camp" tabindex="0" role="list" aria-label="A skin que mais subiu em cada ano">${C.map((k, i) => `<div class="cp" role="listitem"><span class="a">${k.ano}</span>${foto(k, k.n)}<b>${k.n}</b><small>${k.t === 'StatTrak' ? 'StatTrak · ' : ''}${k.d}</small><strong>${br(k.ate / k.de, k.ate / k.de < 9.95 ? 1 : 0)} vezes</strong><small>${usd(k.de)} para ${usd(k.ate)}</small></div>`).join('')}</div>`; } });
  }
  { // famosas
    sec(4, { id: 'famosas', q: 'E as famosas, como andaram?', r: `Subiram por dez anos e devolveram parte em 2026. Cada quadro tem a sua escala.`,
      nota: 'As mesmas oito famosas. Preço mensal na Steam, em dólar, de 2014 a 2026. Fonte: tabela mensal.',
      des: g => {
        g.innerHTML = '<div class="gr"></div>';
        D.fam.forEach(k => {
          const ks = Object.keys(k.p).filter(x => x >= '2014-01'), X = x => ((+x.slice(0, 4) - 2014) * 12 + +x.slice(5) - 1) / 155 * 260, mx = Math.max(...ks.map(x => k.p[x])), kmx = ks.find(x => k.p[x] === mx), Y = v => 112 - v / mx * 96, d = document.createElement('div'); d.className = 'mi'; const pt = ks.map(x => X(x).toFixed(1) + ',' + Y(k.p[x]).toFixed(1)).join(' '), u = ks[ks.length - 1];
          d.innerHTML = foto(k, k.n) + `<b>${k.n}</b><span class="x">${usd(k.p[u]).replace(/,\d\d$/, '')}<small class="e" style="color:var(--c)">recorde ${usd(mx).replace(/,\d\d$/, '')}</small></span><svg viewBox="0 0 260 134" role="img" aria-label="${k.n}: de ${usd(k.p[ks[0]])} em ${ks[0].slice(0, 4)} a ${usd(k.p[u])} em 2026, com recorde de ${usd(mx)} em ${mesT(kmx)}"><polygon class="ap" style="--d:700ms" points="${X(ks[0])},112 ${pt} ${X(u)},112" fill="#2456e6" opacity=".12"/><polyline class="tz" pathLength="1" points="${pt}" fill="none" stroke="#2456e6" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(kmx)}" cy="${Y(mx)}" r="3.5" fill="#fff" stroke="#14171c" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(k.p[u])}" r="5" fill="#2456e6"/><line x1="0" x2="260" y1="112" y2="112" stroke="#14171c"/><text class="e" x="0" y="130" font-size="14">2014</text><text class="e" x="260" y="130" font-size="14" text-anchor="end">2026</text></svg>`;
          $('.gr', g).append(d); const v = $('svg', d); dica(v, e => { const r = v.getBoundingClientRect(), i = Math.max(0, Math.min(155, Math.round((e.clientX - r.left) / r.width * 155))), m = (2014 + Math.floor(i / 12)) + '-' + String(i % 12 + 1).padStart(2, '0'); return k.p[m] ? `<b>${mesT(m)}</b>: ${usd(k.p[m])}` : ''; });
        });
      } });
  }
  { // dólar × real
    const C = D.cambio, u = C[C.length - 1], n = C.length;
    sec(4, { id: 'cambio', cls: 'lado', q: 'E para quem paga em real?', r: `A alta dobra. As skins que já existiam em 2015 valem <b data-n="vd">${br(u[1], 1)} vezes</b> o preço daquele ano em dólar e <b data-n="vr">${br(u[2], 1)} vezes</b> em real: o dólar foi de R$ ${br(C[0][3], 2)} para R$ ${br(u[3], 2)}.`,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 320 : 420, r = c ? 92 : 130, t = 24, b = H - 30, mx = Math.max(...C.map(x => x[2])) * 1.04, X = i => i / (n - 1) * (W - r), Y = v => b - v / mx * (b - t), pts = j => C.map((x, i) => X(i).toFixed(1) + ',' + Y(x[j]).toFixed(1)).join(' '), z = c ? 13 : 16;
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço das skins de 2015 em dólar e em real, em vezes o preço de janeiro de 2015. Dólar: ${br(u[1], 1)} vezes. Real: ${br(u[2], 1)} vezes."><line x1="0" x2="${W - r}" y1="${Y(1)}" y2="${Y(1)}" stroke="#9aa3af" stroke-dasharray="4 4"/><text class="e" x="${W - r}" y="${Y(1) + 17}" text-anchor="end" font-size="${z - 2}">preço de jan de 2015</text>
<polyline class="tz" pathLength="1" points="${pts(1)}" fill="none" stroke="#5d6470" stroke-width="3" stroke-linejoin="round"/><polyline class="tz" pathLength="1" points="${pts(2)}" fill="none" stroke="#2456e6" stroke-width="${c ? 3.5 : 4}" stroke-linejoin="round"/>
<g class="ap" style="--d:1500ms"><circle cx="${X(n - 1)}" cy="${Y(u[2])}" r="6" fill="#2456e6" stroke="#fff" stroke-width="2"/><text x="${X(n - 1) + 12}" y="${Y(u[2]) + 2}" font-size="${z + 3}" class="f8">${br(u[2], 1)} vezes</text><text x="${X(n - 1) + 12}" y="${Y(u[2]) + z + 6}" font-size="${z - 1}" class="f8">em real</text>
<circle cx="${X(n - 1)}" cy="${Y(u[1])}" r="6" fill="#5d6470" stroke="#fff" stroke-width="2"/><text x="${X(n - 1) + 12}" y="${Y(u[1]) + 2}" font-size="${z + 3}" class="f8">${br(u[1], 1)} vezes</text><text class="e" x="${X(n - 1) + 12}" y="${Y(u[1]) + z + 6}" font-size="${z - 1}">em dólar</text></g>
<line x1="0" x2="${W - r}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/>${C.map((x, i) => x[0].endsWith('-01') && +x[0].slice(0, 4) % (c ? 4 : 2) === 1 ? `<text class="e" x="${X(i)}" y="${b + 20}" font-size="${z - 2}">${x[0].slice(0, 4)}</text>` : '').join('')}</svg><p class="nota">Preço típico das skins com preço em janeiro de 2015, sempre as mesmas, e câmbio médio do mês. Fonte: análise 19.</p>`;
        dica($('svg', g), e => { const q = g.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - q.left) / (q.width - r) * (n - 1)))); return `<b>${mesT(C[i][0])}</b><br>em real: ${br(C[i][2], 1)} vezes<br>em dólar: ${br(C[i][1], 1)} vezes<br>dólar a R$ ${br(C[i][3], 2)}`; });
      } });
  }
  busca(D, () => ANO, anosC);
}

/* ───────── busca: carrega as 1.974 skins só quando alguém usa ───────── */
function busca(D, anoAtual, anosC) {
  let B = null, U = null, off = null, carregando = null, sel = -1, achados = [], atual = null, anoB = anoAtual();
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const carrega = () => carregando || (carregando = Promise.all([J('dados/busca.json'), fetch('dados/busca.bin').then(r => r.arrayBuffer())]).then(([j, b]) => {
    B = j; U = new Uint16Array(b); const M = j.meses[1]; let o = 0; off = j.skins.map(s => { const d = o; o += M - s[4]; return d; });
    B.nomes = j.skins.map(s => norm(s[0] + ' ' + s[1])); B.M = M; B.y0 = +j.meses[0].slice(0, 4); B.m0 = +j.meses[0].slice(5) - 1; document.documentElement.dataset.busca = j.skins.length;
  }));
  const serie = i => { const s = B.skins[i], n = B.M - s[4], a = []; for (let m = 0; m < n; m++) { const q = U[off[i] + m]; a.push(q ? Math.exp(q / 4000) / 1000 : null); } return { ini: s[4], p: a }; };
  const rot = m => { const t = B.m0 + m; return (B.y0 + Math.floor(t / 12)) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const d = sec(4, { id: 'sua', q: 'E a sua skin?', r: 'Procure entre as <b>1.974</b>. O preço, a vida inteira dela e quanto renderiam US$ 100.',
    nota: 'Preço mensal na Steam da versão normal mais negociada de cada skin. Meses sem venda ficam em branco.',
    des: g => {
      if (!$('.busca', g)) {
        g.innerHTML = `<div class="busca"><label class="pular" for="q">Nome da skin</label><input id="q" type="search" role="combobox" aria-expanded="false" aria-controls="lista" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${cel() ? 'Digite o nome da skin' : 'Digite: Asiimov, Karambit, Dragon Lore...'}"><ul id="lista" role="listbox" aria-label="Skins encontradas"></ul></div><div class="ficha" aria-live="polite"></div>`;
        const q = $('#q', g), li = $('#lista', g);
        const lista = () => { li.innerHTML = achados.map((i, p) => { const s = B.skins[i]; return `<li role="option" id="op${p}" data-i="${i}" aria-selected="${p === sel}">${foto({ f: s[3], r: s[2] }, '', '256fx192f')}<span>${esc(s[0])} ${esc(s[1])}</span><small>${s[6] ? usd(s[6]) : 'sem preço'}</small></li>`; }).join(''); q.setAttribute('aria-expanded', achados.length > 0); q.setAttribute('aria-activedescendant', sel >= 0 ? 'op' + sel : ''); };
        const procura = () => { const t = norm(q.value.trim()).split(/\s+/).filter(Boolean); sel = -1; if (!t.length || !B) { achados = []; return lista(); } achados = []; for (let i = 0; i < B.nomes.length && achados.length < 8; i++) if (t.every(x => B.nomes[i].includes(x))) achados.push(i); if (!achados.length) { li.innerHTML = '<li aria-disabled="true">Nenhuma skin com esse nome.</li>'; return; } lista(); };
        const escolhe = i => { achados = []; sel = -1; lista(); const s = B.skins[i]; q.value = s[0] + ' ' + s[1]; mostraFicha(i); };
        q.addEventListener('focus', () => carrega().then(procura), { once: true });
        q.addEventListener('input', () => carrega().then(procura));
        q.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!achados.length) return; e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + achados.length) % achados.length; lista(); $('#op' + sel, li).scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && achados.length) { e.preventDefault(); escolhe(achados[Math.max(0, sel)]); } else if (e.key === 'Escape') { achados = []; lista(); } });
        li.addEventListener('pointerdown', e => { const l = e.target.closest('li[data-i]'); if (l) { e.preventDefault(); escolhe(+l.dataset.i); } });
        q.addEventListener('blur', () => setTimeout(() => { achados = []; lista(); }, 150));
        // exemplo inicial sem baixar o índice: uma das oito famosas, que já está na página
        const k = D.fam[1], ks = Object.keys(k.p); atual = { n: k.n, r: k.r, f: k.f, d: k.d, pm: Object.fromEntries(ks.map(m => [m, k.p[m]])) };
      }
      ficha(g);
    } });
  const mostraFicha = i => { const s = B.skins[i], sr = serie(i), pm = {}; sr.p.forEach((v, m) => { if (v) pm[rot(sr.ini + m)] = v; }); const um = Object.keys(pm).sort().pop(); if (s[6] && um === '2026-12') pm[um] = s[6]; /* o preço de hoje vem exato da ficha; a série é comprimida */ atual = { n: s[0] + ' ' + s[1], r: s[2], f: s[3], d: B.desg[s[5]], pm }; ficha(d.g); };
  function ficha(g) {
    const k = atual, ks = Object.keys(k.pm).sort(), el = $('.ficha', g); if (!ks.length) { el.innerHTML = `<div>${foto(k, k.n, '512fx384f', 'gd')}</div><div><h4>${esc(k.n)}</h4><p class="rr"><i style="background:${COR[k.r]}"></i>${k.r}</p><p>Sem preço suficiente na Steam para desenhar a história.</p></div>`; return; }
    const u = ks[ks.length - 1], hoje = k.pm[u], mx = Math.max(...ks.map(m => k.pm[m])), kmx = ks.find(m => k.pm[m] === mx), anos = anosC.filter(a => k.pm[a + '-12'] && u === '2026-12'); if (!anos.includes(anoB)) anoB = anos.includes(anoAtual()) ? anoAtual() : anos[0];
    const idx = m => (+m.slice(0, 4) - 2013) * 12 + +m.slice(5) - 8, i0 = idx(ks[0]), i1 = Math.max(idx('2026-12'), i0 + 1), W = 560, H = 150, X = m => (idx(m) - i0) / (i1 - i0) * W, Y = v => 126 - v / mx * 108;
    let pt = '', ant = null; ks.forEach(m => { pt += (ant !== null && idx(m) === ant + 1 ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(k.pm[m]).toFixed(1); ant = idx(m); });
    const teto = mx >= TETO, c = anoB && k.pm[anoB + '-12'], v = c ? hoje / c * 100 : 0;
    el.innerHTML = `<div>${foto(k, k.n, '512fx384f', 'gd')}</div><div><h4>${esc(k.n)}</h4><p class="rr"><i style="background:${COR[k.r]}"></i>${k.r} · ${k.d}</p>
<div class="nums"><div><strong data-n="busca_preco">${usd(hoje)}</strong>${u === '2026-12' ? 'hoje' : 'último preço, ' + mesT(u)}</div><div><strong>${usd(mx)}</strong>recorde, ${mesT(kmx)}</div><div><strong>${pc(hoje / mx - 1)}</strong>contra o recorde</div></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço de ${esc(k.n)} de ${mesT(ks[0])} a ${mesT(u)}"><path d="${pt}" fill="none" stroke="#2456e6" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(kmx)}" cy="${Y(mx)}" r="4" fill="#fff" stroke="#14171c" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(hoje)}" r="5" fill="#2456e6"/><line x1="0" x2="${W}" y1="126" y2="126" stroke="#14171c"/><text class="e" x="0" y="145" font-size="14">${ks[0].slice(0, 4)}</text><text class="e" x="${W}" y="145" font-size="14" text-anchor="end">2026</text></svg>
${teto ? '<p class="cem">Esta skin encosta no teto de preço da Steam, então a conta dos US$ 100 não vale para ela.</p>' : anos.length ? `<p class="cem">US$ 100 nela em dezembro de <b>${anoB}</b> seriam <b data-n="busca_cem" style="color:${v >= 100 ? 'var(--sobe)' : 'var(--cai)'}">US$ ${br(v)}</b> hoje.</p>${chips(anos, anos.indexOf(anoB), 'anos', 'Ano da compra')}` : '<p class="cem">Ainda não tem um dezembro para comparar.</p>'}</div>`;
    const ch = $('.chips', el); if (ch) ligaChips(ch, i => { anoB = anos[i]; ficha(g); $$('button', $('.chips', el))[i].focus(); });
    const sv = $('svg', el); dica(sv, e => { const r = sv.getBoundingClientRect(), i = i0 + Math.round((e.clientX - r.left) / r.width * (i1 - i0)), m = ks.find(x => idx(x) === i); return m ? `<b>${mesT(m)}</b>: ${usd(k.pm[m])}` : ''; });
  }
  document.addEventListener('ano', e => { anoB = e.detail; ficha(d.g); });
}

/* ───────── capítulo 5 ───────── */
function cap5(D) {
  { // loja mais barata
    const L = D.lojas, mx = L[0].p;
    sec(5, { id: 'lojas', cls: 'lado', q: 'Em qual loja está mais barato?', r: `Em nenhuma sempre. A <b>${L[0].l}</b> tem o menor preço em <b data-n="loja">${br(L[0].p * 100)}%</b> das skins. Entre a loja mais cara e a mais barata, a diferença típica é de <b data-n="dif">${br(D.dif.tipica * 100)}%</b>.`,
      des: g => { g.innerHTML = `<div class="lns" role="img" aria-label="Em quantas skins cada loja tem o menor preço: ${L.map(l => l.l + ' ' + br(l.p * 100) + '%').join(', ')}">${L.map((l, i) => `<div class="ln" style="grid-template-columns:${cel() ? '1fr' : '150px 1fr'};height:${cel() ? 58 : 66}px"><b>${l.l}</b><div class="tr"><i class="cx" style="width:${l.p / mx * 74}%;--i:${i * 2};background:${i === 0 ? 'var(--sobe)' : '#9aa3af'}"></i><strong>${br(l.p * 100)}%</strong></div></div>`).join('')}</div><p class="nota">${br(D.dif.versoes)} skins (cada desgaste conta) à venda em três lojas ou mais em 22/12/2026. Preço pedido, sem frete nem taxa de saque. Empate conta para as duas lojas. Fonte: análises 21 e 22.</p>`; } });
  }
  { // a mesma skin em cada loja
    let at = 0;
    const ord = k => Object.entries(k.p).filter(x => x[1]).sort((a, b) => a[1] - b[1]);
    const frase = k => { const o = ord(k), a = o[0], z = o[o.length - 1]; return `A mesma <b>${k.n}</b> sai por <b>${usd(a[1])}</b> na ${a[0]} e por ${usd(z[1])} na ${z[0]}: <b data-n="mesma">${br((z[1] / a[1] - 1) * 100)}%</b> a mais.`; };
    const d = sec(5, { id: 'mesma', q: 'Quanto muda a mesma skin de uma loja para outra?', r: frase(D.mesma[0]),
      nota: 'As oito famosas, no mesmo desgaste em todas as lojas. Menor anúncio de cada loja em 22/12/2026.',
      des: (g, s, r) => {
        const k = D.mesma[at], o = ord(k), mx = o[o.length - 1][1], sem = Object.entries(k.p).filter(x => !x[1]);
        if (!$('.esc-g', g)) { g.innerHTML = chips(D.mesma.map(x => foto(x, '', '256fx192f') + x.n), at, '', 'Skin') + `<div class="esc-g" style="align-items:center"><div class="fg"></div><div class="lj"></div></div>`; ligaChips($('.chips', g), i => { at = i; d.des(); }); }
        $('.fg', g).innerHTML = foto(k, k.n, '512fx384f', 'gd');
        $('.lj', g).innerHTML = `<div class="lns" role="img" aria-label="${o.map(x => x[0] + ' ' + usd(x[1])).join(', ')}">${o.map(([l, p], i) => `<div class="ln" style="grid-template-columns:${cel() ? '1fr' : '130px 1fr'};height:${cel() ? 56 : 62}px"><b>${l}</b><div class="tr"><i style="width:${p / mx * (cel() ? 56 : 64)}%;background:${i === 0 ? 'var(--sobe)' : '#9aa3af'}"></i><strong>${usd(p)}<small>${i === 0 ? 'mais barata' : '+' + br((p / o[0][1] - 1) * 100) + '%'}</small></strong></div></div>`).join('')}${sem.map(([l]) => `<div class="ln fora" style="grid-template-columns:${cel() ? '1fr' : '130px 1fr'};height:${cel() ? 56 : 62}px"><b>${l}</b><div class="tr"><i></i><strong>sem anúncio</strong></div></div>`).join('')}</div>`;
        r.innerHTML = frase(k);
      } });
  }
}

/* ───────── partida ───────── */
J('dados/abre.json').then(A => {
  corrida(A);
  return Promise.all([1, 2, 3, 4, 5].map(i => J(`dados/c${i}.json`))).then(c => { cap1(c[0], A); cap2(c[1]); cap3(c[2]); cap4(c[3]); cap5(c[4]); rola(); document.documentElement.dataset.ok = 1; if (location.hash.length > 1) { const e = document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView(); } });
}).catch(e => { console.error(e); document.documentElement.dataset.erro = 1; $('#topo .leg').textContent = 'Não foi possível carregar os dados. Recarregue a página.'; });
})();
