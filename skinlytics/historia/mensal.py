"""Etapa 1: do histórico diário ao mensal, já em dólar.

A Steam responde na moeda de quem lê: cada parte da coleta é levada a dólar pela taxa medida em `skinlytics.moeda`.
O último mês vem de hora em hora: primeiro juntamos por dia, depois por mês.
preco = mediana dos preços diários, vendidas = soma das unidades, dinheiro = soma de preço x unidades de cada dia, dias = dias com venda.
Ao lado do mensal ficam `por_dia` (o mercado inteiro, dia a dia) e `coleta` (o que foi lido).
Preço zero é falha da Steam (31 versões em 01/05/2015) e fica fora. O arredondamento evita que preços iguais pareçam diferentes."""
import json
import pathlib

import duckdb

from ..moeda import fatores


def resume(origem, saida, ate=None, base="dados_base"):
    partes = sorted(pathlib.Path(origem).glob("parte_*.parquet"))
    if not partes:
        raise SystemExit(f"nenhuma parte em {origem}")
    pathlib.Path(saida).parent.mkdir(parents=True, exist_ok=True)
    taxas = fatores(partes)
    print("moeda da coleta por dólar:", *sorted(set(taxas.values())))
    c = duckdb.connect()
    c.execute("SET memory_limit='4GB'; SET threads=2; SET preserve_insertion_order=false")
    c.execute("create temp table taxa (parte varchar, taxa double)")
    c.executemany("insert into taxa values (?, ?)", list(taxas.items()))
    c.execute(f"""create view leituras as select nome, dia, vendas, centavos / taxa * vendas / 100 as dinheiro
        from read_parquet('{origem}/parte_*.parquet', filename = 'parte') join taxa using (parte)
        where vendas > 0 and centavos > 0 and dia <= date '{ate or "9999-12-31"}'""")
    c.execute(f"""copy (with diario as (select nome, dia, sum(dinheiro) / sum(vendas) as preco, sum(vendas) as vendas from leituras group by nome, dia)
      select nome, date_trunc('month', dia)::date as mes, round(median(preco), 6) as preco, sum(vendas)::bigint as vendidas, sum(preco * vendas) as dinheiro, count(*) as dias
      from diario group by all order by nome, mes) to '{saida}' (format parquet)""")
    pasta, livro = pathlib.Path(saida).parent, pathlib.Path(origem) / "lidos.json"
    c.execute(f"create view itens as from '{base}/itens.parquet'")
    c.execute(f"""copy (select dia, sum(vendas)::bigint as unidades, sum(dinheiro) as dinheiro from leituras semi join itens using (nome) group by dia order by dia)
        to '{pasta}/por_dia.parquet' (format parquet)""")
    c.execute("create temp table lidos (nome varchar)")
    if livro.exists():
        c.execute("insert into lidos select unnest(?)", [list(json.loads(livro.read_text(encoding="utf-8")))])
    c.execute(f"""copy (select count(*) as linhas, count(distinct nome) as versoes_com_venda, count(distinct skin_id) as skins_com_venda, min(dia) as primeiro_dia, max(dia) as ultimo_dia,
        max(dinheiro / vendas) filter (dia < date '2017-05-01') as maior_preco_ate_abril_de_2017, max(dinheiro / vendas) filter (dia >= date '2017-05-01') as maior_preco_depois,
        (select count(distinct skin_id) from itens semi join lidos using (nome)) as skins_lidas, (select count(distinct skin_id) from itens) as skins_no_catalogo
        from leituras join itens using (nome)) to '{pasta}/coleta.parquet' (format parquet)""")
    n, versoes, de, fim = c.execute(f"select count(*), count(distinct nome), min(mes), max(mes) from '{saida}'").fetchone()
    print(f"{n} meses de {versoes} versões, de {de:%m/%Y} a {fim:%m/%Y}")
