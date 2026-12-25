// Carga e leitura do pacote de dados. Nenhum número nasce aqui: tudo vem de dados/.
export const D = { pronto: false };

export async function carregar() {
  const [col, ana] = await Promise.all([
    fetch('dados/colecao.json').then(r => r.json()),
    fetch('dados/analises.json').then(r => r.json()),
  ]);
  const C = col.campos, ix = k => C.indexOf(k);
  const S = col.skins.map((l, i) => {
    const o = { i };
    for (let k = 0; k < C.length; k++) o[C[k]] = l[k];
    o.titulo = o.nome ? `${o.arma} | ${o.nome}` : o.arma;
    o.busca = norm(o.titulo + ' ' + (o.origem || ''));
    if (o.lojas) {
      let mn = Infinity, mx = -Infinity, qual = -1;
      o.lojas.forEach((p, j) => { if (p != null) { if (p < mn) { mn = p; qual = j; } if (p > mx) mx = p; } });
      o.lojaMin = qual < 0 ? null : mn; o.lojaMax = qual < 0 ? null : mx; o.lojaQual = qual;
    } else { o.lojaMin = o.lojaMax = null; o.lojaQual = -1; }
    o.classe = classe(o);
    return o;
  });
  Object.assign(D, col, { S, N: S.length, M: col.meses.length, analises: ana.analises, serie: null, fotos: null });
  D.porId = new Map(S.map(s => [s.id, s]));
  D.A = Object.fromEntries(ana.analises.map(a => [a.id, a]));
  D.pronto = true;
  return D;
}

// Série mensal por skin (1,1 MB): chega depois do primeiro quadro.
export async function carregarSerie() {
  if (D.serie) return D.serie;
  const u = new Uint16Array(await (await fetch('dados/serie_skins.bin')).arrayBuffer());
  const M = D.M; let total = 0; const de = new Uint32Array(D.N);
  D.S.forEach((s, i) => { de[i] = total; total += M - s.ini; });
  const q = (f, i, m) => { const ini = D.S[i].ini; return m < ini || m >= M ? 0 : u[f * total + de[i] + m - ini]; };
  D.serie = {
    preco: (i, m) => { const v = q(0, i, m); return v ? Math.exp(v / 4000) / 1000 : null; },
    vendas: (i, m) => Math.round(Math.expm1((q(1, i, m) >> 1) / 2300)),
    repetido: (i, m) => (q(1, i, m) & 1) === 1,
    dinheiro: (i, m) => Math.expm1(q(2, i, m) / 3800),
  };
  return D.serie;
}

export async function carregarFotos() {
  if (!D.fotos) D.fotos = await (await fetch('dados/fotos.json')).json();
  return D.fotos;
}

let _ver = null; const _blocos = new Map();
export async function versoesDe(i) {
  if (!_ver) _ver = fetch('dados/versoes.json').then(r => r.json());
  const V = (await _ver).skins[i];
  if (!_blocos.has(V.bloco)) _blocos.set(V.bloco, fetch(`dados/versoes/${String(V.bloco).padStart(2, '0')}.bin`).then(r => r.arrayBuffer()));
  const buf = await _blocos.get(V.bloco);
  return V.versoes.map(([desgaste, tipo, ini, n, byte]) => {
    const p = new Uint16Array(buf, byte, n);
    const preco = new Array(D.M).fill(null);
    for (let k = 0; k < n; k++) if (p[k]) preco[ini + k] = Math.exp(p[k] / 4000) / 1000;
    return { desgaste, tipo, ini, preco, hoje: preco[D.M - 1] };
  });
}

export function norm(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }

// Forma do desenho de reserva, pela arma.
function classe(o) {
  const a = o.arma, c = D_CAT[o.c];
  if (c === 'Faca') return /Karambit|Talon/.test(a) ? 'garra' : /Butterfly|Daggers/.test(a) ? 'borboleta' : 'faca';
  if (c === 'Luva') return 'luva';
  if (c === 'Rifle de precisão') return 'precisao';
  if (c === 'Pistola' || c === 'Equipamento') return /Revolver|Desert/.test(a) ? 'pistolao' : 'pistola';
  if (c === 'Submetralhadora') return 'sub';
  if (c === 'Pesada') return /M249|Negev/.test(a) ? 'metralhadora' : 'escopeta';
  return 'rifle';
}
const D_CAT = ['Rifle', 'Rifle de precisão', 'Pistola', 'Submetralhadora', 'Pesada', 'Faca', 'Luva', 'Equipamento'];
