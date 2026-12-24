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


LOJAS = ("skinport", "csfloat", "market_csgo", "waxpeer", "lis_skins")


def resumo(con):
    um = lambda sql: con.execute(sql).fetchone()
    lista = lambda sql: [list(l) for l in con.execute(sql).fetchall()]
    return {
        "dia": um("select max(dia) from skinport_dia")[0],
        "dolar": list(um("select dia, reais from dolar order by dia desc limit 1")),
        "itens": um("select count(*) from itens where preco is not null")[0],
        "precos": um("select count(*) from lojas_dia")[0],
        "lojas": lista("select loja, itens, round(acima_do_menor, 4), round(vezes_menor, 4) from ranking_lojas"),
        "comparadas": um("select count(distinct nome) from comparador")[0],
        "desgaste": lista("select ordem_desgaste, round(median(razao), 4), count(*) from desgaste group by 1 order by 1"),
        "stattrak": list(um("select round(median(razao), 4), round(avg((razao < 1)::int), 4), count(*) from stattrak")),
        "float": lista("select centesimo, ordem_desgaste, round(razao, 4), round(q1, 4), round(q3, 4) from float_total"),
        "float_anuncios": um("select sum(anuncios) from float_total")[0],
        "lancamento": lista("select grupo, semana, round(razao, 4), round(q1, 4), round(q3, 4), itens from historia_lancamento order by grupo, semana"),
        "indice": lista("select grupo, strftime(mes, '%Y-%m'), round(indice, 1), itens from historia_indice order by grupo, mes"),
        "anos": lista("select ano, vendas, dolares from historia_ano order by ano"),
        "historico": dict(zip(("linhas", "skins", "de", "ate"), um("select linhas, skins_com_venda, primeiro_dia, ultimo_dia from historia_coleta"))),
        "eventos": lista("select dia, titulo, texto, fonte, round(variacao, 4), round(ocultas, 4), round(militares, 4) from eventos"),
    }


def familias(con):
    """Uma entrada por skin, com as versões (desgaste e StatTrak) dentro."""
    linhas = con.execute(f"""
        select skin_id, arma, pintura, categoria, grupo, float_min, float_max, coalesce(caixa, colecao) as origem,
          ordem_desgaste, {VERSAO} as versao, preco::int, janela, vendas_90d::int, round(variacao, 3),
          coalesce(preco, l.meio)::int as referencia, coalesce(a_venda_total, 0)::int, steam::int, steam_dia, imagem, nome
        from itens left join (select nome, median(centavos) as meio from lojas_dia group by nome) l using (nome)
        order by arma, pintura, skin_id, versao, ordem_desgaste""").fetchall()
    fam, imagens, nomes = {}, collections.defaultdict(dict), {}
    for l in linhas:
        if l[0] not in fam:
            fam[l[0]] = {"i": len(fam), "a": l[1], "p": l[2], "c": l[3], "g": l[4], "f": [l[5], l[6]], "o": l[7], "v": []}
        f = fam[l[0]]
        f["v"].append([l[8], l[9], *l[10:18]])
        imagens[slug(l[1])].setdefault(f["i"], {}).setdefault(l[8] or 0, l[18])
        nomes[l[19]] = (slug(l[1]), f["i"], f"{l[9]}.{l[8] or 0}")
    return list(fam.values()), imagens, nomes


def caixas(con, lista):
    """As caixas com conta completa e, dentro de cada raridade, os números das skins em skins.json."""
    numero = {}
    for f in lista:
        numero.setdefault(f"{f['a']} | {f['p']}" if f["p"] else f["a"], f["i"])
    conteudo = collections.defaultdict(lambda: collections.defaultdict(list))
    for caixa, grupo, skin in con.execute("select caixa, grupo, skin from caixa_skins where comum is not null order by all").fetchall():
        if skin in numero:
            conteudo[caixa][grupo].append(numero[skin])
    return [{"n": n, "ano": ano, "img": img, "preco": round(p), "custo": round(c), "volta": round(r), "devolve": round(d, 4),
             "chance": round(ch, 4), "tem": conteudo[n]}
            for n, ano, img, p, c, r, d, ch in con.execute("""
                select caixa, year(c.lancamento::date), o.imagem, caixa_centavos, custo, retorno, devolve, chance_de_lucro
                from caixas c join caixas_chance using (caixa) join outros o on o.nome = caixa order by devolve desc""").fetchall()]


def exporta(dados="dados", site="site/dados", analiticos="dados_analiticos"):
    con = monta(dados, analiticos=analiticos)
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

    escreve(site / "caixas.json", caixas(con, lista))

    # um arquivo por arma, lido só quando a skin é aberta: imagens, preço em cada loja e as três séries
    armas = {a: {"imagens": m, "lojas": {}, "longo": {}, "steam": {}, "skinport": {}} for a, m in imagens.items()}
    for nome, *precos in con.execute(f"""
            pivot (select nome, loja, centavos::int as c from lojas_dia) on loja in {LOJAS} using first(c)""").fetchall():
        if nome in nomes:
            arma, i, versao = nomes[nome]
            armas[arma]["lojas"].setdefault(i, {})[versao] = precos
    for nome, serie in con.execute("""
            select nome, list([datediff('month', date '2013-08-01', mes), if(centavos < 10, round(centavos, 1), round(centavos))] order by mes) from historia_mensal group by nome""").fetchall():
        if nome in nomes:
            arma, i, versao = nomes[nome]
            armas[arma]["longo"].setdefault(i, {})[versao] = serie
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
    p.add_argument("--analiticos", default="dados_analiticos")
    a = p.parse_args()
    exporta(a.dados, a.site, a.analiticos)
