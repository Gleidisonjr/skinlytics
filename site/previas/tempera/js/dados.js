'use strict';
/* Têmpera · dados: carrega o pacote e monta as matrizes (tintas) do tecido */
const T = window.T = {};
(() => {
  T.RAR = ['Consumidor', 'Industrial', 'Militar', 'Restrito', 'Secreto', 'Oculto', 'Contrabando', 'Faca ou luva'];
  T.MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  T.MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const j = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  const b = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); });
  const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  T.sem = sem;

  T.carrega = async () => {
    const [leve, buf, ana, cam] = await Promise.all([j('dados/skins_leve.json'), b('dados/serie_skins.bin'), j('dados/analises.json'), j('dados/cambio.json')]);
    const M = T.M = leve.meses.length, N = T.N = leve.skins.length, c = leve.campos, k = n => c.indexOf(n);
    T.meses = leve.meses; T.parcial = !!leve.ultimo_mes_parcial; T.ultimoDia = leve.ultimo_dia;
    T.cambio = Float32Array.from(cam.reais_por_dolar);
    const K = { id: k('id'), arma: k('arma'), nome: k('nome'), rar: k('raridade'), cat: k('categoria'), origem: k('origem'), estreia: k('estreia'), preco: k('preco'), din: k('dinheiro_12m'), ven: k('vendas_12m'), var1: k('variacao_1_ano'), vez3: k('vezes_3_mes'), rec: k('recorde'), recMes: k('recorde_mes'), ini: k('inicio'), desg: k('desgaste'), tipo: k('tipo') };
    T.skins = leve.skins.map((s, i) => {
      const o = { i }; for (const n in K) o[n] = s[K[n]];
      o.titulo = o.nome ? o.arma + ' | ' + o.nome : o.arma; o.busca = sem(o.titulo); o.rarN = T.RAR.indexOf(o.rar); return o;
    });
    T.porId = new Map(T.skins.map(s => [s.id, s]));
    const u = new Uint16Array(buf), P = T.P = new Float32Array(N * M), V = T.V = new Float32Array(N * M), D = T.D = new Float32Array(N * M);
    T.REP = new Uint8Array(N * M); T.ini = new Uint16Array(N); T.des = new Uint32Array(N + 1);
    let total = 0; for (let i = 0; i < N; i++) { T.ini[i] = T.skins[i].ini; T.des[i] = total; total += M - T.ini[i]; } T.des[N] = total; T.total = total;
    for (let i = 0; i < N; i++) {
      const ini = T.ini[i], de = T.des[i];
      for (let m = ini; m < M; m++) {
        const o = de + m - ini, q = u[o], v = u[total + o], d = u[2 * total + o], x = i * M + m;
        if (q) P[x] = Math.exp(q / 4000) / 1000;
        V[x] = Math.round(Math.expm1((v >> 1) / 2300)); T.REP[x] = v & 1; D[x] = Math.expm1(d / 3800);
      }
    }
    T.ana = {}; for (const a of ana.analises) T.ana[a.id] = a;
    T.tipica = T.ana['01'].destaque.valor;
  };

  /* fichas (fotos, lojas) e tintas de versão chegam depois, sob demanda */
  let pf = null;
  T.fichas = () => pf || (pf = j('dados/fichas.json').then(f => {
    const c = f.campos, K = {}; c.forEach((n, i) => K[n] = i);
    T.lojasNomes = ['Steam'].concat(f.lojas); T.diaLojas = f.dia_lojas;
    f.skins.forEach((r, i) => { const s = T.skins[i]; s.foto = r[K.foto] ? f.foto_prefixo + r[K.foto] : null; s.lojas = r[K.lojas]; s.nVersoes = r[K.versoes]; s.colecao = r[K.colecao]; s.vendasMes = r[K.vendas_mes]; s.faixa = r[K.faixa]; s.repetido = r[K.preco_repetido]; });
    T.temFichas = true; return true;
  }));
  const bins = {};
  T.bin = nome => bins[nome] || (bins[nome] = b('dados/tinta_' + nome + '.bin').then(a => (bins[nome + '!'] = new Uint8Array(a))));
  let pv = null;
  T.versoes = async s => {
    const idx = await (pv || (pv = j('dados/versoes.json')));
    const v = idx.skins[s.i], buf = await b('dados/versoes/' + String(v.bloco).padStart(2, '0') + '.bin');
    return v.versoes.map(([desgaste, tipo, ini, n, byte]) => {
      const p = new Uint16Array(buf.slice(byte, byte + 2 * n)), q = new Uint16Array(buf.slice(byte + 2 * n, byte + 4 * n));
      const preco = new Float32Array(T.M), vend = new Float32Array(T.M);
      for (let x = 0; x < n; x++) { if (p[x]) preco[ini + x] = Math.exp(p[x] / 4000) / 1000; vend[ini + x] = Math.round(Math.expm1((q[x] >> 1) / 2300)); }
      return { desgaste, tipo, ini, n, preco, vend };
    });
  };

  /* ---------- paletas (interpoladas em OKLab para não sujar o meio) ---------- */
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  const gam = c => Math.round(255 * Math.min(1, Math.max(0, c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055)));
  const lab = h => { const r = lin(parseInt(h.slice(1, 3), 16)), g = lin(parseInt(h.slice(3, 5), 16)), b = lin(parseInt(h.slice(5, 7), 16));
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const rgb = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)]; };
  const rampa = paradas => { const out = new Uint8Array(256 * 3), ps = paradas.map(([t, h]) => [t, lab(h)]);
    for (let x = 0; x < 256; x++) { const t = x / 255; let k = 1; while (k < ps.length - 1 && t > ps[k][0]) k++; const A = ps[k - 1], B = ps[k], f = Math.min(1, Math.max(0, (t - A[0]) / (B[0] - A[0])));
      const c = rgb([0, 1, 2].map(q => A[1][q] + (B[1][q] - A[1][q]) * f)); out[x * 3] = c[0]; out[x * 3 + 1] = c[1]; out[x * 3 + 2] = c[2]; }
    return out; };
  T.PARADAS = {
    div: [[0, '#0A2472'], [.22, '#1F55C4'], [.38, '#7FA8E8'], [.5, '#E3E5EA'], [.62, '#F6D980'], [.78, '#F2B01A'], [1, '#DB7A06']],
    divs: [[0, '#2E63CF'], [.25, '#7FA8E8'], [.5, '#E3E5EA'], [.62, '#F6D980'], [.78, '#F2B01A'], [1, '#DB7A06']],
    azul: [[0, '#EEF1F6'], [.35, '#A9C3EE'], [.7, '#2A62CF'], [1, '#0A2472']],
    ouro: [[0, '#F5F2EC'], [.3, '#F7E2A6'], [.6, '#F2B01A'], [.85, '#DE7A08'], [1, '#B5460F']],
  };
  T.LUT = {}; for (const n in T.PARADAS) T.LUT[n] = rampa(T.PARADAS[n]);
  const barras = {};
  T.css = n => { if (barras[n]) return barras[n]; const c = document.createElement('canvas'); c.width = 256; c.height = 1; const g = c.getContext('2d'), L = T.LUT[n]; for (let x = 0; x < 256; x++) { g.fillStyle = `rgb(${L[x * 3]},${L[x * 3 + 1]},${L[x * 3 + 2]})`; g.fillRect(x, 0, 1, 1); } return barras[n] = `url(${c.toDataURL()}) 0 0/100% 100% no-repeat`; };

  /* ---------- tintas: cada uma devolve uma matriz N × colunas, valores em 0..1 (−1 = sem dado) ---------- */
  const TIN = T.TINTAS = {
    ano: { nome: 'um ano antes', tit: 'preço contra um ano antes', esc: ['caiu à metade', 'igual', 'dobrou'], fala: ['subiu em um ano', 'caiu'], lut: 'div' },
    anoreal: { nome: 'um ano antes, em reais', tit: 'preço em reais contra um ano antes', esc: ['caiu à metade', 'igual', 'dobrou'], fala: ['subiu em reais', 'caiu'], lut: 'div', oculta: 1 },
    recorde: { nome: 'o próprio recorde', tit: 'preço contra o próprio recorde', esc: ['um quarto', 'metade', 'no recorde'], fala: ['perto do recorde', 'longe dele'], lut: 'div' },
    estreia: { nome: 'o 3º mês de vida', tit: 'preço contra o 3º mês de vida', esc: ['um quarto', 'igual', 'quatro vezes'], fala: ['vale mais que no começo', 'vale menos'], lut: 'div' },
    nasc: { nome: 'o mês de estreia', tit: 'preço contra o mês de estreia', esc: ['um quarto', 'igual', 'quatro vezes'], fala: ['acima da estreia', 'abaixo'], lut: 'div' },
    jan15: { nome: 'janeiro de 2015', tit: 'preço contra janeiro de 2015', esc: ['÷ 8', 'igual', '× 8'], fala: ['subiu desde 2015', 'caiu'], lut: 'div' },
    preco: { nome: 'preço do mês', tit: 'preço do mês, escala log', esc: null, fala: ['mais cara que a típica', 'mais barata'], lut: 'divs' },
    vendas: { nome: 'unidades vendidas', tit: 'unidades vendidas no mês, escala log', esc: ['10', '1,3 mil', '160 mil'], fala: null, fala1: '<b class="azul">Azul forte</b>: vende muito.', lut: 'azul' },
    dinheiro: { nome: 'dinheiro no mês', tit: 'dinheiro no mês, escala log', esc: null, fala: null, fala1: '<b class="ouro">Ouro forte</b>: muito dinheiro.', lut: 'ouro' },
    st: { nome: 'StatTrak × normal', tit: 'StatTrak contra a normal', esc: ['metade', 'igual', 'dobro'], fala: ['StatTrak mais cara', 'mais barata'], lut: 'div', bin: 'st' },
    fn: { nome: 'Nova de Fábrica × Testada', tit: 'Nova de Fábrica contra Testada em Campo', esc: ['÷ 8', 'igual', '× 8'], fala: ['a nova custa mais', 'custa menos'], lut: 'div', bin: 'fn' },
    sv: { nome: 'Souvenir × normal', tit: 'Souvenir contra a normal', esc: ['um quarto', 'igual', 'quatro vezes'], fala: ['Souvenir mais cara', 'mais barata'], lut: 'div', bin: 'sv' },
    cal12: { nome: 'mês do ano', tit: 'vendas do mês contra a média do ano', esc: ['−29%', 'média', '+41%'], fala: ['vende mais', 'vende menos'], lut: 'div', oculta: 1 },
    lojas: { nome: 'lojas', tit: 'preço pedido contra a mediana das seis', esc: ['−29%', 'igual', '+41%'], fala: ['loja mais cara', 'mais barata'], lut: 'div', oculta: 1 },
  };
  const cache = {};
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  T.precisa = tinta => { const d = TIN[tinta]; if (d.bin && !bins[d.bin + '!']) return T.bin(d.bin); if (tinta === 'lojas' && !T.temFichas) return T.fichas(); return null; };
  T.matriz = (tinta, brl) => {
    const d = TIN[tinta];
    if (tinta === 'anoreal') brl = true; else if (!/^(ano|recorde|estreia|nasc|jan15|preco|dinheiro)$/.test(tinta)) brl = false;
    const chave = tinta + (brl ? '$' : ''); if (cache[chave]) return cache[chave];
    const { N, M, P, V, D, ini, cambio } = T, L2 = Math.log2;
    const cols = tinta === 'cal12' ? 12 : tinta === 'lojas' ? 6 : M, t = new Float32Array(N * cols).fill(-1), c = brl ? cambio : null;
    const p = (i, m) => { const v = P[i * M + m]; return c ? v * c[m] : v; };
    const mat = { tinta, cols, t, lut: d.lut, mensal: cols === M, brl: !!c };
    if (tinta === 'ano' || tinta === 'anoreal') { for (let i = 0; i < N; i++) for (let m = ini[i] + 12; m < M; m++) { const a = p(i, m), q = p(i, m - 12); if (a > 0 && q > 0) t[i * M + m] = cl(.5 + L2(a / q) / 2); } }
    else if (tinta === 'recorde') { for (let i = 0; i < N; i++) { let r = 0; for (let m = ini[i]; m < M; m++) r = Math.max(r, p(i, m)); for (let m = ini[i]; m < M; m++) { const a = p(i, m); if (a > 0) t[i * M + m] = cl(1 + L2(a / r) / 2); } } }
    else if (tinta === 'estreia' || tinta === 'nasc' || tinta === 'jan15') {
      const div = tinta === 'jan15' ? 6 : 4;
      for (let i = 0; i < N; i++) { const m0 = tinta === 'estreia' ? ini[i] + 2 : tinta === 'nasc' ? ini[i] : 17; if (m0 >= M || m0 < ini[i]) continue; const q = p(i, m0); if (!(q > 0)) continue;
        for (let m = Math.min(m0, ini[i]); m < M; m++) { const a = p(i, m); if (a > 0 && (m >= m0 || tinta === 'jan15')) t[i * M + m] = cl(.5 + L2(a / q) / div); } } }
    else if (tinta === 'preco') { const med = T.tipica * (c ? c[M - 1] : 1); mat.med = med; for (let i = 0; i < N; i++) for (let m = ini[i]; m < M; m++) { const a = p(i, m); if (a > 0) t[i * M + m] = cl(.5 + Math.log10(a / med) / 4); } }
    else if (tinta === 'vendas') { for (let i = 0; i < N; i++) for (let m = ini[i]; m < M; m++) { const x = i * M + m; if (V[x] > 0 || P[x] > 0) t[x] = cl((Math.log10(1 + V[x]) - 1) / 4.2); } }
    else if (tinta === 'dinheiro') { for (let i = 0; i < N; i++) for (let m = ini[i]; m < M; m++) { const x = i * M + m; if (D[x] > 0 || P[x] > 0) t[x] = cl((Math.log10(1 + D[x] * (c ? c[m] : 1)) - (c ? 3.25 : 2.5)) / 3.5); } }
    else if (d.bin) { const B = bins[d.bin + '!'], div = tinta === 'st' ? 2 : tinta === 'fn' ? 6 : 4; for (let i = 0; i < N; i++) for (let m = ini[i]; m < M; m++) { const q = B[T.des[i] + m - ini[i]]; if (q) t[i * M + m] = cl(.5 + (q - 128) / 32 / div); } }
    else if (tinta === 'cal12') {
      /* vendas de cada mês ÷ média do ano, só anos cheios depois do 1º ano de vida */
      const a0 = +T.meses[0].slice(0, 4); mat.ini0 = true;
      for (let i = 0; i < N; i++) { const s = new Float64Array(12), n = new Uint8Array(12);
        for (let y = a0 + 1; y < +T.meses[M - 1].slice(0, 4); y++) { const j0 = (y - a0) * 12 - 7; if (j0 < ini[i] + 12 || j0 + 11 >= M - 1) continue; let tot = 0, ok = true; for (let q = 0; q < 12; q++) { const v = V[i * M + j0 + q]; if (!(v > 0)) ok = false; tot += v; } if (!ok || tot < 240) continue;
          for (let q = 0; q < 12; q++) { s[q] += L2(V[i * M + j0 + q] / (tot / 12)); n[q]++; } }
        for (let q = 0; q < 12; q++) if (n[q]) t[i * 12 + q] = cl(.5 + s[q] / n[q]); } }
    else if (tinta === 'lojas') { mat.ini0 = true; mat.bruto = new Float32Array(N * 6);
      for (let i = 0; i < N; i++) { const s = T.skins[i], l = s.lojas; if (!l) continue; const v = [s.preco].concat(l.slice(0, 5)), ok = v.filter(x => x > 0).sort((a, b) => a - b); if (ok.length < 3) continue;
        const med = ok.length % 2 ? ok[(ok.length - 1) / 2] : Math.sqrt(ok[ok.length / 2 - 1] * ok[ok.length / 2]);
        for (let q = 0; q < 6; q++) if (v[q] > 0) { t[i * 6 + q] = cl(.5 + L2(v[q] / med)); mat.bruto[i * 6 + q] = v[q]; } } }
    return cache[chave] = mat;
  };
})();
