/* 02 a 06: lançamento (safras), desgaste (float), preço (escada), caixas (dotplots + replay), concentração (waffles) */
(function () {
  const D = window.D, B = window.B, $ = B.$;
  const svgEl = (W, H, corpo, aria) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${aria}">${corpo}</svg>`;
  const dodge = (arr, min) => { arr.sort((a, b) => a.y - b.y); for (let k = 1; k < arr.length; k++) if (arr[k].y < arr[k - 1].y + min) arr[k].y = arr[k - 1].y + min; return arr; };

  /* =================== 02 LANÇAMENTO =================== */
  (function safra() {
    const fig = $('#safra-fig'), chips = $('#safra-chips');
    const anos = [...new Set(D.safra.map(r => r[0]))];
    const por = a => D.safra.filter(r => r[0] === a);
    const sem = [...new Set(D.safra.map(r => r[1]))];
    const med = sem.map(s => { const v = D.safra.filter(r => r[1] === s).map(r => r[2]).sort((a, b) => a - b); return [s, (v[5] + v[6]) / 2]; });
    let sel = 2023;
    chips.innerHTML = anos.map(a => `<button type="button" data-a="${a}" aria-pressed="${a === sel}">${a}</button>`).join('');
    chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; sel = +b.dataset.a; chips.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.a === sel)); des(fig.clientWidth); };
    function des(W) {
      const mob = W < 560, H = mob ? 440 : Math.min(580, Math.max(480, W * 0.6));
      const l = mob ? 34 : 62, r = mob ? 58 : 150, t = 26, b = 36;
      const x = B.lin(0, 52, l + 8, W - r), y = B.lin(0, 100, H - b, t);
      let s = `<defs><linearGradient id="g-perda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.QUEDA}" stop-opacity=".2"/><stop offset="1" stop-color="${B.QUEDA}" stop-opacity=".04"/></linearGradient></defs>`;
      // o que evaporou: entre os US$ 100 da estreia e a mediana
      s += `<path d="M${x(0)} ${y(100)}H${x(52)}${med.slice().reverse().map(q => 'L' + x(q[0]).toFixed(1) + ' ' + y(q[1] * 100).toFixed(1)).join('')}Z" fill="url(#g-perda)"/>`;
      [0, 25, 50, 75, 100].forEach(v => { s += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? B.FIO2 : B.FIO}"/>`; if (v) s += `<text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${mob ? v : 'US$ ' + v}</text>`; });
      (mob ? [[0, 'estreia'], [13, '13'], [26, '26'], [39, '39'], [52, '52']] : [[0, 'estreia'], [8, '8'], [13, '13'], [26, '26'], [39, '39'], [52, '52 semanas']]).forEach(a => { s += `<line x1="${x(a[0])}" x2="${x(a[0])}" y1="${H - b}" y2="${H - b + 5}" stroke="${B.FIO2}"/><text x="${x(a[0])}" y="${H - 12}" text-anchor="${a[0] === 0 ? 'start' : a[0] === 52 ? 'end' : 'middle'}">${a[1]}</text>`; });
      // fantasmas
      anos.forEach(a => { if (a !== sel) s += `<path d="${B.caminho(por(a).map(q => [x(q[1]), y(q[2] * 100)]))}" fill="none" stroke="${B.TXT2}" stroke-opacity=".38" stroke-width="1.2" stroke-linejoin="round"/>`; });
      // uma skin real
      const u = D.uma;
      s += `<path d="${B.caminho(u.pts.map(q => [x(q[0]), y(q[1] * 100)]))}" fill="none" stroke="${B.cor('Covert')}" stroke-width="1.5" stroke-linejoin="round" opacity=".9"/>`;
      // mediana das safras
      s += `<path d="${B.caminho(med.map(q => [x(q[0]), y(q[1] * 100)]))}" fill="none" stroke="#0A0B0E" stroke-width="7"/><path d="${B.caminho(med.map(q => [x(q[0]), y(q[1] * 100)]))}" fill="none" stroke="${B.TXT}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      // safra acesa
      const sa = por(sel);
      s += `<path d="${B.caminho(sa.map(q => [x(q[1]), y(q[2] * 100)]))}" fill="none" stroke="#0A0B0E" stroke-width="6"/><path d="${B.caminho(sa.map(q => [x(q[1]), y(q[2] * 100)]))}" fill="none" stroke="${B.ALTA}" stroke-width="2.4" stroke-linejoin="round"/>`;
      sa.forEach(q => s += `<circle cx="${x(q[1])}" cy="${y(q[2] * 100)}" r="3" fill="#0A0B0E" stroke="${B.ALTA}" stroke-width="1.5"/>`);
      // pontos da mediana citados no título
      const m8 = med.find(q => q[0] === 8)[1] * 100, m52 = med.find(q => q[0] === 52)[1] * 100;
      [[8, m8], [52, m52]].forEach(q => s += `<circle cx="${x(q[0])}" cy="${y(q[1])}" r="6" fill="${B.TXT}" stroke="#0A0B0E" stroke-width="2"/>`);
      // rótulos de ponta: anos
      const fins = anos.map(a => { const q = por(a).find(q => q[1] === 52); return { a, v: q[2] * 100, y: y(q[2] * 100) }; });
      dodge(fins, 13);
      fins.forEach(f => { const on = f.a === sel; s += `<text x="${W - r + 10}" y="${f.y + 4}" fill="${on ? B.ALTA : B.MUDO}" ${on ? 'font-weight="700"' : ''}>${mob ? "'" + String(f.a).slice(2) : f.a}${on ? (mob ? ' ' : ' · US$ ') + B.n0(f.v) : ''}</text>`; });
      let h = svgEl(W, H, s, `Preço mediano de cada safra de 2014 a 2025 nas 52 semanas após o lançamento, com a estreia igual a 100 dólares. Mediana das safras: ${B.n0(m8)} em 8 semanas e ${B.n0(m52)} em um ano.`);
      // anotações
      h += `<div class="rt g" style="left:${x(8) + 12}px;top:${y(m8) - 44}px">US$ ${B.n0(m8)}</div><div class="rt" style="left:${x(8) + 13}px;top:${y(m8) - 62}px">em 8 semanas</div>`;
      h += `<div class="rt g" style="left:${x(52) - 108}px;top:${y(m52) - (mob ? 86 : 52)}px;width:100px;text-align:right">US$ ${B.n0(m52)}</div><div class="rt" style="left:${x(52) - 128}px;top:${y(m52) - (mob ? 104 : 70)}px;width:120px;text-align:right">em um ano</div>`;
      if (!mob) h += `<div class="rt" style="left:${x(15)}px;top:${y(93)}px;max-width:250px;color:${B.QUEDA}">Área: o que evaporou do preço de estreia. Em um ano, US$ ${B.n0(100 - m52)} de cada 100.</div>`;
      const mk = med.find(q => q[0] === 26); h += `<div class="rt" style="left:${x(26) - 10}px;top:${y(mk[1] * 100) + 10}px;white-space:nowrap"><b>mediana das 12 safras</b></div>`;
      // a skin real, com miniatura
      const uq = u.pts[u.pts.length - 1], umin = u.pts.reduce((a, c) => (c[1] < a[1] ? c : a));
      h += `<div class="rt" style="left:${mob ? x(22) : Math.min(x(31), W - r - 240)}px;top:${y(uq[1] * 100) - (mob ? 112 : 104)}px;width:${mob ? W - r - x(22) + 40 : 240}px;display:grid;grid-template-columns:${mob ? '46px' : '64px'} 1fr;gap:8px;align-items:center">${B.th(u.img, 'AK-47', 'Rifles', 'Covert', '256fx192f', mob ? 'width:46px;height:32px' : 'width:64px;height:44px')}<span><b>AK-47 | Inheritance</b> estreou a <span class="num">${B.usdCurto(u.p0)}</span>. Caiu a <span class="num">${B.n0(umin[1] * 100)}%</span> disso na semana ${umin[0]} e voltou a <span class="num">${B.n0(uq[1] * 100)}%</span>.</span></div>`;
      fig.innerHTML = h;
    }
    B.aoRedimensionar(fig, des);
  })();

  /* =================== 03 DESGASTE =================== */
  (function flt() {
    const fig = $('#float-fig'), F = D.float;
    const FX = [0, 0.07, 0.15, 0.38, 0.45, 1];
    function des(W) {
      const mob = W < 620, l = mob ? 6 : 12, r = mob ? 6 : 12;
      const cardH = mob ? 92 : 124, conH = mob ? 34 : 44, faixaH = mob ? 22 : 26, plotH = mob ? 300 : 340, eixo = 30;
      const H = cardH + conH + faixaH + plotH + eixo;
      const x = B.lin(0, 1, l, W - r), yT = cardH + conH + faixaH, y = B.log(0.75, 6.4, yT + plotH, yT + 14);
      let s = '';
      // conectores dos cinco exemplares até as faixas
      const cw = (W - l - r) / 5;
      for (let k = 0; k < 5; k++) {
        const cx = l + cw * (k + 0.5), fx = x((FX[k] + FX[k + 1]) / 2), y0 = cardH + 2, y1 = cardH + conH;
        s += `<path d="M${cx} ${y0} C${cx} ${y0 + conH * 0.6} ${fx} ${y1 - conH * 0.6} ${fx} ${y1}" fill="none" stroke="${B.FIO2}"/>`;
        s += `<path d="M${x(FX[k]) + 1} ${y1 + 0.5}H${x(FX[k + 1]) - 1}" stroke="${B.TXT2}" stroke-width="1"/>`;
      }
      // barra de float: riscos que aumentam com o desgaste
      const rnd = B.rng(87);
      s += `<rect x="${l}" y="${cardH + conH + 3}" width="${W - l - r}" height="${faixaH - 6}" fill="${B.TXT}" opacity=".9"/>`;
      let rs = '';
      for (let k = 0; k < (mob ? 380 : 900); k++) { const f = Math.pow(rnd(), 0.55), px = x(f), py = cardH + conH + 3 + rnd() * (faixaH - 6), len = 3 + rnd() * 9 * (0.4 + f), ang = -0.9 + rnd() * 0.5; if (rnd() < f * 1.15) rs += `M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(ang) * len).toFixed(1)} ${(Math.sin(ang) * len).toFixed(1)}`; }
      s += `<clipPath id="cl-fx"><rect x="${l}" y="${cardH + conH + 3}" width="${W - l - r}" height="${faixaH - 6}"/></clipPath><path d="${rs}" stroke="#0A0B0E" stroke-width="1.1" clip-path="url(#cl-fx)" opacity=".85"/>`;
      // faixas (fundo alternado) e fronteiras
      for (let k = 0; k < 5; k++) { if (k % 2 === 0) s += `<rect x="${x(FX[k])}" y="${yT}" width="${x(FX[k + 1]) - x(FX[k])}" height="${plotH}" fill="${B.TXT}" opacity=".028"/>`; }
      FX.slice(1, 5).forEach(v => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${cardH + conH}" y2="${yT + plotH}" stroke="#0A0B0E" stroke-width="2"/><line x1="${x(v)}" x2="${x(v)}" y1="${yT}" y2="${yT + plotH + 5}" stroke="${B.FIO2}"/><text x="${x(v)}" y="${H - 8}" text-anchor="middle">${mob ? B.n2(v).slice(1) : B.n2(v)}</text>`; });
      s += `<text x="${l}" y="${H - 8}">${mob ? '0' : 'float 0'}</text><text x="${W - r}" y="${H - 8}" text-anchor="end">1</text>`;
      // grade
      [1, 2, 3, 5].forEach(v => { s += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 1 ? B.FIO2 : B.FIO}" ${v === 1 ? 'stroke-dasharray="2 4"' : ''}/><text x="${x(0.45) + 8}" y="${y(v) - 6}">${v === 1 ? (mob ? '1× = Testada em Campo' : '1× = preço da mesma skin em Testada em Campo') : v + '×'}</text>`; });
      // velas: 1º ao 3º quartil + mediana
      const bw = Math.max(2, (x(0.01) - x(0)) * 0.42);
      const med = F.map(q => [x((q[0] + 0.5) / 100), y(q[2])]);
      let deg = `M${x(0)} ${y(F[0][2])}`; F.forEach(q => { deg += `H${x((q[0] + 1) / 100).toFixed(1)}`; const n = F[q[0] + 1]; if (n) deg += `V${y(n[2]).toFixed(1)}`; });
      F.forEach(q => { const cx = x((q[0] + 0.5) / 100); s += `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${y(Math.min(6.4, q[4])).toFixed(1)}" y2="${y(Math.max(0.75, q[3])).toFixed(1)}" stroke="${B.TXT2}" stroke-width="${bw.toFixed(1)}" opacity=".42"/>`; });
      s += `<defs><linearGradient id="g-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.TXT}" stop-opacity=".16"/><stop offset="1" stop-color="${B.TXT}" stop-opacity="0"/></linearGradient></defs><path d="${deg}V${yT + plotH}H${x(0)}Z" fill="url(#g-fl)"/>`;
      s += `<path d="${deg}" fill="none" stroke="${B.TXT}" stroke-width="${mob ? 1.6 : 2}" stroke-linejoin="round"/>`;
      // pontas: primeiro e último centésimo
      [0, 99].forEach(k => s += `<circle cx="${med[k][0]}" cy="${med[k][1]}" r="5.5" fill="${B.ALTA}" stroke="#0A0B0E" stroke-width="2"/>`);
      let h = svgEl(W, H, s, 'Preço relativo por centésimo de float, de 0 a 1, sobre as cinco faixas de desgaste. 5,4 vezes no primeiro centésimo, 1 vez em Testada em Campo, 0,85 em Veterana de Guerra e 1,5 vez no último centésimo.');
      // exemplares
      const base = D.exemplo[2][1];
      D.exemplo.forEach((e, k) => {
        const cx = l + cw * (k + 0.5);
        h += `<div class="fl-skins${mob ? ' p' : ''}" style="left:${cx}px;top:0;width:${cw - 6}px">${B.th(e[2], 'AK-47', 'Rifles', 'Covert', '256fx192f')}<span class="num">${B.usdCurto(e[1])}</span><span style="font-size:12px;line-height:1.15;color:${B.TXT2};text-align:center">${mob ? B.ABR[e[0]] : B.DES[e[0]]}</span></div>`;
      });
      // anotações dentro do gráfico
      const q = k => F[k][2], dq = (a, b) => B.pct(q(b) / q(a) - 1, 0);
      h += `<div class="rt g" style="left:${x(0.005) + 12}px;top:${y(q(0)) - 16}px">${B.n1(q(0))}×</div><div class="rt" style="left:${x(0.005) + (mob ? 14 : 84)}px;top:${y(q(0)) + (mob ? 22 : -12)}px;max-width:${mob ? 130 : 190}px">${mob ? 'float abaixo de 0,01' : 'float abaixo de 0,01: quase sem marca, vale mais que o resto da faixa'}</div>`;
      h += `<div class="rt" style="left:${x(0.07) + 8}px;top:${y(mob ? 2.5 : 2.35)}px;max-width:${mob ? 130 : 170}px"><b class="num">${dq(6, 7)}</b> ao cruzar 0,07${mob ? '' : ', de Nova de Fábrica para Pouco Usada'}</div>`;
      h += `<div class="rt" style="left:${x(0.15) + 8}px;top:${y(mob ? 1.55 : 1.42)}px;max-width:150px"><b class="num">${dq(14, 15)}</b> ao cruzar 0,15</div>`;
      h += `<div class="rt" style="left:${x(mob ? 0.47 : 0.56)}px;top:${y(mob ? 5.6 : 1.75)}px;max-width:${mob ? 170 : 300}px"><b>Platô:</b> de 0,45 a 0,98 o preço fica em <span class="num">0,85×</span>.${mob ? '' : ' Dobrar os riscos não tira mais valor.'}</div>`;
      h += `<div class="rt g" style="left:${x(0.995) - 82}px;top:${y(q(99)) - 46}px;width:70px;text-align:right">${B.n1(q(99))}×</div><div class="rt" style="left:${x(0.995) - (mob ? 132 : 200)}px;top:${y(q(99)) - (mob ? 64 : 84)}px;width:${mob ? 120 : 188}px;text-align:right">${mob ? 'o último centésimo' : 'o gancho: o último centésimo é raro e disputado'}</div>`;
      fig.innerHTML = h;
    }
    B.aoRedimensionar(fig, des);
  })();

  /* =================== 04 PREÇO (escada hedônica) =================== */
  (function hed() {
    const fig = $('#hed-fig'), C = Object.fromEntries(D.hed.coef.map(c => [c[0], c]));
    const col = (t, sub, its) => ({ t, sub, its });
    const it = (k, nome, cor, ref) => ref ? { nome, v: 1, lo: 1, hi: 1, cor, ref: 1 } : { nome, v: C[k][1], lo: C[k][2], hi: C[k][3], cor };
    const rarCol = col('Raridade', 'referência: Nível Militar', [it('Covert', 'Oculto', B.cor('Covert')), it('Classified', 'Secreto', B.cor('Classified')), it('Restricted', 'Restrito', B.cor('Restricted')), it('Consumer Grade', 'Nível Consumidor', B.cor('Consumer Grade')), it(0, 'Nível Militar', B.cor('Mil-Spec Grade'), 1), it('Industrial Grade', 'Nível Industrial', B.cor('Industrial Grade'))]);
    const desCol = col('Desgaste', 'referência: Testada em Campo', [it('Factory New', 'Nova de Fábrica', B.TXT), it('Minimal Wear', 'Pouco Usada', B.TXT), it(0, 'Testada em Campo', B.TXT, 1), it('Well-Worn', 'Bem Desgastada', B.TXT), it('Battle-Scarred', 'Veterana de Guerra', B.TXT)]);
    const extCol = col('Extras', 'contra o item comum', [it('So em colecao', 'Só em coleção', B.TXT), it('StatTrak', 'StatTrak', B.TXT)]);
    const armas = D.hed.coef.slice(11).map(c => ({ nome: c[0], v: c[1], lo: c[2], hi: c[3], cor: B.TXT })).sort((a, b) => b.v - a.v);
    const rotA = new Set(['AK-47', 'USP-S', 'AWP', 'Desert Eagle', 'Zeus x27', 'MP5-SD']);
    const armCol = col('Arma', 'referência: P250 · 35 armas', armas.map(a => ({ ...a, mudo: !rotA.has(a.nome) })).concat([{ nome: 'P250', v: 1, lo: 1, hi: 1, cor: B.TXT, ref: 1 }]));
    // variância explicada: 100 células
    const r2 = D.hed.r2.map(r => r[1] * 100), partes = [r2[0], r2[1] - r2[0], r2[2] - r2[1], r2[3] - r2[2], 100 - r2[3]];
    const base = partes.map(Math.floor); let falta = 100 - base.reduce((a, b) => a + b, 0);
    partes.map((p, i) => [p - base[i], i]).sort((a, b) => b[0] - a[0]).slice(0, falta).forEach(a => base[a[1]]++);
    const CV = [B.TXT, '#A9ABB3', '#6C707B', '#474B56', 'transparent'], NV = ['Raridade', 'Desgaste', 'StatTrak e origem', 'Arma', 'Não explicado pelo modelo'];
    let cel = ''; base.forEach((n, i) => { for (let k = 0; k < n; k++) cel += `<i style="background:${CV[i]};${i === 4 ? 'box-shadow:inset 0 0 0 1px ' + B.FIO2 : ''}"></i>`; });
    $('#hed-var').innerHTML = `<p class="rot" style="margin-bottom:8px">De cada 100 partes da variação de preço</p><div class="var-g" role="img" aria-label="Variação de preço explicada: raridade ${base[0]}, desgaste ${base[1]}, StatTrak e origem ${base[2]}, arma ${base[3]}, não explicado ${base[4]}">${cel}</div>
      <ul class="var-l">${base.map((n, i) => `<li><span><i style="background:${CV[i]};${i === 4 ? 'box-shadow:inset 0 0 0 1px ' + B.FIO2 : ''}"></i>${NV[i]}</span><span class="num" style="color:${B.TXT}">${n}</span></li>`).join('')}</ul>`;

    function escada(W, H, cols, primeira, teto) {
      const t = 54, b = 16, l = 44, y = B.log(0.42, teto || 125, H - b, t);
      let s = '';
      [0.5, 1, 2, 5, 10, 20, 50, 100].filter(v => v < (teto || 125)).forEach(v => { s += `<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 1 ? B.FIO2 : B.FIO}" ${v === 1 ? 'stroke-dasharray="2 4"' : ''}/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" ${v === 1 ? `fill="${B.TXT2}"` : ''}>${String(v).replace('.', ',')}×</text>`; });
      const cw = (W - l) / cols.length; let h = '';
      cols.forEach((c, ci) => {
        const cx = l + cw * ci + 22;
        s += `<text x="${cx - 10}" y="18" fill="${B.TXT}" style="font:700 15px var(--sans);font-stretch:84%;letter-spacing:.08em;text-transform:uppercase">${c.t}</text><text x="${cx - 10}" y="36" style="font-family:var(--sans)">${c.sub}</text>`;
        s += `<line x1="${cx}" x2="${cx}" y1="${t - 4}" y2="${H - b}" stroke="${B.FIO2}"/>`;
        const labs = [];
        c.its.forEach(i => {
          const py = y(i.v);
          if (i.mudo) { s += `<line x1="${cx - 6}" x2="${cx + 6}" y1="${py}" y2="${py}" stroke="${B.TXT2}" stroke-opacity=".7" stroke-width="1.5"/>`; return; }
          if (!i.ref) s += `<line x1="${cx}" x2="${cx}" y1="${y(i.hi)}" y2="${y(i.lo)}" stroke="${i.cor}" stroke-width="5" opacity=".35" stroke-linecap="round"/>`;
          s += i.ref ? `<circle cx="${cx}" cy="${py}" r="5" fill="#0A0B0E" stroke="${i.cor}" stroke-width="2"/>` : `<circle cx="${cx}" cy="${py}" r="6" fill="${i.cor}" stroke="#0A0B0E" stroke-width="2"/>`;
          labs.push({ y: py, py, i });
        });
        dodge(labs, 17);
        labs.forEach(q => {
          if (Math.abs(q.y - q.py) > 2) s += `<path d="M${cx + 8} ${q.py}L${cx + 14} ${q.y}" stroke="${B.FIO2}" fill="none"/>`;
          const grande = primeira && ci === 0 && q.i.nome === 'Oculto';
          h += `<div class="rt" style="left:${cx + 16}px;top:${q.y - 9}px;white-space:nowrap;max-width:${cw - 22}px;overflow:hidden;text-overflow:ellipsis"><span class="num" style="font-weight:600;${grande ? 'font-size:15px' : ''}">${q.i.ref ? '1×' : (q.i.v < 10 ? B.n2(q.i.v).replace(/0$/, '') : B.n0(q.i.v)) + '×'}</span> <span style="color:${q.i.ref ? B.MUDO : B.TXT2}">${q.i.nome}</span></div>`;
        });
        if (primeira && ci === 0) {   // chave de 1× a 85×
          const xa = cx + cw - 26, ya = y(84.6), yb = y(1), ym = (y(19.4) + y(3.99)) / 2;
          s += `<path d="M${xa - 8} ${ya}H${xa}V${yb}H${xa - 8}" fill="none" stroke="${B.TXT2}"/>`;
          h += `<div class="rt g" style="left:${xa - 150}px;width:138px;text-align:right;top:${ym - 40}px;font-size:60px">85×</div><div class="rt" style="left:${xa - 150}px;width:138px;text-align:right;top:${ym + 22}px">de Nível Militar<br>a Oculto</div>`;
        }
      });
      return `<div style="position:relative">${svgEl(W, H, s, 'Multiplicadores de preço por característica em escala logarítmica: ' + cols.map(c => c.t + ': ' + c.its.filter(i => !i.mudo).map(i => i.nome + ' ' + B.n2(i.v) + ' vezes').join(', ')).join('. '))}${h}</div>`;
    }
    function des(W) {
      if (W < 700) fig.innerHTML = escada(W, 470, [rarCol], true) + `<div style="height:24px"></div>` + escada(W, 300, [desCol], false, 5.2) + `<div style="height:24px"></div>` + escada(W, 300, [extCol, armCol], false, 5.2);
      else fig.innerHTML = escada(W, 600, [rarCol, desCol, extCol, armCol], true);
    }
    B.aoRedimensionar(fig, des);
  })();

  /* =================== 05 CAIXAS =================== */
  (function caixas() {
    const grade = $('#cx-grade'), det = $('#cx-det'), CX = D.caixas.slice().sort((a, b) => b.ev - a.ev);
    const XM = 1.8; let sel = 0, anim = 0;
    const curto = n => n.replace(' Weapon Case', '').replace(' Case', '').replace('Operation ', 'Op. ').replace('CS:GO Weapon', 'CS:GO').replace('eSports', 'eSports');
    const nomeC = n => n === 'CS:GO Weapon Case' ? 'CS:GO' : /^CS:GO Weapon Case (\d)/.test(n) ? 'CS:GO ' + RegExp.$1 : curto(n);
    const pilhaMax = (W, qs, rr) => { const x = B.lin(0, XM, 3, W - 3), passo = rr * 2 + 0.6, p = {}; let m = 0; qs.forEach(v => { const b = Math.round((x(Math.min(XM, v)) - 3) / passo); p[b] = (p[b] || 0) + 1; m = Math.max(m, p[b]); }); return m * passo; };
    function dot(W, H, qs, rr, eixo) {
      const l = 3, x = B.lin(0, XM, l, W - 3), base = H - (eixo ? 16 : 3), passo = rr * 2 + 0.6, pilha = {};
      let s = '', lucro = 0;
      qs.forEach(v => { const px = x(Math.min(XM, v)), bin = Math.round((px - l) / passo), k = (pilha[bin] = (pilha[bin] || 0) + 1); const g = v > 1; if (g) lucro++; s += `<circle cx="${(l + bin * passo).toFixed(1)}" cy="${(base - rr - (k - 1) * passo).toFixed(1)}" r="${rr}" fill="${g ? B.ALTA : B.QUEDA}" ${g ? '' : 'opacity=".8"'}/>`; });
      s = `<line x1="${x(1)}" x2="${x(1)}" y1="2" y2="${base + 2}" stroke="${B.TXT}" stroke-width="1"/><line x1="${l}" x2="${W - 3}" y1="${base + 0.5}" y2="${base + 0.5}" stroke="${B.FIO2}"/>` + s;
      if (eixo) s += `<text x="${l}" y="${H - 2}">0</text><text x="${x(0.5)}" y="${H - 2}" text-anchor="middle">50¢</text><text x="${x(1)}" y="${H - 2}" text-anchor="middle" fill="${B.TXT}">US$ 1 = empate</text><text x="${W - 3}" y="${H - 2}" text-anchor="end">1,80+</text>`;
      return s;
    }
    function desGrade(W) {
      const cols = getComputedStyle(grade).gridTemplateColumns.split(' ').length, cw = Math.floor((W - cols - 1) / cols) - 16, rr0 = cw < 110 ? 2 : 2.4;
      const ch = Math.ceil(Math.max(...CX.map(c => pilhaMax(cw, c.q.filter((_, k) => k % 5 === 2), rr0)))) + 10;
      grade.innerHTML = CX.map((c, i) => `<button type="button" class="cx" data-i="${i}" aria-pressed="${i === sel}" aria-label="${c.n}: devolve ${B.n0(c.ev * 100)} centavos por dólar; ${B.n1(c.lucro100 * 100)}% saem no lucro em 100 aberturas">
        <span class="cx-n"><b>${nomeC(c.n)}</b><span class="num">${B.n0(c.ev * 100)}¢</span></span>
        <svg viewBox="0 0 ${cw} ${ch}" width="${cw}" height="${ch}" aria-hidden="true">${dot(cw, ch, c.q.filter((_, k) => k % 5 === 2), rr0)}</svg></button>`).join('');
      // anotação na primeira célula
      const p = grade.querySelector('.cx');
      if (p && !grade.querySelector('.cx-leg')) p.insertAdjacentHTML('beforeend', '');
    }
    grade.addEventListener('click', e => { const b = e.target.closest('.cx'); if (!b) return; sel = +b.dataset.i; grade.querySelectorAll('.cx').forEach(x => x.setAttribute('aria-pressed', +x.dataset.i === sel)); detalhe(true, tipica(CX[sel])); if (window.innerWidth <= 1180) det.scrollIntoView({ behavior: B.reduz ? 'auto' : 'smooth', block: 'nearest' }); });

    // sorteia 100 aberturas da caixa
    function abre(c, rnd) {
      if (!c.cum) { let a = 0; c.cum = c.p.map(p => (a += p)); c.tot = a; }
      const out = [];
      for (let k = 0; k < 100; k++) { const u = rnd() * c.tot; let lo = 0, hi = c.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; c.cum[m] < u ? lo = m + 1 : hi = m; } out.push(lo); }
      return out;
    }
    function detalhe(sorteio, semente) {
      const c = CX[sel], W = Math.max(260, det.clientWidth - 38);
      const rnd = semente != null ? B.rng(semente) : Math.random;
      const drops = abre(c, rnd), custo = c.custo;
      let saldo = 0; const traj = [[0, 0]]; let rec = 0;
      drops.forEach((d, k) => { saldo += c.v[d] - custo; rec += c.v[d]; traj.push([k + 1, saldo]); });
      const gasto = 100 * custo, ret = rec / gasto;
      const tres = drops.map((d, k) => ({ d, k, v: c.v[d], sk: D.cskins[c.sk[c.s[d]]] })).sort((a, b) => b.v - a.v).slice(0, 3);
      // trajetória
      const Ht = 190, l = 46, r = 12, t = 12, b = 22;
      const mn = Math.min(-gasto * 0.5, ...traj.map(q => q[1])), mx = Math.max(gasto * 0.12, ...traj.map(q => q[1]));
      const x = B.lin(0, 100, l, W - r), y = B.lin(mn, mx, Ht - b, t);
      let s = '';
      const passo = (mx - mn) > 400000 ? 200000 : (mx - mn) > 150000 ? 50000 : (mx - mn) > 60000 ? 25000 : 10000;
      for (let v = Math.ceil(mn / passo) * passo; v <= mx; v += passo) s += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? B.TXT2 : B.FIO}"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v === 0 ? '0' : (v < 0 ? '−' : '+') + B.n0(Math.abs(v) / 100)}</text>`;
      s += `<path d="M${x(0)} ${y(0)}L${x(100)} ${y(-gasto * (1 - c.ev))}" stroke="${B.MUDO}" stroke-dasharray="3 3" fill="none"/><text x="${x(50)}" y="${y(-gasto * (1 - c.ev) / 2) - 8}" text-anchor="start">esperado</text>`;
      s += `<text x="${l}" y="${Ht - 5}">1ª caixa</text><text x="${W - r}" y="${Ht - 5}" text-anchor="end">100ª</text>`;
      s += `<path id="cx-traj" d="${B.caminho(traj.map(q => [x(q[0]), y(q[1])]))}" fill="none" stroke="${B.TXT}" stroke-width="1.8" stroke-linejoin="round"/>`;
      let pts = '';
      drops.forEach((d, k) => { const g = D.cskins[c.sk[c.s[d]]][2]; if (g === 'Classified' || g === 'Covert' || g === 'Rara especial') pts += `<circle class="cx-pt" data-k="${k + 1}" cx="${x(k + 1)}" cy="${y(traj[k + 1][1])}" r="4.5" fill="${B.cor(g)}" stroke="#0A0B0E" stroke-width="1.5"/>`; });
      s += pts + `<circle id="cx-fim" cx="${x(100)}" cy="${y(saldo)}" r="5" fill="${saldo >= 0 ? B.ALTA : B.QUEDA}" stroke="#0A0B0E" stroke-width="2"/>`;
      const rq = Math.min(3.1, W / 125), Hq = Math.ceil(pilhaMax(W, c.q, rq)) + 26;
      det.innerHTML = `<div class="cxd-topo">${B.th(c.img, '', 'caixa', 'caixa', '256fx192f')}<div><p class="rot">${sel === 0 ? 'A melhor das 42' : sel === CX.length - 1 ? 'A pior das 42' : `${sel + 1}ª de 42 em retorno`} · <span class="num">${c.ano}</span></p><h3>${c.n}</h3><p>caixa <span class="num">${B.usd(c.preco)}</span> + chave <span class="num">US$ 2,49</span></p></div></div>
        <div class="cxd-kpi"><div><b>${B.n0(c.ev * 100)}¢</b>voltam por dólar, em média</div><div><b>${c.lucro100 < 0.001 ? '<0,1' : B.n1(c.lucro100 * 100).replace(',0', '')}%</b>saem no lucro após 100 caixas</div><div><b>${B.n1(c.lucro1 * 100)}%</b>das aberturas pagam o custo</div></div>
        <div><p class="in-fig-t" style="margin-bottom:4px">100 jogadores, 100 caixas cada: quanto voltou por dólar</p>${svgEl(W, Hq, dot(W, Hq, c.q, rq, true), 'Distribuição do retorno por dólar de 100 jogadores simulados')}</div>
        <div><p class="in-fig-t" style="margin-bottom:2px">${semente != null ? 'Uma rodada típica' : 'Rodada sorteada agora'}: saldo em US$ ao longo de 100 aberturas</p>${svgEl(W, Ht, s, 'Saldo acumulado ao longo de 100 aberturas')}</div>
        <p class="cxd-res">Gastou <b class="num">${B.usd(gasto)}</b> e recebeu <b class="num">${B.usd(rec)}</b> em skins: voltaram <b class="num ${ret >= 1 ? 'sobe' : 'cai'}">${B.n0(ret * 100)} centavos</b> por dólar. Melhores drops:</p>
        <div class="cxd-drops">${tres.map(d => `<div class="drop">${B.th(d.sk[4], d.sk[0], d.sk[3], d.sk[2])}<b title="${B.esc(d.sk[0] + ' | ' + d.sk[1])}">${B.esc(d.sk[1] || d.sk[0])}</b><span class="num">${B.usdCurto(d.v)}</span><span>caixa nº ${d.k + 1}</span></div>`).join('')}</div>
        <button type="button" class="btn" id="cx-abrir">Abrir mais 100</button>`;
      $('#cx-abrir').onclick = () => { detalhe(true); $('#cx-abrir').focus(); };
      // animação do traçado
      const path = $('#cx-traj');
      if (sorteio && !B.reduz && path.getTotalLength) {
        const len = path.getTotalLength(), id = ++anim, t0 = performance.now(), dur = 1500;
        path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
        const ptsEl = [...det.querySelectorAll('.cx-pt')], fim = $('#cx-fim'); ptsEl.forEach(p => p.style.opacity = 0); fim.style.opacity = 0;
        const passoA = now => { if (id !== anim || !path.isConnected) return; const f = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - f, 2); path.style.strokeDashoffset = len * (1 - e); const xk = path.getPointAtLength(len * e).x; ptsEl.forEach(p => { if (+p.getAttribute('cx') <= xk + 1) p.style.opacity = 1; }); if (f < 1) requestAnimationFrame(passoA); else { fim.style.opacity = 1; path.style.strokeDasharray = ''; } };
        requestAnimationFrame(passoA);
      }
    }
    B.aoRedimensionar(grade, W => { desGrade(W); });
    // a rodada que abre a página é uma típica: a primeira semente cujo retorno fica a 2 centavos da mediana
    const tipica = c => { for (let s = 1; s < 4000; s++) { const dr = abre(c, B.rng(s)); const ret = dr.reduce((a, d) => a + c.v[d], 0) / (100 * c.custo); if (Math.abs(ret - c.q[49]) < 0.02) return s; } return 1; };
    B.aoRedimensionar(det, () => detalhe(false, tipica(CX[sel])));
  })();

  /* =================== 06 CONCENTRAÇÃO =================== */
  (function conc() {
    const fig = $('#conc-fig'), C = D.conc, F = C.fatias;
    const nOn = Math.round(C.curva[0][1] * 100), itOn = F.slice(0, nOn).reduce((a, f) => a + f[0], 0);
    let esq = ''; for (let k = 0; k < 100; k++) esq += `<i class="${k === 0 ? 'on' : ''}"></i>`;
    let dir = ''; F.forEach((f, k) => { const on = k < nOn, nm = f[1] + (f[2] ? ' | ' + f[2] : ''); dir += on ? `<i class="on" title="Fatia ${k + 1}: ${f[0]} ${f[0] > 1 ? 'itens' : 'item'}. Maior giro: ${B.esc(nm)}">${B.th(f[4], f[1], null, f[3])}<em>${f[0]}</em></i>` : `<i title="Fatia ${k + 1}: ${B.n0(f[0])} itens">${k >= 90 || k % 10 === 9 || k === nOn ? B.n0(f[0]) : ''}</i>`; });
    fig.innerHTML = `<div class="conc">
      <div><p class="wf-t"><b>1%</b>dos itens: ${B.n0(itOn)} de ${B.n0(C.n)}</p><div class="wf wf-e" role="img" aria-label="100 quadros, cada um com 1% dos itens; um aceso">${esq}</div><p class="wf-p">Cada quadro: 1% dos itens (${B.n0(Math.round(C.n / 100))} skins)</p></div>
      <svg class="conc-funil" id="conc-funil" aria-hidden="true"></svg>
      <div><p class="wf-t"><b>${nOn}%</b>do giro de 90 dias: US$ ${B.n1(C.total * C.curva[0][1] / 1e6)} mi de US$ ${B.n1(C.total / 1e6)} mi</p><div class="wf wf-d" role="img" aria-label="100 quadros, cada um com 1% do giro; ${nOn} acesos com a skin de maior giro de cada fatia">${dir}</div><p class="wf-p">Cada quadro: 1% do dinheiro (US$ ${B.n0(C.total / 100 / 1000)} mil). O último reúne ${B.n0(F[99][0])} itens.</p></div></div>`;
    function funil() {
      const sv = $('#conc-funil'), r = sv.getBoundingClientRect(), a = fig.querySelector('.wf i.on').getBoundingClientRect(), on = fig.querySelectorAll('.wf-d i.on'), b0 = on[0].getBoundingClientRect(), b1 = on[on.length - 1].getBoundingClientRect(), grd = fig.querySelector('.wf-d').getBoundingClientRect();
      const W = r.width, H = r.height; sv.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const vert = window.innerWidth <= 760;
      let d;
      if (vert) { const x0 = a.left - r.left, x1 = a.right - r.left; d = `M${x0} 0 C${x0} ${H * 0.55} 0 ${H * 0.45} 0 ${H} H${W} C${W} ${H * 0.45} ${x1} ${H * 0.55} ${x1} 0Z`; }
      else { const y0 = a.top - r.top, y1 = a.bottom - r.top, t = b0.top - r.top, b = b1.bottom - r.top, xa = a.right - r.left + 3, xb = grd.left - r.left - 3; d = `M${xa} ${y0} C${W * 0.5} ${y0} ${W * 0.5} ${t} ${xb} ${t} V${b} C${W * 0.5} ${b} ${W * 0.5} ${y1} ${xa} ${y1}Z`; }
      sv.innerHTML = `<defs><linearGradient id="gf" x1="0" y1="0" x2="${vert ? 0 : 1}" y2="${vert ? 1 : 0}"><stop offset="0" stop-color="${B.TXT}" stop-opacity=".5"/><stop offset="1" stop-color="${B.TXT}" stop-opacity=".1"/></linearGradient></defs><path d="${d}" fill="url(#gf)"/>`;
    }
    B.aoRedimensionar(fig, () => requestAnimationFrame(funil));
  })();
})();
