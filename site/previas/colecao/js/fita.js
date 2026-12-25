// A fita: os 13 anos (ou as categorias) da pergunta, num gráfico pequeno ao lado da resposta.
import { D } from './dados.js';
import { COR, COR_ESC, getMoeda, num, pct, mesCurto, mesDe, marcoOcultas } from './medidas.js';

const usd = v => (getMoeda() === 'brl' ? 'R$ ' + num(v * D.cambio[D.M - 1]) : 'US$ ' + num(v));
const vz = v => num(v) + '×';
const S = (a, k) => a.dados.series[k];
const porNome = (a, n) => a.dados.series.find(s => s.nome === n);
const rar = n => D.raridades.indexOf(n);

const ESPEC = {
  '01': a => ({ tit: 'preço típico das versões, mês a mês', series: [{ v: S(a, 0).valores, forte: true }], fmt: usd, log: true }),
  '02': a => ({ tit: 'parte do dinheiro com os 10% do topo', series: [{ v: S(a, 0).valores, forte: true }], fmt: pct, de0: true }),
  '03': a => ({ tit: 'dinheiro por mês, até nov 2026', series: [{ v: S(a, 0).valores.slice(0, -1), forte: true }], fmt: usd, de0: true, pico: true }),
  '10': a => ({ tit: 'variação típica em cada ano', barras: a.dados.categorias, v: S(a, 0).valores, fmt: v => pct(v, true), zero: true, extremos: true }),
  '11': a => ({ tit: 'parte que subiu em 12 meses', series: [{ v: S(a, 0).valores, forte: true }], fmt: pct, de0: true, ref: 0.5, refTxt: 'metade' }),
  '12': a => ({ tit: 'distância típica do próprio recorde', series: [{ v: S(a, 0).valores, forte: true }], fmt: pct }),
  '13': a => ({ tit: 'preço típico por idade da skin', barras: a.dados.categorias, v: porNome(a, 'Todas').valores, fmt: usd, todos: true }),
  '14': a => ({ tit: 'versões novas por ano', barras: a.dados.categorias, v: S(a, 0).valores, fmt: v => num(v), extremos: 'max' }),
  '15': a => ({ tit: 'vezes o preço de jan 2015, por raridade', series: a.dados.series.filter(s => s.nome !== 'Todas').map(s => ({ v: s.valores, cor: COR[rar(s.nome)], nome: s.nome })), fmt: vz, log: true, ref: 1, de: mesDe('2015-01'), rotMaior: true }),
  '16': a => ({ tit: 'fatia do dinheiro de cada raridade', series: a.dados.series.map(s => ({ v: s.valores, cor: COR[rar(s.nome)], nome: s.nome })), fmt: pct, de0: true, rotMaior: true }),
  '17': a => ({ tit: 'StatTrak típica ÷ normal', series: [{ v: porNome(a, 'Todas').valores, forte: true }], fmt: vz, ref: 1, refTxt: 'igual', log: true }),
  '18': a => ({ tit: 'Nova de Fábrica ÷ Testada em Campo', series: [{ v: S(a, 0).valores, forte: true }], fmt: vz, ref: 1, refTxt: 'igual', log: true }),
  '19': a => ({ tit: 'vezes o preço de jan 2015', series: [{ v: S(a, 1).valores, nome: 'em dólar', cor: '#7E8C94' }, { v: S(a, 0).valores, nome: 'em real', forte: true }], fmt: vz, ref: 1, de: mesDe('2015-01'), log: true, rotTodos: true }),
  '24': a => ({ tit: 'dinheiro por mês e os 13 marcos', series: [{ v: S(D.A['03'], 0).valores.slice(0, -1), forte: true }], fmt: usd, de0: true, marcos: a.dados.itens }),
  '25': a => ({ tit: 'parte do preço de estreia, mês a mês', series: [{ v: S(a, 0).valores, forte: true }], fmt: pct, cat: a.dados.categorias, ref: 1 }),
  '26': a => ({ tit: 'Souvenir típica ÷ normal', series: [{ v: porNome(a, 'Todas').valores, forte: true }], fmt: vz, ref: 1, refTxt: 'igual', log: true }),
  '22': a => ({ tit: 'vezes em que cada loja tem o menor preço', barras: a.dados.categorias, v: S(a, 0).valores, fmt: pct, todos: true }),
  '07': a => ({ tit: 'vezes o preço do 3º mês, por raridade', barras: a.dados.categorias.slice(1), v: S(a, 0).valores.slice(1), fmt: vz, todos: true, cores: a.dados.categorias.slice(1).map(n => COR[rar(n)]), curto: true }),
};

