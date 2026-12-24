"""Resumos do histórico completo que o painel (site/) mostra: ano, índice, lançamento e semana a semana.

    python -m skinlytics.historia.painel historico --ate 2026-12-23

Roda depois das etapas 1 e 2, porque o índice sai do mensal. O preço mensal de cada versão o painel lê direto de mensal.parquet."""
import argparse
import pathlib

import duckdb

from ..moeda import fatores

SQL = pathlib.Path(__file__).parent / "painel.sql"
RESUMOS = ("ano", "indice", "lancamento", "semanal")

DIARIO = """create or replace temp table vendas as
with d as (select nome, dia, sum(centavos * vendas) / sum(vendas) / 100 / {taxa} as preco, sum(vendas) as vendas
  from '{parte}' where vendas > 0 and centavos > 0 and dia <= date '{ate}' group by nome, dia)
select d.*, i.grupo, min(dia) over (partition by nome) as estreia from d join itens i using (nome) where not i.souvenir"""

SEMANAS = """insert into semanas
select nome, any_value(grupo), datediff('day', estreia, dia) // 7 as semana, median(preco)
from vendas where estreia > date '2013-12-31' and estreia <= date '{ate}' - 735 and datediff('day', estreia, dia) < 735 group by nome, semana"""

# preço das 7 datas a partir do dia contra o das 7 anteriores; o começo da vida e quem quase não vende ficam fora
JANELAS = """insert into janelas
with j as (
  select dia, grupo,
    median(preco) over (w range between interval 0 day preceding and interval 6 day following) as depois,
    median(preco) over (w range between interval 7 day preceding and interval 1 day preceding) as antes,
    count(*) over (w range between interval 7 day preceding and interval 6 day following) as leituras,
    sum(vendas) over (w range between interval 0 day preceding and interval 6 day following) as v_depois,
    sum(vendas) over (w range between interval 7 day preceding and interval 1 day preceding) as v_antes
  from vendas where dia >= estreia + 60 window w as (partition by nome order by dia)
) select dia, grupo, depois / antes, v_depois, v_antes from j where leituras >= 12 and antes >= .36 and dia <= date '{ate}' - 6"""

CHECAGENS = {
    "buraco no índice": "select count(*) from (select datediff('month', lag(mes) over (partition by grupo order by mes), mes) as d from indice) where d > 1",
    "ano repetido ou vazio": "select count(*) - count(distinct ano) + (count(*) = 0)::int from ano",
    "lançamento que não parte de 1": "select count(*) from lancamento where semana = 0 and abs(razao - 1) > 1e-9",
}


def resume(origem, pasta="dados_analiticos", ate=None, base="dados_base"):
    partes = sorted(pathlib.Path(origem).glob("parte_*.parquet"))
    pasta = pathlib.Path(pasta)
    c = duckdb.connect()
    c.execute("SET memory_limit='2GB'; SET threads=2; SET preserve_insertion_order=false")
    ate = ate or c.execute(f"select max(dia) from '{pasta}/por_dia.parquet'").fetchone()[0]
    c.execute(f"create view itens as from '{base}/itens.parquet'")
    c.execute("create temp table semanas (nome varchar, grupo varchar, semana bigint, preco double)")
    c.execute("create temp table janelas (dia date, grupo varchar, v double, v_depois double, v_antes double)")
    for parte, taxa in fatores(partes).items():  # cada versão está em uma parte só
        for sql in (DIARIO, SEMANAS, JANELAS):
            c.execute(sql.format(parte=parte, taxa=taxa, ate=ate))
    c.execute(SQL.read_text(encoding="utf-8").replace("{pasta}", str(pasta)))
    if erros := [f"{nome}: {n}" for nome, sql in CHECAGENS.items() if (n := c.execute(sql).fetchone()[0])]:
        raise SystemExit("Nada foi gravado:\n- " + "\n- ".join(erros))
    (pasta / "painel").mkdir(exist_ok=True)
    for t in RESUMOS:
        destino = pasta / "painel" / f"{t}.parquet"
        c.execute(f"copy {t} to '{destino}' (format parquet, compression zstd)")
        print(f"{destino}: {c.execute(f'select count(*) from {t}').fetchone()[0]} linhas, {destino.stat().st_size // 1024} KB")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("origem", help="pasta com os parte_*.parquet da branch historico")
    p.add_argument("--pasta", default="dados_analiticos")
    p.add_argument("--base", default="dados_base")
    p.add_argument("--ate", help="último dia que entra na conta (AAAA-MM-DD)")
    a = p.parse_args()
    resume(a.origem, a.pasta, a.ate, a.base)
