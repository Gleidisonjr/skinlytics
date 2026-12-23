/* Skinlytics · o mapa de hexágonos em canvas: desenho, câmera (arrastar, roda, pinça, teclado), rótulos e miniaturas */
'use strict';
const R3 = Math.sqrt(3);
const VIZ = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];           // L, SE, SO, O, NO, NE
const CANTO = Array.from({length: 6}, (_, i) => { const a = (60 * i - 30) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; });
const hx = (q, r) => R3 * (q + r / 2), hy = r => 1.5 * r;

class Mapa {
  constructor(cv, D, cb) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.D = D; this.cb = cb;
    const n = D.p.length, c = D.c;
    this.n = n; this.x = new Float32Array(n); this.y = new Float32Array(n); this.pos = new Map();
    for (let i = 0; i < n; i++) { this.x[i] = hx(c.q[i], c.r[i]); this.y[i] = hy(c.r[i]); this.pos.set(c.q[i] + ',' + c.r[i], i); }
    this.cam = {x: 0, y: 0, k: 8}; this.faixa = new Int8Array(n); this.ativo = new Uint8Array(n).fill(1);
    this.cores = []; this.sel = -1; this.hover = -1; this.realce = -2; this.armaSel = -1; this.imgs = new Map(); this.fila = []; this.baixando = 0; this.falhas = 0; this.acertos = 0;
    this.geometria(); this.eventos(); this.padrao = this.hachura();
    new ResizeObserver(() => this.redimensiona()).observe(cv); this.redimensiona();
  }
  /* ---------- geometria fixa: caminhos de costa, fronteiras e territórios ---------- */
  geometria() {
    const {D, n} = this, c = D.c, costa = new Path2D(), front = new Path2D(), terra = new Path2D();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const A = D.armas.length, ar = Array.from({length: A}, () => ({n: 0, sx: 0, sy: 0, cap: -1, ids: []}));
    const ct = D.cats.map(() => ({x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, n: 0}));
    for (let i = 0; i < n; i++) {
      const x = this.x[i], y = this.y[i]; this.hexPath(terra, x, y, 1.0);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      const a = ar[c.a[i]]; a.n++; a.sx += x; a.sy += y; a.ids.push(i);
      if (a.cap < 0 || c.preco[i] > c.preco[a.cap]) a.cap = i;
      const t = ct[D.arma_cat[c.a[i]]]; t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.y0 = Math.min(t.y0, y); t.y1 = Math.max(t.y1, y); t.n++;
      for (let d = 0; d < 6; d++) {
        const j = this.pos.get((c.q[i] + VIZ[d][0]) + ',' + (c.r[i] + VIZ[d][1]));
        const p = CANTO[d], q = CANTO[(d + 1) % 6];
        if (j === undefined) { costa.moveTo(x + p[0], y + p[1]); costa.lineTo(x + q[0], y + q[1]); }
        else if (d < 3 && c.a[j] !== c.a[i]) { front.moveTo(x + p[0], y + p[1]); front.lineTo(x + q[0], y + q[1]); }
      }
    }
    ar.forEach(a => { a.cx = a.sx / a.n; a.cy = a.sy / a.n; });
    this.costa = costa; this.front = front; this.terra = terra; this.armas = ar; this.conts = ct;
    this.mundo = {x0: x0 - 3, x1: x1 + 3, y0: y0 - 6, y1: y1 + 7};
  }
  hexPath(p, x, y, s) { p.moveTo(x + CANTO[0][0] * s, y + CANTO[0][1] * s); for (let i = 1; i < 6; i++) p.lineTo(x + CANTO[i][0] * s, y + CANTO[i][1] * s); p.closePath(); }
  hachura() {
    const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
    g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, 8, 8); g.strokeStyle = '#DEDAD0'; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(6, 10); g.lineTo(10, 6); g.stroke();
    return this.ctx.createPattern(c, 'repeat');
  }
  /* ---------- estado vindo de fora ---------- */
  pinta(lente, faixas, valores) {          // recolore: uma Path2D por faixa
    this.lente = lente; this.cores = faixas.cores; this.valores = valores; this._vtxt = new Map();
    for (let i = 0; i < this.n; i++) this.faixa[i] = faixaDe(lente, valores[i]);
    this.refazCaminhos();
  }
  filtra(ativo) { this.ativo = ativo; this.refazCaminhos(); }
  refazCaminhos() {
    const k = this.cores.length; this.cam_f = Array.from({length: k}, () => new Path2D()); this.cam_sd = new Path2D(); this.cam_fora = new Path2D();
    for (let i = 0; i < this.n; i++) {
      const f = this.faixa[i], p = !this.ativo[i] ? this.cam_fora : f < 0 ? this.cam_sd : this.cam_f[f];
      this.hexPath(p, this.x[i], this.y[i], 0.93);
    }
    this.versao = (this.versao || 0) + 1; this.pede();
  }
  /* ---------- câmera ---------- */
  redimensiona() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    this.L = r.width; this.A = r.height; this.dpr = d; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    if (!this.pronto) { this.pronto = true; this.enquadra(null, false); }
    this.pede();
  }
  /* área útil (descontando os painéis que flutuam sobre o mapa) */
  util() { return this.cb.util ? this.cb.util() : {x0: 0, y0: 0, x1: this.L, y1: this.A}; }
  kMin() { const u = this.util(), m = this.mundo; return Math.min((u.x1 - u.x0) / (m.x1 - m.x0), (u.y1 - u.y0) / (m.y1 - m.y0)) * 0.8; }
  enquadra(cx, anima = true) {              // cx = {x0,x1,y0,y1} em unidades do mundo; nulo = mundo inteiro
    const m = cx || this.mundo, u = this.util();
    const k = lim(Math.min((u.x1 - u.x0) / (m.x1 - m.x0), (u.y1 - u.y0) / (m.y1 - m.y0)), this.kMin(), 96);
    this.voa((m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, k, anima);
  }
  voa(x, y, k, anima = true) {              // centraliza (x, y) do mundo na área útil
    const u = this.util(), ox = (u.x0 + u.x1) / 2 - this.L / 2, oy = (u.y0 + u.y1) / 2 - this.A / 2;
    const alvo = {x: x - ox / k, y: y - oy / k, k};
    cancelAnimationFrame(this.anim);
    if (!anima || reduzMov()) { this.cam = alvo; this.pede(); this.cb.moveu && this.cb.moveu(); return; }
    const de = {...this.cam}, t0 = performance.now(), dur = 650;
    const passo = t => {
      let p = lim((t - t0) / dur, 0, 1); p = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const lk = Math.exp(Math.log(de.k) + (Math.log(alvo.k) - Math.log(de.k)) * p);
      this.cam = {x: de.x + (alvo.x - de.x) * p, y: de.y + (alvo.y - de.y) * p, k: lk}; this.emZoom = p < 1; this.pede();
      if (p < 1) this.anim = requestAnimationFrame(passo); else this.cb.moveu && this.cb.moveu();
    };
    this.anim = requestAnimationFrame(passo);
  }
  voaPara(i, kMin = 30) { this.voa(this.x[i], this.y[i], Math.max(this.cam.k, Math.min(kMin, 60))); }
  tela(x, y) { return [(x - this.cam.x) * this.cam.k + this.L / 2, (y - this.cam.y) * this.cam.k + this.A / 2]; }
  mundoDe(px, py) { return [(px - this.L / 2) / this.cam.k + this.cam.x, (py - this.A / 2) / this.cam.k + this.cam.y]; }
  zoom(f, px = (this.util().x0 + this.util().x1) / 2, py = (this.util().y0 + this.util().y1) / 2, anima = false) {
    const [wx, wy] = this.mundoDe(px, py), k = lim(this.cam.k * f, this.kMin(), 96);
    const nx = wx - (px - this.L / 2) / k, ny = wy - (py - this.A / 2) / k;
    if (anima && !reduzMov()) { const u = this.util(); this.voa(nx + ((u.x0 + u.x1) / 2 - this.L / 2) / k, ny + ((u.y0 + u.y1) / 2 - this.A / 2) / k, k); }
    else { cancelAnimationFrame(this.anim); this.emZoom = true; this.cam = {x: nx, y: ny, k}; this.limita(); this.pede(); this.cb.moveu && this.cb.moveu(); }
  }
  limita() { const m = this.mundo; this.cam.x = lim(this.cam.x, m.x0, m.x1); this.cam.y = lim(this.cam.y, m.y0, m.y1); }
  acha(px, py) {                            // hexágono sob o ponteiro
    const [x, y] = this.mundoDe(px, py), rf = y / 1.5, qf = x / R3 - rf / 2;
    let q = Math.round(qf), r = Math.round(rf); const s = Math.round(-qf - rf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(s + qf + rf);
    if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
    const i = this.pos.get(q + ',' + r); return i === undefined ? -1 : i;
  }
  achaRotulo(px, py) { for (const b of this.caixas || []) if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.a; return -1; }
  /* ---------- eventos ---------- */
  eventos() {
    const cv = this.cv, pts = new Map(); let arr = null, pin = null, moveu = 0;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moveu = 0; cancelAnimationFrame(this.anim);
      if (pts.size === 1) arr = {x: e.offsetX, y: e.offsetY, cx: this.cam.x, cy: this.cam.y};
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.cam.k}; arr = null; }
      this.cb.dica && this.cb.dica(-1);
    });
    cv.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) {
        pts.set(e.pointerId, [e.offsetX, e.offsetY]);
        if (pts.size === 2 && pin) {
          const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          this.zoom(pin.k * d / pin.d / this.cam.k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); moveu = 9;
        } else if (arr) {
          const dx = e.offsetX - arr.x, dy = e.offsetY - arr.y; moveu = Math.max(moveu, Math.hypot(dx, dy));
          if (moveu > 4) { this.cam.x = arr.cx - dx / this.cam.k; this.cam.y = arr.cy - dy / this.cam.k; this.limita(); cv.classList.add('arrasta'); this.pede(); }
        }
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const a = this.achaRotulo(e.offsetX, e.offsetY), i = a >= 0 ? -1 : this.acha(e.offsetX, e.offsetY);
      cv.style.cursor = a >= 0 || i >= 0 ? 'pointer' : '';
      if (i !== this.hover || a !== this.hoverA) { this.hover = i; this.hoverA = a; this.pede(); }
      this.cb.dica && this.cb.dica(i, e.clientX, e.clientY);
    });
    const solta = e => {
      const era = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pin = null; cv.classList.remove('arrasta');
      if (pts.size === 1) { const [p] = [...pts.values()]; arr = {x: p[0], y: p[1], cx: this.cam.x, cy: this.cam.y}; moveu = 9; return; }
      if (era && e.type === 'pointerup' && moveu <= 4) {
        const a = this.achaRotulo(e.offsetX, e.offsetY);
        if (a >= 0) this.cb.arma && this.cb.arma(a); else this.cb.clique && this.cb.clique(this.acha(e.offsetX, e.offsetY));
      }
      if (moveu > 4) this.cb.moveu && this.cb.moveu();
      arr = null;
    };
    cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('pointerleave', () => { if (this.hover >= 0 || this.hoverA >= 0) { this.hover = -1; this.hoverA = -1; this.pede(); } this.cb.dica && this.cb.dica(-1); });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.offsetX, e.offsetY); }, {passive: false});
    cv.addEventListener('dblclick', e => this.zoom(2, e.offsetX, e.offsetY, true));
    cv.addEventListener('keydown', e => {
      const p = 80 / this.cam.k, m = {ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p]}[e.key];
      if (m) { this.cam.x += m[0]; this.cam.y += m[1]; this.limita(); this.pede(); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') this.zoom(1.5, undefined, undefined, true);
      else if (e.key === '-' || e.key === '_') this.zoom(1 / 1.5, undefined, undefined, true);
      else if (e.key === '0') this.enquadra();
    });
  }
  /* ---------- miniaturas no mapa (só de perto) ---------- */
  imagem(i) {
    let m = this.imgs.get(i);
    if (m) return m.ok ? m.img : null;
    if (!this.D.img || this.desistiu) return null;
    m = {ok: false, img: new Image()}; this.imgs.set(i, m); this.fila.push([i, m]); this.bombeia(); return null;
  }
  bombeia() {
    while (this.baixando < 6 && this.fila.length) {
      const [i, m] = this.fila.pop(), base = this.D.img.pre + this.D.img.u[i]; this.baixando++;
      let tentou = false;
      m.img.onload = () => { m.ok = true; this.baixando--; this.acertos++; this.pede(); this.bombeia(); };
      m.img.onerror = () => {
        if (!tentou && this.acertos) { tentou = true; m.img.src = base; return; }
        this.baixando--; this.falhas++; if (this.falhas >= 8 && !this.acertos) { this.desistiu = true; this.fila.length = 0; } this.bombeia();
      };
      m.img.src = base + '/128fx128f';
    }
  }
  /* ---------- desenho ---------- */
  pede() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.desenha(); }); }
  desenha() {
    const {ctx, cam, L, A, dpr, D} = this, c = D.c, k = cam.k; if (!L || !this.cam_f) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = COR.mar; ctx.fillRect(0, 0, L, A);
    this.reticula();
    const T = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (L / 2 - cam.x * k), dpr * (A / 2 - cam.y * k));
    // camada fixa (mar raso, terra, hexágonos, fronteiras): guardada num bitmap do mundo inteiro quando cabe, para arrastar a 60 qps
    const mu = this.mundo, bw = (mu.x1 - mu.x0) * k * dpr, bh = (mu.y1 - mu.y0) * k * dpr, cabe = bw <= 4096 && bh <= 4096 && bw * bh <= 9e6;
    const chave = this.versao + '|' + this.realce;
    if (cabe && (!this.base || this.base.k !== k || this.base.chave !== chave)) {
      const velho = this.base && this.base.chave === chave && this.base.k / k < 3 && k / this.base.k < 3;
      if (velho && this.emZoom) {            // durante o zoom: estica o bitmap antigo e refaz quando parar
        clearTimeout(this.tBase); this.tBase = setTimeout(() => { this.emZoom = false; this.pede(); }, 130);
      } else this.fazBase(k, chave, bw, bh);
    }
    if (cabe && this.base) {
      const s = k / this.base.k; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = s !== 1;
      ctx.drawImage(this.base.cv, Math.round(dpr * (L / 2 + (mu.x0 - cam.x) * k)), Math.round(dpr * (A / 2 + (mu.y0 - cam.y) * k)), this.base.cv.width * s, this.base.cv.height * s);
    } else { T(); this.desenhaBase(ctx, k); }
    T(); ctx.lineJoin = ctx.lineCap = 'round';
    // arma em destaque
    if (this.armaSel >= 0) { ctx.strokeStyle = COR.tinta; ctx.lineWidth = lim(k * .3, 3, 4.5) / k; ctx.stroke(this.contornoArma(this.armaSel)); }
    // de perto: miniaturas, nome e valor dentro do hexágono
    if (k >= 22) this.ladrilhos();
    // capitais, seleção e hover
    for (const a of this.armas) this.estrela(this.x[a.cap], this.y[a.cap], k);
    T();
    if (this.hover >= 0) { const p = new Path2D(); this.hexPath(p, this.x[this.hover], this.y[this.hover], 0.98); ctx.strokeStyle = COR.tinta; ctx.lineWidth = Math.max(0.12, 2 / k); ctx.stroke(p); }
    if (this.sel >= 0) {
      const p = new Path2D(); this.hexPath(p, this.x[this.sel], this.y[this.sel], 1.04);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(0.36, 6 / k); ctx.stroke(p); ctx.strokeStyle = COR.tinta; ctx.lineWidth = Math.max(0.2, 3 / k); ctx.stroke(p);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.rotulos();
  }
  fazBase(k, chave, bw, bh) {
    const cv = (this.base && this.base.cv) || document.createElement('canvas'), mu = this.mundo; cv.width = Math.ceil(bw); cv.height = Math.ceil(bh);
    const g = cv.getContext('2d'); g.setTransform(this.dpr * k, 0, 0, this.dpr * k, -mu.x0 * k * this.dpr, -mu.y0 * k * this.dpr);
    this.desenhaBase(g, k); this.base = {cv, k, chave};
  }
  desenhaBase(ctx, k) {                      // tudo em unidades do mundo; quem chama já pôs a transformação
    const rl = this.realce, t = ctx.getTransform();
    ctx.lineJoin = ctx.lineCap = 'round';
    // faixas de costa (linhas d'água), do mais largo ao mais estreito
    for (const [w, cor] of [[4.8, '#E9F0F2'], [3.2, '#EFF4F6'], [1.8, '#F6F9FA']]) { ctx.strokeStyle = cor; ctx.lineWidth = Math.min(w, w * 14 / k); ctx.stroke(this.costa); }
    ctx.strokeStyle = 'rgba(31,36,48,.16)'; ctx.lineWidth = Math.min(.5, 7 / k); ctx.stroke(this.costa);
    ctx.fillStyle = COR.terra; ctx.fill(this.terra); ctx.strokeStyle = COR.terra; ctx.lineWidth = 0.12; ctx.stroke(this.terra);
    ctx.fillStyle = COR.fora; ctx.fill(this.cam_fora);
    ctx.save(); ctx.clip(this.cam_sd); ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.fillStyle = this.padrao; ctx.globalAlpha = rl >= 0 ? .35 : 1; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
    ctx.setTransform(t);
    for (let f = 0; f < this.cam_f.length; f++) { ctx.globalAlpha = rl === -2 || rl === f ? 1 : .13; ctx.fillStyle = this.cores[f]; ctx.fill(this.cam_f[f]); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(31,36,48,.62)'; ctx.lineWidth = lim(k * .11, .8, 2.4) / k; ctx.stroke(this.front);
    ctx.strokeStyle = 'rgba(31,36,48,.8)'; ctx.lineWidth = lim(k * .13, 1.1, 3) / k; ctx.stroke(this.costa);
  }
  reticula() {                               // meridianos e paralelos discretos, como numa carta
    const {ctx, cam, L, A} = this, passo = 12, [x0, y0] = this.mundoDe(0, 0), [x1, y1] = this.mundoDe(L, A);
    ctx.strokeStyle = 'rgba(70,100,120,.09)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = Math.ceil(x0 / passo) * passo; x < x1; x += passo) { const p = Math.round(this.tela(x, 0)[0]) + .5; ctx.moveTo(p, 0); ctx.lineTo(p, A); }
    for (let y = Math.ceil(y0 / passo) * passo; y < y1; y += passo) { const p = Math.round(this.tela(0, y)[1]) + .5; ctx.moveTo(0, p); ctx.lineTo(L, p); }
    ctx.stroke();
  }
  contornoArma(a) {
    if (this._ca && this._ca.a === a) return this._ca.p;
    const p = new Path2D(), c = this.D.c;
    for (const i of this.armas[a].ids) for (let d = 0; d < 6; d++) {
      const j = this.pos.get((c.q[i] + VIZ[d][0]) + ',' + (c.r[i] + VIZ[d][1]));
      if (j === undefined || c.a[j] !== a) { p.moveTo(this.x[i] + CANTO[d][0], this.y[i] + CANTO[d][1]); p.lineTo(this.x[i] + CANTO[(d + 1) % 6][0], this.y[i] + CANTO[(d + 1) % 6][1]); }
    }
    this._ca = {a, p}; return p;
  }
  estrela(x, y, k) {
    if (k < 7.5 || k >= 40) return; const {ctx, dpr} = this, [px, py] = this.tela(x, y), r = lim(k * 0.42, 3, 7);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = COR.tinta; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, r * .38, 0, 7); ctx.fillStyle = COR.tinta; ctx.fill();
  }
  ladrilhos() {
    const {ctx, cam, L, A, dpr, D} = this, c = D.c, k = cam.k, [x0, y0] = this.mundoDe(-k, -k), [x1, y1] = this.mundoDe(L + k, A + k);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fade = lim((k - 22) / 10, 0, 1), txt = k >= 40, vis = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < this.n; i++) {
      const x = this.x[i], y = this.y[i]; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const [px, py] = this.tela(x, y), at = this.ativo[i], rar = COR.raridade[c.g[i]];
      ctx.globalAlpha = (txt ? 1 : fade) * (at ? (this.realce === -2 || this.realce === this.faixa[i] ? 1 : .25) : .5);
      if (!txt) { const im0 = this.imagem(i); if (im0) { const w = k * 1.2, h = w / (im0.naturalWidth / im0.naturalHeight || 1.33); ctx.drawImage(im0, px - w / 2, py - h / 2, w, h); } continue; }
      // de bem perto: miolo claro, a cor da lente vira a moldura
      ctx.beginPath(); for (let j = 0; j < 6; j++) ctx.lineTo(px + CANTO[j][0] * k * .78, py + CANTO[j][1] * k * .78); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.fill();
      const im = this.imagem(i), s = k * (txt ? 0.98 : 1.12), iy = py - (txt ? k * .16 : 0);
      if (im) { const ar = im.naturalWidth / im.naturalHeight || 1.33, w = s, h = s / ar; ctx.drawImage(im, px - w / 2, iy - h / 2, w, h); }
      else {                               // substituto: losango na cor da raridade
        const w = k * .30; ctx.beginPath(); ctx.moveTo(px, iy - w * .8); ctx.lineTo(px + w, iy); ctx.lineTo(px, iy + w * .8); ctx.lineTo(px - w, iy); ctx.closePath();
        ctx.fillStyle = rar; ctx.globalAlpha *= .9; ctx.fill(); ctx.globalAlpha /= .9;
        ctx.beginPath(); ctx.moveTo(px, iy - w * .34); ctx.lineTo(px + w * .42, iy); ctx.lineTo(px, iy + w * .34); ctx.lineTo(px - w * .42, iy); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
      }
      if (txt) { ctx.fillStyle = rar; ctx.fillRect(px - k * .2, py - k * .62, k * .4, Math.max(2, k * .045)); vis.push(i, px, py); }
    }
    if (vis.length) {                       // textos em duas passadas (uma por fonte) e nomes cortados em cache
      const fs = lim(k * .15, 8.5, 13), maxw = k * 1.22, kc = Math.round(k * 4);
      if (this._nk !== kc) { this._nk = kc; this._nomes = new Map(); }
      ctx.globalAlpha = 1; ctx.font = `600 ${fs}px "Barlow Condensed", sans-serif`; ctx.fillStyle = COR.tinta;
      for (let j = 0; j < vis.length; j += 3) {
        const i = vis[j]; let nome = this._nomes.get(i);
        if (nome === undefined) { nome = D.p[i]; if (ctx.measureText(nome).width > maxw) { let n = Math.max(3, Math.floor(nome.length * maxw / ctx.measureText(nome).width)); while (n > 3 && ctx.measureText(nome.slice(0, n) + '…').width > maxw) n--; nome = nome.slice(0, n).trimEnd() + '…'; } this._nomes.set(i, nome); }
        ctx.globalAlpha = this.ativo[i] ? 1 : .45; ctx.fillText(nome, vis[j + 1], vis[j + 2] + k * .36);
      }
      ctx.font = `500 ${fs * .95}px "Barlow", sans-serif`; ctx.fillStyle = COR.tinta2;
      for (let j = 0; j < vis.length; j += 3) { ctx.globalAlpha = this.ativo[vis[j]] ? 1 : .45; ctx.fillText(this.rotuloValor(vis[j]), vis[j + 1], vis[j + 2] + k * .36 + fs * 1.1); }
    }
    ctx.globalAlpha = 1;
  }
  rotuloValor(i) { let t = this._vtxt.get(i); if (t === undefined) { t = this.rotuloValor0(i); this._vtxt.set(i, t); } return t; }
  rotuloValor0(i) { const l = this.lente, v = this.valores[i]; return l.tipo === 'cat' ? (v == null ? '–' : l.nomes[v]) : v == null ? 'sem dado' : F.val(l, v, true); }
  rotulos() {
    const {ctx, cam, L, A, D} = this, k = cam.k, u = this.util(); this.caixas = [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // continentes: letras espaçadas, como nomes de regiões numa carta (as placas desviam deles)
    const ocup = [], fc = lim((30 - k) / 12, 0, 1);
    if (fc > 0) {
      ctx.globalAlpha = fc; const fs0 = lim(k * 2.5, 15, 34);
      this.conts.forEach((t, i) => {
        if (!t.n) return; const peq = t.n < 20, baixo = i === 1 || i === 2 || i === 3, fs = peq ? fs0 * .6 : fs0;
        const [px, py] = this.tela((t.x0 + t.x1) / 2, baixo ? t.y1 + (peq ? 2.4 : 3.4) : t.y0 - 3.2);
        ctx.font = `700 ${fs}px "Barlow Condensed", sans-serif`; try { ctx.letterSpacing = (fs * .3) + 'px'; } catch (e) {}
        const nome = D.cats[i].toUpperCase(), w = ctx.measureText(nome).width;
        ctx.strokeStyle = 'rgba(227,236,239,.95)'; ctx.lineWidth = 5; ctx.strokeText(nome, px, py); ctx.fillStyle = '#3F5566'; ctx.fillText(nome, px, py);
        ocup.push({x: px - w / 2 - 4, y: py - fs / 2 - 2, w: w + 8, h: fs + 4});
      });
      try { ctx.letterSpacing = '0px'; } catch (e) {}
      ctx.globalAlpha = 1;
    }
    // armas: plaquinha com nome e o número da lente (mediana da arma). Prioridade para quem movimenta mais dinheiro.
    const ordem = this.ordemArmas || (this.ordemArmas = this.armas.map((a, i) => [i, a.ids.reduce((s, j) => s + D.c.dolares[j], 0)]).sort((p, q) => q[1] - p[1]).map(p => p[0]));
    const comNum = k >= 8.5, comImg = k >= 15 && k < 46, fs = lim(k * 1.05, 10.5, 15);
    for (const ai of ordem) {
      const a = this.armas[ai], ancX = this.x[a.cap], ancY = this.y[a.cap], [px, py] = this.tela(ancX, ancY);
      if (px < -80 || px > L + 80 || py < -40 || py > A + 60) continue;
      if (a.n * k * k < 900 && ai !== this.armaSel) continue;            // país pequeno demais na tela
      const nome = D.armas[ai].toUpperCase(), res = this.resumoArma ? this.resumoArma[ai] : null;
      ctx.font = `700 ${fs}px "Barlow Condensed", sans-serif`; const wn = ctx.measureText(nome).width;
      let wv = 0, vtxt = ''; if (comNum && res && res.txt) { vtxt = res.txt; ctx.font = `600 ${fs * .92}px "Barlow", sans-serif`; wv = ctx.measureText(vtxt).width + 16; }
      const hi = comImg ? fs * 1.9 : 0, pad = 8, h = Math.max(fs + 9, hi + 4), w = wn + wv + pad * 2 + (hi ? hi + 4 : 0);
      const bx = Math.round(px - w / 2), by = Math.round(py - (k >= 22 ? k * 1.02 : lim(k * .9, 6, 14)) - h - 4);
      const cx = {x: bx - 3, y: by - 3, w: w + 6, h: h + 6};
      if (ocup.some(o => cx.x < o.x + o.w && cx.x + cx.w > o.x && cx.y < o.y + o.h && cx.y + cx.h > o.y)) continue;
      ocup.push(cx); this.caixas.push({x: bx, y: by, w, h, a: ai});
      const sel = ai === this.armaSel || ai === this.hoverA;
      // haste + placa
      ctx.beginPath(); ctx.moveTo(px - 4, by + h - .5); ctx.lineTo(px, by + h + 5); ctx.lineTo(px + 4, by + h - .5); ctx.fillStyle = sel ? COR.tinta : '#fff'; ctx.fill(); ctx.strokeStyle = COR.tinta; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(bx + .5, by + .5, w, h, 4); ctx.fillStyle = sel ? COR.tinta : 'rgba(255,255,255,.96)'; ctx.shadowColor = 'rgba(31,36,48,.18)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1.5; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.strokeStyle = COR.tinta; ctx.lineWidth = 1; ctx.stroke();
      let tx = bx + pad;
      if (hi) {
        const im = this.imagem(a.cap), rar = COR.raridade[D.c.g[a.cap]];
        if (im) ctx.drawImage(im, tx - 3, by + 2, hi * 1.2, hi * .9 * (im.naturalHeight / im.naturalWidth) * 1.33);
        else { const cy = by + h / 2, cxm = tx + hi / 2 - 2, r = hi * .32; ctx.beginPath(); for (let j = 0; j < 6; j++) ctx.lineTo(cxm + CANTO[j][0] * r, cy + CANTO[j][1] * r); ctx.closePath(); ctx.fillStyle = rar; ctx.fill(); }
        tx += hi + 4;
      }
      ctx.textAlign = 'left'; ctx.font = `700 ${fs}px "Barlow Condensed", sans-serif`; ctx.fillStyle = sel ? '#fff' : COR.tinta; ctx.fillText(nome, tx, by + h / 2 + 1);
      if (wv) {
        tx += wn + 7; if (res.cor) { ctx.fillStyle = res.cor; ctx.beginPath(); ctx.roundRect(tx, by + h / 2 - 4, 8, 8, 2); ctx.fill(); ctx.strokeStyle = 'rgba(31,36,48,.35)'; ctx.lineWidth = .75; ctx.stroke(); tx += 12; }
        ctx.font = `600 ${fs * .92}px "Barlow", sans-serif`; ctx.fillStyle = sel ? '#fff' : COR.tinta2; ctx.fillText(vtxt, tx, by + h / 2 + 1);
      }
      ctx.textAlign = 'center';
    }
  }
}
