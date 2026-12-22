"""Coleta do dia e carga inicial do histórico. Tudo é gravado em Parquet na pasta dados/.

    python -m skinlytics.coleta              coleta de hoje
    python -m skinlytics.coleta --historico  histórico dos itens mais vendidos (uma vez, cerca de 50 minutos)
"""
import argparse
import datetime
import pathlib
import time
import zoneinfo

import duckdb
import pyarrow as pa
import pyarrow.parquet as pq

from . import fontes

DADOS = pathlib.Path("dados")
NA_STEAM = 80  # skins consultadas uma a uma na Steam, que pediu pausa depois de 85
MINIMO = {"steam": 12_000, "anuncios": 8_000, "skinport": 8_000, "catalogo": 15_000, "dolar": 40}


def grava(linhas, destino, minimo=1):
    """Só substitui o arquivo se vier uma quantidade plausível de linhas. Grava ao lado e troca no fim."""
    if len(linhas) < minimo:
        raise ValueError(f"{destino}: vieram {len(linhas)} linhas, o mínimo é {minimo}")
    destino.parent.mkdir(parents=True, exist_ok=True)
    provisorio = destino.with_suffix(".parte")
    pq.write_table(pa.Table.from_pylist(linhas), provisorio, compression="zstd", compression_level=15)
    provisorio.replace(destino)
    print(f"{destino}: {len(linhas)} linhas")


def coleta_do_dia(dados=DADOS, hoje=None):
    hoje = hoje or datetime.datetime.now(zoneinfo.ZoneInfo("America/Sao_Paulo")).date()
    itens = fontes.catalogo()
    grava(itens, dados / "catalogo.parquet", MINIMO["catalogo"])
    skins = {i["nome"] for i in itens}
    so_skins = lambda linhas: [l for l in linhas if l["nome"] in skins]

    vendas = so_skins(fontes.vendas_skinport())
    grava(vendas, dados / "skinport" / f"{hoje}.parquet", MINIMO["skinport"])
    grava(so_skins(fontes.anuncios_skinport()), dados / "anuncios.parquet", MINIMO["anuncios"])
    grava(fontes.dolar(), dados / "dolar.parquet", MINIMO["dolar"])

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
    historico() if p.parse_args().historico else coleta_do_dia()
