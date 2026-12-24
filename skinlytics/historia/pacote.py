"""Etapa 6: pacote de dados para páginas interativas, a partir de dados_analiticos/.

    python -m skinlytics.historia.pacote [--pasta dados_analiticos] [--saida pacote]

Grava skins.json, skins_leve.json, serie_skins.bin, versoes.json, versoes/NN.bin, analises.json e LEIAME.md.
Depois lê tudo de volta e confere com as tabelas; se algo não bate, sai com erro. Os formatos estão no LEIAME.md gerado."""
import argparse
import json
import pathlib
import shutil

import duckdb
import numpy as np

from .respostas import monta as monta_respostas

PRECO, VENDAS, DINHEIRO = 4000, 2300, 3800  # escalas do logaritmo em 16 bits: cabem US$ 13 mil, 1,5 milhão de unidades e US$ 30 milhões
BLOCOS = 32
PREFIXO = "https://community.akamai.steamstatic.com/economy/image/"
CATEGORIAS = {
    "Pistola": ("CZ75-Auto", "Desert Eagle", "Dual Berettas", "Five-SeveN", "Glock-18", "P2000", "P250", "R8 Revolver", "Tec-9", "USP-S"),
    "Rifle": ("AK-47", "AUG", "FAMAS", "Galil AR", "M4A1-S", "M4A4", "SG 553"),
    "Rifle de precisão": ("AWP", "G3SG1", "SCAR-20", "SSG 08"),
    "Submetralhadora": ("MAC-10", "MP5-SD", "MP7", "MP9", "P90", "PP-Bizon", "UMP-45"),
    "Pesada": ("M249", "MAG-7", "Negev", "Nova", "Sawed-Off", "XM1014"),
    "Equipamento": ("Zeus x27",),
}
CATEGORIA = {arma: c for c, armas in CATEGORIAS.items() for arma in armas}


def categoria(arma, raridade):
    if raridade == "Faca ou luva":
        return "Luva" if arma.endswith("Gloves") or arma == "Hand Wraps" else "Faca"
    return CATEGORIA[arma]


# ---------- 16 bits: 0 no preço é ausência ----------
def dezesseis(x):
    q = np.round(x).astype(np.int64)
    if (q < 0).any() or (q > 65535).any():
        raise SystemExit("valor não cabe em 16 bits: ajuste as escalas")
    return q.astype("<u2")


def codifica(preco, vendas, repetido):
    """preco = exp(q / 4000) / 1000; vendas = arredonda(exp((q >> 1) / 2300) - 1), com o bit 0 ligado se o preço é repetido."""
    tem = ~np.isnan(preco)
    qp = np.zeros(preco.shape, "<u2")
    qp[tem] = dezesseis(np.log(preco[tem] * 1000) * PRECO)
    return qp, dezesseis(np.round(np.log1p(vendas) * VENDAS) * 2 + repetido)


def decodifica(qp, qv):
    return np.where(qp > 0, np.exp(qp / PRECO) / 1000, np.nan), np.round(np.expm1((qv >> 1) / VENDAS)), (qv & 1).astype(bool)


def colunas(con, sql):
    return con.execute(sql).fetchnumpy()


def carrega(con):
    """Matrizes versão x mês, com as versões em ordem de skin."""
    v = con.execute("select nome, skin_id, desgaste, tipo, estreia from versoes where no_historico order by skin_id, nome").fetchall()
    meses = [m for m, in con.execute("select unnest(generate_series(min(mes), max(mes), interval 1 month))::date from mensal").fetchall()]
    pos = {l[0]: i for i, l in enumerate(v)}
    d = colunas(con, f"select nome, datediff('month', date '{meses[0]}', mes) as m, preco, vendidas, dinheiro, preco_repetido from mensal")
    i, m = np.array([pos[n] for n in d["nome"]]), d["m"].astype(int)
    P, V, D, R = np.full((len(v), len(meses)), np.nan), *(np.zeros((len(v), len(meses))) for _ in "ab"), np.zeros((len(v), len(meses)), bool)
    P[i, m], V[i, m], D[i, m], R[i, m] = d["preco"], d["vendidas"], d["dinheiro"], d["preco_repetido"]
    return v, meses, P, V, D, R


def limpa(x, casas=4):
    return None if x is None or np.isnan(x) else float(f"{x:.{casas}g}")


