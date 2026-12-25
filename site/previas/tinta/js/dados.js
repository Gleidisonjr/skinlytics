/* Skinlytics · Tinta fresca · carga e formatação. Tudo em window.T */
'use strict';
window.T = { moeda: 'usd' };

T.RAR = [
  { n: 'Consumidor', c: '#7E8C94', e: '#5E6A71' }, { n: 'Industrial', c: '#39C8EB', e: '#0E7F9E' },
  { n: 'Militar', c: '#1B47F5', e: '#1B47F5' }, { n: 'Restrito', c: '#702DAA', e: '#702DAA' },
  { n: 'Secreto', c: '#CF5DD4', e: '#A534AB' }, { n: 'Oculto', c: '#CC4C4B', e: '#B03635' },
  { n: 'Faca ou luva', c: '#D6AF2F', e: '#8E6E0A' }, { n: 'Contrabando', c: '#8A5A12', e: '#8A5A12' }];
T.MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
T.MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

T.carrega = async function () {
  const j = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  const [leve, buf, ana, extra] = await Promise.all([j('dados/skins_leve.json'),
    fetch('dados/serie_skins.bin').then(r => r.arrayBuffer()), j('dados/analises.json'), j('dados/extra.json')]);
  const M = leve.meses.length, N = leve.skins.length, C = leve.campos, ix = k => C.indexOf(k);
  const u = new Uint16Array(buf), INI = ix('inicio');
  const total = leve.skins.reduce((t, s) => t + M - s[INI], 0);
  const P = new Float32Array(N * M), U = new Float32Array(N * M), D = new Float32Array(N * M), REP = new Uint8Array(N * M);
  const nas = new Int16Array(N).fill(-1), fim = new Int16Array(N).fill(-1);
  let o = 0;
  const rarIx = {}; T.RAR.forEach((r, k) => rarIx[r.n] = k);
  T.skins = leve.skins.map((s, i) => {
    const ini = s[INI], n = M - ini;
    for (let k = 0; k < n; k++) {
      const m = ini + k, q = u[o + k], v = u[total + o + k];
      if (q) { P[i * M + m] = Math.exp(q / 4000) / 1000; if (nas[i] < 0) nas[i] = m; fim[i] = m; }
      U[i * M + m] = Math.round(Math.expm1((v >> 1) / 2300)); REP[i * M + m] = v & 1;
      D[i * M + m] = Math.expm1(u[2 * total + o + k] / 3800);
    }
    o += n;
    const nome = s[ix('nome')], arma = s[ix('arma')];
    return { i, id: s[ix('id')], arma, nome, rot: nome ? arma + ' ' + nome : arma, rar: rarIx[s[ix('raridade')]], cat: s[ix('categoria')],
      origem: s[ix('origem')], estreia: s[ix('estreia')], preco: s[ix('preco')], d12: s[ix('dinheiro_12m')], v12: s[ix('vendas_12m')],
      var1: s[ix('variacao_1_ano')], vezes3: s[ix('vezes_3_mes')], recorde: s[ix('recorde')], recordeMes: s[ix('recorde_mes')],
      desgaste: s[ix('desgaste')], tipo: s[ix('tipo')], busca: T.semAcento(arma + ' ' + nome) };
  });
  Object.assign(T, { N, M, P, U, D, REP, nas, fim, meses: leve.meses, extra, ULT: M - 1, CHEIO: leve.ultimo_mes_parcial ? M - 2 : M - 1 });
  T.A = {}; ana.analises.forEach(a => T.A[a.id] = a);
  T.porId = {}; T.skins.forEach(s => T.porId[s.id] = s.i);
  T.mesIx = {}; T.meses.forEach((m, k) => T.mesIx[m] = k);
  T.tot = T.A['03'].dados.series[0].valores;            // dinheiro por mês (análise 03)
  T.fx = extra.cambio;
  // recorde corrido (maior preço até o mês)
  T.recAte = null;
  return T;
};

T.recordeAte = function () {
  if (T.recAte) return T.recAte;
  const { N, M, P } = T, R = T.recAte = new Float32Array(N * M);
  for (let i = 0; i < N; i++) { let mx = 0; for (let m = 0; m < M; m++) { const p = P[i * M + m]; if (p > mx) mx = p; R[i * M + m] = mx; } }
  return R;
};

T.semAcento = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ');

/* ---------- formatação ---------- */
const nf = (v, d) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
T.num = v => Math.round(v).toLocaleString('pt-BR');
T.cambioDe = m => T.moeda === 'brl' ? T.fx[Math.max(0, Math.min(T.M - 1, Math.round(m == null ? T.M - 1 : m)))] : 1;
T.sig = () => T.moeda === 'brl' ? 'R$' : 'US$';
/* dinheiro(valor em dólar, mês para o câmbio) */
T.din = function (v, m) {
  if (v == null || !isFinite(v)) return 'sem preço';
  v *= T.cambioDe(m); const s = T.sig() + '\u00a0';
  if (v >= 1e9) return s + nf(v / 1e9, 1) + ' bilhão';
  if (v >= 1e6) return s + nf(v / 1e6, v >= 1e7 ? 0 : 1) + (v >= 1.95e6 ? ' milhões' : ' milhão');
  if (v >= 1e5) return s + nf(v / 1e3, 0) + ' mil';
  if (v >= 1e3) return s + nf(v, 0);
  if (v >= 100) return s + nf(v, 0);
  return s + nf(v, 2);
};
T.dinCurto = function (v) { // rótulo de eixo, valor já na moeda
  const s = T.sig() + '\u00a0';
  if (v >= 1e6) return s + nf(v / 1e6, 0) + ' mi';
  if (v >= 1e3) return s + nf(v / 1e3, 0) + ' mil';
  return s + (v < 1 ? String(v).replace('.', ',') : v);
};
T.pct = (f, d) => nf(Math.abs(f) * 100, d == null ? (Math.abs(f) < 0.1 ? 1 : 0) : d).replace(/,0$/, '') + '%';
T.vezes = v => (v >= 100 ? nf(v, 0) : v >= 10 ? nf(v, 1) : nf(v, 2)) + ' vezes';
T.mesNome = m => T.MES[+T.meses[m].slice(5, 7) - 1] + ' ' + T.meses[m].slice(0, 4);
T.mesLongo = m => T.MESL[+T.meses[m].slice(5, 7) - 1] + ' de ' + T.meses[m].slice(0, 4);
T.ano = m => +T.meses[m].slice(0, 4);
T.unid = v => v >= 1e6 ? nf(v / 1e6, 1) + ' milhão' : T.num(v);
T.lg = Math.log10;
T.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
