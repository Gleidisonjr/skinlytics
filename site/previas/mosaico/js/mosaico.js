/* Mosaico das Skins · motor do canvas: ladrilhos persistentes, transição escalonada, zoom, imagens em atlas */
(function () {
  'use strict';
  const M = window.M;
  const PAPEL = '#FAFAF7', TINTA = '#16181D', CINZA = '#6A6E76', FIO = '#E6E3DA', FUNDO_IMG = '#EEECE5';
  const CW = 64, CH = 48, ATL = 2048, POR_LINHA = ATL / CW | 0, POR_ATLAS = POR_LINHA * (ATL / CH | 0);
  const DUR = 600, ESCALA = 240, LIM = 24;                     // 600 + 240 = 840 ms no total
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function Mosaico(canvas) {
    const N = M.N, S = M.S, ctx = canvas.getContext('2d', { alpha: false });
    const me = this;
    const cx = new Float32Array(N), cy = new Float32Array(N), cs = new Float32Array(N), ca = new Float32Array(N);
    const fx = new Float32Array(N), fy = new Float32Array(N), fs = new Float32Array(N), fa = new Float32Array(N);
    const tx = new Float32Array(N), ty = new Float32Array(N), ts = new Float32Array(N), ta = new Float32Array(N);
    const atraso = new Float32Array(N);
    const dest = new Uint8Array(N).fill(1);          // 1 = em destaque (passa nos filtros)
    let temFiltro = false, nDest = N;
    let ordem = Uint16Array.from({ length: N }, (_, i) => i);
    let W = 0, H = 0, dpr = 1;
    let t0 = -1, animando = false, sujo = true, rot = [], eixos = null, rotAlfa = 1, rotT0 = 0;
    const v = { k: 1, x: 0, y: 0 }, vAlvo = null;
    let vAnim = null;
    let sel = -1, hover = -1, pulso = 0;
    const CLARO = M.RAR.map(r => { const n = parseInt(r.cor.slice(1), 16), m = c => Math.round(c * .2 + 244 * .8); return 'rgb(' + m(n >> 16) + ',' + m(n >> 8 & 255) + ',' + m(n & 255) + ')'; });
    const reduz = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    me.reduz = reduz;

    /* ---------- imagens: atlas montado em tempo de execução ---------- */
    const est = new Uint8Array(N);                   // 0 nada, 1 na fila, 2 pronta, 3 falhou
    const atlas = [], fila = [];
    let ativos = 0, ok = 0, falhas = 0, desligado = false, nPronta = 0;
    function celula(i) {
      const k = i % POR_ATLAS, a = i / POR_ATLAS | 0;
      if (!atlas[a]) { const c = document.createElement('canvas'); c.width = c.height = ATL; atlas[a] = c; }
      return { c: atlas[a], x: (k % POR_LINHA) * CW, y: (k / POR_LINHA | 0) * CH };
    }
    function pede(i) { if (est[i] || desligado || !S[i].img) return; est[i] = 1; fila.push(i); bomba(); }
    function bomba() {
      while (ativos < 10 && fila.length && !desligado) {
        const i = fila.pop(); ativos++;
        const im = new Image(); let tentou = false;
        im.decoding = 'async';
        im.onload = () => {
          ativos--; ok++; nPronta++;
          const ce = celula(i), g = ce.c.getContext('2d');
          const r = Math.min(CW / im.naturalWidth, CH / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
          g.clearRect(ce.x, ce.y, CW, CH); g.drawImage(im, ce.x + (CW - w) / 2, ce.y + (CH - h) / 2, w, h);
          est[i] = 2; sujo = true; bomba();
        };
        im.onerror = () => {
          if (!tentou) { tentou = true; im.src = M.IMG + S[i].img; return; }
          ativos--; falhas++; est[i] = 3;
          if (!ok && falhas >= 10) { desligado = true; fila.length = 0; }
          bomba();
        };
        im.src = M.IMG + S[i].img + '/128fx96f';
      }
    }
    me.imagens = () => ({ prontas: nPronta, desligado });

    /* ---------- tamanho ---------- */
    me.mede = function () {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(50, Math.round(r.width)); H = Math.max(50, Math.round(r.height));
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      sujo = true; return { W, H };
    };
    me.tam = () => ({ W, H });

    /* ---------- troca de arranjo ---------- */
    me.arranja = function (L, anima) {
      const agora = performance.now();
      const pronto = t0 < 0 && cs[0] === 0 && cs[N - 1] === 0;   // primeira vez
      for (let i = 0; i < N; i++) {
        fx[i] = cx[i]; fy[i] = cy[i]; fs[i] = cs[i]; fa[i] = ca[i];
        tx[i] = L.x[i]; ty[i] = L.y[i]; ts[i] = L.s[i]; ta[i] = L.a[i];
      }
      if (pronto) {       // abertura: os ladrilhos nascem pequenos no centro de cada destino
        for (let i = 0; i < N; i++) { fx[i] = tx[i] + ts[i] / 2; fy[i] = ty[i] + ts[i] / 2 + 14; fs[i] = 0; fa[i] = 0; }
      }
      // escalonamento: varredura pela posição de destino (esquerda → direita, com leve diagonal)
      let mn = Infinity, mx = -Infinity;
      for (let i = 0; i < N; i++) { const q = tx[i] + ty[i] * .35; if (q < mn) mn = q; if (q > mx) mx = q; }
      const amp = mx - mn || 1;
      for (let i = 0; i < N; i++) atraso[i] = ((tx[i] + ty[i] * .35 - mn) / amp) * ESCALA;
      rot = L.rot || []; eixos = L.eixos || null;
      // ordem de desenho: apagados primeiro
      ordem = Uint16Array.from(L.ordem || ordem);
      if (!anima || reduz()) {
        cx.set(tx); cy.set(ty); cs.set(ts); ca.set(ta); animando = false; t0 = 0; rotAlfa = 1; rotT0 = 0;
      } else { t0 = agora; animando = true; rotAlfa = 0; rotT0 = agora + 380; }
      me.vista(1, 0, 0, anima);
      sujo = true;
    };

    /* ---------- vista (zoom e arrasto) ---------- */
    function prende() {
      v.k = Math.max(1, Math.min(14, v.k));
      v.x = Math.min(W * .5, Math.max(W * .5 - W * v.k, v.x)); v.y = Math.min(H * .5, Math.max(H * .5 - H * v.k, v.y));
      if (v.k === 1) { v.x = 0; v.y = 0; }
    }
    me.vista = function (k, x, y, anima) {
      if (anima && !reduz() && (v.k !== k || v.x !== x || v.y !== y)) vAnim = { t: performance.now(), de: { k: v.k, x: v.x, y: v.y }, a: { k, x, y }, d: 420 };
      else { vAnim = null; v.k = k; v.x = x; v.y = y; prende(); }
      sujo = true;
    };
    me.zoom = function (f, px, py, anima) {
      if (px == null) { px = W / 2; py = H / 2; }
      const k = Math.max(1, Math.min(14, v.k * f)), r = k / v.k;
      const x = px - (px - v.x) * r, y = py - (py - v.y) * r;
      if (k === 1) me.vista(1, 0, 0, anima); else me.vista(k, x, y, anima);
    };
    me.move = function (dx, dy) { v.x += dx; v.y += dy; prende(); sujo = true; };
    me.k = () => v.k;
    me.foca = function (i, kMin) {          // centraliza um ladrilho
      const k = Math.max(v.k, kMin || 1);
      me.vista(k, W / 2 - (tx[i] + ts[i] / 2) * k, H / 2 - (ty[i] + ts[i] / 2) * k, true);
    };

    /* ---------- filtros / seleção ---------- */
    me.destaca = function (fn) {
      nDest = 0; for (let i = 0; i < N; i++) { dest[i] = fn ? (fn(S[i]) ? 1 : 0) : 1; nDest += dest[i]; }
      temFiltro = !!fn; sujo = true; return nDest;
    };
    me.seleciona = function (i) { sel = i; pulso = performance.now(); sujo = true; };
    me.selecionado = () => sel;
    me.passa = function (i) { if (hover !== i) { hover = i; sujo = true; } };
    me.tela = function (i) { return { x: cx[i] * v.k + v.x, y: cy[i] * v.k + v.y, s: cs[i] * v.k }; };
    me.acha = function (px, py) {
      const wx = (px - v.x) / v.k, wy = (py - v.y) / v.k, folga = 6 / v.k; let melhor = -1, md = folga * folga, fora = -1;
      for (let q = N - 1; q >= 0; q--) {
        const i = ordem[q], s = cs[i]; if (ca[i] < .02) continue;
        const dx = Math.max(cx[i] - wx, 0, wx - cx[i] - s), dy = Math.max(cy[i] - wy, 0, wy - cy[i] - s), d = dx * dx + dy * dy;
        if (temFiltro && !dest[i]) { if (d === 0 && fora < 0) fora = i; continue; }
        if (d === 0) return i;
        if (d < md) { md = d; melhor = i; }
      }
      return melhor >= 0 ? melhor : fora;
    };
    me.vizinho = function (i, dx, dy) {       // navegação por setas
      if (i < 0) { let m = 0, b = Infinity; for (let j = 0; j < N; j++) { if (ta[j] < .5 || (temFiltro && !dest[j])) continue; const d = tx[j] + ty[j] * 3; if (d < b) { b = d; m = j; } } return m; }
      let m = -1, b = Infinity; const ox = tx[i] + ts[i] / 2, oy = ty[i] + ts[i] / 2;
      for (let j = 0; j < N; j++) {
        if (j === i || ta[j] < .05 || (temFiltro && !dest[j])) continue;
        const ex = tx[j] + ts[j] / 2 - ox, ey = ty[j] + ts[j] / 2 - oy, ao = ex * dx + ey * dy, lado = Math.abs(ex * dy) + Math.abs(ey * dx);
        if (ao <= 0.5) continue; const d = ao + lado * 2.5; if (d < b) { b = d; m = j; }
      }
      return m < 0 ? i : m;
    };

    /* ---------- desenho ---------- */
    const fontes = { r: '600 12px "Bricolage Grotesque Variable", system-ui, sans-serif', m: '400 10.5px "JetBrains Mono", ui-monospace, monospace', mp: '400 9.5px "JetBrains Mono", ui-monospace, monospace', rp: '600 10.5px "Bricolage Grotesque Variable", system-ui, sans-serif', g: '700 13px "Bricolage Grotesque Variable", system-ui, sans-serif' };
    function ladrilho(i, X, Y, Sz, a) {
      const o = S[i], cor = M.RAR[o.rar].cor;
      const vao = Sz > 5 ? Math.max(.8, Math.min(3, Sz * .09)) : Sz > 2.5 ? .5 : 0, s = Sz - vao;
      ctx.globalAlpha = a;
      if (s >= LIM && est[i] === 2) {
        const ce = celula(i), b = Math.max(2, s * .1);
        ctx.fillStyle = CLARO[o.rar]; ctx.fillRect(X, Y, s, s);
        const h = s * .75; ctx.drawImage(ce.c, ce.x, ce.y, CW, CH, X, Y + (s - b - h) / 2 + (s >= 74 ? s * .04 : 0), s, h);
        ctx.fillStyle = cor; ctx.fillRect(X, Y + s - b, s, b);
        if (s >= 74) {
          ctx.fillStyle = TINTA; ctx.font = fontes.rp; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(corta(o.arma, s - 8), X + 4, Y + 4);
          if (s >= 104) { ctx.fillStyle = CINZA; ctx.font = fontes.mp; ctx.fillText(corta(o.pintura, s - 8), X + 4, Y + 17); ctx.fillStyle = TINTA; ctx.textBaseline = 'bottom'; ctx.fillText(M.usdC(o.preco), X + 4, Y + s - b - 3); }
        }
        return;
      }
      ctx.fillStyle = cor; ctx.fillRect(X, Y, s, s);
      if (s >= 7) { ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + s, Y); ctx.lineTo(X, Y + s); ctx.fill(); }
      if (s >= 34 && (est[i] === 3 || desligado || s >= 34)) {
        // substituto deliberado: placa com a arma e a pintura
        ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        const fz = Math.max(8.5, Math.min(15, s * .2));
        ctx.font = '700 ' + fz + 'px "Bricolage Grotesque Variable", system-ui, sans-serif';
        ctx.fillText(corta(o.arma, s - 8), X + 4, Y + 4);
        if (s >= 58) { ctx.font = '400 ' + Math.max(8.5, fz * .8) + 'px "Bricolage Grotesque Variable", system-ui, sans-serif'; ctx.fillText(corta(o.pintura, s - 8), X + 4, Y + 6 + fz); }
        if (s >= 58) { ctx.font = fontes.mp; ctx.textBaseline = 'bottom'; ctx.fillText(M.usdC(o.preco), X + 4, Y + s - 4); }
      }
    }
    function corta(t, w) { if (ctx.measureText(t).width <= w) return t; let n = t.length; while (n > 1 && ctx.measureText(t.slice(0, n) + '…').width > w) n--; return t.slice(0, n) + '…'; }

    function desenha(agora) {
      // vista animada
      if (vAnim) {
        const p = Math.min(1, (agora - vAnim.t) / vAnim.d), e = ease(p);
        v.k = vAnim.de.k + (vAnim.a.k - vAnim.de.k) * e; v.x = vAnim.de.x + (vAnim.a.x - vAnim.de.x) * e; v.y = vAnim.de.y + (vAnim.a.y - vAnim.de.y) * e;
        if (p >= 1) { vAnim = null; prende(); }
      }
      if (animando) {
        const dt = agora - t0; let fim = true;
        for (let i = 0; i < N; i++) {
          let p = (dt - atraso[i]) / DUR; if (p < 1) fim = false; p = p <= 0 ? 0 : p >= 1 ? 1 : ease(p);
          cx[i] = fx[i] + (tx[i] - fx[i]) * p; cy[i] = fy[i] + (ty[i] - fy[i]) * p;
          cs[i] = fs[i] + (ts[i] - fs[i]) * p; ca[i] = fa[i] + (ta[i] - fa[i]) * p;
        }
        if (fim) animando = false;
      }
      if (rotAlfa < 1) rotAlfa = Math.max(0, Math.min(1, (agora - rotT0) / 300));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1; ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, W, H);
      const k = v.k, ox = v.x, oy = v.y;

      // eixos e linhas de grade (atrás dos ladrilhos)
      if (eixos && rotAlfa > 0) {
        ctx.globalAlpha = rotAlfa; ctx.strokeStyle = FIO; ctx.lineWidth = 1; ctx.fillStyle = CINZA; ctx.font = fontes.m;
        ctx.beginPath();
        (eixos.x || []).forEach(t => { const X = Math.round(t.p * k + ox) + .5; ctx.moveTo(X, eixos.y0 * k + oy); ctx.lineTo(X, eixos.y1 * k + oy); });
        (eixos.y || []).forEach(t => { const Y = Math.round(t.p * k + oy) + .5; ctx.moveTo(eixos.x0 * k + ox, Y); ctx.lineTo(eixos.x1 * k + ox, Y); });
        ctx.stroke();
        ctx.textBaseline = 'top'; ctx.textAlign = 'center';
        (eixos.x || []).forEach(t => ctx.fillText(t.t, t.p * k + ox, Math.min(H - 26, eixos.y1 * k + oy + 5)));
        ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
        (eixos.y || []).forEach(t => ctx.fillText(t.t, Math.max(40, eixos.x0 * k + ox - 6), t.p * k + oy));
        ctx.fillStyle = TINTA; ctx.font = fontes.rp; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        if (eixos.tx) ctx.fillText(eixos.tx + ' →', Math.min(W - 8, eixos.x1 * k + ox), Math.min(H - 2, eixos.y1 * k + oy + 32));
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        if (eixos.ty) ctx.fillText('↑ ' + eixos.ty, Math.max(4, eixos.x0 * k + ox - 40), Math.max(2, eixos.y0 * k + oy - 16));
      }

      // ladrilhos
      let pedidos = 0; const fraco = temFiltro ? .1 : 1;
      for (let q = 0; q < N; q++) {
        const i = ordem[q]; if (temFiltro && dest[i]) continue;
        const a = ca[i] * fraco; if (a < .012) continue;
        const Sz = cs[i] * k, X = cx[i] * k + ox, Y = cy[i] * k + oy;
        if (X > W || Y > H || X + Sz < 0 || Y + Sz < 0) continue;
        if (Sz >= LIM + 2 && est[i] === 0 && !temFiltro && a > .5 && pedidos < 40 && !animando) { pede(i); pedidos++; }
        ladrilho(i, X, Y, Sz, a);
      }
      if (temFiltro) {
        const contorno = nDest <= 150;
        for (let q = 0; q < N; q++) {
          const i = ordem[q]; if (!dest[i]) continue;
          const a = Math.max(ca[i], .55); if (ca[i] < .012 && cs[i] === 0) continue;
          const Sz = cs[i] * k, X = cx[i] * k + ox, Y = cy[i] * k + oy;
          if (X > W || Y > H || X + Sz < 0 || Y + Sz < 0) continue;
          if (Sz >= LIM + 2 && est[i] === 0 && pedidos < 40 && !animando) { pede(i); pedidos++; }
          if (contorno && Sz < 14) { ctx.globalAlpha = 1; ctx.fillStyle = TINTA; ctx.fillRect(X - 1.5, Y - 1.5, Sz + 2, Sz + 2); }
          ladrilho(i, X, Y, Sz, a);
        }
      }
      ctx.globalAlpha = 1;
      // realces: passar o mouse e selecionado
      [hover, sel].forEach((i, qual) => {
        if (i < 0) return; const Sz = qual === 0 && i !== sel ? Math.max(cs[i] * k * 1.3, Math.min(34, cs[i] * k * 3)) : Math.max(cs[i] * k, 5), X = cx[i] * k + ox - (Sz - cs[i] * k) / 2, Y = cy[i] * k + oy - (Sz - cs[i] * k) / 2;
        if (qual === 1) {
          const p = reduz() ? 1 : Math.min(1, (agora - pulso) / 900);
          if (p < 1) { ctx.strokeStyle = 'rgba(22,24,29,' + (1 - p) * .5 + ')'; ctx.lineWidth = 2; const r = 6 + p * 34; ctx.strokeRect(X - r, Y - r, Sz + 2 * r, Sz + 2 * r); sujo = true; }
          ladrilho(i, X, Y, Sz + .01, 1); ctx.globalAlpha = 1;
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.strokeRect(X - 2.5, Y - 2.5, Sz + 4, Sz + 4);
          ctx.strokeStyle = TINTA; ctx.lineWidth = 2.5; ctx.strokeRect(X - 2.5, Y - 2.5, Sz + 4, Sz + 4);
        } else if (i !== sel) {
          if (est[i] === 0) pede(i);
          ctx.fillStyle = 'rgba(22,24,29,.18)'; ctx.fillRect(X + 1, Y + 3, Sz, Sz); ladrilho(i, X, Y, Sz + .01, 1); ctx.globalAlpha = 1;
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(X - 1.5, Y - 1.5, Sz + 2, Sz + 2);
          ctx.strokeStyle = TINTA; ctx.lineWidth = 1.5; ctx.strokeRect(X - 1.5, Y - 1.5, Sz + 2, Sz + 2);
        }
      });

      // rótulos de grupo
      if (rot.length && rotAlfa > 0) {
        ctx.globalAlpha = rotAlfa; ctx.lineJoin = 'round';
        for (const r of rot) {
          const X = r.x * k + ox, Y0 = r.y * k + oy; let Y = Y0;
          if (X < -80 || X > W + 80 || Y < -40 || Y > H + 20) continue;
          ctx.textAlign = r.al || 'center'; ctx.textBaseline = r.base || 'top';
          const L = r.l;
          for (let j = 0; j < L.length; j++) {
            const forte = j === 0 && !r.fraco, f = r.g && j === 0 ? fontes.g : forte ? (r.p ? fontes.rp : fontes.r) : (r.p ? fontes.mp : fontes.m);
            ctx.font = f; ctx.lineWidth = 3.5; ctx.strokeStyle = PAPEL; ctx.strokeText(L[j], X, Y);
            ctx.fillStyle = forte ? TINTA : CINZA; ctx.fillText(L[j], X, Y);
            Y += (r.base === 'bottom' ? -1 : 1) * (forte ? (r.g ? 17 : r.p ? 12.5 : 14.5) : (r.p ? 11.5 : 13));
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    function quadro(agora) {
      if (sujo || animando || vAnim || rotAlfa < 1) { sujo = false; desenha(agora); }
      requestAnimationFrame(quadro);
    }
    me.suja = () => { sujo = true; };
    me.animando = () => animando;
    requestAnimationFrame(quadro);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { sujo = true; });
  }
  M.Mosaico = Mosaico;
})();
