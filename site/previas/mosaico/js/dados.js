/* Mosaico das Skins · dados e utilidades. Espaço global único: M */
window.M = (function () {
  'use strict';
  const M = {};
  M.RAR = [
    { nome: 'Consumidor', cor: '#9DB1C9' }, { nome: 'Industrial', cor: '#5E98D9' },
    { nome: 'Militar', cor: '#4B69FF' }, { nome: 'Restrito', cor: '#8847FF' },
    { nome: 'Secreto', cor: '#D32CE6' }, { nome: 'Oculto', cor: '#EB4B4B' },
    { nome: 'Rara especial ★', cor: '#DFA31E' }];
  M.CAT = ['Pistolas', 'Submetralhadoras', 'Rifles', 'Pesadas', 'Facas', 'Luvas'];
  M.CATC = ['Pistolas', 'Submetr.', 'Rifles', 'Pesadas', 'Facas', 'Luvas'];
  M.DESG = ['sem desgaste', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
  M.LOJAS = ['Skinport', 'CSFloat', 'Market.CSGO', 'Waxpeer', 'LIS-SKINS'];
  M.IMG = 'https://community.akamai.steamstatic.com/economy/image/';

  /* ---------- números em português ---------- */
  const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  M.n = v => nf0.format(v);
  M.n1 = v => nf1.format(v);
  M.usd = c => c == null ? 's/ preço' : 'US$ ' + (c >= 10000 ? nf0.format(c / 100) : nf2.format(c / 100));
  M.usdC = c => c == null ? '' : '$' + (c >= 100000 ? nf1.format(c / 100000).replace(',0', '') + ' mil' : c >= 1000 ? nf0.format(c / 100) : nf2.format(c / 100));
  M.brl = (c) => 'R$ ' + (c * M.dolar[1] >= 10000 ? nf0.format(c * M.dolar[1] / 100) : nf2.format(c * M.dolar[1] / 100));
  M.pct = (f, sinal) => (sinal && f > 0 ? '+' : '') + (Math.abs(f) < 0.1 && f !== 0 ? nf1.format(f * 100) : nf0.format(f * 100)) + '%';
  M.vezes = r => (r >= 10 ? nf0.format(r) : nf1.format(r)) + '×';
  M.varia = v => v == null ? '' : v >= 1 ? M.vezes(v + 1) : M.pct(v, true);   // +100% ou mais vira "2,0×"
  M.ord = (k, fem) => k + (fem === false ? 'º' : 'ª');

  M.mediana = a => { if (!a.length) return null; const b = Float64Array.from(a).sort(); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  M.quantil = (a, q) => { const b = Float64Array.from(a).sort(); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
  M.norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  M.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  M.carrega = async function () {
    const d = await (await fetch('dados/skins.json')).json();
    const C = d.campos, S = [];
    d.skins.forEach((r, i) => {
      const o = { i };
      C.forEach((c, k) => { o[c] = r[k]; });
      o.nome = o.arma + ' | ' + o.pintura;
      o.busca = M.norm(o.nome);
      o.slug = o.busca.replace(/ /g, '-');
      o.faca = o.cat >= 4;
      // loja mais barata e diferença entre lojas (versão de referência)
      let mn = Infinity, mx = 0, qual = -1, qmx = -1, n = 0;
      o.lojas.forEach((p, k) => { if (p != null) { n++; if (p < mn) { mn = p; qual = k; } if (p > mx) { mx = p; qmx = k; } } });
      o.lojaMin = qual; o.lojaMax = n >= 2 ? qmx : null; o.espalha = n >= 3 && mn > 0 ? mx / mn - 1 : null;
      S.push(o);
    });
    M.S = S; M.N = S.length; M.armas = d.armas; M.colecoes = d.colecoes; M.dolar = d.dolar;
    M.slug = {}; S.forEach(o => { M.slug[o.slug] = o.i; });
    // posições nos rankings (1 = maior)
    const rank = (campo, saida, filtro) => {
      const L = S.filter(o => o[campo] != null && (!filtro || filtro(o))).sort((a, b) => b[campo] - a[campo]);
      L.forEach((o, k) => { o[saida] = k + 1; }); return L.length;
    };
    M.tot = { preco: rank('preco', 'rkPreco'), vendas: rank('vendas', 'rkVendas'), v5: rank('v5', 'rkV5'), v1: rank('v1', 'rkV1') };
    M.porArma = {};
    S.forEach(o => { (M.porArma[o.armaIdx] = M.porArma[o.armaIdx] || []).push(o); });
    Object.values(M.porArma).forEach(L => { L.sort((a, b) => b.preco - a.preco).forEach((o, k) => { o.rkArma = k + 1; o.nArma = L.length; }); });
    return M;
  };
  M.series = null;
  M.carregaSeries = function () {
    if (!M._ps) M._ps = fetch('dados/series.json').then(r => r.json()).then(j => { M.series = j; return j; }).catch(() => (M.series = {}));
    return M._ps;
  };
  return M;
})();
