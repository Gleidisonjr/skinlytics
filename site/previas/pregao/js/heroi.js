/* 01 Índice: linha log com névoa de bootstrap, trilho de eventos e inspetor (estudo de evento) */
(function () {
  const D = window.D, B = window.B, $ = B.$;
  const plot = $('#h-plot'), svg = $('#h-svg'), cv = $('#h-nevoa'), rot = $('#h-rot'), trilho = $('#h-trilho'), dica = $('#h-dica'), insp = $('#h-insp'), cab = plot.querySelector('.h-cab');
  const SER = [['Mil-Spec Grade', 'Nível Militar'], ['Restricted', 'Restrito'], ['Classified', 'Secreto'], ['Covert', 'Oculto']];
  const T = D.indice.Todas, M0 = T[0][0], M1 = T[T.length - 1][0];
  const CURTO = ['Liquidação de verão', 'Liquidação de verão', 'Shattered Web', 'Broken Fang', 'Riptide', 'Anúncio do CS2', 'Liquidação de verão', 'Lançamento do CS2', 'Arsenal', 'Ocultas viram faca'];
  const EV = D.eventos.map((e, i) => ({ ...e, i, m: B.mesDe(e.dia), curto: CURTO[i] }));
  let sel = EV.length - 1, G = null;

  const interp = (arr, m) => {            // valor do índice no mês fracionário m
    const k = Math.max(0, Math.min(arr.length - 2, Math.floor(m - arr[0][0])));
    const a = arr[k], b = arr[k + 1], t = Math.max(0, Math.min(1, m - a[0]));
    return a[1] + (b[1] - a[1]) * t;
  };

  function desenha() {
    const W = plot.clientWidth, H = plot.clientHeight, mob = W < 700, emp = W < 1000;
    const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margem')) || 16;
    const padPx = Math.max(16, Math.min(40, window.innerWidth * 0.026));
    const L = mob ? 16 : padPx, R = mob ? 92 : 150;
    const x0 = L, x1 = W - R;
    const x = B.lin(M0, M1, x0, x1);
    const eixoH = 24, volH = mob ? 44 : 58;
    // trilho de eventos: empacota rótulos em linhas
    const linhaH = mob ? 32 : 25;
    const larg = e => mob ? 30 : 30 + 6.4 * (e.curto.length + B.pct(e.semana, 0).length + 1);
    const ocup = []; let nl = 0;
    EV.forEach(e => {
      const w = larg(e), px = x(e.m); e.dir = !mob && px + w > x1 + R - 8;
      if (mob) { const gap = (W - 32 - 10 * 30) / 9; e.r = 0; e.px = px; e.a = 16 + e.i * (30 + gap); e.w = 30; nl = 1; return; }
      const a = e.dir ? px - w : px, b = a + w;
      let r = 0; while (ocup.some(o => o.r === r && a < o.b + 6 && b > o.a - 6)) r++;
      ocup.push({ r, a, b }); e.r = r; e.px = px; e.a = a; e.w = w; nl = Math.max(nl, r + 1);
    });
    const trilhoH = nl * linhaH + 8;
    const yVol1 = H - eixoH, yVol0 = yVol1 - volH, yTr0 = yVol0 - trilhoH - 6;
    const cb = cab.getBoundingClientRect(), pb = plot.getBoundingClientRect();
    const cabBase = cb.bottom - pb.top, cabDir = cb.right - pb.left;
    let yTop = emp ? cabBase + 16 : 26; const yBot = yTr0 - 10;
    // topo do domínio: as linhas não podem entrar no bloco do título
    let dT = 400;
    if (!emp) {
      const mLim = x.inv(cabDir + 24); let mx = 0;
      T.forEach(l => { if (l[0] <= mLim) mx = Math.max(mx, l[3]); });
      SER.forEach(s => D.indice[s[0]].forEach(l => { if (l[0] <= mLim) mx = Math.max(mx, l[1]); }));
      for (; dT < 1200; dT += 10) { if (yTop + Math.log(dT / mx) / Math.log(dT / 62) * (yBot - yTop) >= cabBase + 18) break; }
    }
    const y = B.log(62, dT, yBot, yTop);
    G = { W, H, x, y, x0, x1, yTop, yBot, yVol0, yVol1, mob };

    // ---- névoa (canvas)
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.lineWidth = 1; c.strokeStyle = 'rgba(236,232,223,0.05)'; c.lineJoin = 'round';
    D.nevoa.forEach(p => { c.beginPath(); p.forEach((v, k) => { const px = x(M0 + k), py = y(Math.max(62, v)); k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); });

    // ---- svg
    const s = [];
    s.push(`<defs><filter id="brilho" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
      <linearGradient id="gvol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.TXT2}" stop-opacity=".75"/><stop offset="1" stop-color="${B.TXT2}" stop-opacity=".3"/></linearGradient></defs>`);
    // grade horizontal
    (emp ? [100, 200, 300] : [100, 200]).forEach(v => {
      const py = y(v);
      const dentro = !emp && py < cabBase + 12, xa = dentro ? cabDir + 20 : x0;
      s.push(`<line x1="${xa}" x2="${x1}" y1="${py}" y2="${py}" stroke="${v === 100 ? B.FIO2 : B.FIO}" ${v === 100 ? 'stroke-dasharray="2 4"' : ''}/>`);
      if (v === 100) s.push(`<text x="${x1 + 13}" y="${py + 4}">${mob ? '100' : '100 = fev/2015'}</text>`);
      else if (v === 200) s.push(`<text x="${x0}" y="${py - 6}">200 · o dobro</text>`);
      else s.push(`<text x="${emp ? x0 : Math.max(cabDir + 56, x((2021 - 2013) * 12 - 7 + 8)) + 96}" y="${py - 6}">300 · o triplo</text>`);
    });
    // anos
    for (let a = 2015; a <= 2026; a++) {
      const m = (a - 2013) * 12 - 7; if (m < M0) { if (!mob) s.push(`<text x="${x0}" y="${H - 7}">2015</text>`); continue; }
      const px = x(m);
      s.push(`<line x1="${px}" x2="${px}" y1="${yVol1}" y2="${yVol1 + 5}" stroke="${B.FIO2}"/>`);
      if (!mob || a % 2 === 0) s.push(`<text x="${px + 4}" y="${H - 7}">${mob ? "'" + String(a).slice(2) : a}</text>`);
    }
    // volume
    const vmax = Math.max(...D.volume.map(v => v[1])), yv = B.lin(0, vmax, yVol1, yVol0 + 12), bw = Math.max(1.5, (x1 - x0) / (M1 - M0) - 1.5);
    D.volume.forEach(v => { if (v[0] < M0 || v[0] > M1) return; s.push(`<rect x="${(x(v[0]) - bw / 2).toFixed(1)}" y="${yv(v[1]).toFixed(1)}" width="${bw.toFixed(1)}" height="${(yVol1 - yv(v[1])).toFixed(1)}" fill="url(#gvol)" opacity=".55"/>`); });
    s.push(`<line x1="${x0}" x2="${x1}" y1="${yVol1}" y2="${yVol1}" stroke="${B.FIO2}"/>`);
    const pico = D.volume.reduce((a, b) => (b[1] > a[1] ? b : a));
    s.push(`<text x="${x0}" y="${yVol0 + 10}">${mob ? 'Giro mensal' : 'Giro mensal na Steam, US$ milhões'}</text>`);
    s.push(`<text x="${x(pico[0]) - 6}" y="${yv(pico[1]) + 4}" text-anchor="end" fill="${B.TXT2}">${B.n0(pico[1])} mi em ${B.mes(pico[0])}</text>`);
    // intervalo publicado (tracejado)
    const lo = B.caminho(T.map(l => [x(l[0]), y(l[2])])), hi = B.caminho(T.map(l => [x(l[0]), y(l[3])]));
    s.push(`<path d="${lo}" fill="none" stroke="${B.TXT}" stroke-opacity=".28" stroke-dasharray="1 4"/><path d="${hi}" fill="none" stroke="${B.TXT}" stroke-opacity=".28" stroke-dasharray="1 4"/>`);
    // raridades
    SER.forEach(sr => {
      const a = D.indice[sr[0]];
      s.push(`<path d="${B.caminho(a.map(l => [x(l[0]), y(l[1])]))}" fill="none" stroke="${B.cor(sr[0])}" stroke-width="${mob ? 1.25 : 1.6}" stroke-linejoin="round" opacity=".95"/>`);
      const u = a[a.length - 1]; s.push(`<circle cx="${x(u[0])}" cy="${y(u[1])}" r="3.5" fill="${B.cor(sr[0])}" stroke="#0A0B0E" stroke-width="1.5"/>`);
    });
    // hastes dos eventos
    EV.forEach((e, k) => { e.py = y(interp(T, e.m));
      if (mob) s.push(`<line class="haste" data-i="${e.i}" x1="${e.px}" x2="${e.px}" y1="${e.py}" y2="${yTr0 + 4}" stroke="transparent"/>`);
      else s.push(`<line class="haste" data-i="${e.i}" x1="${e.px}" x2="${e.px}" y1="${e.py}" y2="${yTr0 + e.r * linhaH + 4}" stroke="${B.FIO2}"/>`); });
    // todas
    const dT_ = B.caminho(T.map(l => [x(l[0]), y(l[1])]));
    s.push(`<path d="${dT_}" fill="none" stroke="${B.TXT}" stroke-width="7" filter="url(#brilho)" opacity=".4"/>`);
    s.push(`<path d="${dT_}" fill="none" stroke="#0A0B0E" stroke-width="${mob ? 5 : 6}" stroke-linejoin="round"/>`);
    s.push(`<path d="${dT_}" fill="none" stroke="${B.TXT}" stroke-width="${mob ? 2.4 : 2.9}" stroke-linejoin="round" stroke-linecap="round"/>`);
    const uT = T[T.length - 1];
    s.push(`<circle cx="${x(uT[0])}" cy="${y(uT[1])}" r="5" fill="${B.TXT}" stroke="#0A0B0E" stroke-width="2"/>`);
    EV.forEach(e => s.push(`<circle class="marca-ev" data-i="${e.i}" cx="${e.px}" cy="${e.py}" r="5" fill="#0A0B0E" stroke="${B.TXT}" stroke-width="1.75"/>`));
    // cursor
    s.push(`<g id="h-cur" visibility="hidden"><line y1="${yTop}" y2="${yVol1}" stroke="${B.ALTA}" stroke-opacity=".8"/><circle r="4.5" fill="${B.ALTA}" stroke="#0A0B0E" stroke-width="1.5"/></g>`);
    s.push(`<rect id="h-alvo" x="${x0}" y="${yTop}" width="${x1 - x0}" height="${yBot - yTop}" fill="transparent"/><rect id="h-alvo2" x="${x0}" y="${yVol0}" width="${x1 - x0}" height="${volH}" fill="transparent"/>`);
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s.join('');

    // ---- rótulos de ponta (HTML), sem sobreposição
    const pts = SER.map(sr => { const a = D.indice[sr[0]], u = a[a.length - 1]; return { g: sr[0], nome: sr[1], v: u[1], py: y(u[1]) }; });
    pts.push({ g: null, nome: mob ? 'Todas' : 'Todas as skins', v: uT[1], py: y(uT[1]) });
    pts.sort((a, b) => a.py - b.py);
    const alt = p => (p.g ? (mob ? 28 : 32) : (mob ? 36 : 44));
    for (let k = 1; k < pts.length; k++) { const min = pts[k - 1].py + (alt(pts[k - 1]) + alt(pts[k])) / 2; if (pts[k].py < min) pts[k].py = min; }
    let h = pts.map(p => `<div class="ponta${p.g ? '' : ' todas'}" style="left:${x1 + 4}px;top:${p.py}px"><b>${p.g ? `<i class="chip-r" style="--r:${B.cor(p.g)}"></i>` : ''}${mob ? p.nome.replace('Nível ', '') : p.nome}</b><span class="num">${B.n0(p.v)}${mob && !p.g ? '' : ` <small>· ${B.vezes(p.v / 100)}</small>`}</span></div>`).join('');
    if (!emp) {
      // anotação: Oculto andou de lado
      const oc = D.indice.Covert, m = (2018 - 2013) * 12 - 7 + 2;
      const ax = x(m), ay = y(interp(oc, m));
      const e5 = EV[4].px, e6 = EV[5].px, nt = y(78) + 6;
      h += `<div class="nota" style="left:${e5 + 8}px;top:${nt}px;width:${e6 - e5 - 14}px"><b>Oculto:</b> dez anos de lado</div>`;
      // névoa
      const mm = (2024 - 2013) * 12 - 7 + 2, nx = x(mm), ny = y(T[mm - M0][3]), n0 = Math.max(cabDir + 56, x((2021 - 2013) * 12 - 7 + 8)), ntp = y(300) - 86;
      h += `<div class="nota" style="left:${n0}px;top:${ntp}px;max-width:190px"><b>A névoa é a incerteza:</b> cada fio é o índice refeito com outro sorteio de skins.</div>`;
      h += `<svg style="position:absolute;left:0;top:0;overflow:visible" width="1" height="1"><path d="M${n0 + 60} ${ntp + 56} Q${n0 + 70} ${ny - 30} ${nx} ${ny - 3}" fill="none" stroke="${B.TXT2}" stroke-width="1"/><circle cx="${nx}" cy="${ny - 3}" r="2" fill="${B.TXT2}"/></svg>`;
    }
    rot.innerHTML = h;

    // ---- trilho de eventos (botões)
    trilho.style.top = yTr0 + 'px'; trilho.style.height = trilhoH + 'px';
    const dicaEv = mob ? '' : `<p class="ev-dica" style="left:${x0}px;top:${(nl - 1) * linhaH + 9}px">↑ escolha um evento para abrir o estudo ${emp ? 'abaixo' : 'ao lado'}</p>`;
    trilho.innerHTML = dicaEv + EV.map(e => `<button type="button" class="ev${e.dir ? ' dir' : ''}" data-i="${e.i}" aria-pressed="${e.i === sel}" aria-label="Evento ${e.i + 1}: ${e.t}, ${B.dia(e.dia)}, semana ${B.pct(e.semana)}" style="left:${e.a}px;top:${e.r * linhaH + 4}px;${mob ? 'width:30px;height:28px;justify-content:center;padding:0;border:1px solid ' + B.FIO2 : ''}"><i>${e.i + 1}</i>${mob ? '' : `<span>${e.curto}</span><span class="num ${B.cls(e.semana)}">${B.pct(e.semana, 0)}</span>`}</button>`).join('');
    marca();
  }

  function marca() {
    svg.querySelectorAll('.marca-ev').forEach(c => { const on = +c.dataset.i === sel; c.setAttribute('stroke', on ? B.ALTA : B.TXT); c.setAttribute('fill', on ? B.ALTA : '#0A0B0E'); c.setAttribute('r', on ? 6 : 4.5); });
    svg.querySelectorAll('.haste').forEach(c => { const on = +c.dataset.i === sel; c.setAttribute('stroke', on ? B.ALTA : B.FIO2); });
    svg.querySelectorAll('.n-ev').forEach((c, k) => c.setAttribute('fill', k === sel ? B.ALTA : B.TXT2));
    trilho.querySelectorAll('.ev').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === sel));
  }

  // ---------- cursor de tempo (preço + giro)
  function cursor(ev) {
    if (!G) return;
    const r = plot.getBoundingClientRect(), px = ev.clientX - r.left;
    const m = Math.round(Math.max(M0, Math.min(M1, G.x.inv(px))));
    const t = T[m - M0], cur = $('#h-cur');
    cur.setAttribute('visibility', 'visible'); cur.querySelector('line').setAttribute('x1', G.x(m)); cur.querySelector('line').setAttribute('x2', G.x(m));
    cur.querySelector('circle').setAttribute('cx', G.x(m)); cur.querySelector('circle').setAttribute('cy', G.y(t[1]));
    const vol = D.volume.find(v => v[0] === m);
    let h = `<h4>${B.mes(m)}</h4><div><span>Todas as skins</span><span>${B.n1(t[1])}</span></div><div><span style="color:${B.MUDO}">intervalo de 95%</span><span style="color:${B.TXT2}">${B.n0(t[2])} a ${B.n0(t[3])}</span></div>`;
    SER.forEach(sr => { const l = D.indice[sr[0]].find(l => l[0] === m); if (l) h += `<div><span><i class="chip-r" style="--r:${B.cor(sr[0])}"></i>${sr[1]}</span><span>${B.n1(l[1])}</span></div>`; });
    if (vol) h += `<div style="border-top:1px solid ${B.FIO2};margin-top:4px;padding-top:3px"><span>Giro do mês</span><span>US$ ${B.n1(vol[1])} mi</span></div><div><span style="color:${B.MUDO}">itens no índice</span><span style="color:${B.TXT2}">${B.n0(t[4])}</span></div>`;
    dica.innerHTML = h; dica.hidden = false;
    const dw = dica.offsetWidth, cx = G.x(m);
    dica.style.left = (cx + 14 + dw > G.W - 8 ? cx - dw - 14 : cx + 14) + 'px';
    dica.style.top = Math.max(G.yTop, Math.min(G.yBot - dica.offsetHeight, ev.clientY - r.top - 40)) + 'px';
  }
  svg.addEventListener('pointermove', e => { if (e.target.id === 'h-alvo' || e.target.id === 'h-alvo2' || e.target.classList.contains('marca-ev')) cursor(e); });
  svg.addEventListener('pointerleave', () => { dica.hidden = true; const c = $('#h-cur'); if (c) c.setAttribute('visibility', 'hidden'); });
  svg.addEventListener('click', e => { const i = e.target.dataset && e.target.dataset.i; if (i != null) escolhe(+i); });
  trilho.addEventListener('click', e => { const b = e.target.closest('.ev'); if (b) escolhe(+b.dataset.i); });

  function escolhe(i) { sel = (i + EV.length) % EV.length; marca(); inspetor(); }

  // ---------- inspetor: estudo de evento
  function inspetor() {
    const e = EV[sel], W = Math.max(280, Math.min(520, (insp.querySelector('.in-b') || insp).clientWidth || 348));
    const pior = e.pct < 0.5, p = pior ? 1 - e.pct : e.pct;
    const frase = e.pct === 0 ? `a <b>pior</b> das ${B.n0(D.janelas)} janelas de 7 dias desde 2015` : `${pior ? 'pior' : 'melhor'} que <b>${B.n0(Math.floor(p * 100))}%</b> das ${B.n0(D.janelas)} janelas de 7 dias desde 2015`;
    // curva
    const Hc = 176, l = 38, r = 112, t = 16, b = 22;
    const xs = B.lin(-14, 42, l, W - r);
    const SR = [['todas', 'Todas', B.TXT, e.nt], ['ocultas', 'Ocultas', B.cor('Covert'), e.no], ['militar', 'Nível Militar', B.cor('Mil-Spec Grade'), e.nm]];
    let lo = 0, hi = 0; SR.forEach(s => e[s[0]].forEach(q => { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); })); e.todas.forEach(q => { lo = Math.min(lo, q[2]); hi = Math.max(hi, q[3]); });
    const fol = (hi - lo) * 0.08; lo -= fol; hi += fol;
    const ys = B.lin(lo, hi, Hc - b, t);
    const passo = (hi - lo) > 0.6 ? 0.25 : (hi - lo) > 0.25 ? 0.1 : 0.05;
    let s = `<svg viewBox="0 0 ${W} ${Hc}" width="${W}" height="${Hc}" role="img" aria-label="Preço mediano de 14 dias antes a 42 dias depois de ${e.t}, em relação à mediana dos 14 dias anteriores">`;
    s += `<rect x="${xs(0)}" y="${t}" width="${xs(7) - xs(0)}" height="${Hc - b - t}" fill="${B.TXT}" opacity=".05"/>`;
    for (let v = Math.ceil(lo / passo) * passo; v <= hi; v += passo) { const z = Math.abs(v) < 1e-9; s += `<line x1="${l}" x2="${W - r}" y1="${ys(v)}" y2="${ys(v)}" stroke="${z ? B.FIO2 : B.FIO}"/><text x="${l - 5}" y="${ys(v) + 4}" text-anchor="end">${z ? '0' : B.pct(v, 0)}</text>`; }
    s += `<line x1="${xs(0)}" x2="${xs(0)}" y1="${t}" y2="${Hc - b}" stroke="${B.TXT2}" stroke-dasharray="2 3"/>`;
    [[-14, '−14 d'], [14, '+14'], [28, '+28'], [42, '+42 d']].forEach(a => s += `<text x="${xs(a[0])}" y="${Hc - 6}" text-anchor="${a[0] < 0 ? 'start' : a[0] === 42 ? 'end' : 'middle'}">${a[1]}</text>`);
    s += `<text x="${xs(0)}" y="${t - 5}" text-anchor="middle" fill="${B.TXT2}">dia do evento</text>`;
    const band = e.todas.map(q => [xs(q[0]), ys(q[3])]).concat(e.todas.slice().reverse().map(q => [xs(q[0]), ys(q[2])]));
    s += `<path d="${B.caminho(band)}Z" fill="${B.TXT}" opacity=".16"/>`;
    const fins = [];
    SR.slice().reverse().forEach(sr => {
      const a = e[sr[0]], u = a[a.length - 1];
      s += `<path d="${B.caminho(a.map(q => [xs(q[0]), Math.max(t - 4, ys(q[1]))]))}" fill="none" stroke="${sr[2]}" stroke-width="${sr[0] === 'todas' ? 2.4 : 1.6}" stroke-linejoin="round"/>`;
      fins.push({ y: ys(u[1]), n: sr[1], v: u[1], c: sr[2] });
    });
    fins.sort((a, b) => a.y - b.y); for (let k = 1; k < fins.length; k++) if (fins[k].y < fins[k - 1].y + 14) fins[k].y = fins[k - 1].y + 14;
    const exc = fins[fins.length - 1].y - (Hc - b); if (exc > 0) fins.forEach(f => f.y -= exc);
    fins.forEach(f => s += `<circle cx="${W - r + 5}" cy="${f.y}" r="3" fill="${f.c}"/><text x="${W - r + 12}" y="${f.y + 4}" fill="${B.TXT2}" style="font-family:var(--sans);font-stretch:88%">${f.n} <tspan fill="${B.TXT}" style="font-family:var(--mono)">${B.pct(f.v, 0)}</tspan></text>`);
    s += `</svg>`;
    // régua das semanas: um risco por percentil
    const Q = D.semanas, Hr = 46, xr = B.lin(Q[0], Q[100], 8, W - 8);
    let g = `<svg viewBox="0 0 ${W} ${Hr}" width="${W}" height="${Hr}" role="img" aria-label="Posição da semana do evento entre todas as semanas">`;
    Q.forEach(v => g += `<line x1="${xr(v).toFixed(1)}" x2="${xr(v).toFixed(1)}" y1="14" y2="26" stroke="${B.TXT2}" stroke-opacity=".5"/>`);
    EV.forEach(o => { if (o.i !== sel) g += `<line x1="${xr(o.semana)}" x2="${xr(o.semana)}" y1="10" y2="30" stroke="${B.TXT}" stroke-width="1.5"/>`; });
    const sx = xr(e.semana);
    g += `<line x1="${sx}" x2="${sx}" y1="4" y2="32" stroke="${B.ALTA}" stroke-width="3"/>`;
    g += `<text x="8" y="43">${B.pct(Q[0], 0)}</text><text x="${xr(0)}" y="43" text-anchor="middle">0</text><text x="${W - 8}" y="43" text-anchor="end">${B.pct(Q[100], 0)}</text></svg>`;
    const mov = m => { const q = B.parte(m[0]); return `<div class="mov">${B.th(m[5], q.arma, null, m[1])}<b title="${B.esc(m[0])}">${B.esc(q.pint || q.arma)}</b><span><span class="num ${B.cls(m[2])}">${B.seta(m[2])} ${B.pct(m[2], 0).replace(/^[+−]/, '')}</span> ${B.esc(q.arma)}${q.des ? ' ' + B.ABR[q.des] : ''}</span></div>`; };
    const linhas = []; for (let k = 0; k < 3; k++) { linhas.push(mov(e.sobe[k])); linhas.push(mov(e.cai[k])); }
    insp.innerHTML = `<div class="in-a">
      <div class="in-topo"><p class="rot">Evento <span class="num">${sel + 1}/${EV.length}</span> · <span class="num">${B.dia(e.dia)}</span></p>
        <div class="in-nav"><button type="button" id="in-ant" aria-label="Evento anterior">‹</button><button type="button" id="in-prox" aria-label="Próximo evento">›</button></div></div>
      <h3>${e.t}</h3>
      <p class="in-txt">${e.txt}</p>
      <div class="in-kpi"><span class="g ${B.cls(e.semana)}">${B.pct(e.semana)}</span><p>na semana, ${frase}. Ocultas <b class="num">${B.pct(e.so, 0)}</b>, Nível Militar <b class="num">${B.pct(e.sm, 0)}</b>.</p></div>
      <div>${g}<p class="in-fig-t" style="margin-top:2px">Cada risco é 1% das semanas; os brancos são os outros nove eventos.</p></div>
    </div><div class="in-b">
      <p class="in-fig-t">Preço mediano contra os 14 dias antes do evento · <span class="num">${B.n0(e.nt)}</span> itens · faixa: IC 95%</p>
      ${s}
      <div class="in-mov"><h4>Quem mais se mexeu <small>em 7 dias, entre ${B.n0(e.nmov)} itens com 300+ vendas</small></h4><div class="mov-g"><p class="mov-t">As 3 maiores variações</p><p class="mov-t">As 3 menores</p>${linhas.join('')}</div></div>
    </div>`;
    $('#in-ant').onclick = () => { escolhe(sel - 1); $('#in-ant').focus(); };
    $('#in-prox').onclick = () => { escolhe(sel + 1); $('#in-prox').focus(); };
  }
  insp.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { escolhe(sel - 1); $('#in-ant').focus(); } else if (e.key === 'ArrowRight') { escolhe(sel + 1); $('#in-prox').focus(); } });

  const tudo = () => { desenha(); inspetor(); };
  B.aoRedimensionar(plot, tudo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tudo);
})();
