/* Carrega e decodifica os dados da peça. Tudo fica em window.K */
window.K = { S: {} };
(function () {
  const K = window.K;
  K.RAR = [
    { n: 'Consumidor', cor: '#9AA8B8', esc: '#6E7C8C' },
    { n: 'Industrial', cor: '#86B6DA', esc: '#4F86AE' },
    { n: 'Militar', cor: '#2F8FE8', esc: '#1B6BBD' },
    { n: 'Restrito', cor: '#6D2BD9', esc: '#5420AE' },
    { n: 'Secreto', cor: '#E255D8', esc: '#B32FAA' },
    { n: 'Oculto', cor: '#D93A3A', esc: '#AE2626' },
    { n: 'Faca ou luva ★', cor: '#C9930C', esc: '#96690A' },
  ];
  K.DESG = ['', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
  K.DESG_AB = ['', 'NF', 'PU', 'TC', 'BD', 'VG'];
  K.LOJAS = [
    { k: 'sk', n: 'Skinport', cor: '#2A78D6' }, { k: 'cf', n: 'CSFloat', cor: '#E0731A' }, { k: 'mc', n: 'Market.CSGO', cor: '#1F9E89' },
    { k: 'wx', n: 'Waxpeer', cor: '#B8478F' }, { k: 'ls', n: 'LIS-SKINS', cor: '#7A6FD1' },
  ];
  K.MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  K.carrega = async function () {
    const [base, buf] = await Promise.all([
      fetch('dados/base.json').then(r => r.json()),
      fetch('dados/serie.bin').then(r => r.arrayBuffer()),
    ]);
    Object.assign(K, { base, M: base.meses.length, N: base.itens.s.length, FX: base.fx, F: base.achados, A: base.agg, marcos: base.marcos });
    const { N, M } = K, it = base.itens;
    K.ULT = M - 1;
    K.P = new Float32Array(N * M).fill(NaN); K.V = new Float32Array(N * M); K.PK = new Float32Array(N * M).fill(NaN);
    K.P0 = new Float32Array(N); K.NAS = Int16Array.from(it.n); K.FIM = Int16Array.from(it.f);
    K.SK = Int32Array.from(it.s); K.W = Uint8Array.from(it.w); K.ST = Uint8Array.from(it.st);
    let total = 0; for (let i = 0; i < N; i++) total += it.f[i] - it.n[i] + 1;
    const qp = new Uint16Array(buf, 0, total), qv = new Uint16Array(buf, total * 2, total);
    let k = 0;
    for (let i = 0; i < N; i++) {
      let pk = 0;
      for (let m = it.n[i]; m <= it.f[i]; m++, k++) {
        const p = Math.exp(qp[k] / 4000) / 100; K.P[i * M + m] = p; K.V[i * M + m] = Math.round(Math.expm1(qv[k] / 5000));
        if (p > pk) pk = p; K.PK[i * M + m] = pk;
      }
      K.P0[i] = K.P[i * M + it.n[i]];
    }
    K.RARI = new Uint8Array(N); K.ARMA = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const s = base.skins[K.SK[i]]; K.RARI[i] = s[2]; K.ARMA[i] = s[0]; }
    // par StatTrak -> versão normal do mesmo skin e desgaste
    const normal = new Map(); K.PAR = new Int32Array(N).fill(-1);
    for (let i = 0; i < N; i++) if (!K.ST[i]) normal.set(K.SK[i] * 8 + K.W[i], i);
    for (let i = 0; i < N; i++) if (K.ST[i]) { const j = normal.get(K.SK[i] * 8 + K.W[i]); if (j !== undefined) K.PAR[i] = j; }
    // versões de cada skin
    K.VERS = new Map(); for (let i = 0; i < N; i++) { if (!K.VERS.has(K.SK[i])) K.VERS.set(K.SK[i], []); K.VERS.get(K.SK[i]).push(i); }
    return K;
  };

  K.carregaHoje = function () {
    if (K._hoje) return K._hoje;
    K._hoje = fetch('dados/hoje.json').then(r => r.json()).then(H => {
      K.H = H; K.HN = H.n; K.H2I = new Int32Array(K.N).fill(-1);
      for (let j = 0; j < H.n; j++) if (H.nome_hist[j] >= 0) K.H2I[H.nome_hist[j]] = j;
      H.nl = new Uint8Array(H.n); H.esp = new Float32Array(H.n); H.bar = new Uint8Array(H.n); H.rar = new Uint8Array(H.n); H.arma = new Uint8Array(H.n);
      for (let j = 0; j < H.n; j++) {
        let mn = Infinity, mx = 0, b = 0, n = 0;
        K.LOJAS.forEach((l, q) => { const v = H[l.k][j]; if (v != null) { n++; if (v < mn) { mn = v; b = q; } if (v > mx) mx = v; } });
        H.nl[j] = n; H.esp[j] = n ? mx / mn : NaN; H.bar[j] = b; const s = K.base.skins[H.s[j]]; H.rar[j] = s[2]; H.arma[j] = s[0];
      }
      return H;
    });
    return K._hoje;
  };

  /* nomes */
  K.skinNome = s => { const k = K.base.skins[s]; return (k[2] === 6 ? '★ ' : '') + K.base.armas[k[0]] + (k[1] ? ' | ' + k[1] : ''); };
  K.nome = i => K.skinNome(K.SK[i]);
  K.nomeCurto = i => { const k = K.base.skins[K.SK[i]]; return (k[1] || K.base.armas[k[0]]) + ' ' + K.DESG_AB[K.W[i]] + (K.ST[i] ? ' ST' : ''); };
  K.nomeTodo = i => K.nome(i) + ' (' + K.DESG_AB[K.W[i]] + (K.ST[i] ? ', StatTrak' : '') + ')';
  K.hNome = j => K.skinNome(K.H.s[j]);
  K.hSufixo = j => [K.DESG_AB[K.H.w[j]], ['', 'StatTrak', 'Souvenir'][K.H.v[j]]].filter(Boolean).join(', ');
  K.hNomeTodo = j => K.hNome(j) + (K.hSufixo(j) ? ' (' + K.hSufixo(j) + ')' : '');
  K.img = s => { const u = K.base.skins[s][5]; return u ? (u.startsWith('http') ? u : K.base.pref + u) : ''; };

  /* miniaturas para o canvas: carrega sob demanda; se falhar, a peça segue sem imagem */
  const mini = new Map();
  K.mini = s => { let m = mini.get(s); if (m === undefined) { const u = K.img(s); if (!u) { mini.set(s, null); return null; } m = new Image(); m.referrerPolicy = 'no-referrer'; m.decoding = 'async';
      m.onload = () => { m.ok = true; K.palco && K.palco.suja(); }; m.onerror = () => { mini.set(s, null); }; m.src = u; mini.set(s, m); } return m && m.ok ? m : null; };

  /* formatação brasileira */
  const nf = (v, d) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  K.num = (v, d = 0) => nf(v, d);
  K.compacto = v => { const a = Math.abs(v); const z = s => s.replace(/,0$/, ''); if (a >= 1e9) return z(nf(v / 1e9, a >= 1e10 ? 0 : 1)) + ' bi'; if (a >= 1e6) return z(nf(v / 1e6, a >= 1e7 ? 0 : 1)) + ' mi'; if (a >= 1e4) return nf(v / 1e3, 0) + ' mil'; if (a >= 1e3) return z(nf(v / 1e3, 1)) + ' mil'; return nf(v, 0); };
  K.simb = () => K.S.brl ? 'R$' : 'US$';
  K.cambio = m => K.S.brl ? (m === 'hoje' ? K.base.fx_hoje : K.FX[Math.max(0, Math.min(K.ULT, Math.round(m)))]) : 1;
  K.dinheiro = (usd, m, curto) => { if (usd == null || isNaN(usd)) return 'sem preço'; const v = usd * K.cambio(m); const a = Math.abs(v);
    return K.simb() + ' ' + (curto && a >= 1e4 ? K.compacto(v) : nf(v, a >= 1000 ? 0 : 2)); };
  K.pct = (v, sinal = true, d) => { if (v == null || isNaN(v)) return 'sem dado'; const p = v * 100, a = Math.abs(p); return (sinal ? (p > 0 ? '+' : p < 0 ? '−' : '') : (p < 0 ? '−' : '')) + nf(a, d != null ? d : (a >= 100 ? 0 : a >= 10 ? 0 : 1)) + '%'; };
  K.vezes = v => v == null || isNaN(v) ? 'sem dado' : nf(v, v >= 100 ? 0 : v >= 10 ? 1 : 2) + '×';
  K.MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  K.mesNome = (m, longo) => { const [a, b] = K.base.meses[Math.max(0, Math.min(K.ULT, m))].split('-'); return longo ? K.MESES_L[+b - 1] + ' de ' + a : K.MESES[+b - 1] + '/' + a; };
  K.ordinal = n => n + 'ª';
})();
