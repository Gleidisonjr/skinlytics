// A bancada: canvas 2D, câmera, cache de bitmaps por tamanho, fotos aos poucos, laço.
import { D, carregarFotos } from './dados.js';
import { COR, COR_ESC } from './medidas.js';
import { silhueta } from './formas.js';

const CW = 64, CH = 48, COLS = 32;          // célula do atlas médio
const MW = 16, MH = 12;                      // célula do atlas miúdo
const FUNDO = '#EDEFF1';
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rnd = i => { let t = (i + 7) * 0x9E3779B1; t = Math.imul(t ^ (t >>> 15), 0x85EBCA6B); t ^= t >>> 13; return ((t >>> 0) % 10000) / 10000; };

export class Cena {
  constructor(canvas, opt = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    const N = this.N = D.N;
    const f = () => new Float32Array(N);
    this.ax = f(); this.ay = f(); this.as = f(); this.ar = f(); this.aa = f();
    this.bx = f(); this.by = f(); this.bs = f(); this.br = f(); this.ba = f();
    this.x = f(); this.y = f(); this.s = f(); this.r = f(); this.a = f();
    this.atr = f(); this.enf = f().fill(1); this.enfAlvo = f().fill(1);
    // cada skin tem a sua pose na bancada: o giro já vai assado no bitmap, nunca no quadro
    this.pose = f(); for (let i = 0; i < N; i++) this.pose[i] = (rnd(i * 5 + 2) - 0.5) * (D.S[i].classe === 'luva' ? 0.2 : 0.44);
    this.ordem = new Uint16Array(N).map((_, i) => i);
    this.sel = new Uint8Array(N);           // no punhado do laço
    this.t0 = 0; this.dur = 1; this.movendo = false;
    this.cam = { x: 0, y: 0, k: 1 }; this.camDe = null; this.camPara = null; this.camT0 = 0; this.camDur = 1;
    this.palco = { x: 0, y: 0, w: 100, h: 100 };
    this.marcas = []; this.rotulos = []; this.kAjuste = 1; this.bbox = [0, 0, 1, 1];
    this.hover = -1; this.aberta = -1; this.modo = 'mao'; this.lacoPts = null;
    this.sujo = true; this.reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.movel = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
    this.on = opt; this.qps = { n: 0, soma: 0, pior: 0, lentos: 0 };
    // fotos
    this.fotoEstado = new Uint8Array(N);    // 0 nada, 1 pedindo, 2 pronta, 3 falhou
    this.img = new Array(N); this.imgG = new Map(); this.gde = new Map(); this.pedindo = 0; this.falhas = 0; this.certas = 0; this.semFoto = false;
    // atlas médio em tiras (uma por linha de 32 células): quando uma foto chega, só a tira dela muda
    this.tiras = []; for (let k = 0; k < Math.ceil(N / COLS); k++) { const t = document.createElement('canvas'); t.width = COLS * CW; t.height = CH; t.g = t.getContext('2d'); this.tiras.push(t); }
    this.mini = document.createElement('canvas'); this.mini.width = COLS * MW; this.mini.height = Math.ceil(N / COLS) * MH;
    this.mctx = this.mini.getContext('2d'); this.miniSujo = true; this.tiraSuja = new Uint8Array(this.tiras.length).fill(1);
    this.sombra = COR.map(c => this._sombra(c));
    for (let i = 0; i < N; i++) this._celula(i, null);
    this._refazMini();
    this._eventos();
    this._medida(); new ResizeObserver(() => { this._medida(); this.on.redimensionou && this.on.redimensionou(); }).observe(canvas);
    this._quadro = this._quadro.bind(this); requestAnimationFrame(this._quadro);
    this._fila = setInterval(() => this._pedeFotos(), 350);
    document.addEventListener('visibilitychange', () => { this.sujo = true; });
  }

