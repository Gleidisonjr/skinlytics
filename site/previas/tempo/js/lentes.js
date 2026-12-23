/* As lentes: cada uma é uma pergunta, um jeito de desenhar e uma frase-resposta montada com os números de dados/base.json */
(function () {
  const K = window.K, S = K.S;
  const b = s => '<b>' + s + '</b>';
  const n0 = v => K.num(v), n1 = v => K.num(v, 1), n2 = v => K.num(v, 2);
  const us = v => 'US$ ' + K.num(v, v >= 1000 ? 0 : 2);
  const longo = s => s.replace(/ mi$/, ' milhões').replace(/ bi$/, ' bilhões');
  const usC = v => 'US$ ' + longo(K.compacto(v));
  const p0 = v => K.num(Math.abs(v) * 100, 0) + '%';
  const dv = v => v == null || isNaN(v) ? 'sem preço' : K.simb() + ' ' + K.num(v, Math.abs(v) >= 1000 ? 0 : 2);
  const dvT = v => K.simb() + ' ' + (v >= 1000 ? K.compacto(v) : K.num(v, v < 1 ? 2 : 0));
  K.dv = dv;
  /* acessores (m inteiro) */
  const P = (i, m) => K.P[i * K.M + m], V = (i, m) => K.V[i * K.M + m];
  const pr = (i, m) => K.P[i * K.M + m] * (S.brl ? K.FX[m] : 1);
  const G = (i, m) => K.P[i * K.M + m] * K.V[i * K.M + m];
  const gr = (i, m) => G(i, m) * (S.brl ? K.FX[m] : 1);
  const mult = (i, m) => m > K.NAS[i] ? P(i, m) / K.P0[i] : NaN;
  const baseAno = m => m < 5 ? -1 : 4 + 12 * Math.floor((m - 5) / 12);
  K.baseAno = baseAno;
  const noAno = (i, m) => { const a = baseAno(m); return a < 0 ? NaN : P(i, m) / P(i, a); };
  const domPreco = () => S.brl ? [0.12, 14000] : [0.03, 3000];
  const ePreco = (f, rot) => ({ f, tipo: 'log', dom: domPreco, fmtT: dvT, fmtV: dv, rot: () => rot + ' (' + K.simb() + ')' });
  const eRazao = (f, rot, dom, modo) => ({ f, tipo: 'log', dom: () => dom, rot: () => rot, razao: modo,
    fmtT: modo === 'pct' ? v => K.pct(v - 1, true, 0) : v => K.num(v, v < 1 ? (v < 0.1 ? 2 : 1) : 0) + '×', fmtV: modo === 'pct' ? v => K.pct(v - 1) : K.vezes });
  const hp = j => K.H.menor[j] / 100 * (S.brl ? K.base.fx_hoje : 1);
  const hv = j => { const v = K.H.v90[j] || 0; return v > 0 && v < 40 ? v + (((j * 2654435761) >>> 0) / 4294967296 - .5) * .8 : v; }; // vendas são números inteiros: um leve espalhamento evita fileiras
  const hg = j => (K.H.v90[j] || 0) * (K.H.med[j] || 0) / 100 / 3;
  const F = () => K.F, A = () => K.A;
  const nomeTop = t => K.nome(t[0]) + ' (' + K.DESG_AB[K.W[t[0]]] + (K.ST[t[0]] ? ', StatTrak' : '') + ')';
  const corSobe = (i, y) => y > 1.02 ? 0 : y < 0.98 ? 2 : 1;
  const SOBE = [{ n: 'Subiu', cor: '#2A78D6', esc: '#1B5CA8' }, { n: 'Ficou igual (±2%)', cor: '#A9B0BA', esc: '#7B838F' }, { n: 'Caiu', cor: '#DE5A32', esc: '#B24120' }];
  K.SOBE = SOBE;
  const DESGC = ['', '#0B3C5D', '#1F7A8C', '#4FA7A0', '#C28F2C', '#B4532A'];

  K.TEMAS = [
    { id: 'preco', n: 'Preço e vendas' }, { id: 'valor', n: 'Valorização' }, { id: 'tempo', n: 'Tempo e idade' },
    { id: 'tipo', n: 'Raridade e versão' }, { id: 'real', n: 'Dólar e real' }, { id: 'hoje', n: 'Hoje, dez/2026' },
  ];

  K.LENTES = [
    /* ---------- Preço e vendas ---------- */
    { id: 'mercado', tema: 'preco', q: 'Quanto custa e quanto vende?', curto: 'Preço × vendas', modo: 'bolhas',
      x: ePreco(pr, 'preço típico no mês'), y: { f: V, tipo: 'log', dom: () => [1, 400000], fmtT: K.compacto, fmtV: v => K.num(v) + ' un.', rot: () => 'unidades vendidas no mês' },
      cor: 'raridade', ler: 'Para a direita, mais cara. Para cima, vende mais. Bolha maior, mais dinheiro movimentado.',
      achado: () => { const f = F().mercado; return `Em maio de 2026, metade das ${n0(f.n)} versões custava menos de ${b(us(f.meio))}. As de menos de US$ 1 são ${p0(f.barato_itens)} dos itens, ${b(p0(f.barato_unid) + ' das unidades vendidas')} e só ${n1(f.barato_din * 100)}% do dinheiro.`; },
      mini: { tipo: 'serie', titulo: 'Unidades vendidas por mês, todas as skins', dados: () => A().unidades, fmt: K.compacto } },
    { id: 'dinheiro', tema: 'preco', q: 'Onde gira o dinheiro?', curto: 'Dinheiro por skin', modo: 'bolhas',
      x: ePreco(pr, 'preço típico no mês'), y: { f: gr, tipo: 'log', dom: () => S.brl ? [5, 6e6] : [1, 1.5e6], fmtT: dvT, fmtV: dv, rot: () => 'dinheiro movimentado no mês (' + K.simb() + ')' },
      cor: 'raridade', ler: 'Para cima, mais dinheiro trocou de mãos com aquela skin no mês.',
      achado: () => { const f = F().dinheiro; return `${b(p0(f.top10pct) + ' do dinheiro')} de maio de 2026 passou por 10% dos itens (${n0(f.n10)} de ${n0(F().mercado.n)}). No mês, ${usC(f.din)} trocaram de mãos na Steam.`; },
      mini: { tipo: 'top', titulo: 'Mais dinheiro no mês', val: G, fmt: (v, m) => K.dinheiro(v, m, true), porSkin: false } },
    { id: 'volume', tema: 'preco', q: 'Quanto dinheiro gira por mês?', curto: 'Dinheiro por mês', modo: 'linhas', de: 0, tipo: 'lin',
      series: () => [{ n: 'Dinheiro movimentado no mês', cor: '#14181F', d: A().dinheiro.map((v, m) => v * (S.brl ? K.FX[m] : 1)) }],
      fmtT: dvT, fmtV: v => K.simb() + ' ' + K.compacto(v), rot: () => 'soma de preço × unidades, todas as skins (' + K.simb() + ')',
      ler: 'A linha soma o dinheiro de todas as vendas do mês na Steam.',
      achado: () => { const f = F().volume; return `Nos 12 meses até maio de 2026 giraram ${b(usC(f.ano))}, mais que o dobro dos 12 meses anteriores (${usC(f.ano_ant)}). O mês recorde foi ${K.mesNome(f.recorde_m, true)}: ${usC(f.recorde)}.`; },
      mini: { tipo: 'serie', titulo: 'Unidades vendidas por mês', dados: () => A().unidades, fmt: K.compacto } },
    { id: 'caras', tema: 'preco', q: 'Quais são as mais caras?', curto: 'Mais caras', modo: 'corrida', val: pr, fmt: dv, rot: () => 'preço típico no mês (' + K.simb() + '), a versão mais cara de cada skin',
      ler: () => 'As barras trocam de lugar conforme o tempo passa. O maior preço mensal de todo o histórico da Steam foi US$ ' + K.num(K.F.caras.max_hist, 0) + ': as skins mais caras do jogo são vendidas em outras lojas.',
      achado: () => { const f = F().caras; return `Em maio de 2026 a mais cara do histórico era ${b(nomeTop(f.top[0]) + ', ' + us(f.top[0][1]))}. ${n0(f.acima100)} versões passavam de US$ 100 e ${f.acima1000} de US$ 1.000.`; },
      mini: { tipo: 'serie', titulo: 'Versões que custam mais de US$ 100', dados: () => A().acima100, fmt: K.num } },
    { id: 'vendidas', tema: 'preco', q: 'Quais vendem mais?', curto: 'Mais vendidas', modo: 'corrida', val: V, fmt: v => K.num(Math.round(v)) + ' un.', rot: () => 'unidades vendidas no mês, a versão mais vendida de cada skin',
      ler: 'Skins recém-lançadas entram no topo e caem depressa: repare ao dar play.',
      achado: () => { const f = F().vendidas; return `A campeã de maio de 2026 foi ${b(nomeTop(f.top[0]))}, com ${b(K.compacto(f.top[0][1]) + ' unidades')} no mês. Somando todas as skins: ${longo(K.compacto(f.unid))} de unidades.`; },
      mini: { tipo: 'serie', titulo: 'Unidades vendidas por mês, todas as skins', dados: () => A().unidades, fmt: K.compacto } },
    { id: 'giro', tema: 'preco', q: 'Quais movimentam mais dinheiro?', curto: 'Mais dinheiro', modo: 'corrida', val: gr, fmt: v => K.simb() + ' ' + K.compacto(v), rot: () => 'dinheiro movimentado no mês (' + K.simb() + ')', porSkin: false,
      ler: 'Dinheiro = preço típico × unidades vendidas no mês.',
      achado: () => { const f = F().giro; const d = F().dinheiro; return `${b(nomeTop(f.top[0]))} movimentou ${b(usC(f.top[0][1]))} em maio de 2026, mais que qualquer outra versão. Sozinha, respondeu por ${n1(f.top[0][1] / d.din * 100)}% do dinheiro do mês.`; },
      mini: { tipo: 'serie', titulo: 'Dinheiro movimentado por mês', dados: () => A().dinheiro, fmt: v => 'US$ ' + K.compacto(v) } },

    /* ---------- Valorização ---------- */
    { id: 'multiplo', tema: 'valor', q: 'Quanto multiplicou desde a estreia?', curto: 'Múltiplo desde a estreia', modo: 'bolhas',
      x: { f: (i, m) => K.P0[i] * (S.brl ? K.FX[K.NAS[i]] : 1), tipo: 'log', dom: domPreco, fmtT: dvT, fmtV: dv, rot: () => 'preço no mês de estreia (' + K.simb() + ')' },
      y: eRazao(mult, 'vale quantas vezes o preço de estreia (em dólar)', [0.02, 300], 'x'), ref: 1, refRot: 'mesmo preço da estreia',
      cor: 'raridade', ler: 'Acima da linha, vale mais que no mês de estreia. Abaixo, vale menos.',
      achado: () => { const f = F().multiplo; return `Surpresa: ${b(p0(f.abaixo) + ' valem menos')} do que no mês de estreia, quando a novidade custa caro. Mas ${p0(f.dobrou)} pelo menos dobraram e ${p0(f.dez)} multiplicaram por 10 ou mais.`; },
      mini: { tipo: 'serie', titulo: 'Múltiplo típico desde a estreia', dados: () => A().mult_meio, fmt: K.vezes } },
    { id: 'foguetes', tema: 'valor', q: 'Quais mais valorizaram?', curto: 'Maiores múltiplos', modo: 'corrida', val: (i, m) => m >= K.NAS[i] + 12 ? P(i, m) / K.P0[i] : NaN, fmt: K.vezes, rot: () => 'vezes o preço do mês de estreia, skins com 1 ano ou mais',
      ler: 'Quanto cada skin vale em relação ao próprio preço de estreia.',
      achado: () => { const f = F().multiplo; return `${b(nomeTop(f.top[0]) + ' vale ' + n0(f.top[0][1]) + ' vezes')} o preço do mês de estreia. Entre as que estrearam acima de US$ 1, a campeã é ${nomeTop(f.top_min1[0])}: ${n0(f.top_min1[0][1])} vezes.`; },
      mini: { tipo: 'serie', titulo: 'Múltiplo típico desde a estreia', dados: () => A().mult_meio, fmt: K.vezes } },
    { id: 'ano', tema: 'valor', q: 'Quem subiu em cada ano?', curto: 'Subiu no ano', modo: 'bolhas',
      x: { f: (i, m) => { const a = baseAno(m); return a < 0 ? NaN : P(i, a) * (S.brl ? K.FX[a] : 1); }, tipo: 'log', dom: domPreco, fmtT: dvT, fmtV: dv, rot: () => 'preço em dezembro do ano anterior (' + K.simb() + ')' },
      y: eRazao(noAno, 'variação desde dezembro do ano anterior', [0.1, 40], 'pct'), ref: 1, refRot: 'empate',
      cor: 'sobe', ler: 'Todo janeiro as bolhas voltam para a linha do zero e a corrida do ano recomeça.',
      achado: () => { const a = F().ano.anos, x = F().anos; const m = a.find(z => z.ano === x.melhor.ano), p = a.find(z => z.ano === x.pior.ano); return `Em ${m.ano}, ${b(p0(m.subiu) + ' das skins terminaram o ano mais caras')} do que começaram. Em ${p.ano}, só ${p0(p.subiu)}.`; },
      mini: { tipo: 'barras', titulo: 'Parte das skins que subiu no ano', itens: () => F().ano.anos.filter(z => z.n >= 400).map(z => ({ n: "'" + String(z.ano).slice(2), v: z.subiu, cor: z.subiu >= .5 ? '#2A78D6' : '#DE5A32', ano: z.ano })), fmt: v => p0(v), vertical: true } },
    { id: 'anos', tema: 'valor', q: 'Qual foi o melhor e o pior ano?', curto: 'Melhor e pior ano', modo: 'colunas',
      ler: 'Cada coluna é a variação da skin típica (a do meio) de dezembro a dezembro.',
      achado: () => { const f = F().anos; return `Melhor ano: ${b(f.melhor.ano + ', ' + K.pct(f.melhor.meio))} na skin típica. Pior: ${b(f.pior.ano + ', ' + K.pct(f.pior.meio))}. Dos ${f.completos} anos completos, ${f.positivos} fecharam em alta (2014 tinha só 85 itens).`; },
      mini: { tipo: 'barras', titulo: 'Parte das skins que subiu no ano', itens: () => F().ano.anos.filter(z => z.n >= 400).map(z => ({ n: "'" + String(z.ano).slice(2), v: z.subiu, cor: z.subiu >= .5 ? '#2A78D6' : '#DE5A32', ano: z.ano })), fmt: v => p0(v), vertical: true } },
    { id: 'doze', tema: 'valor', q: 'Quem guardou por um ano ganhou?', curto: 'Guardar 12 meses', modo: 'bolhas',
      x: ePreco((i, m) => m >= 12 ? P(i, m - 12) * (S.brl ? K.FX[m - 12] : 1) : NaN, 'preço 12 meses antes'), y: ePreco((i, m) => m >= 12 && !isNaN(P(i, m - 12)) ? pr(i, m) : NaN, 'preço no mês'),
      diag: true, cor: 'doze', ler: 'Acima da diagonal, a skin vale mais do que um ano antes.',
      achado: () => { const f = F().doze; return `Quem comprou em maio de 2025 e guardou um ano: ${b(n1(f.subiu * 10).replace(',0', '') + ' em cada 10 skins subiram')}, com alta típica de ${p0(f.meio)}. Metade delas ficou entre ${K.pct(f.q1)} e ${K.pct(f.q3)}.`; },
      mini: { tipo: 'serie', titulo: 'Parte das skins que subiu em 12 meses', dados: () => A().subiu12.map((v, m) => A().n12[m] >= 100 ? v : null), fmt: v => p0(v), meio: .5 } },
    { id: 'pico', tema: 'valor', q: 'Quão longe do recorde?', curto: 'Distância do recorde', modo: 'bolhas',
      x: ePreco(pr, 'preço típico no mês'), y: { f: (i, m) => P(i, m) / K.PK[i * K.M + m] - 1, tipo: 'lin', dom: () => [-1, 0.04], ticks: [-1, -.75, -.5, -.25, 0], fmtT: v => K.pct(v, false, 0), fmtV: v => v > -0.005 ? 'no recorde' : K.pct(v, false) + ' do recorde', rot: () => 'distância do maior preço que a skin já teve' },
      cor: 'raridade', ler: 'No topo estão as skins em preço recorde. Quanto mais baixo, mais longe do próprio pico.',
      achado: () => { const f = F().pico; return `Em maio de 2026 a skin típica estava ${b(p0(f.meio) + ' abaixo do seu recorde')}. Só ${p0(f.perto)} estavam a menos de 10% do pico e ${p0(f.metade)} valiam menos da metade dele.`; },
      mini: { tipo: 'serie', titulo: 'Distância típica do recorde', dados: () => A().do_pico, fmt: v => K.pct(v, false, 0) } },

    /* ---------- Tempo e idade ---------- */
    { id: 'idade', tema: 'tempo', q: 'Skin velha vale mais?', curto: 'Preço × idade', modo: 'bolhas',
      x: { f: (i, m) => (m - K.NAS[i]) / 12, tipo: 'lin', dom: () => [-0.3, 13.2], ticks: [0, 2, 4, 6, 8, 10, 12], fmtT: v => v + (v === 1 ? ' ano' : ' anos'), fmtV: v => K.num(v, 1) + ' anos', rot: () => 'idade da skin (anos desde a estreia na Steam)' },
      y: ePreco(pr, 'preço típico no mês'), cor: 'raridade', ler: 'Cada bolha nasce à esquerda e anda para a direita enquanto envelhece.',
      achado: () => { const f = F().idade.faixas; return `Idade ajuda, mas pouco. Skins com 8 anos ou mais custam ${b(us(f[3].meio))} (a do meio); as de 2 a 5 anos, ${us(f[1].meio)}. Há muita skin velha barata: a ligação entre idade e preço é fraca.`; },
      mini: { tipo: 'barras', titulo: 'Preço típico por idade, mai/2026', itens: () => F().idade.faixas.map(z => ({ n: z.de + ' a ' + z.ate + ' anos', v: z.meio, cor: '#14181F' })), fmt: us } },
    { id: 'nascimentos', tema: 'tempo', q: 'Quantas skins existem?', curto: 'Skins à venda', modo: 'area', de: 0, norma: false,
      series: () => [2, 3, 4, 5].map(k => ({ n: K.RAR[k].n, cor: K.RAR[k].cor, d: A().itens_rar[k] })), fmtV: v => K.num(v) + ' versões', fmtT: K.num, rot: () => 'versões de skins com venda na Steam, por raridade',
      ler: 'Cada degrau é uma caixa nova chegando ao mercado.',
      achado: () => { const f = F().nascimentos; return `De ${f.por_ano[2013]} versões estreadas em 2013 para ${b(n0(f.n) + ' em 2026')}, de ${f.skins} skins diferentes. O ano com mais estreias foi ${f.ano_max}: ${f.max}.`; },
      mini: { tipo: 'barras', titulo: 'Versões que estrearam em cada ano', itens: () => Object.entries(F().nascimentos.por_ano).map(([a, v]) => ({ n: "'" + a.slice(2), v, cor: '#14181F', ano: +a })), fmt: K.num, vertical: true } },

    /* ---------- Raridade e versão ---------- */
    { id: 'raridade', tema: 'tipo', q: 'Qual raridade valorizou mais?', curto: 'Índice por raridade', modo: 'linhas', de: 17, tipo: 'log',
      series: () => [{ n: 'Todas', cor: '#14181F', d: A().indice, forte: true }].concat([2, 3, 4, 5].map(k => ({ n: K.RAR[k].n, cor: K.RAR[k].cor, d: A().indice_rar[k] }))),
      fmtT: v => K.num(v, v < 1 ? 1 : 0) + '×', fmtV: K.vezes, rot: () => 'vezes o preço de jan/2015 (a skin do meio entre as mesmas ' + A().cesta_n + ' versões)', ref: 1,
      ler: 'Seguimos sempre as mesmas versões que já existiam em janeiro de 2015.',
      achado: () => { const f = F().raridade; return `Seguindo as mesmas ${f.n} versões desde jan/2015: a Oculta típica vale ${b(n1(f.r5) + ' vezes')} o preço de 2015; a Militar ${n1(f.r2)}, a Restrita ${n1(f.r3)}, a Secreta ${n1(f.r4)}. Em setembro de 2025 a Oculta estava em ${n1(f.oculto_set25)}: o salto veio depois.`; },
      mini: { tipo: 'barras', titulo: 'Vezes o preço de jan/2015, em mai/2026', itens: () => [5, 2, 3, 4].map(k => ({ n: K.RAR[k].n, v: F().raridade['r' + k], cor: K.RAR[k].cor })), fmt: K.vezes } },
    { id: 'fatia', tema: 'tipo', q: 'Que raridade fica com o dinheiro?', curto: 'Fatia do dinheiro', modo: 'area', de: 5, norma: true,
      series: () => [2, 3, 4, 5].map(k => ({ n: K.RAR[k].n, cor: K.RAR[k].cor, d: A().fatia_rar[k] })), fmtV: v => p0(v), fmtT: v => p0(v), rot: () => 'parte do dinheiro movimentado no mês, por raridade',
      ler: 'A altura de cada faixa é a parte do dinheiro do mês que foi para aquela raridade.',
      achado: () => { const f = F().fatia; return `As Ocultas são ${p0(f.itens5)} das versões e ficam com ${b(p0(f.r5) + ' do dinheiro')}. As Militares são ${p0(f.itens2)} das versões e ficam com ${p0(f.r2)}. Em 2015 as Ocultas tinham ${p0(f.r5_2015)}.`; },
      mini: { tipo: 'barras', titulo: 'Parte das versões × parte do dinheiro, mai/2026', itens: () => [5, 4, 3, 2].flatMap(k => [{ n: K.RAR[k].n + ', dinheiro', v: F().fatia['r' + k], cor: K.RAR[k].cor }, { n: 'versões', v: F().fatia['itens' + k], cor: '#C9CED6', sub: true }]), fmt: v => p0(v) } },
    { id: 'stattrak', tema: 'tipo', q: 'StatTrak vale quanto a mais?', curto: 'Prêmio da StatTrak', modo: 'bolhas', so: i => K.PAR[i] >= 0,
      x: ePreco((i, m) => K.PAR[i] >= 0 ? pr(K.PAR[i], m) : NaN, 'preço da versão normal'), y: eRazao((i, m) => K.PAR[i] >= 0 ? P(i, m) / P(K.PAR[i], m) : NaN, 'StatTrak custa quantas vezes a versão normal', [0.4, 14], 'x'), ref: 1, refRot: 'mesmo preço',
      cor: 'raridade', ler: 'Só as versões StatTrak, comparadas com a mesma skin e o mesmo desgaste sem o contador.',
      achado: () => { const f = F().stattrak; return `Em maio de 2026 a StatTrak típica custava ${b(n2(f.meio) + ' vez')} o preço da versão normal, ou ${p0(f.meio - 1)} a mais. Em 2015 custava ${n1(f.em2015)} vezes. Em ${p0(f.mais_barato)} dos casos ela sai mais barata.`; },
      mini: { tipo: 'serie', titulo: 'StatTrak típica ÷ versão normal', dados: () => A().stattrak.map((v, m) => A().stattrak_n[m] >= 30 ? v : null), fmt: K.vezes, meio: 1 } },
    { id: 'desgaste', tema: 'tipo', q: 'Nova de Fábrica vale quanto a mais?', curto: 'Prêmio do desgaste', modo: 'linhas', de: 17, tipo: 'log',
      series: () => [1, 2, 3, 4, 5].map(w => ({ n: K.DESG[w], cor: DESGC[w], d: A().desgaste[w] })), fmtT: v => K.num(v, v < 1 ? 1 : 0) + '×', fmtV: K.vezes, ref: 1,
      rot: () => 'preço dividido pelo da Testada em Campo da mesma skin (a do meio)',
      ler: 'Testada em Campo é a régua (1×). As outras linhas mostram quanto cada desgaste custa a mais ou a menos.',
      achado: () => { const f = F().desgaste; return `A Nova de Fábrica típica custa ${b(n1(f.w1) + ' vezes')} a Testada em Campo da mesma skin; a Pouco Usada, ${n1(f.w2)}. Abaixo disso quase não há desconto: ${n2(f.w4)} e ${n2(f.w5)}.`; },
      mini: { tipo: 'barras', titulo: 'Vezes o preço da Testada em Campo, mai/2026', itens: () => [1, 2, 3, 4, 5].map(w => ({ n: K.DESG[w], v: F().desgaste['w' + w], cor: DESGC[w] })), fmt: K.vezes } },

    /* ---------- Dólar e real ---------- */
    { id: 'reais', tema: 'real', q: 'E para quem paga em reais?', curto: 'Dólar × real', modo: 'linhas', de: 17, tipo: 'log',
      series: () => [{ n: 'Em reais', cor: '#D29A00', d: A().indice_brl }, { n: 'Em dólares', cor: '#1F7A5C', d: A().indice }], fmtT: v => K.num(v, v < 1 ? 1 : 0) + '×', fmtV: K.vezes, ref: 1,
      rot: () => 'a skin típica: vezes o preço de jan/2015', ler: 'A mesma skin, vista por quem ganha em dólar e por quem ganha em real.',
      achado: () => { const f = F().reais; return `Em dólares, a skin típica de 2015 vale ${b(n1(f.usd) + ' vezes')} mais. Em reais, ${b(n1(f.brl) + ' vezes')}: no caminho o dólar foi de R$ ${n2(f.fx0)} para R$ ${n2(f.fx1)}.`; },
      mini: { tipo: 'serie', titulo: 'Dólar em reais, média do mês', dados: () => K.FX, fmt: v => 'R$ ' + n2(v) } },
    { id: 'cambio', tema: 'real', q: 'Quanto custa em reais?', curto: 'O mercado em reais', modo: 'bolhas', forcaBrl: true,
      x: ePreco(pr, 'preço típico no mês'), y: { f: V, tipo: 'log', dom: () => [1, 400000], fmtT: K.compacto, fmtV: v => K.num(v) + ' un.', rot: () => 'unidades vendidas no mês' },
      cor: 'raridade', ler: 'O mesmo mercado da primeira lente, com cada preço convertido pelo dólar médio do mês.',
      achado: () => { const f = F().mercado, r = F().reais; return `Pelo dólar de maio de 2026 (R$ ${n2(r.fx1)}), metade das versões custava menos de ${b('R$ ' + n2(f.meio * r.fx1))} e um quarto passava de R$ ${n0(f.q3 * r.fx1)}. O botão US$ | R$ lá em cima converte qualquer lente.`; },
      mini: { tipo: 'serie', titulo: 'Dólar em reais, média do mês', dados: () => K.FX, fmt: v => 'R$ ' + n2(v) } },

    /* ---------- Hoje ---------- */
    { id: 'hoje', tema: 'hoje', q: 'Onde o mercado está agora?', curto: 'Foto de hoje', modo: 'bolhas', hoje: true,
      x: { f: hp, tipo: 'log', dom: () => S.brl ? [0.12, 80000] : [0.03, 15000], fmtT: dvT, fmtV: dv, rot: () => 'menor preço pedido nas 5 lojas (' + K.simb() + ')' },
      y: { f: hv, tipo: 'log', dom: () => [0.5, 40000], ticks: [1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000], fmtT: K.compacto, fmtV: v => K.num(Math.round(v)) + ' vendas em 90 dias', rot: () => 'vendas na Skinport em 90 dias' },
      r: hg, cor: 'raridade', ler: 'Outra fonte, outro dia: lojas em 22/12/2026. Aqui entram facas, luvas e skins que não estão no histórico. As bolhas de poucas vendas estão levemente espalhadas na vertical para não se empilharem.',
      achado: () => { const f = F().hoje; return `Foto das lojas em 22/12/2026, agora com facas e luvas: ${n0(f.n)} versões. Uma skin de arma típica pede ${b(us(f.arma_meio))}; uma faca ou luva, ${b(us(f.rara_meio))}. Facas e luvas levam ${p0(f.din90_rara)} do dinheiro na Skinport.`; },
      mini: { tipo: 'barras', titulo: 'Preço típico pedido hoje', itens: () => [{ n: 'Faca ou luva ★', v: F().hoje.rara_meio, cor: K.RAR[6].cor }, { n: 'Skin de arma', v: F().hoje.arma_meio, cor: '#14181F' }], fmt: us } },
    { id: 'lojas', tema: 'hoje', q: 'Em que loja está mais barato?', curto: 'Diferença entre lojas', modo: 'bolhas', hoje: true, so: j => K.H.nl[j] >= 3,
      x: { f: hp, tipo: 'log', dom: () => S.brl ? [0.12, 80000] : [0.03, 15000], fmtT: dvT, fmtV: dv, rot: () => 'menor preço pedido nas 5 lojas (' + K.simb() + ')' },
      y: { f: j => K.H.esp[j], tipo: 'log', dom: () => [1.02, 12], ticks: [1.05, 1.1, 1.25, 1.5, 2, 4, 11], fmtT: v => K.pct(v - 1, true, 0), fmtV: v => 'loja mais cara pede ' + K.pct(v - 1) , rot: () => 'quanto a loja mais cara pede acima da mais barata' },
      r: hg, cor: 'loja', ler: 'A cor é a loja com o menor preço. Preço pedido, sem taxas, em um único dia.',
      achado: () => { const f = F().lojas; return `No mesmo item, a loja mais cara pede tipicamente ${b(p0(f.esp_meio) + ' a mais')} que a mais barata. A Skinport tem o menor preço em ${p0(f.barata.skinport)} dos itens, a CSFloat em ${p0(f.barata.csfloat)} e a LIS-SKINS em ${p0(f.barata.lis_skins)}.`; },
      mini: { tipo: 'barras', titulo: 'Em quantos itens cada loja é a mais barata', itens: () => [['skinport', 0], ['csfloat', 1], ['lis_skins', 4], ['market_csgo', 2], ['waxpeer', 3]].map(([k, q]) => ({ n: K.LOJAS[q].n, v: F().lojas.barata[k], cor: K.LOJAS[q].cor })), fmt: v => p0(v) } },
    { id: 'carashoje', tema: 'hoje', q: 'Quais as mais caras à venda hoje?', curto: 'Mais caras hoje', modo: 'corrida', hoje: true, val: j => K.H.nl[j] >= 3 && K.H.v90[j] > 0 ? hp(j) : NaN, fmt: dv,
      rot: () => 'menor preço pedido em 22/12/2026 (' + K.simb() + '), itens em 3 lojas ou mais e com venda recente',
      ler: 'Aqui aparecem skins que nem estão no histórico da Steam: facas, luvas e raridades como a AWP | Dragon Lore.',
      achado: () => { const f = F().caras_hoje, t = f.top[0]; return `A mais cara à venda: ${b(K.hNomeTodo(t[0]) + ', ' + us(t[1]))}. Das 100 versões mais caras, ${f.rara_no_top100} são facas ou luvas. ${F().hoje.acima1000} versões pedem mais de US$ 1.000.`; },
      mini: { tipo: 'barras', titulo: 'Preço típico pedido hoje', itens: () => [{ n: 'Faca ou luva ★', v: F().hoje.rara_meio, cor: K.RAR[6].cor }, { n: 'Skin de arma', v: F().hoje.arma_meio, cor: '#14181F' }], fmt: us } },
  ];
  K.LENTE = Object.fromEntries(K.LENTES.map(l => [l.id, l]));
  K.corDoze = (i, y, x) => y > x * 1.02 ? 0 : y < x * 0.98 ? 2 : 1;
  K.corSobe = corSobe;
})();
