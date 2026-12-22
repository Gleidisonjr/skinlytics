"""Coleta do dia e carga inicial do histórico. Tudo é gravado em Parquet na pasta dados/.

    python -m skinlytics.coleta              coleta de hoje
    python -m skinlytics.coleta --floats     preço por float exato, uma vez por semana
    python -m skinlytics.coleta --historico  histórico dos itens mais vendidos (uma vez, cerca de 50 minutos)
"""
import argparse
import collections
import datetime
import pathlib
import statistics
import time
import zoneinfo

import duckdb
import pyarrow as pa
import pyarrow.parquet as pq

from . import fontes

DADOS = pathlib.Path("dados")
NA_STEAM = 80  # skins consultadas uma a uma na Steam, que pediu pausa depois de 85
MINIMO = {"steam": 12_000, "lojas": 20_000, "outros": 10_000, "conteudo": 1_000, "noticias": 300, "floats": 50_000, "skinport": 8_000, "catalogo": 15_000, "dolar": 40}


def grava(linhas, destino, minimo=1):
    """Só substitui o arquivo se vier uma quantidade plausível de linhas. Grava ao lado e troca no fim."""
    if len(linhas) < minimo:
        raise ValueError(f"{destino}: vieram {len(linhas)} linhas, o mínimo é {minimo}")
    destino.parent.mkdir(parents=True, exist_ok=True)
    provisorio = destino.with_suffix(".parte")
    pq.write_table(pa.Table.from_pylist(linhas), provisorio, compression="zstd", compression_level=15)
    provisorio.replace(destino)
    print(f"{destino}: {len(linhas)} linhas")


def em_colunas(linhas):
    """Uma linha por item e um par de colunas por loja. O arquivo fica com menos da metade do tamanho."""
    itens = {}
    for l in linhas:
        i = itens.setdefault(l["nome"], {"nome": l["nome"], **{c: None for loja in fontes.LOJAS for c in (loja, f"{loja}_n")}})
        i[l["loja"]], i[f"{l['loja']}_n"] = l["centavos"], l["a_venda"]
    return sorted(itens.values(), key=lambda i: i["nome"])


def anota_jogadores(destino, quantos):
    antes = pq.read_table(destino).to_pylist() if destino.exists() else []
    agora = datetime.datetime.now(datetime.UTC).strftime("%Y-%m-%dT%H:%M")
    grava(antes + [{"hora": agora, "jogadores": quantos}], destino)


def coleta_do_dia(dados=DADOS, hoje=None):
    hoje = hoje or datetime.datetime.now(zoneinfo.ZoneInfo("America/Sao_Paulo")).date()
    itens = fontes.catalogo()
    grava(itens, dados / "catalogo.parquet", MINIMO["catalogo"])
    skins = {i["nome"] for i in itens}
    so_skins = lambda linhas: [l for l in linhas if l["nome"] in skins]

    outros, conteudo = fontes.outros_itens()
    grava(outros, dados / "outros_itens.parquet", MINIMO["outros"])
    grava(conteudo, dados / "caixas_conteudo.parquet", MINIMO["conteudo"])
    vendaveis = skins | {i["nome"] for i in outros}

    todas = [l for l in fontes.vendas_skinport() if l["nome"] in vendaveis]
    vendas = so_skins(todas)
    grava(todas, dados / "skinport" / f"{hoje}.parquet", MINIMO["skinport"])
    precos, falhas = fontes.anuncios()
    if len(falhas) > 2:
        raise RuntimeError(f"lojas demais fora do ar: {falhas}")
    grava(em_colunas(l for l in precos if l["nome"] in vendaveis), dados / "lojas" / f"{hoje}.parquet", MINIMO["lojas"])
    grava(fontes.dolar(), dados / "dolar.parquet", MINIMO["dolar"])
    grava(fontes.noticias(), dados / "noticias.parquet", MINIMO["noticias"])
    anota_jogadores(dados / "jogadores.parquet", fontes.jogadores())

    # a lista inteira fica em um arquivo só, e o que foi lido nos últimos três dias entra no histórico
    steam = so_skins(fontes.precos_steam())
    grava(steam, dados / "steam_lista.parquet", MINIMO["steam"])
    recentes = [l for l in steam if l["dia"] >= str(hoje - datetime.timedelta(days=3))]
    if recentes:
        grava(recentes, dados / "steam" / f"{hoje}.parquet")

    mais_vendidas = sorted(vendas, key=lambda l: (-l["vendas_90d"], l["nome"]))[:NA_STEAM]
    agora = fontes.steam_agora([l["nome"] for l in mais_vendidas])
    if agora:
        grava(agora, dados / "steam_agora" / f"{hoje}.parquet")


def floats(dados=DADOS):
    """Resume os anúncios por item e centésimo de float: quantos são, o mais barato e o preço típico."""
    faixas = collections.defaultdict(list)
    for nome, valor, centavos in fontes.anuncios_com_float():
        faixas[nome, min(99, int(valor * 100))].append(centavos)
    grava([{"nome": n, "centesimo": f, "anuncios": len(p), "menor": min(p), "tipico": round(statistics.median(p))}
           for (n, f), p in sorted(faixas.items())], dados / "floats.parquet", MINIMO["floats"])


def historico(dados=DADOS, quantos=2400, por_minuto=50):
    """Busca o passado das skins mais vendidas na Skinport em 90 dias que custam pelo menos US$ 1."""
    nomes = [n for n, in duckdb.connect().execute(f"""
        select c.nome from '{dados}/catalogo.parquet' c
        join '{max((dados / "skinport").glob("*.parquet"))}' v using (nome)
        where v.mediana_90d >= 1 and not c.souvenir
        order by v.vendas_90d desc, c.nome limit {quantos}""").fetchall()]
    linhas, falhas = [], 0
    for n, nome in enumerate(nomes, 1):
        inicio = time.monotonic()
        try:
            linhas += fontes.historico_steam(nome)
        except Exception as erro:
            falhas += 1
            print(f"falhou: {nome}: {erro}")
            if falhas > len(nomes) * .05:
                raise RuntimeError("falhas demais, a carga parou") from erro
        if n % 200 == 0:
            print(f"{n} de {len(nomes)} itens, {len(linhas)} preços", flush=True)
        time.sleep(max(0, 60 / por_minuto - (time.monotonic() - inicio)))
    grava(linhas, dados / "historico_steam.parquet", quantos)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--historico", action="store_true")
    p.add_argument("--floats", action="store_true")
    a = p.parse_args()
    historico() if a.historico else floats() if a.floats else coleta_do_dia()
