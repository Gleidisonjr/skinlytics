/* Skinlytics · Tinta fresca · as 28 perguntas como arranjos da mesma tinta.
   Cada vista calcula, para um mês inteiro, a posição normalizada (u, v) de cada gota. */
'use strict';
T.montaVistas = function () {
  const lg = Math.log10;
  const b = s => '<b>' + s + '</b>';
  const rar = k => '<i class="r' + k + '">' + T.RAR[k].n + '</i>';
  const nomeLimpo = s => s.replace(' | ', ' ');

  /* ---------- escalas ---------- */
  const DOM = { preco: { usd: [0.02, 3000], brl: [0.06, 20000] }, loja: { usd: [0.02, 15000], brl: [0.06, 100000] } };
  const dom = k => DOM[k || 'preco'][T.moeda];
  function sPreco(p, m, k) { const d = dom(k); return (lg(p * T.cambioDe(m)) - lg(d[0])) / (lg(d[1]) - lg(d[0])); }
  function ticksPreco(k) {
    const d = dom(k), out = [];
    for (let e = -2; e <= 5; e++) for (const f of [1, 3]) { const v = f * Math.pow(10, e); if (v >= d[0] * 0.99 && v <= d[1] * 1.01) out.push({ p: (lg(v) - lg(d[0])) / (lg(d[1]) - lg(d[0])), t: T.dinCurto(+v.toPrecision(2)), forte: f === 1 }); }
    return out;
  }
  const SILL = 0.075, UMAX = 1000000;
  function sVendas(u) { return u >= 10 ? SILL + (1 - SILL) * (lg(u) - 1) / (lg(UMAX) - 1) : 0.012 + (SILL - 0.024) * u / 10; }
  const ticksVendas = () => [10, 100, 1000, 10000, 100000, 1000000].map(v => ({ p: sVendas(v), t: v >= 1e6 ? '1 milhão' : v >= 1000 ? (v / 1000) + ' mil' : String(v), forte: true }));
  function sLog(v, a, z) { return (lg(v) - lg(a)) / (lg(z) - lg(a)); }
  function ticksVezes(a, z, lista) { return lista.filter(v => v >= a && v <= z).map(v => ({ p: sLog(v, a, z), t: v === 1 ? 'igual' : String(v).replace('.', ',') + '×', forte: true })); }
  const rDin = d => Math.sqrt(d) / 30;

  /* ---------- frases ---------- */
  function converte(txt) { // "US$ 1.775" → moeda escolhida (câmbio do último mês)
    if (T.moeda === 'usd') return txt;
    return txt.replace(/US\$\s?([\d.]+(?:,\d+)?)( mil(?:hões|hão)?| bilh(?:ão|ões))?/g, (_, n, mult) => {
      let v = parseFloat(n.replace(/\./g, '').replace(',', '.'));
      if (mult) v *= /bilh/.test(mult) ? 1e9 : /milh/.test(mult) ? 1e6 : 1e3;
      return T.din(v, T.ULT);
    });
  }
  function negrita(txt) {
    if (txt.includes(' | ')) txt = txt.replace(/^([^:]{3,70}?)( \([^)]*\))?:/, '<b>$1</b>$2:');
    return converte(nomeLimpo(txt)).replace(/(\d[\d.]*) unidades/, '<b>$1</b> unidades').replace(/((?:US\$|R\$)[\s\u00a0]?[\d.]+(?:,\d+)?(?:\s(?:mil(?:hões|hão)?|bilh(?:ão|ões)))?|\d[\d.]*(?:,\d+)?\s?%|\d[\d.]*(?:,\d+)?\svezes)/g, '<b>$1</b>');
  }
  const resp = id => negrita(T.A[id].resposta);
  const serie = (id, k) => T.A[id].dados.series[k].valores;
  const emMes = m => (m === T.ULT ? 'Em ' : 'Em ') + b(T.mesNome(m));

  /* ---------- peças comuns ---------- */
  function vivo(i, m) { return T.P[i * T.M + m] > 0; }
  function topDecil(m) { // limiar de dinheiro das 10% que mais giram no mês
    const v = []; for (let i = 0; i < T.N; i++) if (vivo(i, m)) v.push(T.D[i * T.M + m]);
    v.sort((x, y) => y - x); return v[Math.max(0, Math.floor(v.length / 10) - 1)] || 0;
  }
  const eixoPreco = (titulo, k) => ({ titulo, ticks: ticksPreco(k), tipo: 'preco' });

  function nuvem(extra) {
    return Object.assign({
      tipo: 'nuvem', tempo: true, mes0: () => T.CHEIO, teto: 'u', sill: true, rastros: true,
      calc(m, o) {
        const { N, M, P, U, D, REP } = T, lim = this.acende ? topDecil(m) : 0;
        for (let i = 0; i < N; i++) {
          const p = P[i * M + m];
          if (!(p > 0)) { o.u[i] = NaN; continue; }
          const un = U[i * M + m];
          o.u[i] = sPreco(p, m); o.v[i] = sVendas(un); o.r[i] = rDin(D[i * M + m]);
          o.oco[i] = (un < 10 || REP[i * M + m]) ? 1 : 0;
          o.a[i] = this.acende && D[i * M + m] < lim ? 0.16 : 1;
        }
      },
      eixos() { return { u: eixoPreco('custa mais'), v: { titulo: 'vende mais', ticks: ticksVendas(), nota: 'unidades no mês' } }; },
    }, extra);
  }

  /* antes × agora: na horizontal o preço de antes; na vertical, quantas vezes ele virou. A linha é o empate. */
  function par(extra) {
    return Object.assign({
      tipo: 'par', tempo: false, mes0: () => T.ULT, igual: true, dominio: 'preco', acima: 'vale mais', abaixo: 'vale menos', vz: [0.1, 10],
      calc(m, o) {
        const { N, M, D } = T, ab = [0, 0]; this.nFora = 0;
        for (let i = 0; i < N; i++) {
          ab[0] = ab[1] = 0; this.ab(i, m, ab);
          if (!(ab[0] > 0 && ab[1] > 0)) { o.u[i] = NaN; continue; }
          o.u[i] = Math.max(0, Math.min(1, sPreco(ab[0], this.mesA ? this.mesA(i, m) : m, this.dominio)));
          const cz = this.semCambio ? 1 : T.cambioDe(m) / T.cambioDe(this.mesA ? this.mesA(i, m) : m);
          const rz = ab[1] / ab[0] * cz;
          if (this.fora && (rz < this.vz[0] || rz > this.vz[1])) { o.u[i] = NaN; this.nFora = (this.nFora || 0) + 1; continue; }
          o.v[i] = Math.max(-0.015, Math.min(1.015, sLog(rz, this.vz[0], this.vz[1])));
          o.r[i] = this.tempo ? rDin(D[i * M + m]) : rDin(T.skins[i].d12 / 12);
          o.oco[i] = 0; o.a[i] = 1;
        }
      },
      vIgual() { return sLog(1, this.vz[0], this.vz[1]); },
      vDe(r) { return sLog(r, this.vz[0], this.vz[1]); },
      eixos() { return { u: eixoPreco(this.tA, this.dominio), v: { titulo: this.tB, ticks: ticksVezes(this.vz[0], this.vz[1], this.marcasV || [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000]) } }; },
    }, extra);
  }

  function montes(extra) {
    return Object.assign({
      tipo: 'montes', tempo: false, mes0: () => T.ULT, dominio: 'preco',
      valor(i, m) { return T.P[i * T.M + m]; },
      escala(v, m) { return sPreco(v, m, this.dominio); },
      raio(i, m) { return this.tempo ? rDin(T.D[i * T.M + m]) : rDin(T.skins[i].d12 / 12); },
      faixas(m) { // centro e largura de cada pote (0 a 1), com peso opcional
        const gs = this.grupos(m), tot = gs.reduce((t, x) => t + (x.peso || 1), 0); let ac = 0;
        return gs.map(x => { const w = (x.peso || 1) / tot, c = ac + w / 2; ac += w; return { c, w }; });
      },
      calc(m, o) {
        const N = T.N, fx = this.faixas(m);
        for (let i = 0; i < N; i++) {
          const g = this.grupo(i, m), val = g < 0 ? 0 : this.valor(i, m);
          if (!(val > 0)) { o.u[i] = NaN; continue; }
          o.g[i] = g; o.u[i] = fx[g].c; o.v[i] = Math.max(0, Math.min(1, this.escala(val, m))); o.r[i] = this.raio(i, m); o.oco[i] = 0; o.a[i] = 1;
        }
      },
      eixos() { return { u: { titulo: '', ticks: [] }, v: eixoPreco('custa mais', this.dominio) }; },
    }, extra);
  }

  function fila(extra) {
    return Object.assign({
      tipo: 'fila', tempo: false, mes0: () => T.ULT, rmax: 13,
      calc(m, o) {
        const N = T.N, vals = new Float64Array(N), ord = [];
        for (let i = 0; i < N; i++) { const x = this.valor(i, m); vals[i] = x; if (x > 0) ord.push(i); else o.u[i] = NaN; }
        ord.sort((x, y) => vals[y] - vals[x] || x - y);
        const L = T.cena.filaLay(), K = L.K, base = L.base, teto = (vals[ord[0]] || 1) / L.vmax;
        for (let k = 0; k < ord.length; k++) {
          const i = ord[k];
          o.u[i] = k + 1;                       // posição na fila; a cena converte em tela
          o.v[i] = base + (1 - base) * vals[i] / teto;   // escala linear: a altura é o valor
          o.r[i] = this.tempo ? rDin(T.D[i * T.M + m]) : rDin(T.skins[i].d12 / 12); o.oco[i] = 0; o.a[i] = k < K ? 1 : 0.16;
          if (k >= K) o.r[i] = Math.min(o.r[i], 4.2); else o.r[i] = Math.max(o.r[i], 6.5);
        }
        o.base = base;
        o.teto = teto;
        o.ordem = ord; o.vals = vals;
      },
    }, extra);
  }

  /* ---------- as vistas ---------- */
  const V = {}, X = () => T.extra;
  const maisDe = (lista, m) => { let k = -1, mx = -1; for (let i = 0; i < T.N; i++) { const x = lista[i * T.M + m]; if (x > mx) { mx = x; k = i; } } return k; };
  const tresSig = v => v >= 1e6 ? (v / 1e6).toFixed(2).replace('.', ',') + ' milhão' : v >= 1e4 ? Math.round(v / 1e3) + ' mil' : v >= 1e3 ? (v / 1e3).toFixed(1).replace('.', ',') + ' mil' : T.num(v);

  V['01'] = nuvem({ curto: 'preço e venda', frase(m) {
    return emMes(m) + ', metade das versões custava menos de ' + b(T.din(serie('01', 0)[m], m)) + '; um quarto passava de ' + b(T.din(serie('01', 2)[m], m)) + '.'; } });
  V['02'] = nuvem({ curto: 'concentração', acende: true, frase(m) {
    return 'Sim: ' + (m === T.ULT ? 'em ' : 'em ') + b(T.mesNome(m)) + ', 10% das versões ficaram com ' + b(T.pct(serie('02', 0)[m])) + ' do dinheiro. São as gotas acesas.'; } });
  V['03'] = nuvem({ curto: 'por mês', dizMes: true, frase(m) {
    const s = serie('03', 0); let rec = 0; for (let k = 0; k <= T.CHEIO; k++) if (s[k] > s[rec]) rec = k;
    if (m === T.ULT && T.ULT !== T.CHEIO) return b(T.din(s[m], m)) + ' em ' + T.mesLongo(m) + ', mês que vai só até o dia 23. Não compare com mês cheio.';
    return b(T.din(s[m], m)) + ' em ' + T.mesLongo(m) + '. ' + (m === rec ? 'É o recorde.' : 'O recorde foi ' + T.mesLongo(rec) + ', com ' + b(T.din(s[rec], rec)) + '.'); } });
  V['24'] = nuvem({ curto: 'marcos', marcos: true, mes0: () => T.mesIx['2025-12'],
    frase(m, est) {
      const it = T.A['24'].dados.itens[est.k == null ? 11 : est.k]; if (!it) return resp('24');
      const de = T.mesNome(T.mesIx[it.de]), ate = T.mesNome(T.mesIx[it.ate]), sobe = x => (x >= 0 ? 'subiu ' : 'caiu ') + b(T.pct(x));
      return b(it.nome) + ': de ' + de + ' a ' + ate + ', a ' + rar(5) + ' típica ' + sobe(it.ocultas) + ' e as outras ' + (it.outras >= 0 ? 'subiram ' : 'caíram ') + b(T.pct(it.outras)) + '.'; } });
  V['28'] = nuvem({ curto: 'calendário', calendario: true, tempo: false, mes0: () => T.CHEIO, rastros: false, frase() { return resp('28'); } });

  /* filas */
  const des = c => X().desgastes[c % 10] + (c >= 10 ? ' StatTrak' : '');
  const primeiro = (lista) => { let k = -1; for (let i = 0; i < T.N; i++) if (lista[i] && (k < 0 || lista[i][0] > lista[k][0])) k = i; return k; };
  V['04'] = fila({ curto: 'mais caras', eixo: 'preço na Steam', teto: 'v',
    valor(i) { const x = X().fila04[i]; return x ? x[0] : 0; }, rot: v => T.din(v, T.ULT),
    versao(i) { return des(X().fila04[i][1]); },
    frase() { const k = primeiro(X().fila04), x = X().fila04[k]; return b(T.skins[k].rot) + ' (' + des(x[1]) + '): ' + b(T.din(x[0], T.ULT)) + ' na Steam, que não mostra preço acima de uns ' + T.din(2000, T.ULT) + '.'; } });
  V['05'] = fila({ curto: 'mais vendidas', eixo: 'unidades no mês', tempo: true, mes0: () => T.ULT,
    valor(i, m) { return T.P[i * T.M + m] > 0 ? T.U[i * T.M + m] : 0; }, rot: v => tresSig(v),
    frase(m) { if (m === T.ULT) return resp('05').replace('dezembro de 2026.', 'dezembro de 2026, mês ainda incompleto.');
      const k = maisDe(T.U, m); return b(T.skins[k].rot) + ': cerca de ' + b(tresSig(T.U[k * T.M + m])) + ' unidades em ' + T.mesLongo(m) + '.'; } });
  V['06'] = fila({ curto: 'maior giro', eixo: 'dinheiro no mês', tempo: true, mes0: () => T.ULT,
    valor(i, m) { return T.D[i * T.M + m]; }, rot: (v, m) => T.din(+v.toPrecision(3), m), rotEixo: (v, m) => T.dinCurto(Math.round(v * T.cambioDe(m))),
    frase(m) { if (m === T.ULT) return resp('06').replace('dezembro de 2026.', 'dezembro de 2026, mês ainda incompleto.');
      const k = maisDe(T.D, m); return b(T.skins[k].rot) + ': cerca de ' + b(T.din(+T.D[k * T.M + m].toPrecision(3), m)) + ' em ' + T.mesLongo(m) + '.'; } });
  V['08'] = fila({ curto: 'maiores altas', eixo: 'vezes o preço do 3º mês',
    valor(i) { const x = X().fila08[i]; return x ? x[0] : 0; }, rot: v => (v >= 10 ? Math.round(v) : v.toFixed(1).replace('.', ',')) + '×',
    versao(i) { return des(X().fila08[i][1]); },
    frase() { const k = primeiro(X().fila08), x = X().fila08[k];
      return b(T.skins[k].rot) + ' (' + des(x[1]) + '): de ' + T.din(x[2], T.ULT) + ' para ' + T.din(x[3], T.ULT) + ', ' + b(T.vezes(x[0])) + ' o preço do 3º mês.'; } });
  V['09'] = fila({ curto: 'campeã do ano', eixo: 'alta no ano', tempo: true, porAno: true, mes0: () => T.ULT,
    lista(m) { return X().fila09[String(Math.max(2014, T.ano(m)))]; },
    valor(i, m) { const x = this.lista(m)[i]; return x && x[0] > 0 ? x[0] : 0; }, rot: v => '+' + T.pct(v, 0),
    versao(i, m) { return des(this.lista(m)[i][1]); },
    frase(m) { const a = String(Math.max(2014, T.ano(m))), it = T.A['09'].dados.grupos[a].itens[0];
      return 'Em ' + b(a) + ', ' + b(nomeLimpo(it.nome)) + ' (' + it.desgaste + '): de ' + T.din(it.preco_inicial, m) + ' para ' + b(T.din(it.preco_final, m)) + '.'; },
    cita(m) { const it = T.A['09'].dados.grupos[String(Math.max(2014, T.ano(m)))].itens[0]; return [T.porId[it.skin]]; } });
  V['23'] = fila({ curto: 'as mais caras', eixo: 'menor anúncio nas lojas', dominio: 'loja',
    valor(i) { const x = X().fila23[i]; return x ? x[0] : 0; }, rot: v => T.din(v, T.ULT),
    versao(i) { return des(X().fila23[i][1]); }, frase() { return resp('23'); } });

  /* antes × agora */
  const tip = (r, t) => ({ r, t: t + ': ' + (r >= 1 ? '' : '') + String(+r.toFixed(2)).replace('.', ',') + '×' });
  V['07'] = par({ curto: 'desde a estreia', tempo: true, tA: 'preço no 3º mês', tB: 'vezes o preço do 3º mês', vz: [0.01, 1000], rastros: true,
    mesA(i) { return T.nas[i] + 2; },
    ab(i, m, o) { const n = T.nas[i]; if (n < 0 || m < n + 2) return; o[0] = T.P[i * T.M + n + 2]; o[1] = T.P[i * T.M + m]; },
    linhas(m) { return m === T.ULT ? [tip(T.A['07'].destaque.valor, 'a típica')] : []; },
    frase(m) { if (m === T.ULT) return resp('07') + ' Abaixo da linha, perdeu.';
      let n = 0, c = 0; const o = [0, 0]; for (let i = 0; i < T.N; i++) { o[0] = o[1] = 0; this.ab(i, m, o); if (o[0] > 0 && o[1] > 0) { n++; if (o[1] < o[0]) c++; } }
      return emMes(m) + ', ' + b(T.pct(c / Math.max(1, n), 0)) + ' das skins valiam menos que no próprio 3º mês.'; } });
  V['11'] = par({ curto: 'um ano depois', tempo: true, tA: 'preço 12 meses antes', tB: 'vezes o preço de um ano antes', taxa: true, vz: [0.1, 30], mes0: () => T.ULT,
    mesA(i, m) { return Math.max(0, m - 12); },
    ab(i, m, o) { if (m < 12) return; o[0] = T.P[i * T.M + m - 12]; o[1] = T.P[i * T.M + m]; },
    linhas(m) { const x = serie('11', 2)[m]; return x == null ? [] : [tip(1 + x, 'a típica')]; },
    frase(m) { const s = serie('11', 0)[m]; if (s == null) return 'A conta precisa de um ano de preço: começa em agosto de 2014.';
      return emMes(m) + ', ' + b(T.pct(s)) + ' tinham subido em um ano; só ' + b(T.pct(serie('11', 1)[m])) + ' dariam lucro depois da taxa de 15% da Steam.'; } });
  V['10'] = par({ curto: 'ano a ano', tempo: true, porAno: true, anos: true, tA: 'preço em dezembro do ano anterior', tB: 'vezes esse preço', vz: [0.1, 30], mes0: () => T.ULT,
    base(m) { return T.mesIx[(T.ano(m) - 1) + '-12']; }, mesA(i, m) { const k = this.base(m); return k == null ? m : k; },
    ab(i, m, o) { const k = this.base(m); if (k == null) return; o[0] = T.P[i * T.M + k]; o[1] = T.P[i * T.M + m]; },
    linhas(m) { const d = T.A['10'].dados, k = d.categorias.indexOf(String(T.ano(m))); return k >= 0 && +T.meses[m].slice(5) === 12 ? [tip(1 + d.series[0].valores[k], 'a típica')] : []; },
    frase(m) { const d = T.A['10'].dados, a = String(Math.max(2014, T.ano(m))), k = d.categorias.indexOf(a), v = d.series[0].valores;
      let mel = 0, pio = 0; v.forEach((x, j) => { if (x > v[mel]) mel = j; if (x < v[pio]) pio = j; });
      const f = 'Em ' + b(a) + ' a versão típica ' + (v[k] >= 0 ? 'subiu ' : 'caiu ') + b(T.pct(v[k])) + (k === mel ? ': foi o melhor ano.' : k === pio ? ': foi o pior ano.' : '.');
      return f + (k === pio ? ' O melhor foi ' + d.categorias[mel] + ', com alta de ' + b(T.pct(v[mel])) + '.' : k === mel ? ' O pior foi ' + d.categorias[pio] + ', com queda de ' + b(T.pct(v[pio])) + '.' : ' ' + b(T.pct(d.series[1].valores[k])) + ' das versões subiram.'); } });
  V['12'] = par({ curto: 'longe do recorde', tempo: true, tA: 'recorde até o mês', tB: 'parte do próprio recorde', acima: 'no recorde', abaixo: 'abaixo do recorde', vz: [0.01, 1.6], semCambio: true,
    ab(i, m, o) { o[0] = T.recordeAte()[i * T.M + m]; o[1] = T.P[i * T.M + m]; },
    linhas(m) { return [tip(1 + serie('12', 0)[m], 'a típica')]; },
    frase(m) { return emMes(m) + ', a versão típica estava ' + b(T.pct(serie('12', 0)[m])) + ' abaixo do próprio recorde; ' + b(T.pct(serie('12', 1)[m])) + ' valiam menos da metade dele.'; } });
  V['25'] = par({ curto: 'ressaca da estreia', tA: 'preço na estreia', tB: 'vezes esse preço, um ano depois', vz: [0.03, 30],
    mesA(i) { return Math.max(0, T.nas[i]); },
    calc(m, o) { // cada skin no seu próprio calendário
      const { N, M, P, nas } = T;
      for (let i = 0; i < N; i++) { const n = nas[i]; if (n < 0 || n + 12 >= M || !(P[i * M + n + 12] > 0)) { o.u[i] = NaN; continue; }
        o.u[i] = sPreco(P[i * M + n], n); o.v[i] = Math.max(-0.015, Math.min(1.015, sLog(P[i * M + n + 12] / P[i * M + n] * T.cambioDe(n + 12) / T.cambioDe(n), 0.03, 30))); o.r[i] = rDin(T.skins[i].d12 / 12); o.oco[i] = 0; o.a[i] = 1; } },
    linhas() { return [tip(T.A['25'].destaque.valor, 'a típica')]; },
    frase() { return resp('25') + ' Quase toda gota fica abaixo da linha.'; } });
  V['19'] = par({ curto: 'em reais', tempo: true, vz: [0.05, 300], tA: 'preço em janeiro de 2015', tB: 'vezes esse preço', acima: 'vale mais', abaixo: 'vale menos', mes0: () => T.ULT,
    mesA() { return T.mesIx['2015-01']; },
    ab(i, m, o) { const k = T.mesIx['2015-01'], p0 = T.P[i * T.M + k], p = T.P[i * T.M + m]; if (!(p0 > 0 && p > 0) || m < k) return; o[0] = p0; o[1] = p; },
    linhas(m) { return m < T.mesIx['2015-01'] ? [] : [tip(serie('19', 1)[m], 'a típica em dólar'), tip(serie('19', 0)[m], 'em real')]; },
    frase(m) { if (m < T.mesIx['2015-01']) return 'A conta começa em janeiro de 2015.';
      return 'De janeiro de 2015 a ' + T.mesNome(m) + ', a versão típica foi a ' + b(T.vezes(serie('19', 1)[m])) + ' o preço em dólar e a ' + b(T.vezes(serie('19', 0)[m])) + ' em real.' + (T.moeda === 'usd' ? ' Troque para R$ e veja a tinta subir.' : ''); } });
  const parFixo = (lista, tA, tB, id, extra) => par(Object.assign({ tA, tB, semCambio: true, ab(i, m, o) { const x = X()[lista][i]; if (x) { o[0] = x[0]; o[1] = x[1]; } },
    linhas() { return [tip(T.A[id].destaque.valor, 'a típica')]; }, frase() { return resp(id); } }, extra));
  V['17'] = parFixo('stattrak', 'preço da normal', 'vezes o preço da normal', '17', { curto: 'StatTrak', acima: 'StatTrak custa mais', abaixo: 'custa menos', vz: [0.3, 30] });
  V['18'] = parFixo('nova', 'preço da Testada em Campo', 'vezes esse preço, na Nova de Fábrica', '18', { curto: 'Nova de Fábrica', acima: 'a nova custa mais', abaixo: 'custa menos', vz: [0.3, 300] });
  V['26'] = parFixo('souvenir', 'preço da normal', 'vezes o preço da normal', '26', { curto: 'Souvenir', acima: 'Souvenir custa mais', abaixo: 'custa menos', vz: [0.1, 300] });
  V['20'] = par({ curto: 'Steam × lojas', dominio: 'loja', tA: 'preço na Steam', tB: 'menor anúncio ÷ preço na Steam', acima: 'a loja pede mais que a Steam', teto: 'u', vz: [0.4, 2.5], marcasV: [0.5, 0.7, 1, 1.5, 2], fora: true, rk: 0.5, rmax: 9, rmin: 1.6, tinta: 0.42, forte: true, semCambio: true,
    abaixo() { if (this.pAb == null) { let n = 0, c = 0; const o = [0, 0]; for (let i = 0; i < T.N; i++) { o[0] = o[1] = 0; this.ab(i, 0, o); if (o[0] > 0 && o[1] > 0) { n++; if (o[1] < o[0]) c++; } } this.pAb = c / Math.max(1, n); }
      return 'abaixo da linha, a loja pede menos: ' + T.pct(this.pAb, 0) + ' das skins'; },
    ab(i, m, o) { const l = X().lojas[i]; if (!l) return; let mn = Infinity; for (const x of l) if (x && x < mn) mn = x; if (mn < Infinity) { o[0] = T.P[i * T.M + T.ULT]; o[1] = mn; } },
    frase() { return resp('20'); } });
  V['21'] = par({ curto: 'entre lojas', dominio: 'loja', tA: 'preço na loja mais barata', tB: 'loja mais cara ÷ mais barata', acima: 'quanto a mais na loja mais cara', abaixo: '', vz: [0.8, 30], semCambio: true,
    ab(i, m, o) { const l = X().lojas[i]; if (!l) return; let mn = Infinity, mx = 0, n = 0; for (const x of l) if (x) { n++; if (x < mn) mn = x; if (x > mx) mx = x; } if (n > 1) { o[0] = mn; o[1] = mx; } },
    linhas() { return [tip(1 + T.A['21'].destaque.valor, 'a típica')]; },
    frase() { return resp('21'); } });

  /* montes */
  const grRar = i => Math.min(6, T.skins[i].rar === 7 ? 5 : T.skins[i].rar);
  V['16'] = montes({ curto: 'fatia do dinheiro', tempo: true, mes0: () => T.ULT,
    grupos(m) { return T.RAR.slice(0, 7).map((r, k) => ({ nome: r.n, cor: k, cab: T.pct(serie('16', k)[m] || 0, 0), sub: k === 0 ? 'do dinheiro' : '' })); },
    grupo: grRar,
    frase(m) { let k = 0; for (let j = 1; j < 7; j++) if ((serie('16', j)[m] || 0) > (serie('16', k)[m] || 0)) k = j;
      if (m === T.ULT) return rar(6) + ': ' + negrita(T.A['16'].resposta.replace(/^[^:]+:\s*/, ''));
      return rar(k) + ': ' + b(T.pct(serie('16', k)[m], 0)) + ' do dinheiro em ' + T.mesNome(m) + '.'; } });
  V['15'] = montes({ curto: 'quem valorizou', tempo: true, mes0: () => T.ULT,
    grupos(m) { return T.RAR.slice(0, 7).map((r, k) => { const x = serie('15', k + 1)[m]; return { nome: r.n, cor: k, cab: x && m >= T.mesIx['2015-01'] ? x.toFixed(2).replace('.', ',') + '×' : '', marca: x ? sLog(x, 0.05, 300) : null }; }); },
    grupo: grRar,
    valor(i, m) { const k = T.mesIx['2015-01'], p0 = T.P[i * T.M + k], p = T.P[i * T.M + m]; return p0 > 0 && p > 0 && m >= k ? p / p0 : 0; },
    escala(v) { return sLog(v, 0.05, 300); },
    eixos() { return { u: { titulo: '', ticks: [] }, v: { titulo: 'vezes o preço de jan 2015', ticks: ticksVezes(0.05, 300, [0.1, 0.3, 1, 3, 10, 30, 100]) } }; },
    frase(m) { if (m < T.mesIx['2015-01'] + 1) return 'A conta começa em janeiro de 2015: dê play.';
      let k = 1; for (let j = 2; j <= 7; j++) if (serie('15', j)[m] > serie('15', k)[m]) k = j;
      return rar(k - 1) + ': em ' + T.mesNome(m) + ' a versão típica valia ' + b(T.vezes(serie('15', k)[m])) + ' o preço de janeiro de 2015.'; } });
  V['13'] = montes({ curto: 'idade',
    grupos() { const d = T.A['13'].dados; return d.categorias.map((c, k) => ({ nome: c, cab: T.din(d.series[0].valores[k], T.ULT), sub: k === 0 ? 'preço típico' : '', marca: sPreco(d.series[0].valores[k], T.ULT) })).reverse(); },
    grupo(i) { const a = (T.ULT - T.nas[i]) / 12; return a >= 8 ? 0 : a >= 5 ? 1 : a >= 2 ? 2 : 3; },
    frase() { return resp('13'); } });
  V['14'] = montes({ curto: 'estreias', tempo: true, mes0: () => T.ULT,
    grupos() { const d = T.A['14'].dados; return d.categorias.map((c, k) => ({ nome: c, cab: String(d.series[1].valores[k]), sub: k === 0 ? 'skins novas' : '' })); },
    grupo(i) { return T.ano(Math.max(0, T.nas[i])) - 2013; },
    frase() { return resp('14'); } });
  V['27'] = montes({ curto: 'por arma',
    prep() { if (this.mapa) return; const it = T.A['27'].dados.itens; this.topo = it.slice(0, 9); this.mapa = {}; this.topo.forEach((x, k) => this.mapa[x.arma] = k);
      const r = it.slice(9); this.resto = { n: r.length, valor: r.reduce((t, x) => t + x.valor, 0) }; },
    grupos() { this.prep(); return this.topo.map((x, k) => ({ nome: x.nome.replace(' Knife', ''), cab: T.dinCurto(Math.round(x.valor * T.cambioDe(T.ULT) / 1e6) * 1e6), sub: k === 0 ? 'em 12 meses' : '' }))
      .concat([{ nome: 'as outras ' + this.resto.n + ' armas', peso: 3.4, cab: T.dinCurto(Math.round(this.resto.valor * T.cambioDe(T.ULT) / 1e6) * 1e6) }]); },
    grupo(i) { this.prep(); const k = this.mapa[T.skins[i].arma]; return k == null ? 9 : k; },
    frase() { return resp('27'); } });
  V['22'] = montes({ curto: 'a mais barata', dominio: 'loja',
    ordem: [1, 0, 4, 2, 3], // CSFloat, Skinport, LIS-SKINS, Market.CSGO, Waxpeer (ordem da análise)
    grupos() { const d = T.A['22'].dados; return d.categorias.map((c, k) => ({ nome: c, cab: T.pct(d.series[0].valores[k], 0), sub: k === 0 ? 'das vezes' : '' })); },
    grupo(i) { const l = X().lojas[i]; if (!l) return -1; let k = -1; for (let j = 0; j < 5; j++) if (l[j] && (k < 0 || l[j] < l[k])) k = j; return k < 0 ? -1 : this.ordem.indexOf(k); },
    valor(i) { const l = X().lojas[i]; let mn = Infinity; for (const x of l) if (x && x < mn) mn = x; return mn < Infinity ? mn : 0; },
    eixos() { return { u: { titulo: '', ticks: [] }, v: eixoPreco('menor anúncio', 'loja') }; },
    frase() { return resp('22'); } });

  T.V = V; Object.keys(V).forEach(id => { V[id].id = id; V[id].pergunta = T.A[id].pergunta; });
  const CURTAS = { '02': 'O dinheiro fica em poucas skins?', '06': 'Quais skins giram mais dinheiro?', '07': 'Quanto multiplicou desde a estreia?', '08': 'Quais skins mais valorizaram?',
    '11': 'Quem guardou por um ano ganhou?', '12': 'Quão longe do próprio recorde?', '14': 'Quantas skins existem?', '21': 'O preço muda de loja para loja?',
    '23': 'Quais as mais caras nas lojas?', '24': 'O que aconteceu em cada marco?', '25': 'Quanto cai depois da estreia?', '28': 'Quando se vende mais?' };
  Object.keys(CURTAS).forEach(id => V[id].pergunta = CURTAS[id]);

  T.ASSUNTOS = [
    { nome: 'Preço', ids: ['01', '04', '13', '12'] },
    { nome: 'Dinheiro', ids: ['03', '02', '06', '05', '27', '28'] },
    { nome: 'Sobe ou cai', ids: ['07', '08', '11', '10', '09', '25', '19'] },
    { nome: 'Raridade', ids: ['16', '15', '14'] },
    { nome: 'Versões', ids: ['17', '18', '26'] },
    { nome: 'Lojas', ids: ['20', '21', '22', '23'] },
    { nome: 'Marcos', ids: ['24'] }];
  T.assuntoDe = id => T.ASSUNTOS.findIndex(a => a.ids.includes(id));
  T.aviso = id => converte(T.A[id].aviso);
  T.SILL = SILL; T.sPreco = sPreco; T.sVendas = sVendas;
  /* teto da Steam: cerca de US$ 480 até abril de 2017 e US$ 2 mil depois (LEIAME do pacote) */
  T.tetoEm = m => m <= T.mesIx['2017-04'] ? 480 : 2000;
};