def fichas(con, versoes, meses, P, V, D, R):
    """Uma ficha por skin. Preço, variação e recorde são sempre da mesma versão, a de referência: a normal mais vendida no
    último mês e nos 12 anteriores que ainda tenha preço, para a conta não mudar quando muda a mistura de versões."""
    ficha = {l[0]: l[1:] for l in con.execute("select skin_id, any_value(arma), any_value(pintura), any_value(raridade), any_value(colecao), any_value(caixa_principal), any_value(lancamento) from versoes group by 1").fetchall()}
    imagem = dict(con.execute("select skin_id, imagem from imagens").fetchall())
    cheios = [i for i, in con.execute(f"select datediff('month', date '{meses[0]}', mes) from meses where completo order by mes desc limit 12").fetchall()]
    fim, tres = len(meses) - 1, dict(con.execute("select nome, preco_3_mes from versoes where no_historico").fetchall())
    grupos = {}
    for i, l in enumerate(versoes):
        grupos.setdefault(l[1], []).append(i)
    saida = []
    for sid, linhas in grupos.items():
        arma, pintura, raridade, colecao, caixa, lancamento = ficha[sid]
        linhas = np.array(linhas)
        r = max(linhas, key=lambda i: (versoes[i][3] == "Normal", not np.isnan(P[i, fim]), V[i, -13:].sum(), V[i].sum(), versoes[i][0]))
        nome, _, desgaste, tipo, estreia = versoes[r]
        nasce = min(int(np.flatnonzero(~np.isnan(P[i]))[0]) for i in linhas)
        firme = (V[r] >= 10) & ~R[r] & ~np.isnan(P[r])
        topo = int(np.nanargmax(np.where(firme, P[r], np.nan))) if firme.any() else None
        hoje, antes, terceiro = P[r, fim], P[r, fim - 12] if fim >= 12 else np.nan, tres[nome]
        velha = (meses[fim].year - estreia.year) * 12 + meses[fim].month - estreia.month >= 12
        precos = P[linhas, fim]
        precos = precos[~np.isnan(precos)]
        url = imagem.get(sid) or ""
        saida.append({
            "id": sid, "arma": arma, "nome": pintura or "", "raridade": raridade, "categoria": categoria(arma, raridade),
            "origem": caixa or colecao or None, "origem_tipo": "caixa" if caixa else "coleção" if colecao else None,
            "colecao": colecao or None, "caixa": caixa or None, "lancamento": str(lancamento)[:10] if lancamento else None,
            "estreia": f"{meses[nasce]:%Y-%m}", "foto": url,
            "versoes": len(linhas), "versao": {"nome": nome, "desgaste": desgaste, "tipo": tipo},
            "preco": limpa(hoje), "preco_repetido": bool(R[r, fim]), "vendas_mes": int(V[r, fim]),
            "mediana_versoes": limpa(np.median(precos)) if len(precos) else None,
            "faixa": [limpa(precos.min()), limpa(precos.max())] if len(precos) else None,
            "dinheiro_12m": round(float(D[np.ix_(linhas, cheios)].sum())), "vendas_12m": int(V[np.ix_(linhas, cheios)].sum()),
            "variacao_1_ano": limpa(hoje / antes - 1), "vezes_3_mes": limpa(hoje / terceiro) if velha and terceiro else None,
            "recorde": limpa(P[r, topo]) if topo is not None else None, "recorde_mes": f"{meses[topo]:%Y-%m}" if topo is not None else None,
            "_linhas": linhas, "_ref": int(r), "_nasce": nasce})
    return sorted(saida, key=lambda s: (-s["dinheiro_12m"], s["id"]))


def escreve(caminho, conteudo, **k):
    caminho.write_text(json.dumps(conteudo, ensure_ascii=False, allow_nan=False, **(k or {"separators": (",", ":")})) + "\n", encoding="utf-8")


