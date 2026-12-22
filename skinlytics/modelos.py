"""Monta o banco DuckDB a partir dos arquivos coletados."""
import pathlib

import duckdb

SQL = pathlib.Path(__file__).parent / "sql"


def monta(dados="dados", banco=":memory:"):
    con = duckdb.connect(str(banco))
    for arquivo in sorted(SQL.glob("*.sql")):
        con.execute(arquivo.read_text(encoding="utf-8").replace("{dados}", str(dados)).replace("{pacote}", str(SQL.parent)))
    return con
