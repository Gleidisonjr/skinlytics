// Vocabulário da frase: quem, arranjo, medida, grupo, desde. E os formatos de número.
import { D } from './dados.js';

export const COR = ['#7E8C94', '#39C8EB', '#1B47F5', '#702DAA', '#CF5DD4', '#CC4C4B', '#D6AF2F', '#8A5A12'];
// tom escuro de cada raridade: detalhe do desenho de reserva e texto (AA no fundo claro)
export const COR_ESC = ['#55616A', '#0B6F8C', '#1236C4', '#561F87', '#9A2FA0', '#A53231', '#7D6208', '#5F3D08'];
export const RAR_PLURAL = ['Consumidor', 'Industrial', 'Militar', 'Restrito', 'Secreto', 'Oculto', 'Faca ou luva', 'Contrabando'];

let moeda = 'usd';
export const setMoeda = m => { moeda = m; };
export const getMoeda = () => moeda;
const nf = (v, d) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Dinheiro. Em reais usa o câmbio do mês informado (o último, se não disser). */
export function din(v, mes) {
  if (v == null || !isFinite(v)) return 'sem preço';
  const pre = moeda === 'brl' ? 'R$ ' : 'US$ ';
  if (moeda === 'brl') v *= D.cambio[mes == null ? D.M - 1 : mes];
  return pre + num(v);
}
export function num(v) {
  const a = Math.abs(v);
  if (a >= 1e9) return nf(v / 1e9, a >= 1e10 ? 0 : 1) + ' bi';
  if (a >= 1e6) return nf(v / 1e6, a >= 1e8 ? 0 : 1) + ' mi';
  if (a >= 1e5) return nf(v / 1e3, 0) + ' mil';
  if (a >= 1e4) return nf(v / 1e3, 1) + ' mil';
  if (a >= 100) return nf(v, 0);
  return nf(v, 2);
}
export const inteiro = v => Math.round(v).toLocaleString('pt-BR');
export const pct = (f, sinal) => (sinal && f > 0 ? '+' : '') + nf(f * 100, Math.abs(f) < 0.1 ? 1 : 0).replace('-', '−') + '%';
export function vezes(v) {
  if (v == null || !isFinite(v)) return 'sem dado';
  if (v >= 2) return nf(v, v >= 20 ? 0 : 1) + ' vezes';
  return pct(v - 1, true);
}
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesCurto = m => { const [a, b] = D.meses[m].split('-'); return `${MES[+b - 1]} ${a}`; };
export const mesLongo = m => { const [a, b] = D.meses[m].split('-'); return `${MESL[+b - 1]} de ${a}`; };
export const mesDe = t => D.meses.indexOf(t);

// ---------- quem
export const QUEM = [
  { id: 'todas', rot: 'todas as skins', nome: 'skins', f: () => true },
  { id: 'facas', rot: 'as facas', nome: 'facas', f: s => s.c === 5 },
  { id: 'luvas', rot: 'as luvas', nome: 'luvas', f: s => s.c === 6 },
  { id: 'rifles', rot: 'os rifles', nome: 'rifles', f: s => s.c === 0 || s.c === 1 },
  { id: 'pistolas', rot: 'as pistolas', nome: 'pistolas', f: s => s.c === 2 },
  { id: 'subs', rot: 'as submetralhadoras', nome: 'submetralhadoras', f: s => s.c === 3 },
  { id: 'pesadas', rot: 'as pesadas', nome: 'pesadas', f: s => s.c === 4 },
  { id: 'armas', rot: 'só as armas', nome: 'armas', f: s => s.c !== 5 && s.c !== 6 },
];

// ---------- arranjos
export const ARRANJO = [
  { id: 'bancada', rot: 'soltas na bancada' },
  { id: 'montes', rot: 'em montes', usa: 'g' },
  { id: 'fila', rot: 'em fila', usa: 'm' },
  { id: 'raias', rot: 'em raias de raridade', usa: 'm' },
  { id: 'regua', rot: 'na régua do tempo', usa: 'm', sem: ['estreia'] },
  { id: 'balanca', rot: 'na balança', usa: 'm', so: ['subiu', 'st', 'sv', 'fn'] },
];

// ---------- grupos (montes)
export const GRUPO = [
  { id: 'raridade', rot: 'raridade', de: s => s.r, nomes: () => D.raridades, cor: true },
  { id: 'tipo', rot: 'tipo de arma', de: s => s.c, nomes: () => ['Rifles', 'Rifles de precisão', 'Pistolas', 'Submetralhadoras', 'Pesadas', 'Facas', 'Luvas', 'Equipamento'] },
  { id: 'arma', rot: 'arma', de: s => s.arma, porValor: true },
  { id: 'ano', rot: 'ano de estreia', de: s => +D.meses[s.ini].slice(0, 4) },
  { id: 'loja', rot: 'loja mais barata', de: s => (s.lojaQual < 0 ? null : s.lojaQual), nomes: () => D.lojas, porValor: true },
];

// ---------- desde
export const DESDE = [
  { id: 'ano', rot: () => 'um ano atrás', curto: () => mesCurto(D.M - 13) },
  { id: '2023', rot: () => '2023', mes: () => mesDe('2023-01') },
  { id: '2020', rot: () => '2020', mes: () => mesDe('2020-01') },
  { id: '2018', rot: () => '2018', mes: () => mesDe('2018-01') },
  { id: '2015', rot: () => '2015', mes: () => mesDe('2015-01') },
  { id: 'estreia', rot: () => 'a estreia', curto: () => '3º mês de venda' },
  { id: 'recorde', rot: () => 'o próprio recorde', curto: () => 'recorde' },
  { id: 'umano', rot: () => 'a estreia, um ano depois', oculto: true, curto: () => 'estreia' },
  { id: 'marco', rot: () => 'as Ocultas virarem faca', oculto: true },
];
export const marcoOcultas = () => D.A['24'].dados.itens.find(m => /Ocultas/.test(m.nome));

