/* Skinlytics. Sem biblioteca. Cada gráfico: uma função que desenha na largura real do contêiner.
   Os textos ficam em textos.js (window.TX). Os números chegam cheios dos JSON e só são arredondados aqui, na hora de mostrar. */
(() => {
'use strict';
const TX = window.TX;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MC = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const br = (x, d = 0) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = x => 'US$ ' + br(x, x < 100 ? 2 : 0);
const mesT = s => MES[+s.slice(5) - 1] + ' de ' + s.slice(0, 4);
const pc = x => (x > 0 ? '+' : x < 0 ? '−' : '') + br(Math.abs(x * 100)) + '%';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lista = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0];
const COR = { 'Consumidor': '#7e8c94', 'Industrial': '#2aa9c9', 'Militar': '#2456e6', 'Restrito': '#702daa', 'Secreto': '#c04cc6', 'Oculto': '#cf3a31', 'Faca ou luva': '#b98a0c', 'Contrabandeado': '#8a5a12' };
const PRE = 'https://community.akamai.steamstatic.com/economy/image/';
const cel = () => innerWidth <= 760;
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HOJE = '2026-12';
// teto de preço da Steam: cerca de US$ 400 até 2016 e cerca de US$ 2 mil depois. Compra ou venda colada nele não entra na conta de valorização.
const noTeto = (compra, hoje, ano) => (ano <= 2016 && compra >= 380) || compra >= 1600 || hoje >= 1600;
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
  const tx = `<h3 class="q">${o.q}</h3><p class="r">${o.r || ''}</p>`, nota = o.nota ? `<p class="nota">${o.nota}</p>` : '';
  s.innerHTML = (o.cls || '').includes('lado') ? `<div class="tx">${tx}</div><div><div class="g"></div>${nota}</div>` : `${tx}<div class="g"></div>${nota}`;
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

/* ───────── abertura: a corrida (valores em dólares inteiros) ───────── */
function corrida(A) {
  const C = A.corrida, cx = $('#cor'), N = C.meses.length - 1, rg = $('#rg'), pl = $('#pl');
  $('[data-n=total]').textContent = TX.abre.total(br(A.total.dinheiro / 1e9, 1));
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
      k.i.style.width = Math.max(4, wmax * v[i] / mx) + 'px'; k.t.innerHTML = `${k.n} <em>US$ ${br(v[i] / 1e6, 1)} mi</em>`;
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
    const T = TX.dinheiro, top = D.din.reduce((a, b) => b[1] > a[1] ? b : a), p23 = D.din.filter(d => d[0].startsWith('2023')).reduce((a, b) => b[1] > a[1] ? b : a);
    sec(1, { id: 'dinheiro', q: T.q, r: T.r({ mes: mesT(top[0]), valor: br(top[1]) }), nota: T.nota,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 330 : Math.min(470, W * .42), b = H - 30, t = c ? 64 : 58, mx = top[1], X = i => i / (D.din.length - 1) * W, Y = v => b - v / mx * (b - t), p = D.din.map((d, i) => X(i).toFixed(1) + ',' + Y(d[1]).toFixed(1)).join(' ');
        const nota = (m, l1, an, dx) => { const i = D.din.findIndex(d => d[0] === m), y = Y(D.din[i][1]), x = X(i); return `<g class="ap" style="--d:1500ms"><line x1="${x}" x2="${x}" y1="${y - 6}" y2="${y - 20}" stroke="#14171c" stroke-width="2"/><text x="${x + dx}" y="${y - 44}" text-anchor="${an}" font-size="${c ? 13 : 17}" class="f8">${l1}</text><text x="${x + dx}" y="${y - 26}" text-anchor="${an}" font-size="${c ? 13 : 15}" class="e">${mesT(m)} · US$ ${br(D.din[i][1])} mi</text></g>`; };
        const gr = [100, 200].map(v => `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e4e7ec"/><text class="e" x="0" y="${Y(v) - 6}" font-size="13">US$ ${v} mi</text>`).join('');
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dinheiro por mês, de 2013 a 2026. Dois picos: ${mesT(p23[0])}, com US$ ${br(p23[1])} milhões, e ${mesT(top[0])}, com US$ ${br(top[1])} milhões.">${gr}<polygon class="ap" style="--d:900ms" points="0,${b} ${p} ${W},${b}" fill="#2456e6" opacity=".13"/><polyline class="tz" pathLength="1" points="${p}" fill="none" stroke="#2456e6" stroke-width="${c ? 2.5 : 3.5}" stroke-linejoin="round"/>${nota(p23[0], c ? T.pico23c : T.pico23, 'end', c ? 8 : 60)}${nota(top[0], T.pico25, 'end', 10)}<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="2"/>${D.din.map((d, i) => d[0].endsWith('-01') && (!c || +d[0].slice(2, 4) % 3 === 2) ? `<text class="e" x="${X(i)}" y="${b + 22}" font-size="${c ? 13 : 15}">${d[0].slice(0, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), i = Math.max(0, Math.min(D.din.length - 1, Math.round((e.clientX - r.left) / r.width * (D.din.length - 1)))); return `<b>${mesT(D.din[i][0])}</b><br>US$ ${br(D.din[i][1], 1)} milhões`; });
      } });
  }
  { // armas
    const T = TX.armas, L = D.armas, CAT = { 'Rifle': '#1b3a8f', 'Rifle de precisão': '#2456e6', 'Pistola': '#0b7a75', 'Submetralhadora': '#a23f22', 'Faca': '#7a5a06', 'Luva': '#702daa', 'Pesada': '#3b4a5e' }, cats = [...new Set(L.map(z => z.c))];
    sec(1, { id: 'armas', q: T.q, r: T.r({ parte: br(L[0].p * 100), arma: L[0].a }), nota: T.nota,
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
    sec(1, { id: 'raridade', cls: 'lado', nota: TX.raridade.nota, q: TX.raridade.q, r: TX.raridade.r({ un: br(f[2] / tu * 100, 1), din: br(f[1] / td * 100) }),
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
  { // concentração, por skin
    const p = Math.round(D.conc.parte * 100);
    sec(1, { id: 'concentracao', q: TX.concentracao.q, r: TX.concentracao.r({ parte: p }), nota: TX.concentracao.nota({ mes: mesT(D.conc.mes) }),
      des: g => {
        const wf = n => `<div class="wf">${Array.from({ length: 100 }, (_, i) => `<i class="${i < n ? 's ap' : ''}" style="--i:${i}"></i>`).join('')}</div>`;
        g.innerHTML = `<div class="conc" role="img" aria-label="10 de cada 100 skins ficam com ${p} de cada 100 dólares"><figure><figcaption>10 de cada 100 skins<span>as que mais movimentam</span></figcaption>${wf(10)}</figure><div class="seta" aria-hidden="true">=</div><figure><figcaption>US$ ${p} de cada US$ 100<span>gastos no mês</span></figcaption>${wf(p)}</figure></div>`;
      } });
  }
  $('#f1').innerHTML = TX.fim.f1({ total: br(A.total.dinheiro / 1e9, 1), mes: MC[+D.conc.mes.slice(5) - 1] + ' de ' + D.conc.mes.slice(0, 4), conc: br(D.conc.parte * 100) });
}

/* ───────── capítulo 2 ───────── */
function cap2(D) {
  $('#c2 h2').innerHTML = TX.cap2(br(Math.floor(D.caras[0].p / 1000)));
  { // faixas de preço (versões com venda no mês)
    const T = TX.faixas, tot = D.faixas.reduce((a, b) => a + b.n, 0), mx = Math.max(...D.faixas.map(f => f.n)), ate10 = (D.faixas[0].n + D.faixas[1].n) / tot;
    sec(2, { id: 'faixas', q: T.q, r: T.r({ ate10: br(ate10 * 100), mil: D.faixas[4].n, lojas: br(D.lojas_mil) }), nota: T.nota({ total: br(tot) }),
      des: g => {
        g.innerHTML = `<div class="lns">${D.faixas.map((f, i) => `<div class="ln">${foto(f.ex, f.ex.n)}<b>${f.t}<small>ex.: ${f.ex.n}</small></b><div class="tr"><i class="cx" style="width:${f.n / mx * (cel() ? 58 : 72)}%;--i:${i * 2};background:${['#9db4f5', '#6f90ee', '#2456e6', '#1b3a8f', '#14171c'][i]}"></i><strong>${br(f.n)}<small>${br(f.n / tot * 100, f.n / tot < .01 ? 1 : 0)}%</small></strong></div></div>`).join('')}</div>`;
      } });
  }
  { // pódio
    const T = TX.caras, C = D.caras, mx = C[0].p, hb = 190, tp = k => (k.t !== 'Normal' ? k.t + ' · ' : '') + k.d;
    const pd = (k, i) => `<div class="pd">${foto(k, k.n, '512fx384f')}<div><b>${k.n}</b><small>${tp(k)}</small><strong${i === 0 ? ' data-n="cara"' : ''}>US$ ${br(k.p)}</strong></div><div class="deg cy" style="height:${Math.round(k.p / mx * hb)}px;--i:${[0, 3, 6][i]}">${i + 1}</div></div>`;
    sec(2, { id: 'caras', q: T.q, r: T.r({ nome: C[0].n, desgaste: C[0].d, preco: br(C[0].p) }), nota: T.nota,
      des: g => { g.innerHTML = `<div class="podio">${pd(C[1], 1)}${pd(C[0], 0)}${pd(C[2], 2)}</div><div class="resto">${C.slice(3).map((k, i) => `<div><span>${i + 4}º</span>${foto(k, k.n)}<b>${k.n}<small>${tp(k)}</small></b><strong>US$ ${br(k.p)}</strong></div>`).join('')}</div>`; } });
  }
  { // as que não cabem na Steam: Buff163 (2021 a 2024), lacuna, lojas (dez/2026). Nunca uma linha só.
    const T = TX.fora, Fo = D.fora, M = Fo.meses, k0 = Fo.skins.find(k => k.n.includes('Dragon Lore')) || Fo.skins[0], ip0 = k0.b.indexOf(Math.max(...k0.b));
    const idx = m => (+m.slice(0, 4) - 2021) * 12 + +m.slice(5) - 1, i0 = idx(M[0]) - 1, i1 = idx(HOJE), mesL = m => MC[+m.slice(5) - 1] + ' de ' + m.slice(0, 4);
    sec(2, { id: 'fora', q: T.q, r: T.r({ nome: k0.n, desgaste: k0.d, ini: br(k0.b[0]), mesIni: mesL(M[0]), pico: br(k0.b[ip0]), mesPico: mesL(M[ip0]), hoje: br(k0.hoje) }), nota: T.nota(),
      des: g => {
        g.innerHTML = '<div class="gr"></div>';
        Fo.skins.forEach((k, j) => {
          const mx = Math.max(...k.b, k.hoje), ip = k.b.indexOf(Math.max(...k.b)), X = i => (i - i0) / (i1 - i0) * 248 + 4, Y = v => 112 - v / mx * 92, d = document.createElement('div'); d.className = 'mi';
          const pt = k.b.map((v, i) => (i ? 'L' : 'M') + X(idx(M[i])).toFixed(1) + ',' + Y(v).toFixed(1)).join(''), xa = X(idx(M[M.length - 1])), xb = X(i1);
          d.innerHTML = foto(k, k.n) + `<b>${k.n}</b><small class="dg">${k.t && k.t !== 'Normal' && !k.d.startsWith(k.t) ? k.t + ' · ' : ''}${k.d}</small><span class="x">US$ ${br(k.hoje)}<small style="color:var(--c)">${T.pico} US$ ${br(k.b[ip])}</small></span><svg viewBox="0 0 260 134" role="img" aria-label="${k.n} ${k.d}: US$ ${br(k.b[0])} no Buff163 em ${mesT(M[0])}, pico de US$ ${br(k.b[ip])} em ${mesT(M[ip])}, US$ ${br(k.b[k.b.length - 1])} em ${mesT(M[M.length - 1])}; sem dado até novembro de 2026; US$ ${br(k.hoje)} nas lojas em dezembro de 2026">${j < 1 ? '<defs><pattern id="hach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#d5d9e0" stroke-width="2"/></pattern></defs>' : ''}
<rect class="ap" x="${xa + 5}" y="16" width="${xb - xa - 12}" height="96" fill="url(#hach)"/>${j < 1 ? `<text class="e" x="${(xa + xb) / 2}" y="68" font-size="12" text-anchor="middle">${T.vazio}</text>` : ''}
<line x1="0" x2="260" y1="${Y(Fo.teto)}" y2="${Y(Fo.teto)}" stroke="#cf3a31" stroke-dasharray="4 3"/>${j < 1 ? `<text x="2" y="${Y(Fo.teto) - 4}" font-size="11.5" fill="#cf3a31" style="fill:#cf3a31">${T.teto}</text>` : ''}
<path class="tz" pathLength="1" d="${pt}" fill="none" stroke="#b98a0c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(idx(M[ip]))}" cy="${Y(k.b[ip])}" r="3.5" fill="#fff" stroke="#14171c" stroke-width="2"/>
<circle class="ap" style="--d:1200ms" cx="${xb}" cy="${Y(k.hoje)}" r="5.5" fill="#14171c"/><line x1="0" x2="260" y1="112" y2="112" stroke="#14171c"/>
<text class="e" x="${X(idx(M[0]))}" y="130" font-size="13">${T.buff}, 2021 a 2024</text><text class="e" x="260" y="130" font-size="13" text-anchor="end">${j < 1 ? T.lojas : 'lojas'}</text></svg>`;
          $('.gr', g).append(d); const v = $('svg', d);
          dica(v, e => { const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 260, i = Math.round((x - 4) / 248 * (i1 - i0) + i0), m = M.findIndex(q => idx(q) === i); return x > xb - 14 ? `<b>${k.n}</b><br>lojas, 22/12/2026: US$ ${br(k.hoje)}` : m >= 0 ? `<b>${mesT(M[m])}</b>, Buff163: US$ ${br(k.b[m])}` : i > idx(M[M.length - 1]) ? T.vazio : ''; });
        });
      } });
  }
  { // desgaste
    let at = 0; const T = TX.desgaste, N = ['Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
    const frase = k => T.r({ nome: k.n, vezes: br(k.p[0] / k.p[4], 1) });
    const d = sec(2, { id: 'desgaste', q: T.q, r: frase(D.desg[0]), nota: T.nota({ tipico: br(D.desg_tipico[0], 1) }),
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
  { // Souvenir ÷ normal mês a mês (só as Souvenir que já existiam antes de maio de 2026, normal de US$ 1 ou mais); StatTrak em uma frase
    const T = TX.tipos, Z = D.tipos, n = Z.meses.length, ia = Z.meses.indexOf('2026-04'), u = n - 1, im = Z.meses.indexOf('2026-05');
    sec(2, { id: 'tipos', cls: 'lado', q: T.q, r: T.r({ abr: br(Z.souvenir[ia] * 100), hoje: br(Z.souvenir[u] * 100), st: br((Z.stattrak - 1) * 100) }), nota: T.nota,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 300 : 400, r = c ? 70 : 96, t = 56, b = H - 30, X = i => i / (n - 1) * (W - r), Y = v => b - v / 1.15 * (b - t), z = c ? 13 : 16, ev = X(im + 21 / 31), pts = Z.souvenir.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
        const pt = (i, an, dx, dy) => `<circle cx="${X(i)}" cy="${Y(Z.souvenir[i])}" r="6" fill="#b98a0c" stroke="#fff" stroke-width="2"/><text x="${X(i) + dx}" y="${Y(Z.souvenir[i]) + dy}" text-anchor="${an}" font-size="${z + 3}" class="f8">US$ ${br(Z.souvenir[i] * 100)}</text>`;
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço da Souvenir quando a normal custa 100 dólares, mês a mês: ${Z.meses.map((m, i) => mesT(m) + ' ' + br(Z.souvenir[i] * 100)).join('; ')}">
<line x1="0" x2="${W - r}" y1="${Y(1)}" y2="${Y(1)}" stroke="#9aa3af" stroke-dasharray="4 4"/><text class="e" x="0" y="${Y(1) - 8}" font-size="${z - 1}">${T.normal}</text>
<line x1="${ev}" x2="${ev}" y1="22" y2="${b}" stroke="#14171c" stroke-width="1.5"/><text x="${c ? W - 2 : ev}" y="14" font-size="${z - 1}" class="f8" text-anchor="${c ? 'end' : 'middle'}">${c ? T.marcoC : T.marco}</text>
<polyline class="tz" pathLength="1" points="${pts}" fill="none" stroke="#b98a0c" stroke-width="${c ? 3.5 : 4.5}" stroke-linejoin="round"/>
<g class="ap" style="--d:1500ms">${pt(ia, c ? 'end' : 'middle', 0, 30)}${pt(u, 'start', 12, 22)}</g>
<line x1="0" x2="${W - r}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/>${Z.meses.map((m, i) => (c ? i % 6 === 0 : i % 3 === 0) ? `<text class="e" x="${X(i)}" y="${b + 20}" font-size="${z - 2}" text-anchor="${i === 0 ? 'start' : 'middle'}">${MES[+m.slice(5) - 1]} ${m.slice(2, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const q = g.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - q.left) / (q.width - r) * (n - 1)))); return `<b>${mesT(Z.meses[i])}</b>: US$ ${br(Z.souvenir[i] * 100)}<br>${br(Z.pares[i])} pares Souvenir e normal`; });
      } });
  }
}

/* ───────── capítulo 3 ───────── */
function cap3(D) {
  const PAR = .02; // menos de 2% para cima ou para baixo: ano parado
  { // anos
    const T = TX.anos, mx = D.ano.reduce((a, b) => b[1] > a[1] ? b : a), mn = D.ano.reduce((a, b) => b[1] < a[1] ? b : a), sub = D.ano.filter(a => a[1] >= PAR).length, par = D.ano.filter(a => Math.abs(a[1]) < PAR).map(a => a[0]);
    const cor = v => Math.abs(v) < PAR ? '#9aa3af' : v > 0 ? 'var(--sobe)' : 'var(--cai)';
    sec(3, { id: 'anos', q: T.q, r: T.r({ sub: `<span data-n="anos_sub">${sub}</span>`, n: D.ano.length, parados: lista(par), max: mx[0], vmax: pc(mx[1]), min: mn[0], vmin: pc(mn[1]) }), nota: T.nota,
      des: g => {
        const W = g.clientWidth, al = `Variação do preço por ano. ${D.ano.map(a => a[0] + ': ' + pc(a[1])).join('; ')}`;
        if (cel()) { const lh = 30, H = D.ano.length * lh + 6, x0 = 44 + (W - 44) * .46, e = (W - 44) * .54 / .4; g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${al}"><line x1="${x0}" x2="${x0}" y1="0" y2="${H}" stroke="#14171c" stroke-width="1.5"/>${D.ano.map(([a, v], i) => { const w = Math.max(2, Math.abs(v) * e * .78), y = i * lh + 4, x = v > 0 ? x0 : x0 - w; return `<text class="e" x="0" y="${y + 17}" font-size="14">${a}</text><rect class="cx" style="--i:${i};transform-box:fill-box;transform-origin:${v > 0 ? 0 : 100}% 50%" x="${x}" y="${y}" width="${w}" height="${lh - 8}" rx="3" fill="${cor(v)}"/><text x="${v > 0 ? x + w + 6 : x - 6}" y="${y + 17}" text-anchor="${v > 0 ? 'start' : 'end'}" font-size="14" class="f8">${pc(v)}</text>`; }).join('')}</svg>`; return; }
        const H = 440, z = 250, e = 520, bw = W / D.ano.length;
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${al}">${D.ano.map(([a, v], i) => { const h = Math.max(3, Math.abs(v) * e), y = v > 0 ? z - h : z, x = i * bw + 7, c = x + (bw - 14) / 2; return `<rect class="cy" style="--i:${i};transform-origin:50% ${v > 0 ? 100 : 0}%" x="${x}" y="${y}" width="${bw - 14}" height="${h}" rx="4" fill="${cor(v)}"/><text x="${c}" y="${v > 0 ? y - 10 : y + h + 24}" text-anchor="middle" font-size="20" class="f8">${pc(v)}</text><text class="e" x="${c}" y="${v > 0 ? z + 24 : z - 10}" text-anchor="middle" font-size="16">${a}</text>`; }).join('')}<line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="#14171c" stroke-width="1.5"/></svg>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), a = D.ano[Math.max(0, Math.min(D.ano.length - 1, Math.floor((e.clientX - r.left) / r.width * D.ano.length)))]; return `<b>${a[0]}</b>: preço típico ${pc(a[1])}<br>${br(a[2] * 100)}% das versões subiram`; });
      } });
  }
  { // calendário
    const T = TX.calendario, A = {}; D.cal.forEach(([m, v]) => A[m] = v); const cor = v => { const a = Math.min(1, Math.abs(v) / .1); return `background:color-mix(in srgb,${v > 0 ? '#0b8457' : '#cf3a31'} ${Math.round(8 + a * 92)}%,#fff);color:${a > .9 ? '#fff' : '#14171c'}`; };
    const anos = Array.from({ length: 13 }, (_, i) => 2014 + i), pos = MES.map((_, i) => anos.filter(a => A[a + '-' + String(i + 1).padStart(2, '0')] > 0).length), mi = pos.indexOf(Math.max(...pos)), nr = Math.min(...pos), ruins = MC.filter((_, i) => pos[i] === nr);
    sec(3, { id: 'calendario', q: T.q, r: T.r({ bom: MC[mi], nbom: pos[mi], ruins: lista(ruins), nruim: nr }), nota: T.nota,
      des: g => {
        g.innerHTML = `<table><caption class="pular">Variação mensal do preço típico, em %</caption><tr><td></td>${MES.map(m => `<th scope="col">${cel() ? m[0].toUpperCase() : m}</th>`).join('')}</tr>${anos.map(a => `<tr><th scope="row">${cel() ? "'" + String(a).slice(2) : a}</th>${MES.map((_, i) => { const k = a + '-' + String(i + 1).padStart(2, '0'), v = A[k]; return v == null ? '<td></td>' : `<td data-m="${k}" style="${cor(v)}">${pc(v).replace('%', '')}</td>`; }).join('')}</tr>`).join('')}</table><div class="esc-cor"><span>−10% ou pior</span>${[-.1, -.05, -.01, .01, .05, .1].map(v => `<i style="${cor(v)}"></i>`).join('')}<span>+10% ou mais</span></div>`;
        dica($('table', g), e => { const t = e.target.closest('td[data-m]'); return t ? `<b>${mesT(t.dataset.m)}</b>: ${pc(A[t.dataset.m])}` : ''; });
      } });
  }
  { // depois da estreia
    const T = TX.estreia, E = D.estreia, m1 = E[1][1], m6 = E[6][1];
    sec(3, { id: 'estreia', cls: 'lado inv', q: T.q, r: T.r({ m1: br(m1 * 100), m6: br(m6 * 100) }), nota: T.nota({ n: br(D.estreia_n) }),
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 300 : 400, b = H - 34, t = 36, bw = W / E.length, Y = v => b - v * (b - t), rot = [0, 1, 3, 6, 12, 24];
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Quanto valem 100 dólares pagos na estreia: ${rot.map(i => `mês ${i}, ${br(E[i][1] * 100)}`).join('; ')}">${E.map(([m, v], i) => { const x = i * bw + (c ? 1.5 : 3), w = bw - (c ? 3 : 6), y = Y(v); return `<rect class="cy" style="--i:${i};transform-origin:50% 100%" x="${x}" y="${y}" width="${w}" height="${b - y}" rx="${c ? 2 : 3}" fill="${i === 0 ? '#14171c' : '#2456e6'}" opacity="${i === 0 || rot.includes(i) ? 1 : .45}"/>${rot.includes(i) ? `<text x="${i === 0 ? x : x + w / 2}" y="${y - 8}" text-anchor="${i === 0 ? 'start' : i === 24 ? 'end' : 'middle'}" font-size="${c ? 13 : 17}" class="f8">${i === 0 ? 'US$ 100' : (i === 24 && !c ? 'US$ ' : '') + br(v * 100)}</text><text class="e" x="${i === 0 ? x : x + w / 2}" y="${b + 22}" text-anchor="${i === 0 ? 'start' : i === 24 ? 'end' : 'middle'}" font-size="${c ? 12.5 : 15}">${i === 0 ? 'estreia' : i === 1 ? '' : i === 24 ? '2 anos' : i === 12 ? '1 ano' : c && i === 3 ? '' : i + ' meses'}</text>` : ''}`; }).join('')}<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/></svg>`;
        dica($('svg', g), e => { const r = g.getBoundingClientRect(), x = E[Math.max(0, Math.min(E.length - 1, Math.floor((e.clientX - r.left) / r.width * E.length)))]; return `<b>${x[0] === 0 ? 'Mês de estreia' : x[0] + (x[0] === 1 ? ' mês' : ' meses') + ' depois'}</b>: US$ ${br(x[1] * 100, 1)}`; });
      } });
  }
  { // a regra de 22/10/2025: Ocultas, facas e luvas, demais (grupo fixo de versões)
    const T = TX.ocultas, O = D.ocultas, n = O.meses.length, ip = O.oculto.indexOf(Math.max(...O.oculto)), ult = n - 1, id25 = O.meses.indexOf('2025-12');
    const S = [['demais', '#5d6470', T.demais, 3], ['facas', COR['Faca ou luva'], T.facas, 4], ['oculto', COR.Oculto, T.oculto, 4.5]];
    sec(3, { id: 'ocultas', q: T.q, r: T.r({ faDez: br(O.facas[id25] * 100), faHoje: br(O.facas[ult] * 100) }), nota: T.nota({ o: br(O.n_oculto), f: br(O.n_facas), d: br(O.n_demais) }),
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 360 : 460, l = 0, r = c ? 96 : 160, t = 58, b = H - 30, X = i => l + i / (n - 1) * (W - l - r), lo = .25, hi = 1.95, Y = v => b - (v - lo) / (hi - lo) * (b - t), pts = a => a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' '), i0 = O.meses.indexOf('2025-09'), z = c ? 13 : 16, ev = X(i0 + 22 / 31);
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="US$ 100 de setembro de 2025 em cada grupo. Ocultas: pico de ${br(O.oculto[ip] * 100)}, ${br(O.oculto[ult] * 100)} em dezembro de 2026. Facas e luvas: ${br(O.facas[id25] * 100)} em dezembro de 2025, ${br(O.facas[ult] * 100)} em dezembro de 2026. As demais: ${br(O.demais[ult] * 100)}.">
<line x1="${l}" x2="${W - r}" y1="${Y(1)}" y2="${Y(1)}" stroke="#9aa3af" stroke-dasharray="4 4"/>
<line x1="${ev}" x2="${ev}" y1="20" y2="${b}" stroke="#14171c" stroke-width="1.5"/><text x="${ev}" y="13" font-size="${z - 1}" class="f8" text-anchor="${c ? 'start' : 'middle'}" ${c ? `dx="-40"` : ''}>${T.marco}</text>
${S.map(([k, cor, , w]) => `<polyline class="tz" pathLength="1" points="${pts(O[k])}" fill="none" stroke="${cor}" stroke-width="${c ? w - .8 : w}" stroke-linejoin="round"/>`).join('')}
<g class="ap" style="--d:1500ms"><circle cx="${X(ip)}" cy="${Y(O.oculto[ip])}" r="6" fill="${COR.Oculto}" stroke="#fff" stroke-width="2"/><text x="${X(ip)}" y="${Y(O.oculto[ip]) - 14}" text-anchor="middle" font-size="${z + 2}" class="f8" data-n="oc_pico">US$ ${br(O.oculto[ip] * 100)}</text>
${S.map(([k, cor, nome]) => `<circle cx="${X(ult)}" cy="${Y(O[k][ult])}" r="6" fill="${cor}" stroke="#fff" stroke-width="2"/><text x="${X(ult) + 12}" y="${Y(O[k][ult]) - 1}" font-size="${z + 2}" class="f8" data-n="${k}_hoje">US$ ${br(O[k][ult] * 100)}</text><text x="${X(ult) + 12}" y="${Y(O[k][ult]) + z + 2}" font-size="${z - 1}" class="${k === 'demais' ? 'e' : 'f8'}">${nome}</text>`).join('')}</g>
<line x1="${l}" x2="${W - r}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/>${O.meses.map((m, i) => (c ? i % 6 === 0 : i % 3 === 0) ? `<text class="e" x="${X(i)}" y="${b + 20}" font-size="${z - 2}" text-anchor="${i === 0 ? 'start' : 'middle'}">${MES[+m.slice(5) - 1]} ${m.slice(2, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const q = g.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - q.left - l) / (q.width - l - r) * (n - 1)))); return `<b>${mesT(O.meses[i])}</b><br>${T.oculto}: US$ ${br(O.oculto[i] * 100)}<br>${T.demais}: US$ ${br(O.demais[i] * 100)}<br>${T.facas}: US$ ${br(O.facas[i] * 100)}`; });
      } });
  }
  $('#f2').innerHTML = TX.fim.f2({ m6: br(D.estreia[6][1] * 100) });
}

/* ───────── capítulo 4 ───────── */
function cap4(D) {
  $('#c4 .cap-s').textContent = TX.cap4aviso;
  const anosC = Array.from({ length: 12 }, (_, i) => 2014 + i);
  let ANO = 2016;
  const conta = (pm, a) => { const p = pm[a + '-12'], h = pm[HOJE]; return !p || !h ? { m: TX.cem.semPreco } : noTeto(p, h, a) ? { m: TX.cem.teto } : { v: h / p * 100, p }; };
  { // US$ 100: oito famosas e a versão típica do mercado
    const T = TX.cem, H = () => cel() ? 76 : 70, TIP = D.fam.length;
    const linhas = a => [...D.fam.map((k, i) => ({ i, ...conta(k.p, a) })), { i: TIP, v: D.tipica[a] }];
    const frase = () => { const L = linhas(ANO).filter(x => x.v && x.i !== TIP).sort((a, b) => b.v - a.v), g = L.filter(x => x.v > 100).length; return T.r({ ano: ANO, g, n: L.length, nome: D.fam[L[0].i].n, valor: br(L[0].v), tipica: br(D.tipica[ANO]) }); };
    const d = sec(4, { id: 'cem', q: T.q, r: frase(), nota: T.nota,
      des: (g, s, r) => {
        if (!$('.lns', g)) {
          g.innerHTML = chips(anosC.map(a => a), anosC.indexOf(ANO), 'anos', 'Ano da compra') + `<div class="lns abs">${D.fam.map((k, i) => `<div class="ln">${foto(k, k.n)}<b>${k.n}<small>${k.d}</small></b><div class="tr"><i class="cx" style="--i:${i}"></i><strong></strong></div></div>`).join('')}<div class="ln tip"><span class="ft ok"></span><b>${T.tipica}<small>${T.tipicaSub}</small></b><div class="tr"><i class="cx" style="--i:8"></i><strong></strong></div></div><div class="marca100"><span>${T.marca}</span></div></div>`;
          ligaChips($('.chips', g), i => { ANO = anosC[i]; d.des(); document.dispatchEvent(new CustomEvent('ano', { detail: ANO })); });
        }
        const L = linhas(ANO), o = [...L].sort((a, b) => (b.v || -1) - (a.v || -1)), mx = Math.max(100, ...L.map(x => x.v || 0)), h = H(), els = $$('.ln', g), esc = cel() ? 62 : 76;
        $('.lns', g).style.height = L.length * h + 'px';
        o.forEach((x, p) => { const e = els[x.i], b = $('.tr i', e), st = $('.tr strong', e); e.style.transform = `translateY(${p * h}px)`; e.classList.toggle('fora', !x.v); if (x.v) { b.style.width = x.v / mx * esc + '%'; b.style.background = x.i === TIP ? '#5d6470' : x.v >= 100 ? 'var(--sobe)' : 'var(--cai)'; st.innerHTML = `US$ ${br(x.v)}`; e.dataset.t = x.i === TIP ? `<b>${T.tipica}</b><br>mediana de todas as versões com venda em dez de ${ANO} e de 2026` : `<b>${D.fam[x.i].n}</b><br>dez de ${ANO}: ${usd(x.p)}<br>dez de 2026: ${usd(D.fam[x.i].p[HOJE])}`; } else { st.textContent = x.m; e.dataset.t = ''; } });
        const tr = $('.tr', els[0]), m = $('.marca100', g); m.style.left = (tr.offsetLeft + tr.clientWidth * (100 / mx * esc / 100)) + 'px';
        r.innerHTML = frase();
      } });
    dica(d.g, e => { const l = e.target.closest('.ln'); return l ? l.dataset.t : ''; });
  }
  { // de cada 10
    const T = TX.doze, Z = D.doze, hi = Z.hist, anosLucro = hi.filter(h => h[2] > .5).length;
    const fila = (v, t, n) => `<div><p><b data-n="${n}">${br(v * 10, 1)}</b>${t}</p><div class="fila">${Array.from({ length: 10 }, (_, i) => `<i>${v * 10 > i ? `<u class="cx" style="--i:${i * 4};width:${Math.min(1, v * 10 - i) * 100}%"></u>` : ''}</i>`).join('')}</div></div>`;
    sec(4, { id: 'doze', cls: 'lado', q: T.q, r: T.r({ subiu: br(Z.subiu * 10, 1), lucrou: br(Z.lucrou * 10, 1), anos: anosLucro, n: hi.length }), nota: T.nota({ n: br(Z.versoes) }),
      des: g => {
        g.innerHTML = `<div class="dez" role="img" aria-label="De cada 10 versões, ${br(Z.subiu * 10, 1)} subiram em 12 meses e ${br(Z.lucrou * 10, 1)} dariam lucro depois da taxa. Lucro depois da taxa por ano: ${hi.map(h => h[0].slice(0, 4) + ' ' + br(h[2] * 10, 1)).join(', ')}">${fila(Z.subiu, T.f1, 'subiu')}${fila(Z.lucrou, T.f2, 'lucrou')}<div><p class="hist-t">${T.hist}</p><div class="hist">${hi.map(([m, , v], i) => { const q = Math.round(v * 10); return `<div class="${i === hi.length - 1 ? 'hoje' : ''}${v > .5 ? ' mai' : ''}"><b>${q}</b>${Array.from({ length: 10 }, (_, j) => `<i class="${9 - j < q ? 's' : ''}"></i>`).join('')}<span>${cel() ? "'" + m.slice(2, 4) : m.slice(0, 4)}</span></div>`; }).join('')}</div></div></div>`;
      } });
    $('#f3').innerHTML = TX.fim.f3({ longo: br(D.tipica[2016] / 100, 1), anos: anosLucro, n: hi.length });
  }
  { // campeãs
    const T = TX.campeas, C = D.campeas, top = C.reduce((a, b) => b.x > a.x ? b : a), ex = C.filter(k => k.dep && k.dep < k.ate / 2).reduce((a, b) => b.ate / b.dep > a.ate / a.dep ? b : a);
    const vz = x => br(x, x < 9.95 ? 1 : 0);
    sec(4, { id: 'campeas', q: T.q, r: T.r({ nome: top.n, ano: top.ano, de: usd(top.de), ate: usd(top.ate), vezes: vz(top.x), exNome: ex.n, exAte: usd(ex.ate), exDep: usd(ex.dep) }), nota: T.nota,
      des: g => { g.innerHTML = `<div class="camp" tabindex="0" role="list" aria-label="A versão que mais subiu em cada ano">${C.map(k => `<div class="cp" role="listitem"><span class="a">${k.ano}</span>${foto(k, k.n)}<b>${k.n}</b><small>${k.t === 'StatTrak' ? 'StatTrak · ' : ''}${k.d}</small><strong>${vz(k.x)} vezes</strong><small>${usd(k.de)} para ${usd(k.ate)}</small>${k.dep ? `<small class="dp ${k.dep < k.ate ? 'cai' : 'sobe'}">${T.dep} ${usd(k.dep)}</small>` : ''}</div>`).join('')}</div>`; } });
  }
  { // famosas
    const T = TX.famosas;
    sec(4, { id: 'famosas', q: T.q, r: T.r, nota: T.nota,
      des: g => {
        g.innerHTML = '<div class="gr"></div>';
        D.fam.forEach(k => {
          const ks = Object.keys(k.p).filter(x => x >= '2014-01').sort(), idx = x => (+x.slice(0, 4) - 2014) * 12 + +x.slice(5) - 1, X = x => idx(x) / 155 * 260, mx = Math.max(...ks.map(x => k.p[x])), kmx = ks.find(x => k.p[x] === mx), Y = v => 112 - v / mx * 96, d = document.createElement('div'); d.className = 'mi'; const u = ks[ks.length - 1], sem = s => usd(s).replace(/,\d\d$/, '');
          let pt = '', ar = '', ant = null, xa = 0; ks.forEach(m => { const liga = ant !== null && idx(m) === ant + 1, x = X(m).toFixed(1), y = Y(k.p[m]).toFixed(1); pt += (liga ? 'L' : 'M') + x + ',' + y; ar += liga ? 'L' + x + ',' + y : (ant !== null ? `L${xa},112Z` : '') + `M${x},112L${x},${y}`; ant = idx(m); xa = x; }); ar += `L${xa},112Z`;
          d.innerHTML = foto(k, k.n) + `<b>${k.n}</b><span class="x">${sem(k.p[u])}<small style="color:var(--c)">${mx >= 1600 ? T.teto : T.recorde + ' ' + sem(mx)}</small></span><svg viewBox="0 0 260 134" role="img" aria-label="${k.n}: de ${usd(k.p[ks[0]])} em ${ks[0].slice(0, 4)} a ${usd(k.p[u])} em 2026, com máximo de ${usd(mx)} em ${mesT(kmx)}"><path class="ap" style="--d:700ms" d="${ar}" fill="#2456e6" opacity=".12"/><path class="tz" pathLength="1" d="${pt}" fill="none" stroke="#2456e6" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(kmx)}" cy="${Y(mx)}" r="3.5" fill="#fff" stroke="#14171c" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(k.p[u])}" r="5" fill="#2456e6"/><line x1="0" x2="260" y1="112" y2="112" stroke="#14171c"/><text class="e" x="0" y="130" font-size="14">2014</text><text class="e" x="260" y="130" font-size="14" text-anchor="end">2026</text></svg>`;
          $('.gr', g).append(d); const v = $('svg', d); dica(v, e => { const r = v.getBoundingClientRect(), i = Math.max(0, Math.min(155, Math.round((e.clientX - r.left) / r.width * 155))), m = (2014 + Math.floor(i / 12)) + '-' + String(i % 12 + 1).padStart(2, '0'); return k.p[m] ? `<b>${mesT(m)}</b>: ${usd(k.p[m])}` : ''; });
        });
      } });
  }
  { // dólar × real
    const T = TX.cambio, C = D.cambio, u = C[C.length - 1], n = C.length;
    sec(4, { id: 'cambio', cls: 'lado', q: T.q, r: T.r({ real: br(u[2], 1), dolar: br(u[1], 1), c0: br(C[0][3], 2), c1: br(u[3], 2) }), nota: T.nota,
      des: g => {
        const c = cel(), W = g.clientWidth, H = c ? 320 : 420, r = c ? 92 : 130, t = 24, b = H - 30, mx = Math.max(...C.map(x => x[2])) * 1.04, X = i => i / (n - 1) * (W - r), Y = v => b - v / mx * (b - t), pts = j => C.map((x, i) => X(i).toFixed(1) + ',' + Y(x[j]).toFixed(1)).join(' '), z = c ? 13 : 16;
        g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço das versões de 2015 em dólar e em real, em vezes o preço de janeiro de 2015. Dólar: ${br(u[1], 1)} vezes. Real: ${br(u[2], 1)} vezes."><line x1="0" x2="${W - r}" y1="${Y(1)}" y2="${Y(1)}" stroke="#9aa3af" stroke-dasharray="4 4"/><text class="e" x="${W - r}" y="${Y(1) + 17}" text-anchor="end" font-size="${z - 2}">${T.base}</text>
<polyline class="tz" pathLength="1" points="${pts(1)}" fill="none" stroke="#5d6470" stroke-width="3" stroke-linejoin="round"/><polyline class="tz" pathLength="1" points="${pts(2)}" fill="none" stroke="#2456e6" stroke-width="${c ? 3.5 : 4}" stroke-linejoin="round"/>
<g class="ap" style="--d:1500ms"><circle cx="${X(n - 1)}" cy="${Y(u[2])}" r="6" fill="#2456e6" stroke="#fff" stroke-width="2"/><text x="${X(n - 1) + 12}" y="${Y(u[2]) + 2}" font-size="${z + 3}" class="f8">${br(u[2], 1)} vezes</text><text x="${X(n - 1) + 12}" y="${Y(u[2]) + z + 6}" font-size="${z - 1}" class="f8">${T.real}</text>
<circle cx="${X(n - 1)}" cy="${Y(u[1])}" r="6" fill="#5d6470" stroke="#fff" stroke-width="2"/><text x="${X(n - 1) + 12}" y="${Y(u[1]) + 2}" font-size="${z + 3}" class="f8">${br(u[1], 1)} vezes</text><text class="e" x="${X(n - 1) + 12}" y="${Y(u[1]) + z + 6}" font-size="${z - 1}">${T.dolar}</text></g>
<line x1="0" x2="${W - r}" y1="${b}" y2="${b}" stroke="#14171c" stroke-width="1.5"/>${C.map((x, i) => x[0].endsWith('-01') && +x[0].slice(0, 4) % (c ? 4 : 2) === 1 ? `<text class="e" x="${X(i)}" y="${b + 20}" font-size="${z - 2}">${x[0].slice(0, 4)}</text>` : '').join('')}</svg>`;
        dica($('svg', g), e => { const q = g.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - q.left) / (q.width - r) * (n - 1)))); return `<b>${mesT(C[i][0])}</b><br>${T.real}: ${br(C[i][2], 1)} vezes<br>${T.dolar}: ${br(C[i][1], 1)} vezes<br>dólar a R$ ${br(C[i][3], 2)}`; });
      } });
  }
  busca(D, () => ANO, anosC);
}

/* ───────── busca: carrega as 1.974 skins só quando alguém usa. Preço próprio de cada mês, em float32 ───────── */
function busca(D, anoAtual, anosC) {
  const T = TX.sua;
  let B = null, U = null, off = null, carregando = null, sel = -1, achados = [], atual = null, anoB = anoAtual();
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const rotulo = s => s[1] ? s[0] + ' ' + s[1] : `${s[0]} (${T.semPintura})`;
  const carrega = () => carregando || (carregando = Promise.all([J('dados/busca.json?v=23d466cf'), fetch('dados/busca.bin?v=23d466cf').then(r => r.arrayBuffer())]).then(([j, b]) => {
    B = j; U = new Float32Array(b); const M = j.meses[1]; let o = 0; off = j.skins.map(s => { const d = o; o += M - s[4]; return d; });
    B.nomes = j.skins.map(s => norm(s[0] + ' ' + s[1])); B.M = M; B.y0 = +j.meses[0].slice(0, 4); B.m0 = +j.meses[0].slice(5) - 1; document.documentElement.dataset.busca = j.skins.length;
  }));
  const rot = m => { const t = B.m0 + m; return (B.y0 + Math.floor(t / 12)) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const d = sec(4, { id: 'sua', q: T.q, r: T.r, nota: T.nota,
    des: g => {
      if (!$('.busca', g)) {
        g.innerHTML = `<div class="busca"><label class="pular" for="q">Nome da skin</label><input id="q" type="search" role="combobox" aria-expanded="false" aria-controls="lista" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${cel() ? 'Digite o nome da skin' : 'Digite: Asiimov, Karambit, Dragon Lore...'}"><ul id="lista" role="listbox" aria-label="Skins encontradas"></ul></div><div class="ficha" aria-live="polite"></div>`;
        const q = $('#q', g), li = $('#lista', g);
        const lst = () => { li.innerHTML = achados.map((i, p) => { const s = B.skins[i]; return `<li role="option" id="op${p}" data-i="${i}" aria-selected="${p === sel}">${foto({ f: s[3], r: s[2] }, '', '256fx192f')}<span>${esc(rotulo(s))}</span><small>${s[6] ? usd(s[6]) : ''}</small></li>`; }).join(''); q.setAttribute('aria-expanded', achados.length > 0); q.setAttribute('aria-activedescendant', sel >= 0 ? 'op' + sel : ''); };
        // nome igual ao digitado vem primeiro (a faca sem pintura), depois quem começa com ele, depois o resto, na ordem de dinheiro
        const procura = () => { const tx = norm(q.value), t = tx.split(' ').filter(Boolean); sel = -1; if (!t.length || !B) { achados = []; return lst(); } const a = [[], [], []]; for (let i = 0; i < B.nomes.length; i++) { const n = B.nomes[i]; if (t.every(x => n.includes(x))) a[n === tx ? 0 : n.startsWith(tx) ? 1 : 2].push(i); } achados = [...a[0], ...a[1], ...a[2]].slice(0, 8); if (!achados.length) { li.innerHTML = `<li aria-disabled="true">${T.nada}</li>`; return; } lst(); };
        const escolhe = i => { achados = []; sel = -1; lst(); q.value = rotulo(B.skins[i]); mostraFicha(i); };
        q.addEventListener('focus', () => carrega().then(procura), { once: true });
        q.addEventListener('input', () => carrega().then(procura));
        q.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!achados.length) return; e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + achados.length) % achados.length; lst(); $('#op' + sel, li).scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && achados.length) { e.preventDefault(); escolhe(achados[Math.max(0, sel)]); } else if (e.key === 'Escape') { achados = []; lst(); } });
        li.addEventListener('pointerdown', e => { const l = e.target.closest('li[data-i]'); if (l) { e.preventDefault(); escolhe(+l.dataset.i); } });
        q.addEventListener('blur', () => setTimeout(() => { achados = []; lst(); }, 150));
        // exemplo inicial sem baixar o índice: a mesma versão que a lista devolve para a AWP Asiimov
        const k = D.inicial; atual = { n: k.n, r: k.r, f: k.f, d: k.d, pm: k.p };
      }
      ficha(g);
    } });
  const mostraFicha = i => { const s = B.skins[i], n = B.M - s[4], pm = {}; for (let m = 0; m < n; m++) { const v = U[off[i] + m]; if (v) pm[rot(s[4] + m)] = v; } atual = { n: rotulo(s), r: s[2], f: s[3], d: B.desg[s[5]], pm, so: s[7], loja: s[8], fora: B.fora[i] }; ficha(d.g); };
  function ficha(g) {
    const k = atual, ks = Object.keys(k.pm).sort(), el = $('.ficha', g), cab = `<h4>${esc(k.n)}</h4><p class="rr"><i style="background:${COR[k.r]}"></i>${k.r}${k.so ? '' : ' · ' + k.d}</p>`;
    if (!ks.length) { el.innerHTML = `<div>${foto(k, k.n, '512fx384f', 'gd')}</div><div>${cab}<p>${k.so ? T.soSouvenir : T.semPreco}${k.loja ? ' ' + T.loja(usd(k.loja)) : ''}</p></div>`; return; }
    const u = ks[ks.length - 1], ult = k.pm[u], mx = Math.max(...ks.map(m => k.pm[m])), kmx = ks.find(m => k.pm[m] === mx), anos = u === HOJE ? anosC.filter(a => k.pm[a + '-12']) : []; if (!anos.includes(anoB)) anoB = anos.includes(anoAtual()) ? anoAtual() : anos[0];
    if (k.loja && (u !== HOJE || ult >= 1600) && (k.fora || ult >= 1600 || k.loja >= 1800)) return fichaAcima(el, k, ks, cab);
    const idx = m => (+m.slice(0, 4) - 2013) * 12 + +m.slice(5) - 8, i0 = idx(ks[0]), i1 = Math.max(idx(HOJE), i0 + 1), W = 560, H = 150, X = m => (idx(m) - i0) / (i1 - i0) * W, Y = v => 126 - v / mx * 108;
    let pt = '', ant = null, sos = ''; ks.forEach((m, j) => { const liga = ant !== null && idx(m) === ant + 1; pt += (liga ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(k.pm[m]).toFixed(1); if (!liga && (j === ks.length - 1 || idx(ks[j + 1]) !== idx(m) + 1)) sos += `<circle cx="${X(m)}" cy="${Y(k.pm[m])}" r="1.6" fill="#2456e6"/>`; ant = idx(m); });
    const c = anoB && k.pm[anoB + '-12'], teto = c && noTeto(c, ult, anoB), v = c ? ult / c * 100 : 0;
    el.innerHTML = `<div>${foto(k, k.n, '512fx384f', 'gd')}</div><div>${cab}
<div class="nums"><div><strong data-n="busca_preco">${usd(ult)}</strong>${u === HOJE ? T.hoje : T.ultimo + ' ' + mesT(u)}</div><div><strong>${usd(mx)}</strong>${mx >= 1600 ? TX.famosas.teto : T.recorde + ' ' + mesT(kmx)}</div><div><strong>${pc(ult / mx - 1)}</strong>${T.contra}</div></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço de ${esc(k.n)} de ${mesT(ks[0])} a ${mesT(u)}"><path d="${pt}" fill="none" stroke="#2456e6" stroke-width="2.5" stroke-linejoin="round"/>${sos}<circle cx="${X(kmx)}" cy="${Y(mx)}" r="4" fill="#fff" stroke="#14171c" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(ult)}" r="5" fill="#2456e6"/><line x1="0" x2="${W}" y1="126" y2="126" stroke="#14171c"/><text class="e" x="0" y="145" font-size="14">${ks[0].slice(0, 4)}</text><text class="e" x="${W}" y="145" font-size="14" text-anchor="end">2026</text></svg>
${anos.length ? `<p class="cem">${teto ? `<span data-n="busca_cem">${T.teto}</span>` : T.cem({ ano: anoB, valor: br(v), cor: v >= 100 ? 'var(--sobe)' : 'var(--cai)' })}</p>${chips(anos, anos.indexOf(anoB), 'anos', 'Ano da compra')}` : `<p class="cem"><span data-n="busca_cem">${u === HOJE ? T.semAno : ult >= 1600 ? T.acimaTeto : T.semHoje}</span>${u !== HOJE && k.loja ? ' ' + T.loja(usd(k.loja)) : ''}</p>`}</div>`;
    const ch = $('.chips', el); if (ch) ligaChips(ch, i => { anoB = anos[i]; ficha(g); $$('button', $('.chips', el))[i].focus(); });
    const sv = $('svg', el); dica(sv, e => { const r = sv.getBoundingClientRect(), i = i0 + Math.round((e.clientX - r.left) / r.width * (i1 - i0)), m = ks.find(x => idx(x) === i); return m ? `<b>${mesT(m)}</b>: ${usd(k.pm[m])}` : ''; });
  }
  // skin acima do teto da Steam: o número principal é o das lojas; Steam e Buff163 são trechos separados e rotulados, nunca uma linha só
  function fichaAcima(el, k, ks, cab) {
    const u = ks[ks.length - 1], fo = k.fora || {}, fk = Object.keys(fo).sort(), idx = m => (+m.slice(0, 4) - 2013) * 12 + +m.slice(5) - 8, i0 = idx(ks[0]), i1 = idx(HOJE), W = 560, H = 170;
    const mx = Math.max(k.loja, ...ks.map(m => k.pm[m]), ...fk.map(m => fo[m])), X = m => (idx(m) - i0) / (i1 - i0) * (W - 8) + 4, Y = v => 136 - v / mx * 112, pf = fk.length ? fk.reduce((a, b) => fo[b] > fo[a] ? b : a) : null;
    const cam = (o, q) => { let p = '', ant = null; q.forEach(m => { p += (ant !== null && idx(m) === ant + 1 ? 'L' : 'M') + X(m).toFixed(1) + ',' + Y(o[m]).toFixed(1); ant = idx(m); }); return p; };
    el.innerHTML = `<div>${foto(k, k.n, '512fx384f', 'gd')}</div><div>${cab}
<div class="nums"><div><strong data-n="busca_preco">${usd(k.loja)}</strong>${T.nasLojas}</div>${pf ? `<div><strong>${usd(fo[pf])}</strong>${T.picoBuff} ${mesT(pf)}</div>` : ''}<div><strong>${usd(k.pm[u])}</strong>${T.ultSteam} ${mesT(u)}</div></div>
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(k.n)}: Steam até ${mesT(u)}${fk.length ? `, Buff163 de ${mesT(fk[0])} a ${mesT(fk[fk.length - 1])}` : ''} e lojas em dezembro de 2026, em trechos separados">
<path d="${cam(k.pm, ks)}" fill="none" stroke="#2456e6" stroke-width="2.5" stroke-linejoin="round"/><text x="${X(ks[0])}" y="${Math.max(12, Y(Math.max(...ks.map(m => k.pm[m]))) - 10)}" font-size="13" style="fill:#2456e6" class="f8">${T.steam}</text>
${fk.length ? `<path d="${cam(fo, fk)}" fill="none" stroke="#b98a0c" stroke-width="2.5" stroke-linejoin="round"/><text x="${X(fk[fk.length - 1])}" y="${Math.max(12, Y(fo[pf]) - 8)}" text-anchor="end" font-size="13" style="fill:#8a6508" class="f8">${T.buff}</text>` : ''}
<circle cx="${X(HOJE)}" cy="${Y(k.loja)}" r="5.5" fill="#14171c"/><text x="${X(HOJE) - 9}" y="${Y(k.loja) + 4}" text-anchor="end" font-size="13" class="f8">${T.lojas}</text>
<line x1="0" x2="${W}" y1="136" y2="136" stroke="#14171c"/><text class="e" x="0" y="156" font-size="14">${ks[0].slice(0, 4)}</text><text class="e" x="${W}" y="156" font-size="14" text-anchor="end">2026</text></svg>
<p class="cem"><span data-n="busca_cem">${T.acimaTeto}</span></p></div>`;
    const sv = $('svg', el); dica(sv, e => { const r = sv.getBoundingClientRect(), i = i0 + Math.round(((e.clientX - r.left) / r.width * W - 4) / (W - 8) * (i1 - i0)), m = ks.find(x => idx(x) === i), f = fk.find(x => idx(x) === i); return i >= i1 - 1 ? `lojas, 22/12/2026: ${usd(k.loja)}` : (m || f) ? `<b>${mesT(m || f)}</b>${m ? '<br>Steam: ' + usd(k.pm[m]) : ''}${f ? '<br>Buff163: ' + usd(fo[f]) : ''}` : ''; });
  }
  document.addEventListener('ano', e => { anoB = e.detail; ficha(d.g); });
}

/* ───────── capítulo 5 ───────── */
function cap5(D) {
  const steam = br((1 - D.steam.razao) * 100);
  { // loja mais barata, por faixa de preço (só versões nas cinco lojas)
    const T = TX.lojas, L = D.lojas, topo = k => L.reduce((a, b) => b[k] > a[k] ? b : a), lb = topo('b'), lc = topo('c'), mx = Math.max(lb.b, lc.c);
    sec(5, { id: 'lojas', q: T.q, r: T.r({ lb: lb.l, pb: br(lb.b * 100), lc: lc.l, pc: br(lc.c * 100), steam }), nota: T.nota({ n: br(D.dif.versoes) }),
      des: g => {
        const grupo = (k, tit, vence) => `<div><p class="lj-t">${tit}</p><div class="lns" role="img" aria-label="${tit}: ${L.map(l => l.l + ' ' + br(l[k] * 100) + '%').join(', ')}">${[...L].sort((a, b) => b[k] - a[k]).map((l, i) => `<div class="ln" style="grid-template-columns:${cel() ? '1fr' : '120px 1fr'};height:${cel() ? 52 : 58}px"><b>${l.l}</b><div class="tr"><i class="cx" style="width:${l[k] / mx * 70}%;--i:${i * 2};background:${l === vence ? 'var(--sobe)' : '#9aa3af'}"></i><strong>${br(l[k] * 100)}%</strong></div></div>`).join('')}</div></div>`;
        g.innerHTML = `<div class="lj2">${grupo('b', T.g1, lb)}${grupo('c', T.g2, lc)}</div>`;
      } });
  }
  { // a mesma skin em cada loja
    let at = 0; const T = TX.mesma;
    const ord = k => Object.entries(k.p).sort((a, b) => a[1] - b[1]);
    const frase = k => { const o = ord(k), a = o[0], z = o[o.length - 1]; return T.r({ nome: k.n, min: usd(a[1]), lmin: a[0], max: usd(z[1]), lmax: z[0], dif: br((z[1] / a[1] - 1) * 100), tipica: br(D.dif.dez * 100) }); };
    const d = sec(5, { id: 'mesma', q: T.q, r: frase(D.mesma[0]), nota: T.nota,
      des: (g, s, r) => {
        const k = D.mesma[at], o = ord(k), mx = o[o.length - 1][1];
        if (!$('.esc-g', g)) { g.innerHTML = chips(D.mesma.map(x => foto(x, '', '256fx192f') + x.n), at, '', 'Skin') + `<div class="esc-g" style="align-items:center"><div class="fg"></div><div class="lj"></div></div>`; ligaChips($('.chips', g), i => { at = i; d.des(); }); }
        $('.fg', g).innerHTML = foto(k, k.n, '512fx384f', 'gd');
        $('.lj', g).innerHTML = `<div class="lns" role="img" aria-label="${o.map(x => x[0] + ' ' + usd(x[1])).join(', ')}">${o.map(([l, p], i) => `<div class="ln" style="grid-template-columns:${cel() ? '1fr' : '130px 1fr'};height:${cel() ? 56 : 62}px"><b>${l}</b><div class="tr"><i style="width:${p / mx * (cel() ? 56 : 64)}%;background:${i === 0 ? 'var(--sobe)' : '#9aa3af'}"></i><strong>${usd(p)}<small>${i === 0 ? T.barata : '+' + br((p / o[0][1] - 1) * 100) + '%'}</small></strong></div></div>`).join('')}</div>`;
        r.innerHTML = frase(k);
      } });
  }
  $('#l-steam').innerHTML = TX.fim.steam(steam);
}

/* ───────── partida ───────── */
J('dados/abre.json?v=23d466cf').then(A => {
  corrida(A);
  return Promise.all([1, 2, 3, 4, 5].map(i => J(`dados/c${i}.json?v=23d466cf`))).then(c => { cap1(c[0], A); cap2(c[1]); cap3(c[2]); cap4(c[3]); cap5(c[4]); rola(); document.documentElement.dataset.ok = 1; if (location.hash.length > 1) { const e = document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView(); } });
}).catch(e => { console.error(e); document.documentElement.dataset.erro = 1; $('#topo .leg').textContent = 'Não foi possível carregar os dados. Recarregue a página.'; });
})();
