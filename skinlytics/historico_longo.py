"""Resume 13 anos de vendas diárias na Steam (2013 a junho de 2026) em tabelas pequenas. Roda uma vez.

    python -m skinlytics.historico_longo [arquivo.parquet]

O arquivo original tem 183 MB, é público e não informa licença. Por isso ele não é guardado aqui: só os resumos calculados.
Fonte: https://github.com/open-data-benchmarks/cs2-skin-market-price-history-2013-2026
"""
import pathlib
import sys

import duckdb

FONTE = ("https://github.com/open-data-benchmarks/cs2-skin-market-price-history-2013-2026"
         "/releases/download/v2026.12/daily_prices.parquet")
SQL = pathlib.Path(__file__).parent / "sql_historico"


def resume(origem=FONTE, dados="dados"):
    con = duckdb.connect()
    con.execute(f"create view original as select * from read_parquet('{origem}')")
    con.execute(f"create view catalogo as select *, raridade as grupo from '{dados}/catalogo.parquet'")
    con.execute((SQL / "resumos.sql").read_text(encoding="utf-8"))
    for tabela in ("mensal", "semanal", "indice_longo", "lancamento", "ano"):
        destino = f"{dados}/historia_{tabela}.parquet"
        con.execute(f"copy {tabela} to '{destino}' (format parquet, compression zstd, compression_level 15)")
        n, = con.execute(f"select count(*) from {tabela}").fetchone()
        print(f"{destino}: {n} linhas, {pathlib.Path(destino).stat().st_size // 1024} KB")


if __name__ == "__main__":
    resume(*sys.argv[1:2])
