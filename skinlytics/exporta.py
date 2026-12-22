"""Confere os modelos e gera os arquivos que o painel lê.

    python -m skinlytics.exporta
"""
import argparse
import collections
import json
import pathlib
import re
import shutil

from .modelos import monta
from .qualidade import confere

VERSAO = "case when stattrak then 1 when souvenir then 2 else 0 end"


def slug(texto):
    return re.sub(r"[^a-z0-9]+", "-", texto.lower()).strip("-")


def escreve(destino, conteudo):
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(conteudo, ensure_ascii=False, separators=(",", ":"), default=str), encoding="utf-8")


def resumo(con):
    um = lambda sql: con.execute(sql).fetchone()
    lista = lambda sql: [list(l) for l in con.execute(sql).fetchall()]
    q = lambda v: f"round(quantile_cont({v}, .25), 4), round(median({v}), 4), round(quantile_cont({v}, .75), 4)"
    return {
        "dia": um("select max(dia) from skinport_dia")[0],
        "dolar": list(um("select dia, reais from dolar order by dia desc limit 1")),
        "itens": um("select count(*) from itens where preco is not null")[0],
        "vendas_90d": um("select sum(vendas_90d) from itens")[0],
        "dias_ruins": [str(d) for d, in con.execute("select dia from dias_ruins order by dia").fetchall()],
        "coletas": um("select count(distinct dia) from skinport_dia")[0],
        "movimento": lista("select grupo, itens, round(semana, 4), round(mes, 4), round(em_queda, 4) from movimento where itens >= 30"),
        "indice": lista("select grupo, dia, round(indice, 1), itens from indice order by grupo, dia"),
        "desgaste": lista(f"select ordem_desgaste, {q('razao')}, count(*) from desgaste group by 1 order by 1"),
        "stattrak": [*um(f"select {q('razao')}, count(*), round(avg((razao < 1)::int), 4) from stattrak")],
        "lojas": [*um(f"select {q('razao')}, count(*), round(avg((razao < 1)::int), 4) from lojas")],
        "lojas_pontos": lista("select nome, steam::int, menor_anuncio::int from lojas order by nome"),
    }


def familias(con):
    """Uma entrada por skin, com as versões (desgaste e StatTrak) dentro."""
    linhas = con.execute(f"""
        select skin_id, arma, pintura, categoria, grupo, float_min, float_max, coalesce(caixa, colecao) as origem,
          ordem_desgaste, {VERSAO} as versao, preco::int, janela, vendas_90d::int, round(variacao, 3),
          menor_anuncio::int, a_venda::int, steam::int, steam_dia, imagem, nome
        from itens order by arma, pintura, skin_id, versao, ordem_desgaste""").fetchall()
    fam, imagens, nomes = {}, collections.defaultdict(dict), {}
    for l in linhas:
        if l[0] not in fam:
            fam[l[0]] = {"i": len(fam), "a": l[1], "p": l[2] or "Vanilla", "c": l[3], "g": l[4], "f": [l[5], l[6]], "o": l[7], "v": []}
        f = fam[l[0]]
        f["v"].append([l[8], l[9], *l[10:18]])
        imagens[slug(l[1])].setdefault(f["i"], {}).setdefault(l[8] or 0, l[18])
        nomes[l[19]] = (slug(l[1]), f["i"], f"{l[9]}.{l[8] or 0}")
    return list(fam.values()), imagens, nomes


def exporta(dados="dados", site="site/dados"):
    con = monta(dados)
    problemas = confere(con)
    if problemas:
        raise SystemExit("Nada foi publicado:\n- " + "\n- ".join(problemas))
    site = pathlib.Path(site)
    shutil.rmtree(site, ignore_errors=True)
    lista, imagens, nomes = familias(con)
    escreve(site / "resumo.json", resumo(con))
    escreve(site / "skins.json", lista)
    # miniatura: a versão mais nova que existe de cada skin
    escreve(site / "miniaturas.json", [m[min(m)] for _, m in sorted((i, m) for arma in imagens.values() for i, m in arma.items())])

    armas = {a: {"imagens": m, "steam": {}, "skinport": {}} for a, m in imagens.items()}
    for tabela, valor, chave in (("steam_dia", "centavos", "steam"), ("skinport_dia", "mediana_7d", "skinport")):
        for nome, serie in con.execute(f"""
            select nome, list([datediff('day', date '2026-10-01', dia), {valor}::int] order by dia)
            from {tabela} where {valor} is not null group by nome having count(*) >= 2""").fetchall():
            if nome in nomes:
                arma, i, versao = nomes[nome]
                armas[arma][chave].setdefault(i, {})[versao] = serie
    for a, conteudo in armas.items():
        escreve(site / "armas" / f"{a}.json", conteudo)
    total = sum(p.stat().st_size for p in site.rglob("*.json"))
    print(f"{len(lista)} skins e {len(nomes)} versões em {site} ({total / 1e6:.1f} MB)")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--dados", default="dados")
    p.add_argument("--site", default="site/dados")
    a = p.parse_args()
    exporta(a.dados, a.site)