  // ---------- bitmaps
  _sombra(cor) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 48, 4, 64, 48, 60);
    gr.addColorStop(0, cor + 'B0'); gr.addColorStop(0.55, cor + '70'); gr.addColorStop(1, cor + '00');
    g.setTransform(1, 0, 0, 0.5, 0, 30); g.fillStyle = gr; g.fillRect(0, 0, 128, 96);
    return c;
  }
  _celula(i, img) {
    const lin = Math.floor(i / COLS), g = this.tiras[lin].g, cx = (i % COLS) * CW, S = D.S[i];
    g.clearRect(cx, 0, CW, CH);
    g.drawImage(this.sombra[S.r], cx, 5, CW, CH);
    g.save(); g.translate(cx + CW / 2, CH / 2 - 1); g.rotate(this.pose[i]);
    if (img) { g.imageSmoothingQuality = 'high'; g.drawImage(img, -28, -21, 56, 42); }
    else silhueta(g, S.classe, 56, COR[S.r], COR_ESC[S.r]);
    g.restore();
    this.tiraSuja[lin] = 1; this.miniSujo = true;
  }
  _grande(i) {
    const S = D.S[i], c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
    g.drawImage(this.sombra[S.r], 0, 20, 256, 192);
    g.translate(128, 92); g.rotate(this.pose[i]); g.imageSmoothingQuality = 'high';
    const G = this.imgG.get(i), im = G && G.ok ? G : this.img[i];
    if (im) g.drawImage(im, -112, -84, 224, 168); else silhueta(g, S.classe, 224, COR[S.r], COR_ESC[S.r]);
    this.gde.set(i, c); if (this.gde.size > 280) this.gde.delete(this.gde.keys().next().value);
    return c;
  }
  _refazMini() {
    const m = this.mctx; m.imageSmoothingQuality = 'high';
    for (let k = 0; k < this.tiras.length; k++) if (this.tiraSuja[k]) { m.clearRect(0, k * MH, this.mini.width, MH); m.drawImage(this.tiras[k], 0, k * MH, this.mini.width, MH); this.tiraSuja[k] = 0; }
    this.miniSujo = false; this.miniEm = performance.now();
  }

  // ---------- fotos: as maiores e as visíveis primeiro, poucas por vez
  async _pedeFotos() {
    if (this.semFoto || document.hidden || !D.pronto || this.movendo || this.camPara) return;
    const fotos = D.fotos || (this._carregandoFotos ? null : (this._carregandoFotos = true, await carregarFotos()));
    if (!fotos) return;
    this._pedeGrandes(fotos);
    if (this.pedindo >= 2) return;
    const { k } = this.cam, P = this.palco, W = this.W, H = this.H, cand = [];
    let pedidas = 0; for (let i = 0; i < this.N; i++) if (this.fotoEstado[i]) pedidas++;
    const teto = this.movel ? 700 : this.N;
    if (pedidas < teto) {
      for (let i = 0; i < this.N; i++) {
        if (this.fotoEstado[i]) continue;
        const w = this.bs[i] * k, sx = (this.bx[i] - this.cam.x) * k + P.cx, sy = (this.by[i] - this.cam.y) * k + P.cy;
        const vis = sx > -w && sx < W + w && sy > -w && sy < H + w;
        if (this.movel && (!vis || w < 14)) continue;
        cand.push([i, (vis ? w : w * 0.2) * this.ba[i] + (i === this.aberta ? 1e4 : 0)]);
      }
      cand.sort((a, b) => a[1] - b[1]);
      this.filaFotos = cand.slice(-Math.min(cand.length, teto - pedidas, 120)).map(c => c[0]); this._enche();
    }
  }
  _pedeGrandes(fotos) {
    const { k } = this.cam, P = this.palco, W = this.W, H = this.H;
    // de perto, uma versão maior só para quem está na tela
    if (k > 0 && !this.movendo) {
      let n = 0;
      for (let i = 0; i < this.N && n < 3; i++) {
        if (this.fotoEstado[i] !== 2 || this.imgG.has(i)) continue;
        const w = this.s[i] * k * this.dpr; if (w < 190) continue;
        const sx = (this.x[i] - this.cam.x) * k + P.cx, sy = (this.y[i] - this.cam.y) * k + P.cy;
        if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) continue;
        const im = new Image(); im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
        this.imgG.set(i, im); im.onload = () => { im.ok = true; this.gde.delete(i); this.sujo = true; }; im.onerror = () => {};
        im.src = D.foto_prefixo + fotos[i] + '/360fx270f'; n++;
        if (this.imgG.size > 160) this.imgG.delete(this.imgG.keys().next().value);
      }
    }
  }
  _enche() { if (this.movendo || this.camPara) return; const max = this.movel ? 4 : 8; while (this.filaFotos && this.filaFotos.length && this.pedindo < max && !this.semFoto) { const i = this.filaFotos.pop(); if (!this.fotoEstado[i]) this._pede(i, D.fotos); } }
  _pede(i, fotos) {
    this.fotoEstado[i] = 1; this.pedindo++;
    const im = new Image(); im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
    im.onload = () => { this.pedindo--; this.certas++; this.fotoEstado[i] = 2; this.img[i] = im; this.gde.delete(i); this._celula(i, im); this.sujo = true; this._enche(); };
    im.onerror = () => {
      this.pedindo--; this.fotoEstado[i] = 3; this.falhas++; this._enche();
      // CDN fora do ar ou bloqueado: para de pedir e fica com o desenho de reserva
      if (!this.certas && this.falhas >= 4) { this.semFoto = true; setTimeout(() => { this.semFoto = false; this.falhas = 0; for (let j = 0; j < this.N; j++) if (this.fotoEstado[j] === 3) this.fotoEstado[j] = 0; }, 90000); }
    };
    im.src = D.foto_prefixo + fotos[i] + '/128fx96f';
  }

  // ---------- medidas e câmera
  _medida() {
    const r = this.cv.getBoundingClientRect(); this.W = r.width; this.H = r.height;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr); this.sujo = true;
  }
  setPalco(p) { this.palco = { ...p, cx: p.x + p.w / 2, cy: p.y + p.h / 2 }; this.sujo = true; }
  ajuste(b = this.bbox) {
    const P = this.palco, k = Math.min(P.w / (b[2] - b[0]), P.h / (b[3] - b[1]));
    return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, k };
  }
  voa(para, dur = 900) {
    if (this.reduzido || dur <= 0) { this.cam = { ...para }; this.camPara = null; this.sujo = true; this.on.camera && this.on.camera(); return; }
    this.camDe = { ...this.cam }; this.camPara = { ...para }; this.camT0 = performance.now(); this.camDur = dur; this.sujo = true;
  }
  enquadra(dur) { const a = this.ajuste(); this.kAjuste = a.k; this.voa(a, dur); }
  /** leva a câmera até uma skin, deixando-a com cerca de w px de largura */
  vaiAte(i, w = 70, dur = 900) { const k = Math.max(this.kAjuste * 1.1, Math.min(this.kAjuste * 3, w / this.bs[i])); this.voa({ x: this.bx[i], y: this.by[i], k }, dur); }
  tela(wx, wy) { return [(wx - this.cam.x) * this.cam.k + this.palco.cx, (wy - this.cam.y) * this.cam.k + this.palco.cy]; }
  mundo(sx, sy) { return [(sx - this.palco.cx) / this.cam.k + this.cam.x, (sy - this.palco.cy) / this.cam.k + this.cam.y]; }
  zoom(f, sx = this.palco.cx, sy = this.palco.cy) {
    const [wx, wy] = this.mundo(sx, sy); const k = Math.max(this.kAjuste * 0.5, Math.min(this.kAjuste * 90, this.cam.k * f));
    this.camPara = null; this.cam.k = k; this.cam.x = wx - (sx - this.palco.cx) / k; this.cam.y = wy - (sy - this.palco.cy) / k; this.sujo = true; this.on.camera && this.on.camera();
    this._arrasto = true; clearTimeout(this._zt); this._zt = setTimeout(() => { this._arrasto = false; this.sujo = true; }, 140);
  }

  // ---------- troca de arranjo: todas andam de onde estão
  setAlvo(o, { dur = 1100, salto = false, manterCamera = false } = {}) {
    const N = this.N, agora = performance.now();
    this._atual(agora);
    for (let i = 0; i < N; i++) {
      this.ax[i] = this.x[i]; this.ay[i] = this.y[i]; this.as[i] = this.s[i]; this.ar[i] = this.r[i]; this.aa[i] = this.a[i];
      this.bx[i] = o.x[i]; this.by[i] = o.y[i]; this.bs[i] = o.s[i]; this.br[i] = o.rot[i]; this.ba[i] = o.alfa[i];
    }
    // saída em onda, da esquerda para a direita de onde cada uma está
    let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < N; i++) { if (this.ax[i] < x0) x0 = this.ax[i]; if (this.ax[i] > x1) x1 = this.ax[i]; }
    for (let i = 0; i < N; i++) this.atr[i] = (((this.ax[i] - x0) / (x1 - x0 || 1)) * 0.28 + rnd(i) * 0.14);
    this.marcas = o.marcas; this.bbox = o.bbox;
    this.ordem = Uint16Array.from(Array.from({ length: N }, (_, i) => i).sort((a, b) => (o.alfa[a] - o.alfa[b]) || (o.s[a] - o.s[b]) || (D.S[b].i - D.S[a].i)));
    if (this.reduzido || salto) dur = 0;
    this.dur = dur; this.t0 = agora; this.movendo = true; this.marcasEm = agora + dur * 0.75;
    this.qps = { n: 0, soma: 0, pior: 0, lentos: 0 };
    const a = this.ajuste(); this.kAjuste = a.k;
    if (!manterCamera) this.voa(a, dur ? dur * 0.9 : 0);
    this.sujo = true;
  }
  /** começo: espalhadas ao acaso, para chegarem andando */
  espalha() {
    const P = this.palco;
    for (let i = 0; i < this.N; i++) {
      this.x[i] = (rnd(i * 3) - 0.5) * 2600; this.y[i] = (rnd(i * 3 + 1) - 0.5) * 1500; this.s[i] = 10 + rnd(i * 3 + 2) * 16; this.r[i] = (rnd(i) - 0.5) * 3; this.a[i] = 1;
      this.bx[i] = this.x[i]; this.by[i] = this.y[i]; this.bs[i] = this.s[i]; this.br[i] = this.r[i]; this.ba[i] = 1;
    }
    this.cam = { x: 0, y: 0, k: Math.max(P.w / 2400, P.h / 1400) }; this.movendo = false;
  }
  _atual(agora) {
    if (!this.movendo) return;
    const N = this.N, d = this.dur; let fim = true;
    const T = d > 0 ? (agora - this.t0) / d : 2;
    for (let i = 0; i < N; i++) {
      let t = d > 0 ? (T - this.atr[i]) / 0.58 : 1;
      if (t < 1) fim = false; t = t <= 0 ? 0 : t >= 1 ? 1 : ease(t);
      this.x[i] = this.ax[i] + (this.bx[i] - this.ax[i]) * t; this.y[i] = this.ay[i] + (this.by[i] - this.ay[i]) * t;
      this.s[i] = this.as[i] + (this.bs[i] - this.as[i]) * t; this.r[i] = this.ar[i] + (this.br[i] - this.ar[i]) * t; this.a[i] = this.aa[i] + (this.ba[i] - this.aa[i]) * t;
    }
    if (fim) { this.movendo = false; this.pousoEm = agora; this.on.parou && this.on.parou(); this.sujo = true; }
  }
  setEnfase(ids) { if (!ids) this.enfAlvo.fill(1); else { this.enfAlvo.fill(0.2); for (const i of ids) this.enfAlvo[i] = 1; } this.enfAnda = true; this.sujo = true; }

  // ---------- desenho
  _quadro(agora) {
    requestAnimationFrame(this._quadro);
    if (this.camPara) {
      let t = (agora - this.camT0) / this.camDur; if (t >= 1) t = 1; const e = ease(t), a = this.camDe, b = this.camPara;
      // interpola o zoom em escala log: parece voo, não elástico
      this.cam.k = Math.exp(Math.log(a.k) + (Math.log(b.k) - Math.log(a.k)) * e); this.cam.x = a.x + (b.x - a.x) * e; this.cam.y = a.y + (b.y - a.y) * e;
      if (t >= 1) { this.camPara = null; this.on.camera && this.on.camera(); this._assenta = agora; } this.sujo = true;
    }
    if (this.movendo) { this._atual(agora); this.sujo = true; }
    if (this.enfAnda) { let m = false; for (let i = 0; i < this.N; i++) { const d = (i === this.aberta || this.sel[i] ? 1 : this.enfAlvo[i]) - this.enf[i]; if (Math.abs(d) > 0.01) { this.enf[i] += d * 0.16; m = true; } else this.enf[i] = this.enfAlvo[i]; } this.enfAnda = m; this.sujo = true; }
    if (this.miniSujo && agora - (this.miniEm || 0) > 400) { this._refazMini(); this.sujo = true; }
    if (!this.sujo) { this._ult = agora; return; }
    if (this._ult && (this.movendo || this.camPara)) { const dt = agora - this._ult; this.qps.n++; this.qps.soma += dt; if (dt > this.qps.pior) this.qps.pior = dt; if (dt > 25) this.qps.lentos++; }
    this._ult = agora; this.sujo = false;
    this._desenha(agora);
  }

  _desenha(agora) {
    const g = this.ctx, d = this.dpr, W = this.W, H = this.H, k = this.cam.k, P = this.palco, N = this.N;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1;
    g.fillStyle = FUNDO; g.fillRect(0, 0, W, H);
    this._grade(g);
    const ox = P.cx - this.cam.x * k, oy = P.cy - this.cam.y * k;
    if (agora >= (this.marcasEm || 0)) this._marcas(g, ox, oy, k, Math.min(1, (agora - this.marcasEm) / 300), true);
    // punhado: tapete atrás de cada escolhida
    let temSel = false;
    const X = this.x, Y = this.y, Sz = this.s, A = this.a, E = this.enf, ord = this.ordem;
    // 1ª passada: as miúdas viram traços na cor da raridade (um preenchimento por cor)
    const baldes = this._baldes || (this._baldes = COR.map(() => new Float32Array(N * 3))); const nb = this._nb || (this._nb = new Uint16Array(8)); nb.fill(0);
    const baldesF = this._baldesF || (this._baldesF = COR.map(() => new Float32Array(N * 3))); const nbf = this._nbf || (this._nbf = new Uint16Array(8)); nbf.fill(0);
    const med = this._med || (this._med = new Uint16Array(N)); let nm = 0;
    const fade = this.movendo ? 0 : Math.min(1, (agora - (this.pousoEm || 0)) / 280), pousando = fade < 1;
    if (pousando) this.sujo = true;
    for (let q = 0; q < N; q++) {
      const i = ord[q], w = Sz[i] * k; const sx = X[i] * k + ox, sy = Y[i] * k + oy;
      if (sx < -w || sx > W + w || sy < -w || sy > H + w) continue;
      if (this.sel[i]) temSel = true;
      // andando, as pequenas viajam como traços de cor (um preenchimento por raridade); ao pousar, a foto volta por cima
      const miuda = w < 6.5, traco = !miuda && pousando && w * d <= 22;
      if (miuda || traco) {
        const al = A[i] * E[i], r = D.S[i].r, B = al < 0.6 ? baldesF[r] : baldes[r], c = al < 0.6 ? nbf : nb, p = c[r] * 3; B[p] = sx; B[p + 1] = sy; B[p + 2] = traco ? w * 0.8 : w; c[r]++;
      }
      if (!miuda && !(traco && this.movendo)) med[nm++] = i;
    }
    for (let pass = 0; pass < 2; pass++) {
      g.globalAlpha = pass ? 1 : 0.22;
      for (let r = 0; r < 8; r++) {
        const B = pass ? baldes[r] : baldesF[r], n = (pass ? nb : nbf)[r]; if (!n) continue;
        g.fillStyle = COR[r]; g.beginPath();
        for (let p = 0; p < n * 3; p += 3) { const w = Math.max(1.6, B[p + 2]), h = Math.max(1.2, w * 0.42); g.rect(B[p] - w / 2, B[p + 1] - h / 2, w, h); }
        g.fill();
      }
    }
    if (temSel) {
      g.globalAlpha = 1; g.fillStyle = '#D4FF3A'; g.beginPath();
      for (let i = 0; i < N; i++) if (this.sel[i]) { const w = Math.max(7, Sz[i] * k), sx = X[i] * k + ox, sy = Y[i] * k + oy; g.moveTo(sx + w * 0.56, sy); g.ellipse(sx, sy, w * 0.56, Math.max(4, w * 0.36), 0, 0, 6.2832); }
      g.fill();
    }
    // 2ª passada: bitmap do cache certo para o tamanho na tela
    const tiras = this.tiras, mini = this.mini; let alfa = -1;
    // em movimento: sem suavização e em pixel inteiro (cópia direta do cache); parado: com capricho
    const anda = this.movendo || !!this.camPara || this._arrasto || pousando;
    g.imageSmoothingEnabled = !anda; g.imageSmoothingQuality = 'low';
    g.setTransform(1, 0, 0, 1, 0, 0);
    const grandes = this._gr || (this._gr = new Uint16Array(N)); let ng = 0;
    for (let q = 0; q < nm; q++) {
      const i = med[q], wd = Sz[i] * k * d;
      if (wd > 84) { grandes[ng++] = i; continue; }
      const al = A[i] * E[i] * (pousando && wd <= 22 ? fade : 1); if (al !== alfa) { g.globalAlpha = alfa = al; }
      let w = wd, h = wd * 0.75, x = (X[i] * k + ox) * d - w / 2, y = (Y[i] * k + oy) * d - h / 2;
      if (anda) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); }
      if (wd <= 22) g.drawImage(mini, (i % COLS) * MW, ((i / COLS) | 0) * MH, MW, MH, x, y, w, h);
      else g.drawImage(tiras[(i / COLS) | 0], (i % COLS) * CW, 0, CW, CH, x, y, w, h);
    }
    // as grandes: bitmap próprio de 256 px (sombra e pose já assadas); de muito perto, a foto maior
    let novos = anda ? 3 : 14;
    for (let q = 0; q < ng; q++) {
      const i = grandes[q], wd = Sz[i] * k * d, al = A[i] * E[i];
      if (al !== alfa) { g.globalAlpha = alfa = al; }
      let w = wd, h = wd * 0.75, x = (X[i] * k + ox) * d - w / 2, y = (Y[i] * k + oy) * d - h / 2;
      if (wd > 330 && !anda) {
        const S = D.S[i], G = this.imgG.get(i), im = G && G.ok ? G : this.img[i];
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(this.sombra[S.r], x, y + h * 0.1, w, h);
        const rot = this.pose[i], cs = Math.cos(rot), sn = Math.sin(rot); g.setTransform(cs, sn, -sn, cs, x + w / 2, y + h / 2);
        if (im) g.drawImage(im, -w * 0.4375, -h * 0.4375, w * 0.875, h * 0.875); else silhueta(g, S.classe, w * 0.875, COR[S.r], COR_ESC[S.r]);
        g.setTransform(1, 0, 0, 1, 0, 0); continue;
      }
      let c = this.gde.get(i); if (!c && novos > 0) { c = this._grande(i); novos--; } else if (!c) this.sujo = true;
      if (anda) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); }
      g.imageSmoothingEnabled = !anda || wd > 256;
      if (c) g.drawImage(c, x, y, w, h); else g.drawImage(tiras[(i / COLS) | 0], (i % COLS) * CW, 0, CW, CH, x, y, w, h);
    }
    g.imageSmoothingEnabled = true;
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1;
    if (agora >= (this.marcasEm || 0)) this._marcas(g, ox, oy, k, Math.min(1, (agora - this.marcasEm) / 300), false);
    this._destaques(g, ox, oy, k);
    if (this.lacoPts && this.lacoPts.length > 1) {
      g.beginPath(); this.lacoPts.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); 
      g.fillStyle = 'rgba(212,255,58,.28)'; g.fill(); g.closePath();
      g.lineWidth = 4.5; g.strokeStyle = '#14171C'; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#D4FF3A'; g.stroke();
    }
    if (agora < (this.marcasEm || 0) + 320) this.sujo = true;
  }

  _grade(g) {
    const k = this.cam.k, P = this.palco; let passo = 100; while (passo * k < 70) passo *= 2; while (passo * k > 180) passo /= 2;
    const [x0, y0] = this.mundo(0, 0), [x1, y1] = this.mundo(this.W, this.H);
    g.strokeStyle = 'rgba(40,60,80,.055)'; g.lineWidth = 1; g.beginPath();
    for (let x = Math.floor(x0 / passo) * passo; x < x1; x += passo) { const sx = Math.round((x - this.cam.x) * k + P.cx) + 0.5; g.moveTo(sx, 0); g.lineTo(sx, this.H); }
    for (let y = Math.floor(y0 / passo) * passo; y < y1; y += passo) { const sy = Math.round((y - this.cam.y) * k + P.cy) + 0.5; g.moveTo(0, sy); g.lineTo(this.W, sy); }
    g.stroke();
    g.strokeStyle = 'rgba(40,60,80,.22)'; g.beginPath(); const p4 = passo * 4;
    for (let x = Math.floor(x0 / p4) * p4; x < x1; x += p4) for (let y = Math.floor(y0 / p4) * p4; y < y1; y += p4) { const sx = Math.round((x - this.cam.x) * k + P.cx) + 0.5, sy = Math.round((y - this.cam.y) * k + P.cy) + 0.5; g.moveTo(sx - 5, sy); g.lineTo(sx + 5, sy); g.moveTo(sx, sy - 5); g.lineTo(sx, sy + 5); }
    g.stroke();
  }

  _marcas(g, ox, oy, k, op, atras) {
    const zr = k / this.kAjuste, ocup = []; let pulou = false;
    for (const m of this.marcas) {
      if (m.min && zr < m.min) continue;
      if (m.t === 'l' || m.t === 'p') {
        if (!atras) continue;
        g.globalAlpha = op;
        if (m.t === 'p') { g.beginPath(); m.pts.forEach((p, j) => (j ? g.lineTo(p[0] * k + ox, p[1] * k + oy) : g.moveTo(p[0] * k + ox, p[1] * k + oy))); g.closePath(); g.fillStyle = m.cor; g.fill(); continue; }
        g.beginPath(); g.moveTo(m.x1 * k + ox, m.y1 * k + oy); g.lineTo(m.x2 * k + ox, m.y2 * k + oy);
        g.strokeStyle = m.cor; g.lineWidth = m.lw || 1; g.setLineDash(m.trac ? [2, 5] : []); g.stroke(); g.setLineDash([]);
      } else if (m.t === 'c') {
        if (atras) continue; g.globalAlpha = op; g.lineJoin = g.lineCap = 'round';
        g.beginPath(); m.pts.forEach((p, j) => (j ? g.lineTo(p[0] * k + ox, p[1] * k + oy) : g.moveTo(p[0] * k + ox, p[1] * k + oy)));
        if (m.halo) { g.strokeStyle = 'rgba(237,239,241,.9)'; g.lineWidth = (m.lw || 2) + 4; g.stroke(); }
        g.strokeStyle = m.cor; g.lineWidth = m.lw || 2; g.stroke();
        for (const p of m.pts) { g.beginPath(); g.arc(p[0] * k + ox, p[1] * k + oy, (m.lw || 2) + 1.5, 0, 7); g.fillStyle = m.cor; g.fill(); }
      } else if (m.t === 't') {
        if (atras) continue; g.globalAlpha = op;
        const x = m.x * k + ox + (m.dx || 0), y = m.y * k + oy + (m.dy || 0);
        g.font = `${m.peso || 500} ${m.tam || 13}px ${m.disp ? 'Anybody' : 'Instrument Sans'}, system-ui, sans-serif`;
        g.textAlign = m.al || 'left'; g.textBaseline = m.bl || 'alphabetic';
        if (m.dep) { if (pulou) continue; } else pulou = false;
        if (m.evita) { const tw = g.measureText(m.txt).width, hh = (m.tam || 13) + 18, r = [x - tw / 2 - 4, y, x + tw / 2 + 4, y + hh]; let bate = false; for (const o of ocup) if (r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) { bate = true; break; } if (bate) { pulou = true; continue; } ocup.push(r); }
        if (m.gira) { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillStyle = m.cor; g.fillText(m.txt, 0, 0); g.restore(); continue; }
        if (m.halo) { g.lineWidth = 5; g.strokeStyle = 'rgba(237,239,241,.92)'; g.lineJoin = 'round'; g.strokeText(m.txt, x, y); }
        g.fillStyle = m.cor || '#14171C'; g.fillText(m.txt, x, y);
      }
    }
    g.globalAlpha = 1;
  }

  // nomes das que a resposta cita, a aberta, a que está sob o cursor
  _destaques(g, ox, oy, k) {
    const anel = (i, cor, lw) => { const w = Math.max(12, this.s[i] * k), sx = this.x[i] * k + ox, sy = this.y[i] * k + oy; g.beginPath(); g.ellipse(sx, sy, w * 0.6, Math.max(8, w * 0.42), 0, 0, 7); g.lineWidth = lw + 2.5; g.strokeStyle = '#EDEFF1'; g.stroke(); g.lineWidth = lw; g.strokeStyle = cor; g.stroke(); };
    const ocup = [];
    const livre = r => { for (const o of ocup) if (r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) return false; return r[0] > 4 && r[2] < this.W - 4 && r[1] > 4 && r[3] < this.H - 4; };
    if (!this.movendo) {
      g.font = '700 12.5px Instrument Sans, system-ui, sans-serif'; g.textBaseline = 'middle';
      let n = 0;
      for (const rt of this.rotulos) {
        const i = rt.i, w = Math.max(12, this.s[i] * k), sx = this.x[i] * k + ox, sy = this.y[i] * k + oy;
        if (sx < 0 || sx > this.W || sy < 0 || sy > this.H) continue;
        ocup.push([sx - w * 0.5, sy - w * 0.3, sx + w * 0.5, sy + w * 0.3]);
      }
      for (const rt of this.rotulos) {
        if (n >= (this.movel ? 5 : 14)) break;
        const i = rt.i, w = Math.max(12, this.s[i] * k), sx = this.x[i] * k + ox, sy = this.y[i] * k + oy;
        if (sx < 0 || sx > this.W || sy < 0 || sy > this.H) continue;
        const tw = Math.max(g.measureText(rt.txt).width, rt.sub ? g.measureText(rt.sub).width : 0) + 8, th = rt.sub ? 32 : 18;
        const ops = [[w * 0.62 + 8, 0, 'left'], [-w * 0.62 - 8, 0, 'right'], [w * 0.5, -w * 0.4 - 22, 'left'], [-w * 0.5, -w * 0.4 - 22, 'right'], [w * 0.5, w * 0.4 + 22, 'left'], [-w * 0.5, w * 0.4 + 22, 'right'], [w * 0.62 + 40, -44, 'left'], [-w * 0.62 - 40, -44, 'right'], [w * 0.62 + 40, 44, 'left'], [-w * 0.62 - 40, 44, 'right']];
        for (const [dx, dy, al] of ops) {
          const x = sx + dx, y = sy + dy, r = al === 'left' ? [x, y - th / 2, x + tw, y + th / 2] : [x - tw, y - th / 2, x, y + th / 2];
          if (!livre(r)) continue; ocup.push(r); n++;
          anel(i, '#14171C', 1.5);
          g.beginPath(); g.moveTo(sx + Math.sign(dx) * w * 0.6, sy); g.lineTo(x - Math.sign(dx) * 3, y); g.strokeStyle = '#14171C'; g.lineWidth = 1; g.stroke();
          g.textAlign = al; const tx = x + (al === 'left' ? 3 : -3);
          g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(237,239,241,.95)';
          const y1 = rt.sub ? y - 7 : y;
          g.font = '700 12.5px Instrument Sans, system-ui, sans-serif'; g.strokeText(rt.txt, tx, y1); g.fillStyle = '#14171C'; g.fillText(rt.txt, tx, y1);
          if (rt.sub) { g.font = '500 12px Instrument Sans, system-ui, sans-serif'; g.strokeText(rt.sub, tx, y + 8); g.fillStyle = '#3A434D'; g.fillText(rt.sub, tx, y + 8); }
          break;
        }
      }
    }
    if (this.aberta >= 0) {
      const i = this.aberta, w = Math.max(12, this.s[i] * k), sx = this.x[i] * k + ox, sy = this.y[i] * k + oy, t = D.S[i].titulo;
      anel(i, '#14171C', 3);
      g.font = '700 13px Instrument Sans, system-ui, sans-serif'; const tw = g.measureText(t).width + 16, esq = sx + w * 0.6 + 10 + tw > this.palco.x + this.palco.w, x = esq ? sx - w * 0.6 - 10 - tw : sx + w * 0.6 + 10;
      g.fillStyle = '#14171C'; g.fillRect(x, sy - 13, tw, 26); g.fillRect(esq ? x + tw : sx + w * 0.6, sy - 1, 10, 2);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, x + 8, sy + 1);
    }
    if (this.hover >= 0 && this.hover !== this.aberta) anel(this.hover, '#14171C', 2);
  }

  // ---------- achar a skin sob o ponteiro
  acha(sx, sy, folga = 0) {
    const k = this.cam.k, P = this.palco, ox = P.cx - this.cam.x * k, oy = P.cy - this.cam.y * k; let melhor = -1, md = 1e9;
    for (let q = this.N - 1; q >= 0; q--) {
      const i = this.ordem[q]; if (this.a[i] * this.enf[i] < 0.12 && this.s[i] * k < 8) continue;
      const w = Math.max(this.s[i] * k, 9) + folga, dx = (this.x[i] * k + ox - sx) / (w * 0.5), dy = (this.y[i] * k + oy - sy) / (w * 0.3);
      const dd = dx * dx + dy * dy; if (dd < 1 && dd < md) { md = dd; melhor = i; if (this.s[i] * k > 30) break; }
    }
    return melhor;
  }
  _fechaLaco() {
    const pts = this.lacoPts; this.lacoPts = null; this.sujo = true; if (!pts || pts.length < 6) return;
    const k = this.cam.k, P = this.palco, ox = P.cx - this.cam.x * k, oy = P.cy - this.cam.y * k, ids = [];
    for (let i = 0; i < this.N; i++) {
      if (this.ba[i] < 0.3) continue; const x = this.x[i] * k + ox, y = this.y[i] * k + oy; let d = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [xa, ya] = pts[a], [xb, yb] = pts[b]; if ((ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) d = !d; }
      if (d) ids.push(i);
    }
    this.on.laco && this.on.laco(ids);
  }
  setSel(ids) { this.sel.fill(0); for (const i of ids) this.sel[i] = 1; this.sujo = true; this.enfAnda = true; }

  _eventos() {
    const cv = this.cv, pts = new Map(); let arr = null, pin = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)), x, y); }, { passive: false });
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; arr = null; this.lacoPts = null; return; }
      const laco = this.modo === 'laco' || e.shiftKey;
      arr = { p0: p, p, andou: false, laco, cam: { ...this.cam } };
      if (laco) this.lacoPts = [p];
    });
    cv.addEventListener('pointermove', e => {
      const p = pos(e);
      if (pts.has(e.pointerId)) pts.set(e.pointerId, p);
      if (pin && pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom(dd / pin.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pin.d = dd; return; }
      if (arr) {
        if (Math.hypot(p[0] - arr.p0[0], p[1] - arr.p0[1]) > 5) arr.andou = true;
        if (arr.laco) { this.lacoPts.push(p); this.sujo = true; }
        else if (arr.andou) { this._arrasto = true; this.camPara = null; this.cam.x = arr.cam.x - (p[0] - arr.p0[0]) / this.cam.k; this.cam.y = arr.cam.y - (p[1] - arr.p0[1]) / this.cam.k; this.sujo = true; cv.style.cursor = 'grabbing'; }
        return;
      }
      if (e.pointerType === 'mouse') { const h = this.movendo ? -1 : this.acha(p[0], p[1]); if (h !== this.hover) { this.hover = h; this.sujo = true; } cv.style.cursor = this.modo === 'laco' ? 'crosshair' : h >= 0 ? 'pointer' : 'grab'; this.on.hover && this.on.hover(h, p[0], p[1]); }
    });
    const solta = e => {
      const p = pos(e); pts.delete(e.pointerId); if (pts.size < 2) pin = null;
      if (!arr) return; const a = arr; arr = null; if (this._arrasto) { this._arrasto = false; this.sujo = true; } cv.style.cursor = this.modo === 'laco' ? 'crosshair' : 'grab';
      if (a.laco) { if (a.andou) this._fechaLaco(); else { this.lacoPts = null; this.sujo = true; } return; }
      if (a.andou) { this.on.camera && this.on.camera(); return; }
      const i = this.acha(p[0], p[1], e.pointerType === 'mouse' ? 0 : 14);
      if (i >= 0) this.on.abre && this.on.abre(i); else this.on.vazio && this.on.vazio();
    };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); arr = null; pin = null; this.lacoPts = null; });
    cv.addEventListener('pointerleave', () => { if (this.hover >= 0) { this.hover = -1; this.sujo = true; this.on.hover && this.on.hover(-1); } });
    cv.addEventListener('dblclick', e => { const [x, y] = pos(e); const [wx, wy] = this.mundo(x, y); this.voa({ x: wx, y: wy, k: this.cam.k * 2.4 }, 450); });
    cv.addEventListener('keydown', e => {
      const passo = 80 / this.cam.k; let ok = true;
      if (e.key === 'ArrowLeft') this.cam.x -= passo; else if (e.key === 'ArrowRight') this.cam.x += passo; else if (e.key === 'ArrowUp') this.cam.y -= passo; else if (e.key === 'ArrowDown') this.cam.y += passo;
      else if (e.key === '+' || e.key === '=') this.zoom(1.3); else if (e.key === '-') this.zoom(1 / 1.3); else if (e.key === '0') this.enquadra(500); else ok = false;
      if (ok) { e.preventDefault(); this.camPara = e.key === '0' ? this.camPara : null; this.sujo = true; this.on.camera && this.on.camera(); }
    });
  }
}