export function pintaFita(cv, id, E) {
  const esp = id && ESPEC[id] ? ESPEC[id](D.A[id]) : null;
  cv.hidden = !esp; if (!esp) return;
  const W = 430, H = 118, g = cv.getContext('2d'), T = '#14171C', FR = '#46505B';
  cv.width = W * 2; cv.height = H * 2; g.setTransform(2, 0, 0, 2, 0, 0);
  g.font = '700 12.5px Instrument Sans, sans-serif'; g.fillStyle = T; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillText(esp.tit, 0, 0);
  const x0 = 2, x1 = W - 74, y0 = 26, y1 = H - 20;
  if (esp.barras) {
    const n = esp.v.length, lo = Math.min(0, ...esp.v), hi = Math.max(0, ...esp.v), bw = (x1 + 60 - x0) / n, y = v => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
    const iMax = esp.v.indexOf(Math.max(...esp.v)), iMin = esp.v.indexOf(Math.min(...esp.v));
    esp.v.forEach((v, k) => {
      const dest = esp.todos || (esp.extremos && (k === iMax || (esp.extremos !== 'max' && k === iMin)));
      g.fillStyle = esp.cores ? esp.cores[k] : dest ? T : '#9AA4AE'; const a = y(Math.max(0, v)), b = y(Math.min(0, v)); g.fillRect(x0 + k * bw + 2, a, bw - 4, Math.max(1.5, b - a));
      g.fillStyle = FR; g.font = '500 10.5px Instrument Sans, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
      let c = String(esp.barras[k]); if (/^\d{4}$/.test(c)) c = "'" + c.slice(2); if (esp.curto) c = c.split(' ')[0].slice(0, 9);
      if (n <= 8 || k % 2 === 0 || dest) g.fillText(c, x0 + (k + 0.5) * bw, y1 + 4, bw + 14);
      if (dest) { g.fillStyle = T; g.font = '700 11.5px Instrument Sans, sans-serif'; g.textBaseline = v >= 0 ? 'bottom' : 'top'; g.fillText(esp.fmt(v), x0 + (k + 0.5) * bw, v >= 0 ? a - 2 : b + 2); }
    });
    if (esp.zero) { g.fillStyle = T; g.fillRect(x0, y(0), x1 + 60 - x0, 1); }
    return;
  }
  const de = esp.de || 0, n = esp.series[0].v.length, todos = esp.series.flatMap(s => s.v.slice(de)).filter(v => v != null);
  let lo = Math.min(...todos), hi = Math.max(...todos); if (esp.de0) lo = Math.min(lo, 0); if (esp.ref != null) { lo = Math.min(lo, esp.ref); hi = Math.max(hi, esp.ref); }
  const f = v => (esp.log ? Math.log(v) : v), x = m => x0 + ((m - de) / (n - 1 - de)) * (x1 - x0), y = v => y1 - ((f(v) - f(lo)) / (f(hi) - f(lo) || 1)) * (y1 - y0);
  g.font = '500 10.5px Instrument Sans, sans-serif'; g.fillStyle = FR; g.textBaseline = 'top'; g.textAlign = 'center';
  if (esp.cat) { esp.cat.forEach((c, k) => { if (k % 6 === 0) { g.fillRect(x(k), y1 + 1, 1, 4); g.fillText(k ? c + ' meses' : 'estreia', x(k) + (k ? 0 : 14), y1 + 6); } }); }
  else D.meses.forEach((t, m) => { if (m >= de && t.endsWith('-01') && (+t.slice(0, 4)) % 4 === 2) { g.fillRect(x(m), y1 + 1, 1, 4); g.fillText(t.slice(0, 4), x(m), y1 + 6); } });
  g.fillStyle = '#AEB6BE'; g.fillRect(x0, y1 + 1, x1 - x0, 1);
  if (esp.ref != null) { g.setLineDash([2, 4]); g.strokeStyle = FR; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y(esp.ref)); g.lineTo(x1, y(esp.ref)); g.stroke(); g.setLineDash([]); }
  if (esp.marcos) { for (const mk of esp.marcos) { const m = mesDe(mk.dia.slice(0, 7)), oc = /Ocultas/.test(mk.nome); g.fillStyle = oc ? T : '#7B8691'; g.fillRect(x(m) - (oc ? 1 : 0.5), y0 - 2, oc ? 2 : 1, y1 - y0 + 2); if (oc) { g.font = '700 11px Instrument Sans, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText('Ocultas viram faca', x(m) - 5, y0 - 2); } } }
  const fim = [];
  esp.series.forEach(s => {
    g.beginPath(); let on = false; let ult = -1;
    for (let m = de; m < s.v.length; m++) { const v = s.v[m]; if (v == null || (esp.log && v <= 0)) { on = false; continue; } const X = x(m), Y = y(v); on ? g.lineTo(X, Y) : g.moveTo(X, Y); on = true; ult = m; }
    g.strokeStyle = s.cor || T; g.lineWidth = s.forte ? 2.4 : 1.6; g.lineJoin = 'round'; g.stroke();
    if (ult >= 0) fim.push({ s, m: ult, v: s.v[ult], y: y(s.v[ult]) });
  });
  // rótulo na ponta: da forte, de todas (se poucas) ou só da maior
  let rot = fim.filter(p => p.s.forte || esp.rotTodos); if (esp.rotMaior) rot = [fim.slice().sort((a, b) => b.v - a.v)[0]];
  rot.sort((a, b) => a.y - b.y); rot.forEach((p, k) => { if (k && p.y - rot[k - 1].y < 13) p.y = rot[k - 1].y + 13; });
  for (const p of rot) {
    g.fillStyle = p.s.cor || T; g.beginPath(); g.arc(x(p.m), y(p.v), 3.2, 0, 7); g.fill();
    g.fillStyle = T; g.font = '700 11.5px Instrument Sans, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(esp.fmt(p.v), x(p.m) + 7, p.y - (p.s.nome ? 6 : 0), 66);
    if (p.s.nome) { g.font = '500 10.5px Instrument Sans, sans-serif'; g.fillStyle = FR; g.fillText(p.s.nome, x(p.m) + 7, p.y + 6, 66); }
  }
  if (esp.refTxt) { g.font = '500 10.5px Instrument Sans, sans-serif'; g.fillStyle = FR; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(esp.refTxt, x0 + 2, y(esp.ref) - 2); }
  if (esp.pico) { const v = esp.series[0].v, k = v.indexOf(Math.max(...v)); g.fillStyle = T; g.beginPath(); g.arc(x(k), y(v[k]), 3.2, 0, 7); g.fill(); g.font = '700 11px Instrument Sans, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(`${esp.fmt(v[k])}, ${mesCurto(k)}`, x(k) - 7, y(v[k]) + 3); }
}
