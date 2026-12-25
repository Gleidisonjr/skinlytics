/* Todos os textos da página que dependem de fato do jogo ou de número ficam aqui, para mudar sem mexer nos gráficos.
   q = pergunta, r = resposta (recebe os números já formatados), nota = linha pequena de fonte. */
window.TX = {
  abre: { total: v => `US$ ${v} bilhões` },
  cap2: v => `Tem skin de centavos e skin de mais de <span class="nb">US$ ${v} mil.</span>`,
  dinheiro: {
    q: 'Quanto dinheiro gira por mês?',
    r: d => `Em um mês comum, dezenas de milhões de dólares. No recorde, <b>${d.mes}</b>, foram <b data-n="din_top">US$ ${d.valor} milhões</b>.`,
    pico23: 'pico depois do anúncio do Counter-Strike 2', pico23c: 'após o anúncio do CS2', pico25: 'Ocultas passam a valer faca ou luva',
    nota: 'Soma das vendas na Steam em cada mês completo. O Counter-Strike 2 foi anunciado em 22/03/2023; a troca de Ocultas por faca ou luva começou em 22/10/2025. Fonte: análise 03.' },
  armas: {
    q: 'Em que armas esse dinheiro vai parar?',
    r: d => `De cada US$ 100 gastos em 12 meses, <b data-n="ak">US$ ${d.parte}</b> foram para skins de <b>${d.arma}</b>. Quadro maior, mais dinheiro.`,
    nota: 'As 14 que mais movimentaram de dezembro de 2025 a novembro de 2026, em milhões de dólares. Cada modelo de faca ou luva conta separado. A foto é da skin que mais gira em cada uma. Fonte: análise 27.' },
  raridade: {
    q: 'Quem vende muito é quem fatura muito?',
    r: d => `Não. <b>Facas e luvas</b> são <b data-n="faca_un">${d.un}%</b> das vendas e ficam com <b data-n="faca_din">${d.din}%</b> do dinheiro. As skins comuns fazem o contrário.`,
    nota: 'Dezembro de 2025 a novembro de 2026. Facas e luvas foram separadas das Ocultas.' },
  concentracao: {
    q: 'E o dinheiro se espalha entre as skins?',
    r: d => `Pouco. De cada 100 skins, <b>10</b> ficam com <b data-n="conc">${d.parte}%</b> do dinheiro.`,
    nota: d => `Em ${d.mes}. Cada skin soma todos os seus desgastes e versões. Fonte: análise 02.` },
  faixas: {
    q: 'Quanto custa uma skin?',
    r: d => `A maioria custa pouco: <b data-n="ate10">${d.ate10}%</b> saem por menos de US$ 10. Só <b data-n="mil">${d.mil}</b> passam de US$ 1.000 na Steam, que tem teto de preço. Nas lojas são <b data-n="lojas_mil">${d.lojas}</b>.`,
    nota: d => `${d.total} versões (skin, desgaste e tipo) com venda na Steam em dezembro de 2026. A foto é da mais negociada de cada faixa. Fonte: tabela mensal e lojas.` },
  caras: {
    q: 'E as mais caras?',
    r: d => `Luvas. Um par de <b>${d.nome}</b> ${d.desgaste} é anunciado por <b>US$ ${d.preco}</b>.`,
    nota: 'Menor preço pedido entre cinco lojas em 22/12/2026, uma versão por skin, só as que estão em três lojas ou mais. É anúncio, não venda. Padrões raros, fases como Ruby e adesivos valem mais e não entram. Fonte: análise 23.' },
  fora: {
    q: 'Quanto valem as que não cabem na Steam?',
    r: d => `Bem mais que o teto de US$ 1.800. Uma <b>${d.nome}</b> ${d.desgaste} era anunciada por <b data-n="fora_ini">US$ ${d.ini}</b> no Buff163 em ${d.mesIni}, chegou a <b data-n="fora_pico">US$ ${d.pico}</b> em ${d.mesPico} e, em dezembro de 2026, sai por <b data-n="fora_hoje">US$ ${d.hoje}</b> nas lojas.`,
    buff: 'Buff163', lojas: 'lojas, dez de 2026', teto: 'teto da Steam', vazio: 'sem dado', pico: 'pico até 2024:',
    nota: d => `Por regra: as oito mais caras de dez/2026 com anúncio no Buff163 em todos os meses de ago/2021 a jan/2024, pelo câmbio do mês. De fev/2024 a nov/2026 não há dado. Buff163 e lojas são mercados diferentes. Fonte: análise 29.` },
  desgaste: {
    q: 'Por que a mesma skin tem vários preços?',
    r: d => `A mesma pintura, cinco estados. Uma <b>${d.nome}</b> Nova de Fábrica custa <b data-n="desg">${d.vezes} vezes</b> a Veterana de Guerra.`,
    nota: d => `Oito skins conhecidas, escolha nossa. Preço na Steam em dezembro de 2026. No conjunto, a Nova de Fábrica típica custa ${d.tipico} vezes a Testada em Campo (análise 18).` },
  tipos: {
    q: 'Quanto custa a Souvenir quando a normal custa US$ 100?',
    r: d => `Até abril de 2026, menos da metade: <b data-n="so_abr">US$ ${d.abr}</b>. Em 22 de maio ela passou a valer no contrato de troca, e em dezembro custa <b data-n="so_hoje">US$ ${d.hoje}</b>. Já a <b>StatTrak</b>, que conta as eliminações, custa cerca de <b data-n="st">${d.st}%</b> a mais que a normal.`,
    marco: '22 de maio: Souvenir passa a valer no contrato de troca', marcoC: '22 de maio: vale no contrato de troca', normal: 'preço da normal: US$ 100',
    nota: 'Souvenir ÷ normal da mesma skin e desgaste. Só Souvenir de antes de maio de 2026 e normal de US$ 1 ou mais. A coincidência não prova a causa. Fonte: análises 17 e 26.' },
  anos: {
    q: 'Em que anos as skins subiram?',
    r: d => `Em <b>${d.sub} de ${d.n}</b>. Ficaram quase paradas em <b>${d.parados}</b>. O melhor foi <b>${d.max}</b>, com <b data-n="ano_max">${d.vmax}</b>; o pior é <b>${d.min}</b>, com <b data-n="ano_min">${d.vmin}</b>.`,
    nota: 'Preço típico da mesma versão, de dezembro a dezembro; cinza é menos de 2%. Em 2026 a Valve baniu 960 mil contas de robôs (março) e liberou Souvenir no contrato de troca (maio): a data coincide, não prova a causa. Fonte: análise 10.' },
  calendario: {
    q: 'E dentro do ano, tem mês bom?',
    r: d => `Tem padrão, não regra: <b>${d.bom}</b> subiu em <b data-n="mes_bom">${d.nbom} dos 13</b> anos; <b>${d.ruins}</b>, só em <b data-n="mes_ruim">${d.nruim}</b>.`,
    nota: 'Cada quadro é um mês: quanto mudou o preço típico da mesma versão em relação ao mês anterior, em %. Fonte: tabela mensal.' },
  estreia: {
    q: 'Skin nova é mais cara?',
    r: d => `É. US$ 100 pagos no mês de estreia viram <b data-n="est1">US$ ${d.m1}</b> um mês depois e <b data-n="est6">US$ ${d.m6}</b> em seis. Depois o preço fica quase parado.`,
    nota: d => `Preço típico de ${d.n} versões que têm 24 meses de Steam, sem Souvenir. Fonte: análise 25.` },
  ocultas: {
    q: 'Uma regra do jogo mexe no preço?',
    r: d => `Muito. Em 22 de outubro de 2025 o jogo passou a trocar cinco skins <b>Ocultas</b> por uma <b>faca ou luva</b>. As Ocultas subiram e as facas e luvas caíram: US$ 100 nelas viraram <b data-n="fa_dez">US$ ${d.faDez}</b> em dezembro de 2025 e <b data-n="fa_hoje">US$ ${d.faHoje}</b> um ano depois.`,
    marco: '22 de outubro: a troca começa', oculto: 'Ocultas', facas: 'Facas e luvas', demais: 'as demais', base: 'US$ 100 em set de 2025',
    nota: d => `Preço típico de ${d.o} versões Ocultas de coleções com faca ou luva, ${d.f} de faca ou luva e ${d.d} das demais, sempre as mesmas. Cinco StatTrak dão só faca StatTrak. Setembro de 2025 vale US$ 100. A coincidência não prova a causa.` },
  cap4aviso: 'Isto conta o que já aconteceu. Não é recomendação de compra.',
  cem: {
    q: 'E se você tivesse guardado US$ 100 em uma skin?',
    r: d => `US$ 100 em cada uma destas oito famosas, em dezembro de <b>${d.ano}</b>. Em dezembro de 2026, <b>${d.g} de ${d.n}</b> valem mais; a <b>${d.nome}</b> viraria <b data-n="cem">US$ ${d.valor}</b>. A versão típica do mercado, <b data-n="tipica">US$ ${d.tipica}</b>.`,
    tipica: 'Versão típica', tipicaSub: 'todo o mercado', marca: 'os US$ 100 da compra', teto: 'comprada no teto da Steam, fora da conta', semPreco: 'ainda não tinha preço',
    nota: 'Oito famosas, escolha nossa: renderam mais que o comum. Preço da Steam, antes da taxa de 15%; a venda vira saldo da carteira. Doppler mistura fases e Case Hardened, padrões: os raros valem muito mais. Não é recomendação de compra.' },
  doze: {
    q: 'Guardar por um ano costuma dar certo?',
    r: d => `Depende do ano, e a taxa pesa. Nos últimos 12 meses, <b>${d.subiu}</b> de cada 10 versões subiu e só <b>${d.lucrou}</b> daria lucro depois da taxa de 15% da Steam. Depois da taxa, a maioria lucrou em só <b data-n="anos_lucro">${d.anos} dos ${d.n}</b> anos.`,
    f1: 'de cada 10 subiram em 12 meses', f2: 'dariam lucro depois da taxa', hist: 'De cada 10, quantas dariam lucro depois da taxa, ano a ano',
    nota: d => `${d.n} versões com venda em dezembro de 2025 e de 2026. Lucro: preço de venda dividido por 1,15 maior que o pago. Fonte: análise 11.` },
  campeas: {
    q: 'Qual foi a campeã de cada ano?',
    r: d => `Quase nunca a famosa. A maior alta foi da <b>${d.nome}</b>, em ${d.ano}: de ${d.de} para ${d.ate}, <b data-n="camp">${d.vezes} vezes</b> o preço. Muitas devolveram: a <b>${d.exNome}</b> foi de ${d.exAte} a <b data-n="camp_dep">${d.exDep}</b> um ano depois.`,
    dep: 'um ano depois:',
    nota: 'A que mais subiu de dezembro a dezembro entre as que custavam US$ 1 ou mais e venderam 30 unidades ou mais nos dois meses, sem Souvenir. 2026 vai até 23/12. Fonte: análise 09.' },
  famosas: {
    q: 'E as famosas, como andaram?',
    r: 'Começo irregular, alta forte de 2019 a 2025 e parte devolvida em 2026. Cada quadro tem a sua escala.',
    recorde: 'recorde', teto: 'no teto da Steam',
    nota: 'As mesmas oito famosas. Preço mensal na Steam, em dólar, de 2014 a 2026; mês sem venda fica em branco. Fonte: tabela mensal.' },
  cambio: {
    q: 'E para quem paga em real?',
    r: d => `Em real, o preço multiplicou cerca do dobro: <b data-n="vr">${d.real} vezes</b>, contra <b data-n="vd">${d.dolar} vezes</b> em dólar, desde janeiro de 2015. O dólar foi de R$ ${d.c0} para R$ ${d.c1}.`,
    base: 'preço de jan de 2015', real: 'em real', dolar: 'em dólar',
    nota: 'Preço típico das versões que já tinham venda em janeiro de 2015, e câmbio médio do mês. Sem descontar a inflação. Fonte: análise 19.' },
  sua: {
    q: 'E a sua skin?',
    r: 'Procure entre as <b>1.974</b>. O preço, a vida dela e quanto renderiam US$ 100.',
    nota: 'Preço mensal na Steam da versão normal mais negociada de cada skin; mês sem venda fica em branco. Compra perto do teto da Steam (US$ 400 até abril de 2017, perto de US$ 2 mil depois) fica fora da conta dos US$ 100.',
    hoje: 'dezembro de 2026', ultimo: 'último mês com venda,', recorde: 'recorde,', contra: 'contra o recorde', semPintura: 'sem pintura', nasLojas: 'nas lojas, anúncio de 22/12/2026', picoBuff: 'pico no Buff163,', ultSteam: 'último na Steam,', steam: 'Steam (venda)', buff: 'Buff163 (anúncio)', lojas: 'lojas',
    teto: 'Comprada nesse ano, ela estava no teto de preço da Steam: a conta dos US$ 100 não vale.', semAno: 'Ainda não tem um dezembro para comparar.', semHoje: 'Sem venda suficiente na Steam em dezembro de 2026.', acimaTeto: 'Hoje ela vale mais que o teto de preço da Steam, por isso quase não aparece lá.', loja: d => `Nas lojas, a partir de <b data-n="busca_loja">${d}</b> (anúncio de 22/12/2026).`,
    semPreco: 'Sem venda suficiente na Steam para desenhar a história.', soSouvenir: 'Só existe em versão Souvenir, que não entra nesta busca.',
    cem: d => `US$ 100 nela em dezembro de <b>${d.ano}</b> seriam <b data-n="busca_cem" style="color:${d.cor}">US$ ${d.valor}</b> em dezembro de 2026.`,
    nada: 'Nenhuma skin com esse nome.' },
  lojas: {
    q: 'Em qual loja está mais barato?',
    r: d => `Depende do preço da skin. Até US$ 1, a <b>${d.lb}</b> tem o menor preço em <b data-n="loja_b">${d.pb}%</b> das vezes. De US$ 10 para cima, é a <b>${d.lc}</b>, em <b data-n="loja_c">${d.pc}%</b>. E todas costumam sair cerca de <b data-n="steam">${d.steam}%</b> abaixo da Steam.`,
    g1: 'skins de até US$ 1', g2: 'skins de US$ 10 ou mais',
    nota: d => `${d.n} versões à venda nas cinco lojas em 22/12/2026. Preço de vitrine, sem taxa de depósito nem de saque; empate conta para as duas. Buff163, YouPin e DMarket ficaram de fora. Fonte: análise 22.` },
  mesma: {
    q: 'Quanto muda a mesma skin de uma loja para outra?',
    r: d => `A mesma <b>${d.nome}</b> sai por <b>${d.min}</b> na ${d.lmin} e por ${d.max} na ${d.lmax}: <b data-n="mesma">${d.dif}%</b> a mais. No caso típico de US$ 10 ou mais, a diferença é de <b data-n="dif">${d.tipica}%</b>.`,
    barata: 'mais barata',
    nota: 'Sete das oito famosas, no mesmo desgaste em todas as lojas; a Karambit Doppler ficou de fora porque duas lojas separam as fases. Menor anúncio de cada loja em 22/12/2026. Fonte: análise 21.' },
  fim: {
    f1: d => `Em 13 anos passaram US$ ${d.total} bilhões pela Steam. Em ${d.mes}, 10% das skins ficaram com ${d.conc}% do dinheiro.`,
    f2: d => `US$ 100 pagos na estreia viram US$ ${d.m6} em seis meses, no caso típico.`,
    f3: d => `A versão típica de dezembro de 2016 vale ${d.longo} vezes o preço dez anos depois. Mas, de um ano para o outro, a maioria só lucrou depois da taxa em ${d.anos} dos ${d.n} anos.`,
    steam: d => `Preço da Steam é o que o comprador paga. Quem vende paga 15% de taxa e recebe saldo da carteira Steam. Nas lojas de fora, a mesma skin custa cerca de ${d}% menos.` },
};
