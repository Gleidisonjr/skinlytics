/* Skinlytics Pregão: utilitários comuns (formatação pt-BR, escalas, miniaturas com substituto) */
(function () {
  const D = window.D;
  const B = (window.B = {});

  B.$ = (s, r) => (r || document).querySelector(s);
  B.reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- raridades: cor do jogo + nome em português
  B.RAR = {
    'Consumer Grade': ['Nível Consumidor', '#B0C3D9'],
    'Industrial Grade': ['Nível Industrial', '#5E98D9'],
    'Mil-Spec Grade': ['Nível Militar', '#4B69FF'],
    'Restricted': ['Restrito', '#B08CFF'],
    'Classified': ['Secreto', '#D32CE6'],
    'Covert': ['Oculto', '#EB4B4B'],
    'Rara especial': ['Rara especial', '#E4AE39'],
    'Extraordinary': ['Rara especial', '#E4AE39'],
    'Contraband': ['Contrabandeado', '#E4AE39'],
  };
  B.cor = g => (B.RAR[g] || B.RAR['Mil-Spec Grade'])[1];
  B.rar = g => (B.RAR[g] || [g])[0];
  B.DES = ['', 'Nova de Fábrica', 'Pouco Usada', 'Testada em Campo', 'Bem Desgastada', 'Veterana de Guerra'];
  B.TXT = '#ECE8DF'; B.TXT2 = '#A9ABB3'; B.MUDO = '#858994'; B.FIO = '#22252C'; B.FIO2 = '#353945';
  B.ALTA = '#56E0B2'; B.QUEDA = '#FF8A6A';

  // ---------- números
  const nf = (a, b) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: a, maximumFractionDigits: b == null ? a : b });
  const F0 = nf(0), F1 = nf(1), F2 = nf(2);
  B.n0 = v => F0.format(v);
  B.n1 = v => F1.format(v);
  B.n2 = v => F2.format(v);
  B.usd = c => 'US$ ' + (c >= 100000 ? F0.format(c / 100) : F2.format(c / 100));
  B.usdCurto = c => 'US$ ' + (c >= 10000 ? F0.format(c / 100) : F2.format(c / 100));
  B.pct = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + (d === 0 ? F0 : F1).format(Math.abs(v * 100)) + '%';
  B.seta = v => (v > 0.0005 ? '▲' : v < -0.0005 ? '▼' : '■');
  B.cls = v => (v > 0.0005 ? 'sobe' : v < -0.0005 ? 'cai' : 'zero');
  B.delta = (v, d) => v == null ? '<span class="zero num">s/d</span>' : `<span class="${B.cls(v)} num">${B.seta(v)} ${B.pct(v, d).replace(/^[+−]/, '')}</span>`;
  B.vezes = v => (v >= 10 ? F0.format(v) : F1.format(v)) + '×';
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  B.mes = i => { const m = i + 7; return MES[m % 12] + '/' + (2013 + Math.floor(m / 12)); };   // i = meses desde 2013-08
  B.ano = i => 2013 + Math.floor((i + 7) / 12);
  B.dia = s => { const [a, m, d] = s.split('-'); return +d + ' ' + MES[+m - 1] + ' ' + a; };
  B.mesDe = s => { const [a, m, d] = s.split('-').map(Number); return (a - 2013) * 12 + m - 8 + (d - 1) / 30.5; };

  // ---------- escalas
  B.lin = (d0, d1, r0, r1) => { const f = v => r0 + (v - d0) / (d1 - d0) * (r1 - r0); f.inv = p => d0 + (p - r0) / (r1 - r0) * (d1 - d0); return f; };
  B.log = (d0, d1, r0, r1) => { const a = Math.log(d0), b = Math.log(d1); const f = v => r0 + (Math.log(v) - a) / (b - a) * (r1 - r0); return f; };
  B.caminho = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  B.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- silhueta por arma
  const SNI = ['AWP', 'SSG 08', 'SCAR-20', 'G3SG1'], ESP = ['Nova', 'XM1014', 'MAG-7', 'Sawed-Off'], MET = ['M249', 'Negev'];
  B.sil = (arma, cat) => {
    if (cat === 'caixa') return 's-case';
    if (cat === 'Gloves' || /Gloves|Wraps/.test(arma)) return 's-glove';
    if (cat === 'Knives' || /Knife|Bayonet|Karambit|Daggers/.test(arma)) return /Karambit|Talon/.test(arma) ? 's-karambit' : 's-knife';
    if (SNI.includes(arma)) return 's-sniper';
    if (ESP.includes(arma)) return 's-shotgun';
    if (MET.includes(arma)) return 's-mg';
    if (cat === 'Pistols') return 's-pistol';
    if (cat === 'SMGs') return 's-smg';
    if (cat === 'Rifles') return 's-rifle';
    const PIS = ['Glock-18', 'USP-S', 'P2000', 'P250', 'Desert Eagle', 'Five-SeveN', 'Tec-9', 'CZ75-Auto', 'Dual Berettas', 'R8 Revolver', 'Zeus x27'];
    const SMG = ['MAC-10', 'MP9', 'MP7', 'MP5-SD', 'UMP-45', 'P90', 'PP-Bizon'];
    return PIS.includes(arma) ? 's-pistol' : SMG.includes(arma) ? 's-smg' : 's-rifle';
  };
  // miniatura: <img> real do CDN da Steam por cima de uma silhueta na cor da raridade (fica a silhueta se a imagem falhar)
  B.th = (id, arma, cat, rar, tam, estilo) => {
    const src = id ? `<img alt="" loading="lazy" decoding="async" src="${D.pre}${id}/${tam || '128fx96f'}" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : '';
    return `<span class="th" style="--r:${rar === 'caixa' ? B.TXT2 : B.cor(rar)};${estilo || ''}"><svg viewBox="0 0 100 44" aria-hidden="true"><use href="#${B.sil(arma, cat)}"/></svg>${src}</span>`;
  };
  // separa "StatTrak™ AK-47 | Redline (Field-Tested)" em arma, pintura, desgaste
  const DESEN = { 'Factory New': 1, 'Minimal Wear': 2, 'Field-Tested': 3, 'Well-Worn': 4, 'Battle-Scarred': 5 };
  B.parte = nome => {
    const m = nome.match(/^(★ )?(StatTrak™ |Souvenir )?(.+?)(?: \| (.+?))?(?: \((.+)\))?$/);
    return { st: (m[2] || '').trim(), arma: m[3], pint: m[4] || '', des: DESEN[m[5]] || 0 };
  };
  B.ABR = ['', 'NF', 'PU', 'TC', 'BD', 'VG'];

  // redesenha ao mudar a largura (com folga), devolve função de limpeza
  B.aoRedimensionar = (el, fn) => {
    let w = 0, t;
    const ro = new ResizeObserver(e => { const nw = Math.round(e[0].contentRect.width); if (nw !== w && nw > 0) { w = nw; clearTimeout(t); t = setTimeout(() => fn(nw), 60); } });
    ro.observe(el);
  };
  // gerador determinístico
  B.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- cabeçalho, fita e legenda de raridade
  B.$('#meta-itens').textContent = B.n0(D.resumo.itens);
  B.$('#meta-giro').textContent = 'US$ ' + B.n1(D.resumo.giro90 / 1e6) + ' mi';
  const item = f => {
    const [a, p, c, g, d, v, pr, va, im] = f;
    return `<span class="fi">${B.th(im, a, c, g)}<span><small>${B.esc(a)}${d ? ' · ' + B.ABR[d] : ''}</small> <b>${B.esc(p || a)}</b></span><span class="num">${B.usdCurto(pr)}</span>${B.delta(va)}</span>`;
  };
  const h = D.fita.map(item).join('');
  const tr = B.$('#fita-trilho');
  tr.innerHTML = h + `<span aria-hidden="true" style="display:contents">${h}</span>`;
  const bp = B.$('#fita-pausa'), fita = B.$('#fita');
  bp.onclick = () => { const p = fita.classList.toggle('parada'); bp.setAttribute('aria-pressed', p); bp.textContent = p ? '▶' : '❙❙'; bp.setAttribute('aria-label', p ? 'Retomar a fita' : 'Pausar a fita'); };
  if (B.reduz) { fita.classList.add('parada'); bp.hidden = true; fita.style.overflowX = 'auto'; }

  B.$('#leg-rar').innerHTML = ['Consumer Grade', 'Industrial Grade', 'Mil-Spec Grade', 'Restricted', 'Classified', 'Covert', 'Rara especial']
    .map(g => `<li><i style="background:${B.cor(g)}"></i>${B.rar(g)}${g === 'Rara especial' ? ' (facas e luvas)' : ''}</li>`).join('');

  // seção atual na navegação
  const links = [...document.querySelectorAll('.topo-nav a')];
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(l => l.setAttribute('aria-current', l.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('main section').forEach(s => io.observe(s));
})();