/** Razão preço depois ÷ preço antes, conforme o "desde". null quando não havia preço. */
export function razaoDesde(s, d) {
  const M = D.M, se = D.serie, fx = moeda === 'brl' ? D.cambio : null;
  const cx = (a, b) => (fx ? fx[b] / fx[a] : 1);
  if (d === 'ano') return s.var1 == null ? null : (1 + s.var1) * cx(M - 13, M - 1);
  if (d === 'estreia') return s.v3 == null ? null : s.v3 * cx(Math.min(M - 1, s.ini + 2), M - 1);
  if (d === 'recorde') return s.preco == null || !s.rec ? null : Math.min(1, s.preco / s.rec);
  if (!se) return null;
  let a, b;
  if (d === 'umano') { a = s.ini; b = s.ini + 12; if (b > M - 1) return null; }
  else if (d === 'marco') { const mk = marcoOcultas(); a = mesDe(mk.de); b = mesDe(mk.ate); }
  else { a = DESDE.find(x => x.id === d).mes(); b = M - 1; }
  const pa = se.preco(s.i, a), pb = se.preco(s.i, b);
  return pa && pb ? (pb / pa) * cx(a, b) : null;
}

// ---------- medidas
const preco = s => (s.preco == null ? null : s.preco * (moeda === 'brl' ? D.cambio[D.M - 1] : 1));
const cv = v => (v == null ? null : v * (moeda === 'brl' ? D.cambio[D.M - 1] : 1));
export const MEDIDA = [
  { id: 'preco', rot: 'preço', de: preco, esc: 'log', fmt: v => dinCru(v), eixo: () => `preço na Steam em ${mesCurto(D.M - 1)}, escala logarítmica`, tipica: 'custa' },
  { id: 'subiu', rot: 'quanto subiram', de: (s, e) => razaoDesde(s, e.d), esc: 'razao', fmt: vezes, desde: true, neutro: 1, lados: ['caíram', 'subiram'],
    eixo: e => (e.d === 'recorde' ? 'preço de hoje contra o próprio recorde' : `preço de hoje ÷ preço de então, escala logarítmica`) },
  { id: 'din', rot: 'dinheiro que giram', de: s => cv(s.din || null), esc: 'log', fmt: v => dinCru(v), eixo: () => 'dinheiro em 12 meses (dez 2025 a nov 2026), escala logarítmica', tipica: 'girou' },
  { id: 'vend', rot: 'unidades vendidas', de: s => s.vend || null, esc: 'log', fmt: v => inteiro(v), eixo: () => 'unidades vendidas em 12 meses, escala logarítmica', tipica: 'vendeu' },
  { id: 'estreia', rot: 'quando estrearam', de: s => s.ini, esc: 'tempo', fmt: v => mesCurto(Math.round(v)), eixo: () => 'mês da primeira venda na Steam' },
  { id: 'st', rot: 'quanto a StatTrak custa a mais', de: s => s.st, esc: 'razao', fmt: vezes, neutro: 1, lados: ['custa menos', 'custa mais'], eixo: () => 'StatTrak ÷ normal, mesmo desgaste, escala logarítmica' },
  { id: 'fn', rot: 'quanto a Nova de Fábrica custa a mais', de: s => s.fn, esc: 'razao', fmt: vezes, neutro: 1, lados: ['custa menos', 'custa mais'], eixo: () => 'Nova de Fábrica ÷ Testada em Campo, escala logarítmica' },
  { id: 'sv', rot: 'quanto a Souvenir custa a mais', de: s => s.sv, esc: 'razao', fmt: vezes, neutro: 1, lados: ['custa menos', 'custa mais'], eixo: () => 'Souvenir ÷ normal, mesmo desgaste, escala logarítmica' },
  { id: 'lojas', rot: 'preço nas outras lojas', de: s => cv(s.lojaMin), esc: 'log', fmt: v => dinCru(v), eixo: () => 'menor preço pedido em 5 lojas em 22/12/2026, escala logarítmica', tipica: 'pede' },
  { id: 'dif', rot: 'diferença entre lojas', de: s => (s.lojaMin && s.lojaMax > s.lojaMin ? s.lojaMax / s.lojaMin - 1 : s.lojaMin ? 0.001 : null), esc: 'log', fmt: v => pct(v), eixo: () => 'loja mais cara contra a mais barata, escala logarítmica', min: 0.01 },
];
// valor já convertido para a moeda atual
export function dinCru(v) { return v == null || !isFinite(v) ? 'sem preço' : (moeda === 'brl' ? 'R$ ' : 'US$ ') + num(v); }

export const acha = (lista, id) => lista.find(x => x.id === id) || lista[0];
export function medidasDe(arr) {
  const a = acha(ARRANJO, arr);
  return MEDIDA.filter(m => (!a.so || a.so.includes(m.id)) && !(a.sem || []).includes(m.id));
}
export function mediana(v) {
  const a = v.filter(x => x != null && isFinite(x)).sort((x, y) => x - y);
  if (!a.length) return null; const h = a.length >> 1;
  return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
}
