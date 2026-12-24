"""Resumos do painel: contas em um histórico pequeno e textos da página contra as tabelas publicadas."""
import csv
import datetime
import pathlib

import duckdb
import pytest

from skinlytics.historia import painel

RAIZ = pathlib.Path(__file__).resolve().parent.parent
TABELAS = RAIZ / "dados_analiticos"
DIA = datetime.date


@pytest.fixture(scope="module")
def pasta(tmp_path_factory):
    """40 versões Ocultas e 40 facas vendidas todo dia, por três anos. Todas estreiam a US$ 20 e caem para US$ 10 na segunda semana.
    Em 01/06/2026 as Ocultas sobem para US$ 15. As Souvenir custam US$ 1.000 e ficam fora."""
    p, c = tmp_path_factory.mktemp("painel"), duckdb.connect()
    c.execute("""create table itens as select 'v' || i as nome, case when i < 40 then 'Covert' else 'Rara especial' end as grupo, i >= 80 as souvenir from range(120) t(i)""")
    c.execute(f"copy itens to '{p}/itens.parquet' (format parquet)")
    c.execute("""create table h as select nome, grupo, d::date as dia, case when souvenir then 1000 when d < date '2023-07-08' then 20 when d >= date '2026-06-01' and grupo = 'Covert' then 15 else 10 end::double as preco,
        10::int as vendas from itens, generate_series(date '2023-07-01', date '2026-07-31', interval 1 day) t(d)""")
    # a mesma data em duas leituras, e um preço zero que é falha da Steam; a coleta vem em outra moeda
    c.execute(f"""copy (select nome, dia, (preco * 143.49)::float as centavos, (vendas / 2)::int as vendas from h union all select nome, dia, (preco * 143.49)::float, (vendas / 2)::int from h
        union all select 'v0', date '2026-01-01', 0, 99) to '{p}/parte_0000.parquet' (format parquet)""")
    c.execute(f"copy (select nome, date_trunc('month', dia)::date as mes, median(preco) as preco, false as preco_repetido from h group by all) to '{p}/mensal.parquet' (format parquet)")
    c.execute(f"copy (select nome, date '2023-07-01' as estreia from itens) to '{p}/versoes.parquet' (format parquet)")
    c.execute(f"copy (select dia, sum(vendas)::bigint as unidades, sum(preco * vendas) as dinheiro from h group by dia) to '{p}/por_dia.parquet' (format parquet)")
    antes, painel.fatores = painel.fatores, lambda partes: {str(x): 1.4349 for x in partes}
    painel.resume(p, p, "2026-07-31", p)
    painel.fatores = antes
    return p


def le(pasta, consulta):
    return duckdb.connect().execute(consulta.format(p=f"{pasta}/painel")).fetchall()


def test_semana_compara_sete_dias_com_os_sete_anteriores(pasta):
    assert le(pasta, "select grupo, variacao, itens from '{p}/semanal.parquet' where dia = '2026-06-01' order by grupo") == [("Covert", .5, 40), ("Rara especial", 0, 40), ("Todas", .25, 80)]
    assert le(pasta, "select max(dia) from '{p}/semanal.parquet'") == [(DIA(2026, 7, 25),)]


def test_indice_entra_depois_de_um_ano_e_encadeia(pasta):
    assert le(pasta, "select min(mes), max(indice) from '{p}/indice.parquet' where grupo = 'Covert'") == [(DIA(2024, 9, 1), pytest.approx(150))]
    assert le(pasta, "select max(indice), min(itens) from '{p}/indice.parquet' where grupo = 'Rara especial'") == [(pytest.approx(100), 40)]


def test_lancamento_parte_da_primeira_semana(pasta):
    assert le(pasta, "select semana, razao, itens from '{p}/lancamento.parquet' where grupo = 'Todas' and semana in (0, 1, 104) order by 1") == [(0, 1, 80), (1, pytest.approx(.5), 80), (104, pytest.approx(.5), 80)]


def test_todo_acontecimento_tem_variacao_medida():
    medidos = {d for d, in le(TABELAS, "select dia::varchar from '{p}/semanal.parquet' where grupo = 'Todas'")}
    with open(RAIZ / "skinlytics/eventos.csv", encoding="utf-8") as f:
        assert [e["dia"] for e in csv.DictReader(f) if e["medir_em"] not in medidos] == []


def test_textos_dos_acontecimentos_seguem_verdadeiros():
    v = dict(le(TABELAS, "select dia::varchar, variacao from '{p}/semanal.parquet' where grupo = 'Todas'"))
    quedas = {d for d, x in v.items() if x <= -.14 and d > "2020-12-31"}
    assert {d[:7] for d in quedas} == {"2021-09", "2025-10"}  # as duas maiores quedas semanais depois de 2020
    assert abs(v["2023-09-27"]) < .03 and all(v[d] < -.05 for d in ("2016-06-23", "2017-06-22", "2019-11-19", "2020-12-04", "2023-06-29"))
    grupos = dict(le(TABELAS, "select grupo, variacao from '{p}/semanal.parquet' where dia = '2025-10-23' and grupo <> 'Todas'"))
    assert grupos["Covert"] > 0 and min(grupos, key=grupos.get) == "Rara especial" and all(x < 0 for g, x in grupos.items() if g != "Covert")


def test_numeros_escritos_na_pagina_batem_com_a_coleta():
    html = (RAIZ / "site/index.html").read_text(encoding="utf-8")
    linhas, skins, fim = duckdb.connect().execute(f"select linhas, skins_com_venda, ultimo_dia from '{TABELAS}/coleta.parquet'").fetchone()
    assert f"{linhas / 1e6:.0f} milhões de linhas" in html and f"as {skins:,} skins do jogo".replace(",", ".") in html
    assert f"até {fim.day} de dezembro de {fim.year}" in html and fim.month == 12