def grava(pasta="dados_analiticos", base="dados_base", saida="pacote"):
    from .analises import abre
    con, saida = abre(pasta), pathlib.Path(saida)
    con.execute("SET memory_limit='2GB'; SET threads=2")
    con.execute(f"create view imagens as select skin_id, any_value(imagem) as imagem from '{base}/skins.parquet' group by 1")
    versoes, meses, P, V, D, R = carrega(con)
    skins = fichas(con, versoes, meses, P, V, D, R)
    ultimo, = con.execute("select max(dia) from por_dia").fetchone()
    parcial, = con.execute("select not completo from meses order by mes desc limit 1").fetchone()
    cheios = [m for m, in con.execute("select mes from meses where completo order by mes desc limit 12").fetchall()]
    saida.mkdir(parents=True, exist_ok=True)
    shutil.rmtree(saida / "versoes", ignore_errors=True)
    (saida / "versoes").mkdir()
    fim = len(meses)
    comum = {"gerado_de": "dados_analiticos", "ultimo_dia": str(ultimo), "ultimo_mes_parcial": bool(parcial), "meses": [f"{m:%Y-%m}" for m in meses]}
    periodo = {"doze_meses": [f"{min(cheios):%Y-%m}", f"{max(cheios):%Y-%m}"]}

    # ---- fichas: completa e sem foto
    publicas = [{k: v for k, v in s.items() if k[0] != "_"} for s in skins]
    escreve(saida / "skins.json", {**comum, **periodo, "skins": publicas})
    chaves = ["id", "arma", "nome", "raridade", "categoria", "origem", "estreia", "preco", "dinheiro_12m", "vendas_12m", "variacao_1_ano", "vezes_3_mes", "recorde", "recorde_mes"]

    # ---- série leve: uma por skin, da estreia ao último mês
    dinheiro = np.array([D[s["_linhas"]].sum(0) for s in skins])
    unidades = np.array([V[s["_linhas"]].sum(0) for s in skins])
    ref = np.array([s["_ref"] for s in skins])
    qp, qv = codifica(P[ref], unidades, R[ref])
    qd = dezesseis(np.log1p(dinheiro) * DINHEIRO)
    nasce = [s["_nasce"] for s in skins]
    (saida / "serie_skins.bin").write_bytes(b"".join(q[i, n:].tobytes() for q in (qp, qv, qd) for i, n in enumerate(nasce)))
    escreve(saida / "skins_leve.json", {**comum, **periodo, "campos": [*chaves, "inicio", "desgaste", "tipo"],
            "skins": [[*(s[k] for k in chaves), s["_nasce"], s["versao"]["desgaste"], s["versao"]["tipo"]] for s in skins]})

    # ---- séries por versão, em blocos: as skins que mais movimentam ficam nos primeiros
    qp, qv = codifica(P, V, R)
    indice, tamanho = [], -(-len(skins) // BLOCOS)
    for b in range(0, len(skins), tamanho):
        partes, deslocamento = [], 0
        for s in skins[b:b + tamanho]:
            lista = []
            for i in s["_linhas"]:
                n, f = (int(x) for x in np.flatnonzero(~np.isnan(P[i]))[[0, -1]])
                partes += [qp[i, n:f + 1].tobytes(), qv[i, n:f + 1].tobytes()]
                lista.append([versoes[i][2], versoes[i][3], n, f - n + 1, deslocamento])
                deslocamento += 4 * (f - n + 1)
            indice.append({"id": s["id"], "bloco": b // tamanho, "versoes": lista})
        (saida / "versoes" / f"{b // tamanho:02}.bin").write_bytes(b"".join(partes))
    escreve(saida / "versoes.json", {**comum, "campos": ["desgaste", "tipo", "inicio", "meses", "byte"], "skins": indice})

    escreve(saida / "analises.json", {**comum, **periodo, "analises": monta_respostas(pasta, con)})
    confere(saida, con, versoes, meses, P, V, D, R)
    leiame(saida, comum, periodo, len(skins), len(versoes))
    total = sum(a.stat().st_size for a in saida.rglob("*") if a.is_file())
    print(f"{saida}: {len(skins)} skins, {len(versoes)} versões, {total / 1e6:.1f} MB")


# ---------- conferência: lê os arquivos como uma página leria ----------
def le(saida):
    saida = pathlib.Path(saida)
    leve, ind = (json.loads((saida / a).read_text(encoding="utf-8")) for a in ("skins_leve.json", "versoes.json"))
    M, n0 = len(leve["meses"]), [s[leve["campos"].index("inicio")] for s in leve["skins"]]
    bruto, T = np.frombuffer((saida / "serie_skins.bin").read_bytes(), "<u2"), sum(M - n for n in n0)
    porskin, o = {}, 0
    for s, n in zip(leve["skins"], n0):
        k = M - n
        porskin[s[0]] = (n, *decodifica(bruto[o:o + k], bruto[T + o:T + o + k]), np.expm1(bruto[2 * T + o:2 * T + o + k] / DINHEIRO))
        o += k
    if len(bruto) != 3 * T:
        raise SystemExit("serie_skins.bin com tamanho errado")
    blocos, porversao = {a.stem: a.read_bytes() for a in (saida / "versoes").glob("*.bin")}, {}
    for s in ind["skins"]:
        for desgaste, tipo, n, k, byte in s["versoes"]:
            q = np.frombuffer(blocos[f"{s['bloco']:02}"], "<u2", 2 * k, byte)
            porversao[s["id"], desgaste, tipo] = (n, *decodifica(q[:k], q[k:]))
    return porskin, porversao


def confere(saida, con, versoes, meses, P, V, D, R):
    porskin, porversao = le(saida)
    erros = []
    perto = lambda a, b, folga: a.shape == b.shape and np.array_equal(np.isnan(a), np.isnan(b)) and not (np.abs(a - b) > .00025 * np.abs(b) + folga).any()
    if len(porversao) != len(versoes):
        erros.append(f"{len(porversao)} versões gravadas, {len(versoes)} esperadas")
    for i, (nome, sid, desgaste, tipo, _) in enumerate(versoes):
        n, p, v, r = porversao[sid, desgaste, tipo]
        t = slice(n, n + len(p))
        fora = np.ones(len(meses), bool)
        fora[t] = False
        if not (perto(p, P[i, t], 0) and perto(v, V[i, t], .5) and np.array_equal(r, R[i, t])) or (~np.isnan(P[i, fora])).any():
            erros.append(f"série de {nome}")
    soma_d, soma_v = np.zeros(len(meses)), np.zeros(len(meses))
    for n, _, v, _, d in porskin.values():
        soma_v[n:] += v
        soma_d[n:] += d
    csv = con.execute("select sum(vendidas), sum(dinheiro) from mensal group by mes order by mes").fetchnumpy()
    a, b = (np.asarray(x, float) for x in csv.values())
    if np.abs(soma_v / a - 1).max() > .001 or np.abs(soma_d / b - 1).max() > .001:
        erros.append("a soma das skins não dá o total do mês")
    pacote = json.loads((pathlib.Path(saida) / "skins.json").read_text(encoding="utf-8"))
    skins, ate = pacote["skins"], pacote["doze_meses"][1]
    doze, vendidas = con.execute(f"select sum(dinheiro), sum(vendidas) from mensal where mes > date '{ate}-01' - interval 12 month and mes <= date '{ate}-01'").fetchone()
    if abs(sum(s["dinheiro_12m"] for s in skins) / doze - 1) > 1e-4 or sum(s["vendas_12m"] for s in skins) != vendidas:
        erros.append("a soma de 12 meses das skins não dá o total do mercado")
    if faltam := sum(not s["foto"] for s in skins):
        erros.append(f"{faltam} skins sem foto")
    if erros:
        raise SystemExit(f"{len(erros)} erros no pacote:\n- " + "\n- ".join(erros[:20]))
    print("pacote conferido com as tabelas")


def leiame(saida, comum, periodo, n_skins, n_versoes):
    kb = lambda a: f"{(saida / a).stat().st_size / 1024:,.0f} KB".replace(",", ".")
    blocos = sorted((saida / "versoes").glob("*.bin"))
    dia = "/".join(reversed(comum["ultimo_dia"].split("-")))
    campos = {"skins": f"{n_skins:,}".replace(",", "."), "versoes": f"{n_versoes:,}".replace(",", "."), "meses": str(len(comum["meses"])), "dia": dia,
              "de": periodo["doze_meses"][0], "ate": periodo["doze_meses"][1], "blocos": str(len(blocos)), "ultimo": f"{len(blocos) - 1:02}",
              "kb_bloco": f"{sum(b.stat().st_size for b in blocos) / 1024 / len(blocos):.0f} KB", "kb_versoes": f"{sum(b.stat().st_size for b in blocos) / 1e6:.1f} MB".replace(".", ","),
              **{f"kb:{a}": kb(a) for a in ("skins.json", "skins_leve.json", "serie_skins.bin", "versoes.json", "analises.json")}}
    texto = (pathlib.Path(__file__).parent / "pacote.md").read_text(encoding="utf-8")
    for k, v in campos.items():
        texto = texto.replace("{{" + k + "}}", v)
    if "{{" in texto:
        raise SystemExit("marcador sem valor no pacote.md")
    (saida / "LEIAME.md").write_text(texto, encoding="utf-8")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--pasta", default="dados_analiticos")
    p.add_argument("--base", default="dados_base")
    p.add_argument("--saida", default="pacote")
    a = p.parse_args()
    grava(a.pasta, a.base, a.saida)
