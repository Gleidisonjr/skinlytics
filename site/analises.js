'use strict';
/* Caixas, 13 anos, lançamento, float e lojas. Usa as funções de painel.js. */
const Analises = (() => {
  /* ---------- simulador de caixas ---------- */
  // chances publicadas pela Valve
  const CHANCE = [['Mil-Spec Grade', .7992], ['Restricted', .1598], ['Classified', .032], ['Covert', .0064], ['Rara especial', .0026]];
  const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3 6.9 7.5.7-5.7 5 1.7 7.3L12 17.8l-6.5 3.9 1.7-7.3-5.7-5 7.5-.7z" fill="currentColor"/></svg>';
  let C, caixa, abrindo = false, rolagem = 0;
  const conta = {n: 0, gasto: 0, voltou: 0, linha: [0]};
  const escolhePeso = (l, peso) => { let r = Math.random() * l.reduce((t, x) => t + peso(x), 0); return l.find(x => (r -= peso(x)) < 0) ?? l.at(-1); };
  const comPreco = (s, st) => s.v.filter(v => v[V] === st && v[REF] && v[OFERTA]);
  function sorteia() {
    const grupo = escolhePeso(CHANCE, c => c[1])[0], s = S[caixa.tem[grupo][Math.random() * caixa.tem[grupo].length | 0]];
    let vs = Math.random() < .1 ? comPreco(s, 1) : []; if (!vs.length) vs = comPreco(s, 0);
    const v = vs.length ? escolhePeso(vs, x => x[OFERTA]) : s.v[0];
    return {s, v, grupo, valor: v[REF] ?? 0};
  }
  const rotulo = o => `${o.v[V] ? 'StatTrak ' : ''}${nome(o.s)}${o.v[D] ? ', ' + DESGASTE[o.v[D]] : ''}`;
  const carta = (o, real) => o.grupo === 'Rara especial' && !real
    ? `<div class="carta estrela" style="--c:${cor('Rara especial')};--ct:#14171c">${ESTRELA}</div>`
    : `<div class="carta" style="--c:${cor(o.grupo)};--ct:${corTexto(o.grupo)}">${mini ? `<img alt="" src="${imagem(mini[o.s.i], '256fx192f')}">` : ''}<small>${o.s.p ? o.s.a : ''}</small><b>${o.s.p ?? o.s.a}</b></div>`;
  function posiciona(i, desvio, anima) {
    const t = $('trilho'), c = t.children[i], x = $('rolo').clientWidth / 2 - c.offsetLeft - c.offsetWidth * desvio;
    if (rolagem) { rolagem.cancel(); rolagem = 0; }
    if (!anima) { t.style.transform = `translateX(${x}px)`; return Promise.resolve(); }
    rolagem = t.animate([{transform: `translateX(${$('rolo').clientWidth / 2 - t.children[3].offsetLeft}px)`}, {transform: `translateX(${x}px)`}], {duration: 5200, easing: 'cubic-bezier(.08,.72,.1,1)', fill: 'forwards'});
    const r = rolagem; return r.finished.then(() => { t.style.transform = `translateX(${x}px)`; r.cancel(); if (rolagem === r) rolagem = 0; }).catch(() => {});
  }
  function anota(o) { conta.n++; conta.gasto += caixa.custo; conta.voltou += o.valor; conta.linha.push(conta.voltou - conta.gasto); }
  async function abreCaixas(n) {
    if (abrindo) return; abrindo = true;
    document.querySelectorAll('.cx-botoes button,#cx-qual').forEach(b => b.disabled = true);
    const saiu = Array.from({length: n}, sorteia), melhor = saiu.reduce((a, b) => b.valor > a.valor ? b : a), so = n === 1;
    const enfeite = Array.from({length: 44}, sorteia); enfeite[38] = melhor;
    $('trilho').innerHTML = enfeite.map((o, i) => carta(o, i === 38)).join('');
    if (so) { $('cx-saiu').textContent = 'Abrindo'; await posiciona(38, .2 + Math.random() * .6, !calmo); } else posiciona(38, .5);
    const antes = conta.voltou - conta.gasto; saiu.forEach(anota); const saldo = conta.voltou - conta.gasto - antes, lucro = saiu.filter(o => o.valor > caixa.custo).length;
    $('cx-saiu').textContent = so
      ? `${rotulo(melhor)}. Vale ${dinheiro(melhor.valor)} e abrir custou ${dinheiro(caixa.custo)}: ${saldo < 0 ? 'faltaram' : 'sobraram'} ${dinheiro(Math.abs(saldo))}.`
      : `A melhor das ${num(n)} foi ${rotulo(melhor)}, de ${dinheiro(melhor.valor)}. ${lucro ? `Só ${num(lucro)} ${lucro > 1 ? 'pagaram' : 'pagou'} a abertura` : 'Nenhuma pagou a abertura'}, e no total ${saldo < 0 ? 'faltaram' : 'sobraram'} ${dinheiro(Math.abs(saldo))}.`;
    placar(); abrindo = false;
    document.querySelectorAll('.cx-botoes button,#cx-qual').forEach(b => b.disabled = false);
  }
  function placar() {
    const s = conta.voltou - conta.gasto; $('pl-n').textContent = num(conta.n); $('pl-g').textContent = dinheiro(conta.gasto); $('pl-v').textContent = dinheiro(conta.voltou);
    $('pl-s').textContent = dinheiro(s); $('pl-s').className = s < 0 ? 'perde' : s > 0 ? 'ganha' : ''; saldo();
  }
  function saldo() {
    const c = $('cx-saldo'), k = Math.min(2, devicePixelRatio), L = c.clientWidth, A = 220, g = c.getContext('2d'), l = conta.linha; c.width = L * k; c.height = A * k; g.scale(k, k);
    let lo = 0, hi = 0; for (const v of l) { if (v < lo) lo = v; if (v > hi) hi = v; } if (lo === hi) lo = -caixa.custo * 10; const f = (hi - lo) * .1; hi += Math.max(f, (hi - lo) * .13); lo -= f;
    const y = v => A - (v - lo) / (hi - lo) * A, x = i => l.length > 1 ? i / (l.length - 1) * L : 0;
    g.strokeStyle = '#8f99a8'; g.setLineDash([5, 6]); g.beginPath(); g.moveTo(0, y(0)); g.lineTo(L, y(0)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#b9c1cd'; g.font = '15px Saira'; g.textAlign = 'right'; g.fillText('empate', L, y(0) - 8); g.textAlign = 'left';
    if (l.length < 2) return; const fim = l.at(-1), tom = fim < 0 ? '#ff5a5f' : '#3ddc97';
    g.beginPath(); const p = Math.max(1, Math.floor(l.length / (L * 2))); for (let i = 0; i < l.length; i += p) g.lineTo(x(i), y(l[i])); g.lineTo(L, y(fim)); g.strokeStyle = tom; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
    g.lineTo(L, y(0)); g.lineTo(0, y(0)); g.globalAlpha = .16; g.fillStyle = tom; g.fill();
  }
  function zera() { Object.assign(conta, {n: 0, gasto: 0, voltou: 0, linha: [0]}); $('cx-saiu').textContent = 'Escolha uma caixa e abra.'; placar(); }
  function trocaCaixa(i) {
    caixa = C[i]; $('cx-qual').value = i; $('cx-foto').src = imagem(caixa.img, '256fx192f'); $('cx-foto').alt = caixa.n; textoCaixa(); zera();
    $('trilho').innerHTML = Array.from({length: 16}, () => carta(sorteia())).join(''); posiciona(8, .5);
    $('cx-todas').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
  }
  const textoCaixa = () => $('cx-custo').textContent = `${dinheiro(caixa.preco)} da caixa mais ${dinheiro(249)} da chave`;
  function textosCaixas() {
    const med = l => { l = [...l].sort((a, b) => a - b); return (l[l.length - 1 >> 1] + l[l.length >> 1]) / 2; }, m = med(C.map(c => c.devolve)), ch = med(C.map(c => c.chance)), melhor = C[0], pior = C.at(-1);
    $('p-caixas').textContent = `Nas ${C.length} caixas do jogo, abrir sempre custa mais do que volta. Na mediana, voltam ${num(m * 100)} centavos de cada dólar, e em ${pct(1 - ch)} das vezes a skin vale menos que a abertura.`;
    $('n-caixas').textContent = `A que mais devolve é a ${melhor.n} (${num(melhor.devolve * 100)} centavos) e a que menos devolve é a ${pior.n} (${num(pior.devolve * 100)}). Usa as chances publicadas pela Valve, StatTrak em uma de cada dez e preços de hoje. A chance de cada desgaste segue o que há à venda. Fases de Doppler contam como uma skin só, e as taxas de venda não entram.`;
  }
  function caixas() {
    $('cx-qual').innerHTML = C.map((c, i) => [c.n, i]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, i]) => `<option value="${i}">${n}</option>`).join('');
    $('cx-todas').innerHTML = C.map((c, i) => `<button type="button" data-i="${i}" aria-label="${c.n}: voltam ${num(c.devolve * 100)} centavos por dólar" style="--h:${c.devolve * 100}%"></button>`).join('') + '<div class="dica" hidden></div>';
    textosCaixas(); const k = C.findIndex(c => c.n === 'Kilowatt Case'); trocaCaixa(k < 0 ? 0 : k);
    $('cx-qual').addEventListener('change', e => trocaCaixa(+e.target.value));
    document.querySelector('.cx-botoes').addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.n) abreCaixas(+b.dataset.n); else if (b) zera(); });
    const t = $('cx-todas'), d = t.querySelector('.dica'), mostra = e => { const b = e.target.closest('button'); d.hidden = !b; if (b) { const c = C[+b.dataset.i]; d.innerHTML = `<b>${num(c.devolve * 100)} centavos</b>${c.n}, ${c.ano}`; d.style.left = limita(b.offsetLeft + b.offsetWidth / 2, 110, t.clientWidth - 110) + 'px'; d.style.bottom = b.offsetHeight + 10 + 'px'; } };
    t.addEventListener('pointerover', mostra); t.addEventListener('focusin', mostra); t.addEventListener('pointerleave', () => d.hidden = true); t.addEventListener('focusout', () => d.hidden = true);
    t.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !abrindo) trocaCaixa(+b.dataset.i); });
  }

  /* ---------- 13 anos ---------- */
  let grupo = 'Todas', evento;
  const botoesGrupo = (id, grupos) => $(id).innerHTML = grupos.map(g => `<button type="button" data-g="${g}">${g === 'Todas' ? '' : `<i class="cor" style="--c:${cor(g)};box-shadow:0 0 0 1px currentColor"></i>`}${g === 'Todas' ? 'Todas' : g === 'Rara especial' ? 'Facas e luvas' : RARIDADE[g][0]}</button>`).join('');
  const nMes = m => (+m.slice(0, 4) - 2013) * 12 + +m.slice(5, 7) - 1;
  const mesLongo = m => data(m + '-15', {month: 'long', year: 'numeric'});
  function historia() {
    const l = R.indice.filter(x => x[0] === grupo), pontos = l.map(x => [nMes(x[1]), x[2]]), alvo = $('indice');
    $('grupos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === grupo));
    const g = grafico(alvo, {pontos, altura: innerWidth < 700 ? 300 : 460, chao: 0, traco: grupo === 'Todas' ? '#14171c' : cor(grupo), refs: [[100, 'início = 100']], eixoY: v => num(v),
      eixoX: [...Array(+R.historico.ate.slice(0, 4) - 2014)].map((_, i) => [(2015 + i - 2013) * 12, String(2015 + i)]).filter((_, i) => innerWidth > 700 || i % 2 === 0), dica: i => `<b>${num(l[i][2])}</b>${mesLongo(l[i][1])}`});
    // cada acontecimento vira um ponto na linha
    const NS = 'http://www.w3.org/2000/svg';
    R.eventos.forEach((e, i) => { const m = nMes(e[0]) + (+e[0].slice(8) - 1) / 30.5, b = pontos.findIndex(p => p[0] >= m); if (b < 1) return; const [p, q] = [pontos[b - 1], pontos[b]], v = p[1] + (q[1] - p[1]) * (m - p[0]) / (q[0] - p[0]);
      const n = document.createElementNS(NS, 'g'); n.setAttribute('class', 'marco' + (i === evento ? ' on' : '')); n.innerHTML = `<circle cx="${g.x(m)}" cy="${g.y(v)}" r="${i === evento ? 11 : 8}"/><circle cx="${g.x(m)}" cy="${g.y(v)}" r="22" style="fill:transparent;stroke:none"/>`; n.addEventListener('click', () => mostraEvento(i)); g.extra.append(n); });
    alvo.querySelector('svg').append(g.extra); // os pontos ficam por cima da mira
  }
  function mostraEvento(i) {
    evento = i; const [dia, titulo, texto, fonte, todas, ocultas, militares] = R.eventos[i], v = x => `<dd>${comSinal(x) || '0%'}</dd>`;
    $('evento').innerHTML = `<div><time datetime="${dia}">${data(dia)}</time><h3>${titulo}</h3><p>${texto} <a href="${fonte}">Fonte</a></p></div><dl><div>${v(todas)}<dt>todas, em uma semana</dt></div><div>${v(ocultas)}<dt>Ocultas</dt></div><div>${v(militares)}<dt>Nível Militar</dt></div></dl>`;
    $('eventos').querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); historia();
  }
  function textosHistoria() {
    const l = R.indice.filter(x => x[0] === 'Todas'), pico = l.reduce((a, b) => b[2] > a[2] ? b : a), antes = new Date(+l[0][1].slice(0, 4), +l[0][1].slice(5, 7) - 2, 15).toISOString().slice(0, 7); // a primeira variação parte do mês anterior
    $('p-historia').textContent = `Uma skin com mais de um ano de vida custava, em ${mesLongo(l.at(-1)[1])}, ${num(l.at(-1)[2] / 100, 1)} vezes o que custava em ${mesLongo(antes)}. O topo foi em ${mesLongo(pico[1])}. Toque nos pontos para ver o que aconteceu em cada semana.`;
    $('n-historia').textContent = `O índice compara cada skin com ela mesma no mês anterior e usa a mediana. Uma skin só entra depois de um ano, porque quase todas caem logo após o lançamento, e Souvenir fica fora. A semana de cada acontecimento é comparada com a anterior: a data coincide, mas isso não prova a causa. 2013 começa em agosto e ${R.historico.ate.slice(0, 4)} vai até ${data(R.historico.ate, {day: 'numeric', month: 'long'})}.`;
    const max = Math.max(...R.anos.map(a => a[2]));
    $('anos').innerHTML = R.anos.map(([a, , d]) => `<div class="${a === 2013 || a === +R.historico.ate.slice(0, 4) ? 'parcial' : ''}"><b>${d < 1e6 ? '<1' : num(d / 1e6 * (moeda === 'brl' ? R.dolar[1] : 1))}</b><i style="--h:${d / max * 78}%"></i>${innerWidth < 700 ? String(a).slice(2) : a}</div>`).join('');
    document.querySelector('.anos figcaption').textContent = `Dinheiro movimentado por ano na Steam, em milhões de ${moeda === 'brl' ? 'reais' : 'dólares'}`;
  }

  /* ---------- lançamento ---------- */
  let lzGrupo = 'Todas', semana = 4;
  function lancamento() {
    const l = R.lancamento.filter(x => x[0] === lzGrupo), i = l.findIndex(x => x[1] === semana), p = l[i];
    $('lz-cem').textContent = dinheiro(10000, 0); $('lz-valor').textContent = dinheiro(p[2] * 10000, 0);
    $('lz-quando').textContent = semana === 0 ? 'Na mesma semana' : semana === 1 ? 'Uma semana depois' : semana % 52 === 0 ? (semana === 52 ? 'Um ano depois' : 'Dois anos depois') : `${semana} semanas depois`;
    $('lz-semana').value = semana; $('lz-semana').setAttribute('aria-valuetext', `${semana} semanas: ${$('lz-valor').textContent}`);
    $('lz-grupos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === lzGrupo));
    const g = grafico($('lz-curva'), {pontos: l.map(x => [x[1], x[2]]), banda: l.map(x => [x[1], x[3], x[4]]), altura: 230, chao: 0, topo: 1.02, esquerda: 0, eixoY: () => '', eixoX: [[0, 'lançamento'], [26, '6 meses'], [52, '1 ano'], [104, '2 anos']]});
    g.extra.innerHTML = `<circle cx="${g.x(semana)}" cy="${g.y(p[2])}" r="11" fill="#7434dd" stroke="#fff" stroke-width="5"/>`; $('lz-curva').foca = null;
    $('n-lancamento').textContent = `Mediana de ${num(lzTotal[lzGrupo])} versões lançadas entre 2014 e 2024, na Steam, sem Souvenir. Em cada semana entram as que venderam. A faixa clara cobre a metade central delas.`;
  }
  const lzTotal = {};

  /* ---------- float ---------- */
  function floats() {
    const l = R.float, alvo = $('float-grafico'), v = c => l.find(x => x[0] === c)?.[2];
    $('p-float').textContent = `Com float abaixo de 0,01, a skin custa ${num(v(0), 1)} vezes a Testada em Campo. O preço cai até perto de 0,20 e quase não muda mais, até o fim da régua. No pior float possível, 0,99, ela volta a custar ${num(v(99), 1)} vezes.`;
    grafico(alvo, {pontos: l.map(x => [x[0] / 100, x[2]]), banda: l.map(x => [x[0] / 100, x[3], x[4]]), altura: innerWidth < 700 ? 320 : 460, chao: 0, topo: 6, eixoY: x => num(x) + '×', eixoX: [[0, '0'], [.2, '0,2'], [.4, '0,4'], [.6, '0,6'], [.8, '0,8'], [.99, '1']],
      cortes: innerWidth < 900 ? LIMITES.slice(1, 5).map(x => [x, '']) : [[.07, ''], [.15, 'Testada em Campo'], [.38, ''], [.45, 'Veterana de Guerra']], refs: [[1, 'preço de Testada em Campo']],
      dica: i => `<b>${num(l[i][2], 2)} vezes</b>float ${num(l[i][0] / 100, 2)}, ${DESGASTE[l[i][1]]}`});
    $('n-float').textContent = `Junta o preço de venda de cada desgaste na Skinport com ${num(R.float_anuncios)} anúncios da LIS-SKINS com float exato e sem adesivo. A faixa cobre a metade central das skins. O float de uma skin nunca muda: ela não se desgasta com o uso.`;
  }

  /* ---------- lojas ---------- */
  function lojas() {
    const l = R.lojas, max = Math.max(...l.map(x => x[2])), vence = l.reduce((a, b) => b[3] > a[3] ? b : a), caro = l.at(-1);
    $('t-lojas').textContent = `${LOJA[vence[0]]} tem o menor preço em ${pct(vence[3])} das skins`;
    $('p-lojas').textContent = `Na ${LOJA[caro[0]]}, a mesma skin custa ${pct(caro[2])} a mais que na loja mais barata do dia. A barra mostra essa distância em cada loja: quanto menor, melhor.`;
    $('podio').innerHTML = l.map(x => `<li><b>${LOJA[x[0]]}</b><i style="--w:${x[2] / max * 100}%"></i><span class="p2">+${pct(x[2], 1)}<small>vence em ${pct(x[3])}</small></span></li>`).join('');
    $('n-lojas').textContent = `${num(R.comparadas)} skins de US$ 1 ou mais, anunciadas em pelo menos quatro lojas em ${data(R.dia)}. Mediana do menor anúncio, sem as taxas de cada loja.`;
  }

  return {
    inicia(c) {
      C = c; caixas(); const gs = ['Todas', 'Rara especial', 'Covert', 'Classified', 'Restricted', 'Mil-Spec Grade'];
      botoesGrupo('grupos', gs.filter(g => R.indice.some(x => x[0] === g))); botoesGrupo('lz-grupos', gs.filter(g => R.lancamento.some(x => x[0] === g)));
      R.lancamento.forEach(x => { if (x[1] === 0) lzTotal[x[0]] = x[5]; });
      $('eventos').innerHTML = R.eventos.map((e, i) => `<button type="button" data-i="${i}" aria-label="${e[1]}, ${data(e[0])}">${data(e[0], {month: 'short', year: '2-digit'}).replace('. de ', ' ').replace(' de ', ' ')}</button>`).join('');
      textosHistoria(); mostraEvento(R.eventos.length - 1); lancamento(); floats(); lojas();
      $('grupos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { grupo = b.dataset.g; historia(); } });
      $('eventos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mostraEvento(+b.dataset.i); });
      $('lz-semana').addEventListener('input', e => { semana = +e.target.value; lancamento(); });
      $('lz-grupos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { lzGrupo = b.dataset.g; lancamento(); } });
    },
    moeda() { textoCaixa(); zera(); textosHistoria(); lancamento(); },
    redesenha() { saldo(); if (!abrindo) posiciona($('trilho').children.length > 20 ? 38 : 8, .5); textosHistoria(); historia(); lancamento(); floats(); },
    imagens() { if (!abrindo && !conta.n) trocaCaixa(C.indexOf(caixa)); },
  };
})();
