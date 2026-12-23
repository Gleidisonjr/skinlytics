/* 07 Livro de cotações: tabela-instrumento com miniatura, variação, sparkline com cursor comum e régua das cinco lojas */
(function () {
  const D = window.D, B = window.B, $ = B.$;
  const fig = $('#livro-fig'), chips = $('#livro-chips'), cur = $('#livro-cur');
  const LOJ = ['Skinport', 'CSFloat', 'Market.CSGO', 'Waxpeer', 'LIS-SKINS'];
  const N = 37, FIM = D.tabela[0][12];           // meses na série, último mês
  const L = D.tabela.map((l, i) => {
    const lojas = l[10].map((p, k) => ({ p, k })).filter(o => o.p), min = lojas.reduce((a, b) => (b.p < a.p ? b : a));
    return { i, arma: l[0], pint: l[1], cat: l[2], rar: l[3], des: l[4], ver: l[5], pr: l[6], v90: l[7], va: l[8], giro: l[6] * l[7], sp: l[11], img: l[13], lojas, min };
  });
  let filtro = '', ordem = 'giro', sent = -1, tudo = false;
  const rars = ['Covert', 'Classified', 'Restricted', 'Mil-Spec Grade'].filter(g => L.some(l => l.rar === g));
  chips.innerHTML = `<button type="button" data-g="" aria-pressed="true">Todas</button>` + rars.map(g => `<button type="button" data-g="${g}" aria-pressed="false"><i class="chip-r" style="--r:${B.cor(g)}"></i>${B.rar(g)}</button>`).join('');
  chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; filtro = b.dataset.g; chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); des(); };

  const spark = l => {
    const W = 150, H = 30, n = l.sp.length, mn = Math.min(...l.sp), mx = Math.max(...l.sp);
    const x = k => 3 + (N - n + k) / (N - 1) * (W - 6), y = v => H - 4 - (mx === mn ? 0.5 : (v - mn) / (mx - mn)) * (H - 8);
    const imn = l.sp.indexOf(mn), imx = l.sp.indexOf(mx);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${B.caminho(l.sp.map((v, k) => [x(k), y(v)]))}" fill="none" stroke="${B.TXT}" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="${x(imx)}" cy="${y(mx)}" r="2.2" fill="${B.ALTA}"/><circle cx="${x(imn)}" cy="${y(mn)}" r="2.2" fill="${B.QUEDA}"/><circle cx="${x(n - 1)}" cy="${y(l.sp[n - 1])}" r="2.4" fill="${B.TXT}"/>
      <line class="spk-c" y1="0" y2="${H}" stroke="${B.ALTA}" visibility="hidden"/></svg>`;
  };
  const regua = l => {
    const W = 120, H = 22, teto = 0.15, x = p => 6 + Math.min(teto, p / l.min.p - 1) / teto * (W - 12);
    let s = `<line x1="6" x2="${W - 6}" y1="11" y2="11" stroke="${B.FIO2}"/>`;
    const st = l.pr / l.min.p - 1;
    if (st >= 0 && st <= teto) s += `<path d="M${x(l.pr)} 4v14" stroke="${B.TXT2}" stroke-dasharray="2 2"/>`;
    l.lojas.forEach(o => { if (o !== l.min) s += `<circle cx="${x(o.p).toFixed(1)}" cy="11" r="3.5" fill="#0A0B0E" stroke="${B.TXT2}" stroke-width="1.3"><title>${LOJ[o.k]}: ${B.usd(o.p)}</title></circle>`; });
    s += `<circle cx="${x(l.min.p)}" cy="11" r="4.5" fill="${B.ALTA}" stroke="#0A0B0E" stroke-width="1.5"><title>${LOJ[l.min.k]}: ${B.usd(l.min.p)}</title></circle>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${l.lojas.map(o => LOJ[o.k] + ' ' + B.usd(o.p)).join(', ')}">${s}</svg>`;
  };
  const tot = l => l.sp[l.sp.length - 1] / l.sp[0] - 1;

  function des() {
    let R = L.filter(l => !filtro || l.rar === filtro).sort((a, b) => (a[ordem] - b[ordem]) * sent);
    const total = R.length; if (!tudo) R = R.slice(0, 20);
    const th = (k, t) => `<th scope="col" ${ordem === k ? `aria-sort="${sent < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-o="${k}">${t}${ordem === k ? (sent < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
    fig.innerHTML = `<table class="lv"><thead><tr><th scope="col">#</th><th scope="col">Item</th>${th('pr', 'Preço')}${th('va', '7 d contra 90 d')}${th('giro', 'Giro 90 d')}<th scope="col">Série · 3 anos</th><th scope="col" style="text-align:left">5 lojas · do menor anúncio a +15% · contra a Steam</th></tr></thead><tbody>
      ${R.map((l, k) => {
        const bw = Math.min(1, Math.abs(l.va) / 0.2) * 50, dS = l.min.p / l.pr - 1;
        return `<tr data-i="${l.i}"><td class="pos">${k + 1}</td>
        <td class="c-it"><span class="it">${B.th(l.img, l.arma, l.cat, l.rar)}<small>${B.esc(l.arma)} · ${B.DES[l.des]}${l.ver === 1 ? ' · StatTrak' : ''}</small><b>${B.esc(l.pint)}</b></span></td>
        <td class="c-pr">${B.usd(l.pr)}</td>
        <td class="c-var"><span class="var7 ${B.cls(l.va)}"><span class="barra"><i style="${l.va < 0 ? `right:50%;width:${bw}%` : `left:50%;width:${bw}%`}"></i></span><span>${B.seta(l.va)} ${B.pct(l.va).replace(/^[+−]/, '')}</span></span></td>
        <td class="c-giro">US$ ${B.n0(l.giro / 1e5)} mil</td>
        <td class="c-spk"><span class="spk">${spark(l)}</span><span class="spk-v" data-p="${B.pct(tot(l), 0)}">${B.pct(tot(l), 0)}</span></td>
        <td class="c-loj"><span class="loj">${regua(l)}<span><b>${LOJ[l.min.k]}</b> ${B.usdCurto(l.min.p)} · <span class="num" style="color:${B.TXT}">${B.pct(dS, 0)}</span></span></span></td></tr>`; }).join('')}
      </tbody></table>${total > 20 ? `<button type="button" class="lv-mais" id="lv-mais">${tudo ? 'Mostrar só as 20 primeiras' : `Mostrar as ${total}`}</button>` : ''}`;
    cur.textContent = 'Passe o cursor numa série para ler o mesmo mês em todas.';
  }
  fig.addEventListener('click', e => {
    const o = e.target.closest('[data-o]'); if (o) { const k = o.dataset.o; if (ordem === k) sent = -sent; else { ordem = k; sent = -1; } des(); fig.querySelector(`[data-o="${k}"]`).focus(); return; }
    if (e.target.id === 'lv-mais') { tudo = !tudo; des(); $('#lv-mais').focus(); }
  });
  // cursor comum nas séries
  const limpa = () => { fig.querySelectorAll('.spk-c').forEach(c => c.setAttribute('visibility', 'hidden')); fig.querySelectorAll('.spk-v').forEach(v => { v.textContent = v.dataset.p; v.style.color = ''; }); cur.textContent = 'Passe o cursor numa série para ler o mesmo mês em todas.'; };
  fig.addEventListener('pointermove', e => {
    const sp = e.target.closest('.spk'); if (!sp) { if (fig.dataset.c) { delete fig.dataset.c; limpa(); } return; }
    const r = sp.getBoundingClientRect(), k = Math.max(0, Math.min(N - 1, Math.round((e.clientX - r.left - 3) / (r.width - 6) * (N - 1))));
    if (fig.dataset.c === String(k)) return; fig.dataset.c = k;
    const xk = 3 + k / (N - 1) * 144;
    fig.querySelectorAll('tbody tr').forEach(tr => {
      const l = L[+tr.dataset.i] || L.find(q => q.i === +tr.dataset.i), c = tr.querySelector('.spk-c'), v = tr.querySelector('.spk-v'), j = k - (N - l.sp.length);
      c.setAttribute('x1', xk); c.setAttribute('x2', xk); c.setAttribute('visibility', 'visible');
      v.textContent = j >= 0 ? B.usdCurto(l.sp[j]) : 'sem dado'; v.style.color = B.TXT;
    });
    cur.textContent = 'Mediana mensal na Steam em ' + B.mes(FIM - (N - 1) + k);
  });
  fig.addEventListener('pointerleave', () => { delete fig.dataset.c; limpa(); });
  des();
})();
