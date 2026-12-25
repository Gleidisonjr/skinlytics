/* Skinlytics · Tinta fresca · a cena: gotas em multiplicar, régua de dinheiro, puxar a gota pelo rastro. */
'use strict';
(function () {
  const C = T.cena = { t: 0, tocando: false, pega: null, hover: -1, sel: -1, rastro: -1, versao: 0, sujo: true, trans: null, fps: 0, quadros: 0 };
  const PAPEL = '#FAFAF7', TINTA = '#16181D', SEC = '#3A3F49', EIXO = '#6B7180', CRUZ = '#C9CCD2', ZARCAO = '#FF5A1F';
  let cv, g, W = 0, H = 0, dpr = 1, geo = null, N = 0, M = 0;
  let SX, SY, SR, SA, SO, FX, FY, FR, FA, AT, ordemX;
  const cache = new Map();
  const reduz = () => T.semMovimento;
  const clamp = (x, a, z) => x < a ? a : x > z ? z : x;
  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const fB = (peso, px) => `${peso} ${px}px Bricolage, sans-serif`, fH = (peso, px) => `${peso} ${px}px Hanken, sans-serif`;

  C.inicia = function (canvas) {
    cv = canvas; g = cv.getContext('2d'); N = T.N; M = T.M;
    const f = () => new Float32Array(N);
    SX = f(); SY = f(); SR = f(); SA = f(); SO = new Uint8Array(N); FX = f(); FY = f(); FR = f(); FA = f(); AT = f();
    C.SX = SX; C.SY = SY; C.SR = SR; C.SA = SA;
    C.redimensiona(); liga(); requestAnimationFrame(quadro);
  };

  /* ---------- geometria ---------- */
  C.redimensiona = function () {
    if (!cv) return;
    W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const port = W < 720;
    const cab = document.getElementById('cab').getBoundingClientRect();
    if (port) {
      const base = cab.top; // a folha de baixo
      geo = { port, X0: 46, X1: W - 14, Y1: 116, Y0: base - 96, k: 0.62, rmin: 1.7,
        TX0: 168, TX1: W - 18, TY: base - 24, th: 28, anoPx: 34, anoX: 62 };
    } else {
      const s = clamp(Math.min(W / 1440, H / 900), 0.8, 1.45);
      const Y1 = Math.max(Math.round(234 * Math.max(1, s * 0.94)), cab.bottom + 40);
      geo = { port, X0: 100, X1: W - 60, Y1, Y0: H - 168, k: s, rmin: 2.3,
        TX0: 56 + 248 * s + 64, TX1: W - 60, TY: H - 40, th: 46 * s, anoPx: Math.round(84 * s), anoX: 52 };
    }
    geo.pw = geo.X1 - geo.X0; geo.ph = geo.Y0 - geo.Y1;
    C.geo = geo; C.versao++; cache.clear(); C.sujo = true;
    const lg = document.getElementById('legenda'); lg.style.top = port ? '' : (geo.Y1 - 58) + 'px';
    const pl = document.getElementById('play');
    if (port) { pl.style.left = '10px'; pl.style.top = (geo.TY - 36) + 'px'; }
    else { pl.style.left = (geo.TX0 - 56) + 'px'; pl.style.top = (geo.TY - 40) + 'px'; }
  };
  const tx = m => geo.TX0 + m / (M - 1) * (geo.TX1 - geo.TX0);
  const X = nx => geo.X0 + nx * geo.pw, Y = ny => geo.Y0 - ny * geo.ph;
  /* (u, v) da vista → (nx, ny) da tela, conforme a orientação */
  function orienta(v, u, w) { if (!geo.port || v.tipo === 'par') return [u, w]; return v.tipo === 'nuvem' ? [w, u] : [w, 1 - u]; }
  function pxU(v) { return (!geo.port || v.tipo === 'par') ? geo.pw : geo.ph; }
  function filaK() { return 8; }
  /* palco das fotos da fila: cada um dos primeiros lugares tem um lugar fixo, em duas alturas para não colidir */
  function filaSlot(k) {
    if (geo.port) { const y = Y(1 - filaU(k + 1)), h = geo.ph * 0.76 / filaK(); return { x: geo.X0 + 2, y: y - h / 2 + 2, w: geo.pw * 0.5, h: h - 4, fh: h - 6, cx: geo.X0 + geo.pw * 0.5, cy: y }; }
    const passo = geo.pw * 0.62 / filaK(), w = Math.min(200, passo * 2 - 14), fh = Math.round(94 * geo.k), h = fh + 40, cx = X(filaU(k + 1));
    return { x: cx - w / 2, y: geo.Y1 - 18 + (k % 2) * (h + 4), w, h, fh, cx, cy: geo.Y1 - 18 + (k % 2) * (h + 4) + h };
  }
  C.filaLay = function () { if (!geo) return { K: 10, base: 0, vmax: 0.5 }; if (geo.port) return { K: 8, base: 0.56, vmax: 0.94 }; const s = filaSlot(1); return { K: 8, base: 0, vmax: Math.max(0.3, 1 - (s.cy - geo.Y1 + 30) / geo.ph) }; };
  function filaU(rank) {
    const K = filaK(), f = geo.port ? 0.76 : 0.62;
    return rank <= K ? (rank - 0.35) / K * f : f + (1 - f) * 0.985 * Math.log(rank / K) / Math.log(2000 / K);
  }
  C.filaU = filaU;
  function raio(v, r) { return Math.min(Math.max(v.rmin || geo.rmin, r * geo.k * (v.rk || 1)), (v.rmax || 64) * geo.k); }

  /* ---------- posições de um mês inteiro (com cache) ---------- */
  function mesBuf(v, m) {
    const chave = v.id + '|' + m + '|' + T.moeda + '|' + C.versao;
    let o = cache.get(chave); if (o) return o;
    o = { u: new Float32Array(N), v: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), oco: new Uint8Array(N), g: new Int16Array(N) };
    v.calc(m, o);
    let off = null;
    if (v.tipo === 'montes') off = enxame(v, m, o);
    for (let i = 0; i < N; i++) {
      let u = o.u[i]; if (u !== u) continue;
      if (v.tipo === 'fila') u = filaU(u); else if (off) u += off[i];
      const p = orienta(v, u, o.v[i]); o.u[i] = p[0]; o.v[i] = p[1]; o.r[i] = raio(v, o.r[i]);
    }
    if (cache.size > 420) cache.delete(cache.keys().next().value);
    cache.set(chave, o); return o;
  }
  /* enxame determinístico: cada pote empilha as gotas pela altura, sem simulação */
  function enxame(v, m, o) {
    const ref = v.tempo ? T.ULT : m, chave = 'enx|' + v.id + '|' + T.moeda + '|' + C.versao;
    let off = cache.get(chave); if (off) return off;
    off = new Float32Array(N);
    const b = ref === m ? o : (() => { const x = { u: new Float32Array(N), v: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), oco: new Uint8Array(N), g: new Int16Array(N) }; v.calc(ref, x); return x; })();
    const fxs = v.faixas(ref), G = fxs.length, larg = pxU(v), alt = larg === geo.pw ? geo.ph : geo.pw, porG = [];
    for (let i = 0; i < N; i++) {
      if (b.u[i] !== b.u[i]) { const h = Math.sin(i * 12.9898) * 43758.5453; off[i] = ((h - Math.floor(h)) - 0.5) * 0.3 / G; continue; }
      (porG[b.g[i]] = porG[b.g[i]] || []).push(i);
    }
    for (let gi = 0; gi < porG.length; gi++) {
      const lista = porG[gi]; if (!lista) continue; const meia = larg * fxs[gi].w * 0.46;
      lista.sort((x, y) => b.v[x] - b.v[y]);
      const px = [], py = [], pr = [];
      for (const i of lista) {
        const y = b.v[i] * alt, r = raio(v, b.r[i]) + 0.6; let melhor = 0, ok = true;
        const viz = [];
        for (let k = px.length - 1; k >= 0; k--) { if (y - py[k] > r + 26) break; if (Math.abs(y - py[k]) < r + pr[k]) viz.push(k); }
        const livre = x => { for (const k of viz) { const dx = x - px[k], dy = y - py[k], s = r + pr[k]; if (dx * dx + dy * dy < s * s - 0.01) return false; } return true; };
        if (!livre(0)) {
          ok = false; let best = Infinity;
          for (const k of viz) { const dy = y - py[k], s = r + pr[k], d = Math.sqrt(Math.max(0, s * s - dy * dy)) + 0.05;
            for (const c of [px[k] - d, px[k] + d]) if (Math.abs(c) < Math.abs(best) && livre(c)) best = c; }
          if (best < Infinity) { melhor = best; ok = true; }
        }
        if (!ok || Math.abs(melhor) > meia) { const h = Math.sin(i * 78.233) * 43758.5453; melhor = ((h - Math.floor(h)) - 0.5) * 2 * meia; }
        px.push(melhor); py.push(y); pr.push(r); off[i] = melhor / larg;
      }
    }
    cache.set(chave, off); return off;
  }

  /* posição de tela de todas as gotas no tempo fracionário t */
  function alvo(v, t, ox, oy, or, oa, oo) {
    const a = clamp(Math.floor(t), 0, M - 1), bI = Math.min(M - 1, a + 1), f = clamp(t - a, 0, 1);
    const A = mesBuf(v, a), B = f > 0.001 ? mesBuf(v, bI) : A;
    for (let i = 0; i < N; i++) {
      const ea = A.u[i] === A.u[i], eb = B.u[i] === B.u[i];
      if (!ea && !eb) { oa[i] = 0; continue; }
      if (ea && eb) { ox[i] = X(A.u[i] + (B.u[i] - A.u[i]) * f); oy[i] = Y(A.v[i] + (B.v[i] - A.v[i]) * f); or[i] = A.r[i] + (B.r[i] - A.r[i]) * f; oa[i] = A.a[i] + (B.a[i] - A.a[i]) * f; oo[i] = f < 0.5 ? A.oco[i] : B.oco[i]; }
      else if (ea) { ox[i] = X(A.u[i]); oy[i] = Y(A.v[i]); or[i] = A.r[i]; oa[i] = A.a[i] * (1 - f); oo[i] = A.oco[i]; }
      else { const s = f < 0.7 ? f / 0.7 : 1, back = 1 + 1.6 * Math.sin(s * Math.PI) * (1 - s); ox[i] = X(B.u[i]); oy[i] = Y(B.v[i]); or[i] = B.r[i] * s * back; oa[i] = B.a[i] * Math.min(1, f * 2.2); oo[i] = B.oco[i]; }
    }
  }
  /* caminho de vida de uma gota na vista atual (pixels por mês) */
  function caminho(v, i) {
    const p = new Float32Array(M * 3);
    for (let m = 0; m < M; m++) { const b = mesBuf(v, m); if (b.u[i] === b.u[i]) { p[m * 3] = X(b.u[i]); p[m * 3 + 1] = Y(b.v[i]); p[m * 3 + 2] = b.r[i]; } else p[m * 3] = NaN; }
    return p;
  }
  function suave(p) { // média de 5 meses: a pincelada, sem o serrilhado mensal
    const s = new Float32Array(M * 3);
    for (let m = 0; m < M; m++) {
      if (p[m * 3] !== p[m * 3]) { s[m * 3] = NaN; continue; }
      let x = 0, y = 0, r = 0, n = 0;
      for (let k = -2; k <= 2; k++) { const q = m + k; if (q < 0 || q >= M || p[q * 3] !== p[q * 3]) continue; const w = 3 - Math.abs(k); x += p[q * 3] * w; y += p[q * 3 + 1] * w; r += p[q * 3 + 2] * w; n += w; }
      s[m * 3] = x / n; s[m * 3 + 1] = y / n; s[m * 3 + 2] = r / n;
    }
    return s;
  }
  let camCache = { k: '', p: null };
  function caminhoDe(i) { const k = T.est.p + '|' + i + '|' + T.moeda + '|' + C.versao; if (camCache.k !== k) camCache = { k, p: suave(caminho(T.V[T.est.p], i)) }; return camCache.p; }

  /* ---------- troca de vista: a tinta escorre ---------- */
  C.trocaVista = function (anima) {
    cache.forEach((_, k) => { if (k.startsWith('enx|')) cache.delete(k); });
    if (!anima || reduz()) { C.trans = reduz() && anima ? { t0: performance.now(), dur: 260, fade: true } : null; C.sujo = true; return; }
    FX.set(SX); FY.set(SY); FR.set(SR); FA.set(SA);
    for (let i = 0; i < N; i++) AT[i] = FA[i] > 0.01 ? clamp((FX[i] - geo.X0) / geo.pw, 0, 1) * 380 : Math.random() * 380;
    C.trans = { t0: performance.now(), dur: 780, fim: 780 + 380 };
    C.sujo = true;
  };
  C.invalida = function () { cache.clear(); camCache.k = ''; C.sujo = true; };

  /* ---------- tempo ---------- */
  C.setMes = function (m, suave) { T.est.m = clamp(Math.round(m), 0, M - 1); if (!suave) C.t = T.est.m; C.sujo = true; };
  C.play = function (liga) {
    if (liga && !T.V[T.est.p].tempo) return;
    C.tocando = !!liga; C.abertura = null;
    if (liga && C.t >= M - 1.01) C.t = primeiroMes();
    document.getElementById('play').setAttribute('aria-pressed', C.tocando ? 'true' : 'false');
    document.getElementById('play').setAttribute('aria-label', C.tocando ? 'pausar' : 'dar play no tempo');
    C.sujo = true;
  };
  function primeiroMes() { const p = T.est.p; return p === '15' || p === '19' ? T.mesIx['2015-01'] : p === '11' ? 12 : p === '10' || p === '09' ? T.mesIx['2014-12'] : 0; }
  C.abre = function () { // abertura: 13 anos em 4 segundos
    if (reduz()) return; C.abertura = { t0: performance.now(), dur: 4200, de: 0, ate: T.est.m }; C.t = 0;
  };
  C.pulaAbertura = function () { if (C.abertura) { C.abertura = null; C.t = T.est.m; C.sujo = true; } };

  /* a gota é puxada pelo fio: procura, perto de onde o tempo está, o ponto do rastro mais próximo do dedo */
  function puxa(p) {
    const path = p.path, t0 = C.t, x = p.x, y = p.y, a = Math.max(0, Math.floor(t0) - 30), z = Math.min(M - 2, Math.ceil(t0) + 30);
    let bt = t0, bd = Infinity;
    for (let m = a; m <= z; m++) {
      const ax = path[m * 3], ay = path[m * 3 + 1], bx = path[m * 3 + 3], by = path[m * 3 + 4];
      if (ax !== ax && bx !== bx) continue;
      let f = 0, px = ax, py = ay;
      if (ax !== ax) { f = 1; px = bx; py = by; } else if (bx === bx) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; f = l2 > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0; px = ax + dx * f; py = ay + dy * f; }
      const d = Math.hypot(x - px, y - py) + Math.abs(m + f - t0) * 0.12;
      if (d < bd) { bd = d; bt = m + f; }
    }
    p.alvoT = bt;
  }
  let ultimo = 0, mesAnt = -1, contaQ = 0, contaT = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const dt = Math.min(64, agora - (ultimo || agora)); ultimo = agora;
    const v = T.V[T.est.p];
    let mexe = false;
    if (C.abertura) { const a = C.abertura, x = clamp((agora - a.t0) / a.dur, 0, 1); C.t = a.de + (a.ate - a.de) * (1 - Math.pow(1 - x, 2.2)); mexe = true; if (x >= 1) { C.abertura = null; T.on.abriu && T.on.abriu(); } }
    else if (C.pega && C.pega.arrastou && C.pega.path) { puxa(C.pega); const d = C.pega.alvoT - C.t;
      if (Math.abs(d) > 0.003) { const passo = d * (1 - Math.pow(0.7, dt / 16.7)), lim = 1.5 * dt / 16.7; C.t += clamp(passo, -lim, lim); mexe = true; } }
    else if (C.tocando) {
      const vel = v.porAno ? 9 : 6.5; C.t += dt / 1000 * vel; mexe = true;
      if (C.t >= M - 1) { C.t = M - 1; C.play(false); }
    } else { const d = T.est.m - C.t; if (Math.abs(d) > 0.004) { C.t += d * (1 - Math.pow(0.78, dt / 16.7)); mexe = true; } else if (d !== 0) { C.t = T.est.m; mexe = true; } }
    if (mexe && !C.abertura) { const mi = clamp(Math.round(C.t), 0, M - 1); if (C.tocando || (C.pega && C.pega.arrastou)) T.est.m = mi; }
    const mAgora = clamp(Math.round(C.t), 0, M - 1);
    if (mAgora !== mesAnt) { mesAnt = mAgora; T.on.mes && T.on.mes(mAgora); }
    if (C.trans) mexe = true;
    if (mexe || C.sujo) {
      C.sujo = false; const d0 = performance.now(); desenha(agora, v); const dd = performance.now() - d0; C.ms = C.ms ? C.ms * 0.9 + dd * 0.1 : dd; if (dd > (C.msMax || 0)) C.msMax = dd;
      contaQ++; contaT += dt; if (contaT > 500) { C.fps = contaQ / contaT * 1000; contaQ = 0; contaT = 0; }
      C.quadros++;
      T.on.quadro && T.on.quadro();
    }
  }

  /* ---------- desenho ---------- */
  function desenha(agora, v) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = PAPEL; g.fillRect(0, 0, W, H);
    const tr = C.trans; let pt = 1;
    if (tr) { const dtr = agora - tr.t0; if (dtr >= (tr.fim || tr.dur)) C.trans = null; pt = tr.fade ? clamp(dtr / tr.dur, 0, 1) : clamp(dtr / 420, 0, 1); }
    alvo(v, C.t, SX, SY, SR, SA, SO);
    // filtros: raridade da legenda e skin aberta
    const filtro = T.est.f, puxando = C.pega && C.pega.arrastou && C.pega.path, foco = C.sel >= 0 ? C.sel : puxando ? C.pega.i : -1, fraco = C.sel >= 0 ? 0.42 : 0.6;
    if (filtro != null || foco >= 0) for (let i = 0; i < N; i++) {
      if (filtro != null && Math.min(6, T.skins[i].rar === 7 ? 5 : T.skins[i].rar) !== filtro) SA[i] *= 0.1;
      if (foco >= 0 && i !== foco) SA[i] *= fraco;
    }
    // transição: do retrato antigo para o alvo, com atraso pela ordem em x
    let borra = null;
    if (C.trans && !C.trans.fade) {
      const dtr = agora - C.trans.t0, dur = C.trans.dur; borra = [];
      for (let i = 0; i < N; i++) {
        const e0 = clamp((dtr - AT[i]) / dur, 0, 1), ex = ease(e0), ey = ease(Math.pow(e0, 1.35));
        const temA = FA[i] > 0.01, temB = SA[i] > 0.01;
        if (!temA && !temB) continue;
        if (temA && temB) {
          const x = FX[i] + (SX[i] - FX[i]) * ex, y = FY[i] + (SY[i] - FY[i]) * ey;
          if (e0 > 0.02 && e0 < 0.98) { const e1 = clamp((dtr - 55 - AT[i]) / dur, 0, 1), e2 = clamp((dtr - 115 - AT[i]) / dur, 0, 1);
            borra.push(i, FX[i] + (SX[i] - FX[i]) * ease(e1), FY[i] + (SY[i] - FY[i]) * ease(Math.pow(e1, 1.35)), FX[i] + (SX[i] - FX[i]) * ease(e2), FY[i] + (SY[i] - FY[i]) * ease(Math.pow(e2, 1.35))); }
          SX[i] = x; SY[i] = y; SR[i] = FR[i] + (SR[i] - FR[i]) * ex; SA[i] = FA[i] + (SA[i] - FA[i]) * ex;
        } else if (temA) { SX[i] = FX[i]; SY[i] = FY[i] + 26 * ex; SR[i] = FR[i] * (1 - ex); SA[i] = FA[i] * (1 - ex); }
        else { SR[i] *= ex; SA[i] *= ex; }
      }
    }
    eixos(v, pt);
    gotas(v, borra);
    if (v.rastros && !C.trans && !geo.port) rastros(v);
    else if (v.rastros && !C.trans) rastros(v, 14);
    destaques(v, pt);
    regua(v);
  }

  function texto(s, x, y, cor, halo) { if (halo !== false) { g.lineWidth = 4; g.strokeStyle = PAPEL; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = cor || TINTA; g.fillText(s, x, y); }

  function eixos(v, pt) {
    const e = v.eixos ? v.eixos(Math.round(C.t)) : null, port = geo.port, inv = port && v.tipo !== 'par';
    g.globalAlpha = pt; g.lineWidth = 1;
    if (e) {
      const eh = inv ? e.v : e.u, ev = inv ? e.u : e.v, viraV = inv && v.tipo !== 'nuvem';
      const th = eh.ticks, tv = ev.ticks.map(k => ({ p: viraV ? 1 - k.p : k.p, t: k.t, forte: k.forte }));
      // cruzes de registro
      g.strokeStyle = CRUZ; g.beginPath();
      const ch = th.length ? th : [], cvv = tv.length ? tv : [];
      for (const a of ch) for (const b of cvv) { if (port && !(a.forte && b.forte)) continue; const x = X(a.p), y = Y(b.p); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); }
      if (!cvv.length) for (const a of ch) { const x = X(a.p); g.moveTo(x, geo.Y0 + 2); g.lineTo(x, geo.Y0 + 7); }
      if (!ch.length) for (const b of cvv) { const y = Y(b.p); g.moveTo(geo.X0 - 8, y); g.lineTo(geo.X0 - 3, y); g.moveTo(geo.X0, y); g.lineTo(geo.X1, y); }
      g.stroke();
      g.fillStyle = EIXO; g.font = fH(600, port ? 10.5 : 12); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      let ux = -99; for (const a of th) { if (port && !a.forte) continue; const x = X(a.p); if (x - ux < (port ? 44 : 58)) continue; ux = x; g.fillText(a.t, x, geo.Y0 + (port ? 16 : 24)); }
      g.textAlign = 'right'; let uy = 1e9;
      for (const b of tv.slice().sort((p, q) => q.p - p.p)) { if (!b.forte) continue; const y = Y(b.p); if (Math.abs(uy - y) < 15) continue; uy = y; g.fillText(b.t, geo.X0 - (port ? 8 : 26), y + 4); }
      // títulos dos eixos: dizem para que lado cresce
      g.fillStyle = TINTA; g.font = fH(700, port ? 11.5 : 13);
      if (eh.titulo) { g.textAlign = 'right'; g.fillText(eh.titulo, geo.X1, geo.Y0 + (port ? 30 : 44)); }
      if (ev.titulo && (port || v.tipo !== 'montes')) { g.textAlign = 'left'; g.fillText(ev.titulo, port ? 8 : geo.X0 - 62, geo.Y1 - (port ? 14 : 16)); }
      if (!port && (eh.nota || ev.nota)) { g.fillStyle = EIXO; g.font = fH(500, 12); g.textAlign = 'left'; g.fillText(ev.nota || '', geo.X0 - 62 + 82, geo.Y1 - 16); }
      if (!port && e.u.tipo === 'preco' && !C.trans) { g.fillStyle = EIXO; g.font = fH(500, 12); g.textAlign = 'left'; g.fillText('escala logarítmica: cada passo multiplica', geo.X0, geo.Y0 + 44); }
    }
    if (v.igual) { // a linha do empate e, se houver, a resposta desenhada (a típica)
      const yi = Y(v.vIgual());
      g.strokeStyle = TINTA; g.lineWidth = 1.4; g.beginPath(); g.moveTo(geo.X0, yi); g.lineTo(geo.X1, yi); g.stroke();
      g.font = fH(700, port ? 11 : 13); g.textAlign = 'left';
      const ab = typeof v.abaixo === 'function' ? v.abaixo() : v.abaixo;
      if (v.acima) texto(v.acima, geo.X0 + 6, yi - 9, TINTA); if (ab) texto(ab, geo.X0 + 6, yi + 19, v.forte ? TINTA : SEC);
      if (v.fora && v.nFora) { g.font = fH(600, port ? 10.5 : 12); g.textAlign = 'right'; texto(v.nFora + ' skins ficam fora deste quadro', geo.X1 - (v.teto ? 150 : 0), geo.Y0 - 8, EIXO); }
      if (v.taxa) { const yt = Y(v.vDe(1 / 0.85)); g.setLineDash([5, 5]); g.strokeStyle = SEC; g.lineWidth = 1; g.beginPath(); g.moveTo(geo.X0, yt); g.lineTo(geo.X1, yt); g.stroke(); g.setLineDash([]);
        g.font = fH(600, port ? 10.5 : 12); g.textAlign = 'left'; texto(port ? 'tracejado: lucro depois da taxa' : 'acima do tracejado, lucro depois da taxa de 15%', geo.X0 + (port ? 70 : 84), yt - 6, SEC); }
    }
    if (v.sill) { // peitoril: quem vendeu menos de 10
      const a = orienta(v, 0, T.SILL), b = orienta(v, 1, T.SILL);
      g.strokeStyle = CRUZ; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = EIXO; g.font = fH(600, port ? 10.5 : 12);
      if (!port) { g.textAlign = 'left'; g.fillText('menos de 10 vendas no mês: preço pouco firme, gota vazada', geo.X0 + 4, Y(T.SILL) + 15); }
      else { g.save(); g.translate(X(T.SILL) + 12, geo.Y0 - 6); g.rotate(-Math.PI / 2); g.textAlign = 'left'; g.fillText('menos de 10 vendas: gota vazada', 0, 0); g.restore(); }
    }
    if (v.teto) teto(v);
    if (v.tipo === 'montes') potes(v);
    if (v.tipo === 'fila') filaEixo(v);
    g.globalAlpha = 1;
  }

  function teto(v) {
    const m = Math.round(C.t), port = geo.port, pv = T.sPreco(T.tetoEm(v.tempo ? m : T.ULT), v.tempo ? m : T.ULT, v.dominio);
    const noU = v.teto === 'u', a = noU ? orienta(v, pv, 0) : [0, pv], b = noU ? orienta(v, pv, 1) : [1, pv];
    if (v.tipo === 'fila') { // o teto corta o eixo do valor
      const bb = mesBuf(v, m), pf = (bb.base || 0) + (1 - (bb.base || 0)) * T.tetoEm(T.ULT) / (bb.teto || 1); if (pf > 1.02) return;
      const q0 = orienta(v, 0, pf), q1 = orienta(v, 1, pf); a[0] = q0[0]; a[1] = q0[1]; b[0] = q1[0]; b[1] = q1[1];
    }
    const x0 = X(a[0]), y0 = Y(a[1]), x1 = X(b[0]), y1 = Y(b[1]), vert = Math.abs(x1 - x0) < 1;
    g.strokeStyle = TINTA; g.lineWidth = 1.2; g.setLineDash([1, 5]); g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
    // hachura do lado de lá do teto
    g.strokeStyle = CRUZ; g.lineWidth = 1; g.beginPath();
    if (vert) { for (let y = geo.Y1; y < geo.Y0; y += 9) { g.moveTo(x0 + 3, y + 6); g.lineTo(Math.min(geo.X1 + 8, x0 + 13), y); } }
    else { for (let x = geo.X0; x < geo.X1; x += 9) { g.moveTo(x, y0 - 3); g.lineTo(x + 6, y0 - 11); } }
    g.stroke();
    g.font = fH(700, port ? 10.5 : 12.5); g.textBaseline = 'alphabetic';
    const l1 = 'teto da Steam', l2 = 'acima de ' + T.din(T.tetoEm(v.tempo ? m : T.ULT), v.tempo ? m : T.ULT) + ' o preço some';
    if (vert) { g.textAlign = 'right'; const yy = geo.Y1 + (port ? 12 : 16); texto(l1, x0 - 8, yy, TINTA); g.font = fH(500, port ? 10.5 : 12.5); texto(l2, x0 - 8, yy + (port ? 13 : 16), SEC); }
    else { g.textAlign = 'right'; g.font = fH(500, port ? 10.5 : 12.5); texto(l2, geo.X1, y0 - 16, SEC); const w = g.measureText('  ' + l2).width; g.font = fH(700, port ? 10.5 : 12.5); texto(l1, geo.X1 - w, y0 - 16, TINTA); }
  }

  function potes(v) {
    const m = Math.round(C.t), gs = v.grupos(m), fxs = v.faixas(m), G = gs.length, port = geo.port;
    if (!port) { const e = v.eixos(m).v; g.textAlign = 'left'; g.font = fH(700, 13); g.fillStyle = TINTA; g.fillText(e.titulo, geo.X0 - 62, geo.Y1 - 38);
      const sub = gs[0].sub; if (sub) { const w = g.measureText(e.titulo + '   ').width; g.font = fH(600, 12); g.fillStyle = EIXO; g.fillText('em cima de cada pote: ' + sub, geo.X0 - 62 + w, geo.Y1 - 38); } }
    for (let k = 0; k < G; k++) {
      const c = fxs[k].c, gp = gs[k], cor = gp.cor != null ? T.RAR[gp.cor].e : TINTA;
      if (!port) {
        const x = X(c), lw = geo.pw * fxs[k].w;
        g.strokeStyle = CRUZ; g.lineWidth = 1; g.beginPath(); g.moveTo(x - lw * 0.42, geo.Y0 + 6); g.lineTo(x + lw * 0.42, geo.Y0 + 6); g.stroke();
        g.textAlign = 'center'; g.font = fH(700, G > 9 ? 12 : 13.5); g.fillStyle = cor; g.fillText(gp.nome, x, geo.Y0 + 24);
        if (gp.cab) { g.font = fB(800, G > 9 ? 16 : 24); g.fillStyle = TINTA; g.fillText(gp.cab, x, geo.Y1 - 8); }
        if (gp.marca != null) { const y = Y(gp.marca); g.strokeStyle = TINTA; g.lineWidth = 2; g.beginPath(); g.moveTo(x - lw * 0.44, y); g.lineTo(x - lw * 0.44 + 12, y); g.moveTo(x + lw * 0.44 - 12, y); g.lineTo(x + lw * 0.44, y); g.stroke(); }
      } else {
        const y = Y(1 - c), lh = geo.ph * fxs[k].w;
        g.strokeStyle = CRUZ; g.lineWidth = 1; g.beginPath(); g.moveTo(geo.X0 - 30, y + lh / 2); g.lineTo(geo.X1, y + lh / 2); g.stroke();
        g.textAlign = 'left'; g.font = fH(700, 10.5); g.fillStyle = cor; g.fillText(gp.nome, 6, y - Math.min(lh / 2, 22) + 12, 76);
        if (gp.cab) { g.font = fB(800, 13); g.fillStyle = TINTA; g.fillText(gp.cab, 6, y - Math.min(lh / 2, 22) + 26, 60); }
        if (gp.marca != null) { const x = X(gp.marca); g.strokeStyle = TINTA; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - lh * 0.42); g.lineTo(x, y - lh * 0.42 + 7); g.moveTo(x, y + lh * 0.42 - 7); g.lineTo(x, y + lh * 0.42); g.stroke(); }
      }
    }
  }

  function filaEixo(v) {
    const m = Math.round(C.t), port = geo.port;
    const marcas = [1, 4, 8, 100, 1000];
    g.fillStyle = EIXO; g.font = fH(600, port ? 10.5 : 12); g.strokeStyle = CRUZ; g.lineWidth = 1;
    for (const r of marcas) {
      const u = filaU(r), p = orienta(v, u, 0), s = r === 1000 ? '1.000º' : r + 'º';
      if (!port) { g.textAlign = 'center'; g.fillText(s, X(p[0]), geo.Y0 + 24); g.beginPath(); g.moveTo(X(p[0]), geo.Y0 + 4); g.lineTo(X(p[0]), geo.Y0 + 10); g.stroke(); }
      else { g.textAlign = 'right'; g.fillText(s, geo.X0 - 8, Y(p[1]) + 4); }
    }
    // marca de quebra: depois do 20º a fila aperta
    const K = filaK(), q = orienta(v, filaU(K + 0.5), 0);
    g.strokeStyle = EIXO; g.beginPath();
    if (!port) { const x = X(q[0]) + 6; g.moveTo(x - 4, geo.Y0 + 12); g.lineTo(x, geo.Y0 + 2); g.moveTo(x + 2, geo.Y0 + 12); g.lineTo(x + 6, geo.Y0 + 2); }
    else { const y = Y(q[1]) + 4; g.moveTo(geo.X0 - 14, y + 3); g.lineTo(geo.X0 - 4, y - 1); g.moveTo(geo.X0 - 14, y + 7); g.lineTo(geo.X0 - 4, y + 3); }
    g.stroke();
    g.fillStyle = TINTA; g.font = fH(700, port ? 11.5 : 13);
    if (!port) { g.textAlign = 'left'; g.fillText(v.eixo, geo.X0 - 62, geo.Y1 - 16); g.textAlign = 'right'; g.fillText('fim da fila', geo.X1, geo.Y0 + 46); g.fillStyle = EIXO; g.font = fH(500, 12); g.textAlign = 'left'; g.fillText('depois do ' + K + 'º a fila aperta', X(orienta(v, filaU(K + 0.5), 0)[0]) + 18, geo.Y0 + 46); }
    else { g.textAlign = 'right'; g.fillText(v.eixo, geo.X1, geo.Y0 + 30); }
    // escala do valor (linear, do zero)
    const bb = mesBuf(v, m), teto = bb.teto || 1, base = bb.base || 0, bruto = teto / (port ? 2.2 : 5), pot = Math.pow(10, Math.floor(Math.log10(bruto))), passo = [1, 2, 5, 10].map(k => k * pot).find(k => k >= bruto);
    g.fillStyle = EIXO; g.font = fH(600, port ? 10.5 : 12); g.strokeStyle = CRUZ;
    for (let val = 0; val <= teto * 0.999; val += passo) {
      const pv = base + (1 - base) * val / teto, p0 = orienta(v, 0, pv), p1 = orienta(v, 1, pv);
      g.beginPath(); g.setLineDash([1, 6]); g.moveTo(X(p0[0]), Y(p0[1])); g.lineTo(X(p1[0]), Y(p1[1])); g.stroke(); g.setLineDash([]);
      const rot = val === 0 ? '0' : (v.rotEixo ? v.rotEixo(val, m) : v.rot(val, m));
      if (!port) { g.textAlign = 'right'; g.fillText(rot, geo.X0 - 26, Y(p0[1]) + 4); } else { g.textAlign = 'center'; g.fillText(rot, X(p0[0]), geo.Y0 + 16); }
    }
  }

  /* gotas: chapadas, em multiplicar; pequenas em lote por raridade, grandes uma a uma para a tinta acumular */
  function gotas(v, borra) {
    g.globalCompositeOperation = 'multiply';
    const R = T.RAR, NIV = [1, 0.5, 0.16], mi = clamp(Math.round(C.t), 0, M - 1);
    const TINTA_A = v.tinta ? v.tinta : v.tempo && v.tipo !== 'fila' ? 0.8 * clamp(Math.pow(4.5e7 / Math.max(1, T.tot[mi]), 0.45), 0.42, 1) : 0.8;
    const lotes = []; for (let k = 0; k < 8; k++) lotes.push([[], [], [], []]); // 3 níveis de tinta + vazadas
    const grandes = [];
    for (let i = 0; i < N; i++) {
      const a = SA[i]; if (a < 0.03 || SR[i] < 0.3) continue;
      const k = T.skins[i].rar;
      if (SO[i]) { lotes[k][3].push(i); continue; }
      if (SR[i] < 3.3) lotes[k][a > 0.75 ? 0 : a > 0.3 ? 1 : 2].push(i); else grandes.push(i);
    }
    for (let k = 0; k < 8; k++) {
      g.fillStyle = R[k].c;
      for (let n = 0; n < 3; n++) { const l = lotes[k][n]; if (!l.length) continue; g.globalAlpha = TINTA_A * NIV[n]; g.beginPath();
        for (const i of l) { const r = SR[i]; g.moveTo(SX[i] + r, SY[i]); g.arc(SX[i], SY[i], r, 0, 6.2832); } g.fill(); }
      const l = lotes[k][3]; if (l.length) { g.strokeStyle = R[k].e; g.lineWidth = 1.3;
        for (const nivel of [1, 0]) { g.globalAlpha = nivel ? 0.85 : 0.2; g.beginPath(); let n = 0;
          for (const i of l) { if ((SA[i] > 0.5) !== !!nivel) continue; const r = Math.max(2.4, SR[i] - 0.6); g.moveTo(SX[i] + r, SY[i]); g.arc(SX[i], SY[i], r, 0, 6.2832); n++; } if (n) g.stroke(); } }
    }
    let corAnt = -1;
    for (const i of grandes) { const k = T.skins[i].rar; if (k !== corAnt) { g.fillStyle = R[k].c; corAnt = k; } g.globalAlpha = TINTA_A * Math.min(1, SA[i]); g.beginPath(); g.arc(SX[i], SY[i], SR[i], 0, 6.2832); g.fill(); }
    if (borra) { // a tinta escorre: cauda atrás de cada gota em movimento (em lotes por raridade e espessura)
      g.lineCap = 'round'; const lt = []; for (let k = 0; k < 8; k++) lt.push([[], [], []]);
      for (let n = 0; n < borra.length; n += 5) { const i = borra[n], r = SR[i]; if (r < 1 || SA[i] < 0.3) continue; lt[T.skins[i].rar][r < 3.3 ? 0 : r < 9 ? 1 : 2].push(n); }
      for (let k = 0; k < 8; k++) { g.strokeStyle = R[k].c;
        const l = lt[k][0]; if (l.length) { g.globalAlpha = 0.34; g.lineWidth = 2.2; g.beginPath(); for (const n of l) { const i = borra[n]; g.moveTo(SX[i], SY[i]); g.lineTo(borra[n + 3], borra[n + 4]); } g.stroke(); }
        for (const n of lt[k][1].concat(lt[k][2])) { const i = borra[n], r = SR[i]; g.globalAlpha = 0.3 * Math.min(1, SA[i]); g.lineWidth = r * 1.5; g.beginPath(); g.moveTo(SX[i], SY[i]); g.lineTo(borra[n + 1], borra[n + 2]); g.stroke();
          g.globalAlpha = 0.15; g.lineWidth = r * 0.8; g.beginPath(); g.moveTo(borra[n + 1], borra[n + 2]); g.lineTo(borra[n + 3], borra[n + 4]); g.stroke(); } }
      g.lineCap = 'butt';
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* rastro dos últimos 12 meses das que mais giram: a pincelada que afina */
  let topo = { k: '', l: [] };
  function maiores(v, m, n) {
    const k = v.id + m + n; if (topo.k === k) return topo.l;
    const l = []; for (let i = 0; i < N; i++) if (T.P[i * M + m] > 0 && T.nas[i] <= m - 14) l.push(i);
    l.sort((a, b) => T.D[b * M + m] - T.D[a * M + m]); topo = { k, l: l.slice(0, n) }; return topo.l;
  }
  function rastros(v, quantos) {
    const m = clamp(Math.round(C.t), 0, M - 1); if (m < 3) return;
    g.globalCompositeOperation = 'multiply'; g.lineCap = 'round';
    for (const i of maiores(v, m, quantos || 45)) {
      if (SA[i] < 0.5) continue; const cor = T.RAR[T.skins[i].rar].c, pts = [];
      for (let k = 12; k >= 1; k--) { const mm = m - k; if (mm < 0) continue; const b = mesBuf(v, mm); if (b.u[i] === b.u[i]) pts.push(X(b.u[i]), Y(b.v[i])); }
      pts.push(SX[i], SY[i]); const n = pts.length / 2; if (n < 3) continue;
      g.strokeStyle = cor;
      for (let k = 1; k < n - 1; k++) {
        const ax = (pts[k * 2 - 2] + pts[k * 2]) / 2, ay = (pts[k * 2 - 1] + pts[k * 2 + 1]) / 2, bx = (pts[k * 2] + pts[k * 2 + 2]) / 2, by = (pts[k * 2 + 1] + pts[k * 2 + 3]) / 2, f = k / n;
        g.globalAlpha = 0.07 + 0.4 * f; g.lineWidth = 1 + Math.min(13, SR[i] * 0.9) * f; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(pts[k * 2], pts[k * 2 + 1], bx, by); g.stroke();
      }
      g.globalAlpha = 0.48; g.lineWidth = 1 + Math.min(13, SR[i] * 0.9); g.beginPath(); g.moveTo((pts[n * 2 - 4] + pts[n * 2 - 2]) / 2, (pts[n * 2 - 3] + pts[n * 2 - 1]) / 2); g.lineTo(SX[i], SY[i]); g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.lineCap = 'butt';
  }

  /* vida inteira de uma gota: a pincelada que fica */
  function vida(i, forte) {
    const p = caminhoDe(i), cor = T.RAR[T.skins[i].rar], mAt = C.t;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const passe of [0, 1]) { // 0: respiro de papel por baixo; 1: a tinta
      let m = 0;
      while (m < M - 1) {
        if (p[m * 3] !== p[m * 3]) { m++; continue; }
        let fim = m; while (fim + 1 < M && p[(fim + 1) * 3] === p[(fim + 1) * 3] && fim - m < 5) fim++;
        if (fim === m) { m++; continue; }
        const passado = (m + fim) / 2 <= mAt; let r = 0; for (let k = m; k <= fim; k++) r += p[k * 3 + 2]; r /= (fim - m + 1);
        const lw = Math.max(2.4, Math.min(r * 1.1, 14) * (passado ? 1 : 0.5));
        if (passe === 0) { g.strokeStyle = PAPEL; g.globalAlpha = 0.75; g.lineWidth = lw + 4; }
        else { g.strokeStyle = cor.c; g.globalAlpha = passado ? (forte ? 0.92 : 0.8) : 0.38; g.lineWidth = lw; }
        g.beginPath(); g.moveTo(p[m * 3], p[m * 3 + 1]); for (let k = m + 1; k <= fim; k++) g.lineTo(p[k * 3], p[k * 3 + 1]); g.stroke();
        m = fim;
      }
    }
    g.globalAlpha = 1; g.lineCap = 'butt';
    // os anos escritos ao longo do rastro
    g.font = fH(800, geo.port ? 10.5 : 12); g.textAlign = 'center'; const postos = [];
    for (let m = 0; m < M; m++) {
      if (T.meses[m].slice(5) !== '01') continue; const x = p[m * 3], y = p[m * 3 + 1]; if (x !== x) continue;
      if (postos.some(q => Math.abs(q[0] - x) < 36 && Math.abs(q[1] - y) < 17)) continue; if (Math.hypot(x - SX[i], y - SY[i]) < SR[i] + 16) continue;
      postos.push([x, y]); g.fillStyle = PAPEL; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.fillStyle = TINTA; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); texto(T.meses[m].slice(0, 4), x, y - 8, TINTA);
    }
  }

  function anel(i, cor, larg) { g.strokeStyle = cor; g.lineWidth = larg; g.beginPath(); g.arc(SX[i], SY[i], Math.max(4, SR[i]) + larg / 2 + 1, 0, 7); g.stroke(); }
  function rotulo(i, extra, ocup, forca) {
    const s = T.skins[i].rot, x = SX[i] + Math.max(4, SR[i]) + 7, y = SY[i] + 4;
    g.font = fH(700, geo.port ? 11.5 : 13); g.textAlign = 'left';
    let w = g.measureText(s).width + (extra ? g.measureText('  ' + extra).width : 0), bx = x, al = 'left';
    if (bx + w > geo.X1 + 40) { bx = SX[i] - Math.max(4, SR[i]) - 7 - w; al = 'right'; }
    const cx = [bx, y - 12, w, 17];
    if (!forca && ocup.some(o => cx[0] < o[0] + o[2] + 6 && cx[0] + cx[2] + 6 > o[0] && cx[1] < o[1] + o[3] + 3 && cx[1] + cx[3] + 3 > o[1])) return false;
    ocup.push(cx); if (forca) { g.fillStyle = PAPEL; g.globalAlpha = 0.82; g.fillRect(bx - 4, y - 13, w + 8, 19); g.globalAlpha = 1; }
    texto(s, bx, y, TINTA);
    if (extra) { const w0 = g.measureText(s + '  ').width; g.font = fH(600, geo.port ? 11.5 : 13); texto(extra, bx + w0, y, SEC); }
    return true;
  }

  function destaques(v, pt) {
    const m = clamp(Math.round(C.t), 0, M - 1), ocup = [], parado = !C.tocando && !C.trans && !C.abertura;
    const viva = C.pega && C.pega.arrastou ? C.pega.i : C.sel >= 0 ? C.sel : C.rastro;
    if ((v.tipo !== 'fila' || C.trans) && C.filaChave) { C.filaChave = ''; T.on.fila && T.on.fila(null); }
    if (v.linhas && !C.trans) { // a resposta desenhada: onde fica a típica
      const port = geo.port;
      for (const l of v.linhas(m)) { const yl = Y(Math.max(0, Math.min(1, v.vDe(l.r))));
        g.strokeStyle = ZARCAO; g.lineWidth = 2.5; g.beginPath(); g.moveTo(geo.X1 - (port ? 22 : 40), yl); g.lineTo(geo.X1 + (port ? 10 : 30), yl); g.stroke();
        g.font = fH(800, port ? 11 : 13); g.textAlign = 'right'; const w = g.measureText(l.t).width; g.fillStyle = PAPEL; g.globalAlpha = 0.86; g.fillRect(geo.X1 - (port ? 26 : 46) - w - 5, yl - 10, w + 9, 19); g.globalAlpha = 1;
        texto(l.t, geo.X1 - (port ? 26 : 46), yl + 4, TINTA); ocup.push([geo.X1 - 60 - w, yl - 12, w + 90, 22]); }
    }
    if (viva >= 0 && v.tempo && !C.trans) vida(viva, true);
    // quem a frase cita
    const cita = v.cita ? v.cita(m) : null;
    if (v.tipo === 'fila' && !C.trans) { // os primeiros lugares ganham foto no palco; aqui só o fio que liga gota e foto
      const b = mesBuf(v, m), K = Math.min(filaK(), b.ordem.length), port = geo.port, lista = [];
      g.strokeStyle = TINTA; g.lineWidth = 1;
      for (let k = 0; k < K; k++) {
        const i = b.ordem[k], s = filaSlot(k); lista.push({ i, k, val: v.rot(b.vals[i], m), ver: v.versao ? v.versao(i, m) : '', s });
        if (SA[i] < 0.3) continue; const r = Math.max(4, SR[i]);
        g.strokeStyle = TINTA; g.lineWidth = 1; g.globalAlpha = 0.5; g.beginPath();
        if (!port) { g.moveTo(SX[i], SY[i] - r - 3); g.lineTo(s.cx, s.cy + 3); } else { g.setLineDash([1, 4]); g.moveTo(s.cx + 4, s.cy); g.lineTo(SX[i] - r - 3, SY[i]); }
        g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        if (k === 0) anel(i, ZARCAO, 2.5);
      }
      const chave = v.id + '|' + m + '|' + T.moeda + '|' + C.versao + '|' + lista.map(x => x.i).join(',');
      if (chave !== C.filaChave) { C.filaChave = chave; T.on.fila && T.on.fila(lista); }
    } else if (parado && !C.pega && C.rastro < 0 && (v.tipo === 'nuvem' || v.tipo === 'par') && C.sel < 0 && T.est.f == null) {
      let n = 0; const lim = geo.port ? 5 : 9;
      for (const i of maiores(v, m, 60)) { if (n >= lim) break; if (SA[i] < 0.5 || SX[i] < geo.X0) continue; if (i === viva || i === C.hover) continue; g.globalAlpha = pt; if (rotulo(i, null, ocup)) n++; }
      g.globalAlpha = 1;
    }
    if (cita) for (const i of cita) if (i != null && SA[i] > 0.05) { anel(i, ZARCAO, 2.5); if (v.tipo !== 'fila') rotulo(i, null, ocup, true); }
    if (C.rastro >= 0 && C.rastro !== C.sel && SA[C.rastro] > 0.02) { anel(C.rastro, TINTA, 1.5); rotulo(C.rastro, precoRot(C.rastro, m), ocup, true); }
    if (C.sel >= 0 && T.fichaCx && SA[C.sel] > 0.02 && !C.trans) { // o fio que liga a gota à ficha
      const f = T.fichaCx, i = C.sel, bx = f.esq ? f.x + f.w - 26 : f.x + 26, by = clamp(SY[i], f.y + 70, f.y + f.h - 70), dx = bx - SX[i], dy = by - SY[i], dist = Math.hypot(dx, dy);
      if ((f.esq && SX[i] > bx) || (!f.esq && SX[i] < bx)) { g.strokeStyle = ZARCAO; g.lineWidth = 1.5; g.beginPath(); g.moveTo(SX[i], SY[i]); g.quadraticCurveTo(SX[i] + dx * 0.5, SY[i] + dy * 0.5 + Math.min(60, dist * 0.18), bx, by); g.stroke(); }
    }
    if (C.sel >= 0 && SA[C.sel] > 0.02) { anel(C.sel, ZARCAO, 3); if (!(C.pega && C.pega.arrastou)) rotulo(C.sel, null, ocup, true); }
    if (C.hover >= 0 && !C.pega && SA[C.hover] > 0.02 && C.hover !== C.sel) { anel(C.hover, TINTA, 2); rotulo(C.hover, precoRot(C.hover, m), ocup, true); }
    if (C.pega && C.pega.arrastou) { const i = C.pega.i; if (SA[i] > 0.02) { anel(i, ZARCAO, 3);
        const fd = Math.hypot(C.pega.x - SX[i], C.pega.y - SY[i]); if (fd > Math.max(6, SR[i]) + 4) { g.strokeStyle = ZARCAO; g.lineWidth = 1.5; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(SX[i], SY[i]); g.lineTo(C.pega.x, C.pega.y); g.stroke(); g.beginPath(); g.fillStyle = ZARCAO; g.arc(C.pega.x, C.pega.y, 3.5, 0, 7); g.fill(); g.globalAlpha = 1; } g.strokeStyle = ZARCAO; g.lineWidth = 1; g.globalAlpha = 0.5; g.beginPath(); g.arc(SX[i], SY[i], Math.max(4, SR[i]) + 12, 0, 7); g.stroke(); g.globalAlpha = 1; rotulo(i, precoRot(i, m) + ' · ' + T.mesNome(m), ocup, true); } }
  }
  function precoRot(i, m) { const p = T.P[i * M + m]; return p > 0 ? T.din(p, m) : 'ainda não existia'; }

  /* régua: a pincelada preta do dinheiro que girou em cada mês */
  function regua(v) {
    const { TX0, TX1, TY, th, port } = geo, m = clamp(Math.round(C.t), 0, M - 1), s = T.tot;
    let mx = 0; for (let k = 0; k < M; k++) if (s[k] > mx) mx = s[k];
    const alt = k => Math.sqrt(s[k] / mx) * th;
    // ano grande
    g.fillStyle = TINTA; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = fB(800, geo.anoPx);
    const ano = T.meses[m].slice(0, 4), wa = g.measureText(ano).width; g.fillText(ano, geo.anoX, TY + (port ? 4 : 6));
    g.font = fH(700, port ? 12 : 16); g.fillText(T.MES[+T.meses[m].slice(5, 7) - 1], geo.anoX + wa + (port ? 4 : 8), TY - (port ? 14 : geo.anoPx * 0.42));
    if (v.calendario) return calendario();
    // montanha
    g.beginPath(); g.moveTo(tx(0), TY);
    for (let k = 0; k < M; k++) g.lineTo(tx(k), TY - alt(k)); g.lineTo(tx(M - 1), TY); g.closePath();
    g.fillStyle = v.anos ? '#D8DADF' : TINTA; g.fill();
    if (T.ULT !== T.CHEIO) { // dezembro incompleto: hachura clara
      g.fillStyle = PAPEL; g.globalAlpha = 0.72; g.fillRect(tx(M - 1.5), TY - th - 2, tx(M - 1) - tx(M - 1.5) + 1, th + 2); g.globalAlpha = 1;
    }
    g.fillStyle = EIXO; g.font = fH(600, port ? 10 : 12); g.textAlign = 'center';
    for (let k = 0; k < M; k++) if (T.meses[k].slice(5, 7) === '01') { const a = +T.meses[k].slice(0, 4); if (port && a % 3 !== 2) continue; g.fillText(port ? "'" + String(a).slice(2) : a, tx(k), TY + (port ? 13 : 18)); }
    if (!port && !v.anos && !v.marcos && !(v.dizMes && m > M - 40)) { g.textAlign = 'right'; g.font = fH(600, 12); g.fillStyle = EIXO;
      let rec = 0; for (let k = 0; k <= T.CHEIO; k++) if (s[k] > s[rec]) rec = k;
      g.fillText('dinheiro que girou no mês · pico: ' + T.din(s[rec], rec), tx(rec) - 10, TY - alt(rec) + 6); }
    if (v.anos) { // variação típica de cada ano (análise 10)
      const d = T.A['10'].dados, vals = d.series[0].valores; let mxa = 0; vals.forEach(x => mxa = Math.max(mxa, Math.abs(x)));
      d.categorias.forEach((a, k) => { const m0 = T.mesIx[a + '-01'], m1 = T.mesIx[a + '-12'], x0 = tx(m0) + 1.5, x1 = tx(m1 + 1) - 1.5, h = Math.abs(vals[k]) / mxa * th * 0.92, at = T.ano(m) === +a;
        g.fillStyle = TINTA; if (vals[k] >= 0) g.fillRect(x0, TY - h, x1 - x0, h); else { g.fillStyle = PAPEL; g.fillRect(x0, TY - h, x1 - x0, h); g.strokeStyle = TINTA; g.lineWidth = 1.5; g.strokeRect(x0 + 0.75, TY - h + 0.75, x1 - x0 - 1.5, h - 0.75); g.beginPath(); for (let xx = x0 + 5; xx < x1 + h; xx += 6) { g.moveTo(Math.min(xx, x1), TY - h + Math.max(0, xx - x1)); g.lineTo(Math.max(x0, xx - h), TY - h + Math.min(h, xx - x0)); } g.lineWidth = 1; g.stroke(); }
        if (!port || at) { g.font = fH(700, port ? 10 : 12); g.textAlign = 'center'; texto((vals[k] >= 0 ? '+' : '−') + T.pct(vals[k], 0), (x0 + x1) / 2, TY - h - 5, at ? ZARCAO : TINTA); } });
      if (!port) { g.textAlign = 'left'; g.font = fH(600, 12); g.fillStyle = EIXO; g.fillText('cheio: subiu · riscado: caiu', TX0, TY - th - 14); }
    }
    if (v.marcos) { // entalhes dos marcos
      const it = T.A['24'].dados.itens, sel = T.est.k == null ? 11 : T.est.k;
      it.forEach((x, k) => { const xm = tx(T.mesIx[x.dia.slice(0, 7)] + (+x.dia.slice(8) - 1) / 30), at = k === sel;
        g.fillStyle = at ? ZARCAO : PAPEL; g.strokeStyle = at ? ZARCAO : TINTA; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(xm, TY - 1); g.lineTo(xm - 5, TY - 11); g.lineTo(xm + 5, TY - 11); g.closePath(); g.fill(); g.stroke();
        if (at) { const a = tx(T.mesIx[x.de]), z = tx(T.mesIx[x.ate]); g.fillStyle = ZARCAO; g.fillRect(a, TY + 1, z - a, 3); } });
      if (!port) { g.textAlign = 'left'; g.font = fH(600, 12); g.fillStyle = EIXO; g.fillText('cada entalhe é um marco: toque para ir até ele', TX0, TY - th - 14); }
    }
    // cursor do tempo
    const cx = tx(C.t);
    g.fillStyle = ZARCAO; g.fillRect(cx - 1.5, TY - th - 10, 3, th + 10);
    g.beginPath(); g.arc(cx, TY - th - 12, port ? 8 : 9, 0, 7); g.fill(); g.strokeStyle = TINTA; g.lineWidth = 2; g.stroke();
    if (v.dizMes) { g.font = fH(800, port ? 11 : 13); const dir = cx < (TX0 + TX1) / 2; g.textAlign = dir ? 'left' : 'right'; texto(T.din(s[m], m), cx + (dir ? 14 : -14), TY - th - 8, TINTA); }
  }
  function calendario() {
    const { TX0, TX1, TY, th, port } = geo, d = T.A['28'].dados.grupos, blocos = [[d['mês'], 0, 0.6, port ? 1 : 3], [d['dia da semana'], 0.66, 1, 3]];
    for (const [gr, a, z, letras] of blocos) {
      const vals = gr.series[0].valores, n = vals.length, x0 = TX0 + (TX1 - TX0) * a, x1 = TX0 + (TX1 - TX0) * z, lw = (x1 - x0) / n, base = TY - th * 0.5;
      let mx = 0, top = 0; vals.forEach((x, k) => { mx = Math.max(mx, Math.abs(x - 1)); if (x > vals[top]) top = k; });
      g.strokeStyle = TINTA; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, base); g.lineTo(x1, base); g.stroke();
      vals.forEach((x, k) => { const h = (x - 1) / mx * th * 0.46, bx = x0 + k * lw + lw * 0.14, bw = lw * 0.72;
        g.fillStyle = k === top ? ZARCAO : TINTA; if (h >= 0) g.fillRect(bx, base - h, bw, h); else { g.fillStyle = '#9EA3AD'; g.fillRect(bx, base, bw, -h); }
        g.fillStyle = EIXO; g.font = fH(600, port ? 9.5 : 12); g.textAlign = 'center'; g.fillText(gr.categorias[k].slice(0, letras), bx + bw / 2, TY + (port ? 13 : 18));
        if (k === top) { g.font = fH(700, port ? 10 : 12); texto('+' + T.pct(x - 1), bx + bw / 2, base - h - 5, TINTA); } });
      if (!port) { g.fillStyle = EIXO; g.font = fH(600, 12); g.textAlign = 'left'; g.fillText(a === 0 ? 'cada mês contra a média do ano' : 'cada dia contra a média da semana', x0, TY - th - 14); }
    }
  }

  /* ---------- toque e ponteiro ---------- */
  function acha(x, y, toque) { // dentro de várias: a menor; fora de todas: a mais perto até o limite
    let best = -1, bs = Infinity; const lim = toque ? 24 : 7;
    for (let i = 0; i < N; i++) {
      if (SA[i] < 0.08) continue; const dx = SX[i] - x, dy = SY[i] - y; if (dx > 60 || dx < -60 || dy > 60 || dy < -60) continue;
      const d = Math.sqrt(dx * dx + dy * dy) - SR[i]; if (d > lim) continue;
      const nota = d <= 0 ? SR[i] - 1000 : d; if (nota < bs) { bs = nota; best = i; }
    }
    return best;
  }
  C.acha = acha;
  function naRegua(x, y) { return y > geo.TY - geo.th - 26 && y < geo.TY + 24 && x > geo.TX0 - 14 && x < geo.TX1 + 14; }
  function mesDaRegua(x) { return clamp((x - geo.TX0) / (geo.TX1 - geo.TX0) * (M - 1), 0, M - 1); }

  function liga() {
    let pid = null, regua = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      if (e.button) return; const [x, y] = pos(e), v = T.V[T.est.p]; C.pulaAbertura(); T.on.toque && T.on.toque();
      if (naRegua(x, y)) {
        if (v.calendario) return;
        if (v.marcos) { const it = T.A['24'].dados.itens; let bk = -1, bd = 14; it.forEach((q, k) => { const d = Math.abs(tx(T.mesIx[q.dia.slice(0, 7)]) - x); if (d < bd) { bd = d; bk = k; } }); if (bk >= 0 && y > geo.TY - 22) { T.on.marco && T.on.marco(bk); return; } }
        if (!v.tempo) { T.on.semTempo && T.on.semTempo(); return; }
        regua = true; pid = e.pointerId; cv.setPointerCapture(pid); C.play(false); C.setMes(mesDaRegua(x), true); cv.style.cursor = 'ew-resize'; return;
      }
      const i = acha(x, y, e.pointerType !== 'mouse');
      if (i < 0) { if (C.rastro >= 0) { C.rastro = -1; C.sujo = true; } T.on.vazio && T.on.vazio(); return; }
      pid = e.pointerId; cv.setPointerCapture(pid);
      C.pega = { i, x0: x, y0: y, x, y, arrastou: false, alvoT: C.t, path: v.tempo ? caminhoDe(i) : null }; C.hover = i; C.sujo = true;
    });
    cv.addEventListener('pointermove', e => {
      const [x, y] = pos(e), v = T.V[T.est.p];
      if (regua) { C.setMes(mesDaRegua(x), true); return; }
      if (C.pega) {
        const p = C.pega;
        if (!p.arrastou && Math.hypot(x - p.x0, y - p.y0) > 5) { p.arrastou = true; if (v.tempo) { C.play(false); cv.style.cursor = 'grabbing'; T.on.pegou && T.on.pegou(p.i); } else T.on.semTempo && T.on.semTempo(); }
        p.x = x; p.y = y; C.sujo = true;
        return;
      }
      if (e.pointerType === 'mouse') {
        const h = naRegua(x, y) ? -2 : acha(x, y, false);
        cv.style.cursor = h === -2 ? (v.tempo ? 'ew-resize' : 'default') : h >= 0 ? (v.tempo ? 'grab' : 'pointer') : 'default';
        if ((h < 0 ? -1 : h) !== C.hover) { C.hover = h < 0 ? -1 : h; C.sujo = true; }
      }
    });
    const solta = e => {
      if (regua) { regua = false; T.on.soltou && T.on.soltou(); cv.style.cursor = 'default'; return; }
      const p = C.pega; if (!p) return; C.pega = null; cv.style.cursor = 'default';
      if (e.pointerType !== 'mouse') C.hover = -1;
      if (p.arrastou && p.path) { C.rastro = p.i; C.setMes(p.alvoT, true); T.on.soltou && T.on.soltou(); }
      else if (e.type === 'pointerup') T.on.escolhe && T.on.escolhe(p.i);
      C.sujo = true;
    };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('pointerleave', () => { if (!C.pega && C.hover >= 0) { C.hover = -1; C.sujo = true; } });
  }
  C.pos = i => ({ x: SX[i], y: SY[i], r: SR[i], a: SA[i] });
  C.extensao = i => { const p = caminhoDe(i); let a = 1e9, b = -1e9, c2 = 1e9, d = -1e9, n = 0; for (let m = 0; m < M; m++) if (p[m * 3] === p[m * 3]) { a = Math.min(a, p[m * 3]); b = Math.max(b, p[m * 3]); c2 = Math.min(c2, p[m * 3 + 1]); d = Math.max(d, p[m * 3 + 1]); n++; } return n > 1 ? Math.hypot(b - a, d - c2) : 0; };
  C.centroDe = i => { if (!T.V[T.est.p].tempo) return SX[i]; const p = caminhoDe(i); let s = 0, n = 0; for (let m = 0; m < M; m++) if (p[m * 3] === p[m * 3]) { s += p[m * 3]; n++; } return n ? s / n : SX[i]; };
  C.txMes = m => tx(m);
})();
