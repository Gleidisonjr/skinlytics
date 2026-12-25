"""Etapa 2: do mensal às tabelas limpas que as análises usam."""
import pathlib

import duckdb

SQL = pathlib.Path(__file__).parent / "tabelas.sql"
TABELAS = ("versoes", "mensal", "cambio", "lojas", "acontecimentos", "externos", "conferencia_externos")

CHECAGENS = {
    "versão repetida no mês": "select count(*) - count(distinct (nome, mes)) from mensal",
    "preço zerado ou vazio": "select count(*) from mensal where preco is null or preco <= 0",
    "versão sem raridade": "select count(*) from versoes where raridade is null",
    "mês sem câmbio": "select count(*) from (select distinct mes from mensal) anti join cambio using (mes)",
    "histórico vazio": "select (count(*) = 0)::int from mensal",
}


def monta(mensal, base="dados_base", saida="dados_analiticos"):
    saida = pathlib.Path(saida)
    saida.mkdir(parents=True, exist_ok=True)
    c = duckdb.connect()
    c.execute(SQL.read_text(encoding="utf-8").replace("{mensal}", str(mensal)).replace("{base}", str(base)))
    if erros := [f"{nome}: {n}" for nome, sql in CHECAGENS.items() if (n := c.execute(sql).fetchone()[0])]:
        raise SystemExit("Nada foi gravado:\n- " + "\n- ".join(erros))
    for t in TABELAS:
        destino = saida / f"{t}.parquet"
        c.execute(f"copy {t} to '{destino}' (format parquet, compression zstd)")
        print(f"{destino}: {c.execute(f'select count(*) from {t}').fetchone()[0]} linhas, {destino.stat().st_size // 1024} KB")
