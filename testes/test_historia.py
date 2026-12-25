"""Do histórico diário às análises, com mercados pequenos de contas fáceis de refazer à mão."""
import csv
import datetime
import json
import pathlib
import re

import duckdb
import pytest

from skinlytics import confere_historico
from skinlytics.historia import analises, leiame, mensal, tabelas

RAIZ = pathlib.Path(__file__).resolve().parent.parent
BASE = RAIZ / "dados_base"
REDLINE = "AK-47 | Redline (Field-Tested)"


def test_mes_usa_a_mediana_dos_dias_soma_as_vendas_e_sai_em_dolar(tmp_path):
    con = duckdb.connect()
    con.execute("create table h (nome varchar, dia date, centavos float, vendas int)")
    d = datetime.date
    con.executemany("insert into h values (?, ?, ?, ?)", [
        ("a", d(2026, 11, 1), 100, 5), ("a", d(2026, 11, 2), 300, 1), ("a", d(2026, 11, 3), 900, 2),
        ("a", d(2026, 12, 1), 100, 3), ("a", d(2026, 12, 1), 200, 1),  # mesma data, duas horas
        ("a", d(2026, 12, 24), 999, 9), ("a", d(2026, 11, 4), 0, 7), ("b", d(2026, 12, 1), 50, 0)])
    con.execute(f"copy h to '{tmp_path}/parte_0000.parquet' (format parquet)")
    con.execute(f"""copy (select 'z' as nome, date '2026-12-02' as dia, (round((7 + i % 900) * 1.4349, 1))::float as centavos, 1::int as vendas
        from range(3000) t(i)) to '{tmp_path}/parte_0001.parquet' (format parquet)""")
    mensal.resume(tmp_path, tmp_path / "m.parquet", "2026-12-23")
    linhas = con.execute(f"select month(mes), preco, vendidas, dias, dinheiro from '{tmp_path}/m.parquet' where nome = 'a' order by mes").fetchall()
    assert [(m, v, n) for m, _, v, n, _ in linhas] == [(11, 8, 3), (12, 4, 1)]
    assert [l[1] for l in linhas] == pytest.approx([3 / 1.4349, 1.25 / 1.4349], rel=1e-4)  # parte pequena usa a taxa da vizinha
    assert [l[4] for l in linhas] == pytest.approx([(5 * 1 + 1 * 3 + 2 * 9) / 1.4349, 5 / 1.4349], rel=1e-4)  # dia a dia, não mediana x unidades


def grava(con, destino, consulta, lidas=10):
    con.execute(f"copy (select nome, mes::date as mes, preco::double as preco, vendidas::bigint as vendidas, (preco * vendidas)::double as dinheiro, dias::bigint as dias from ({consulta})) to '{destino}' (format parquet)")
    pasta = pathlib.Path(destino).parent
    con.execute(f"""copy (select d::date as dia, (sum(vendidas) / day(last_day(mes)))::bigint as unidades, sum(dinheiro) / day(last_day(mes)) as dinheiro
        from '{destino}', generate_series(mes, last_day(mes), interval 1 day) t(d) group by d, mes) to '{pasta}/por_dia.parquet' (format parquet)""")
    con.execute(f"""copy (select 1 as linhas, 2 as versoes_com_venda, 3 as skins_com_venda, min(dia) as primeiro_dia, max(dia) as ultimo_dia, 450.0 as maior_preco_ate_abril_de_2017,
        2000.0 as maior_preco_depois, {lidas} as skins_lidas, 10 as skins_no_catalogo from '{pasta}/por_dia.parquet') to '{pasta}/coleta.parquet' (format parquet)""")


def test_buraco_repete_o_preco_por_seis_meses_e_versao_curta_fica_fora(tmp_path):
    con = duckdb.connect()
    grava(con, tmp_path / "m.parquet", f"""
        select '{REDLINE}' as nome, m as mes, 10 as preco, 5 as vendidas, 20 as dias from generate_series(date '2025-01-01', date '2025-06-01', interval 1 month) t(m)
        union all select '{REDLINE}', date '2026-02-01', 99, 1, 1
        union all select '{REDLINE}', date '2026-12-01', 30, 5, 20
        union all select 'AWP | Asiimov (Field-Tested)', m, 50, 5, 20 from generate_series(date '2025-01-01', date '2025-05-01', interval 1 month) t(m)
        union all select 'AWP | Asiimov (Well-Worn)', m, 40, 5, 20 from generate_series(date '2026-11-01', date '2026-12-01', interval 1 month) t(m)""")
    tabelas.monta(tmp_path / "m.parquet", BASE, tmp_path)
    linhas = con.execute(f"select mes::varchar, preco, preco_repetido from '{tmp_path}/mensal.parquet' where nome = '{REDLINE}' order by mes").fetchall()
    assert linhas[5:] == [("2025-06-01", 10, False), *((f"2025-{m:02}-01", 10, True) for m in range(7, 13)), ("2026-12-01", 30, False)]
    assert con.execute(f"select distinct nome from '{tmp_path}/mensal.parquet' order by 1").fetchall() == [(REDLINE,), ("AWP | Asiimov (Well-Worn)",)]


def test_sem_venda_no_fim_do_periodo_tambem_repete_o_preco(tmp_path):
    """Quem não vendeu no último mês segue na conta, como em qualquer outro mês; só não entra no ranking das mais caras."""
    con = duckdb.connect()
    grava(con, tmp_path / "m.parquet", f"""
        select '{REDLINE}' as nome, m as mes, 10 as preco, 20 as vendidas, 20 as dias from generate_series(date '2025-01-01', date '2026-12-01', interval 1 month) t(m)
        union all select 'AWP | Asiimov (Field-Tested)', m, 50, 20, 20 from generate_series(date '2025-01-01', date '2026-08-01', interval 1 month) t(m)
        union all select 'AWP | Asiimov (Well-Worn)', m, 40, 20, 20 from generate_series(date '2025-01-01', date '2026-05-01', interval 1 month) t(m)""")
    tabelas.monta(tmp_path / "m.parquet", BASE, tmp_path)
    fim = con.execute(f"select nome, preco, preco_repetido from '{tmp_path}/mensal.parquet' where mes = date '2026-12-01' order by nome").fetchall()
    assert fim == [(REDLINE, 10, False), ("AWP | Asiimov (Field-Tested)", 50, True)]
    assert [l[1] for l in analises.consulta(analises.abre(tmp_path), "04_mais_caras")[1]] == [REDLINE]


@pytest.fixture(scope="module")
def respostas(tmp_path_factory):
    """Todas as versões a US$ 10 desde 2013. Só a AK-47 Redline Testada em Campo dobra em 2020."""
    pasta = tmp_path_factory.mktemp("historia")
    grava(duckdb.connect(), pasta / "m.parquet", f"""
        select nome, m as mes, if(nome = '{REDLINE}' and m >= date '2020-01-01', 20, 10) as preco, 100 as vendidas, 20 as dias
        from '{BASE}/itens.parquet', generate_series(date '2013-08-01', date '2026-12-01', interval 1 month) t(m)
        where hash(nome) % 3 = 0 or nome = '{REDLINE}'""")
    tabelas.monta(pasta / "m.parquet", BASE, pasta)
    analises.responde(pasta)
    leiame.grava_frases(pasta)
    return {n: list(csv.DictReader(open(pasta / "analises" / f"{n}.csv", encoding="utf-8"))) for n in analises.perguntas()} | {"frases": json.loads((pasta / "frases.json").read_text(encoding="utf-8"))}


def test_toda_pergunta_tem_resposta(respostas):
    assert len(analises.perguntas()) == 28 and all(respostas.values())
    assert all(p.endswith("?") for p in analises.perguntas().values())


def test_respostas_do_mercado_parado(respostas):
    fim = lambda n: respostas[n][-1]
    assert float(fim("01_preco_tipico")["preco_tipico"]) == 10
    assert float(fim("11_doze_meses")["variacao_tipica"]) == 0
    assert float(fim("12_distancia_do_recorde")["distancia_tipica"]) == 0
    assert {float(l["vezes_tipico"]) for n in ("17_stattrak", "26_souvenir") for l in respostas[n]} == {1}
    assert {float(l["vezes_desde_a_estreia"]) for l in respostas["25_depois_da_estreia"]} == {1}
    assert all(float(l["vezes_a_media"]) == pytest.approx(1, abs=.05) for l in respostas["28_calendario"] if l["recorte"] == "dia da semana")
    assert sum(float(l["parte_do_dinheiro"]) for l in respostas["27_armas"]) == pytest.approx(1, abs=.01)
    assert {float(l["vezes_o_preco_de_2015"]) for l in respostas["15_indice_por_raridade"]} == {1}
    for mes in {l["mes"] for l in respostas["16_fatia_por_raridade"]}:
        assert sum(float(l["parte_do_dinheiro"]) for l in respostas["16_fatia_por_raridade"] if l["mes"] == mes) == pytest.approx(1, abs=.001)


def test_soma_de_12_meses_so_com_12_meses(respostas):
    linhas = respostas["03_movimento"]
    assert not any(l["dinheiro_12_meses"] or l["unidades_12_meses"] for l in linhas[:11])
    assert float(linhas[11]["dinheiro_12_meses"]) == pytest.approx(sum(float(l["dinheiro"]) for l in linhas[:12]))


def test_empate_entre_lojas_conta_para_todas():
    con = duckdb.connect()
    con.execute("""create table lojas as select * from (values ('a', 5, 0.5, 0.5, 2.0, 3.0, 3.0), ('b', 5, 50.0, 40.0, 60.0, 70.0, 70.0), ('c', 2, 1.0, 3.0, null, null, null))
        t(nome, n_lojas, skinport, csfloat, market_csgo, waxpeer, lis_skins)""")
    # só entram as versões nas cinco lojas; 'c' conta como à venda, mas não disputa
    assert analises.consulta(con, "22_loja_mais_barata")[1][:3] == [("csfloat", 3, 2, 1, 1, None, 1), ("skinport", 3, 1, .5, 1, None, 0), ("lis_skins", 2, 0, 0, 0, None, 0)]
    assert [l[:3] for l in analises.consulta(con, "21_diferenca_entre_lojas")[1]] == [("Todas", 2, 2.875), ("até US$ 1", 1, 5.0), ("US$ 10 ou mais", 1, .75)]


def test_a_unica_que_subiu_aparece_no_topo(respostas):
    alta = respostas["08_maiores_altas"][0]
    assert (alta["nome"], float(alta["vezes"])) == (REDLINE, 2)
    assert respostas["04_mais_caras"][0]["nome"] == REDLINE
    assert [l["ano"] for l in respostas["09_destaques_do_ano"] if l["posicao"] == "1" and l["nome"] == REDLINE and float(l["variacao"]) == 1] == ["2020"]


def test_documentacao_cita_toda_analise_e_toda_coluna_das_tabelas(respostas, tmp_path):
    texto, dicionario = ((RAIZ / a).read_text(encoding="utf-8") for a in ("README.md", "DICIONARIO.md"))
    assert not [n for n, p in analises.perguntas().items() if f"analises/{n}.sql" not in texto or p not in texto]
    assert not [c for n in analises.perguntas() for c in respostas[n][0] if f"`{c}`" not in dicionario]


def test_leiame_sem_marcador_sobrando(respostas):
    modelo = (RAIZ / "docs/README.modelo.md").read_text(encoding="utf-8")
    texto = leiame.preenche(modelo, respostas["frases"])
    assert leiame.MARCADOR.search(modelo) and "{{" not in texto and texto.startswith("# Skinlytics")
    assert "{{" not in (RAIZ / "README.md").read_text(encoding="utf-8")
    assert not set(respostas["frases"]) - set(leiame.MARCADOR.findall(modelo)), "frase que o modelo não usa"
    with pytest.raises(SystemExit, match="nao.existe"):
        leiame.preenche("{{nao.existe}}", respostas["frases"])


def test_frases_em_portugues():
    assert [leiame.mudou(v) for v in (.41, -.283, 0)] == ["subiu 41%", "caiu 28%", "ficou igual"]
    assert (leiame.numero(1234567.891, 2), leiame.parte(.0591), leiame.parte(.08), leiame.parte(.756)) == ("1.234.567,89", "5,9%", "8%", "76%")


def test_poucas_vendas_e_souvenir_ficam_fora_do_ranking(tmp_path):
    con = duckdb.connect()
    serie = "generate_series(date '2025-01-01', date '2026-12-01', interval 1 month) t(m)"
    grava(con, tmp_path / "m.parquet", f"""
        select '{REDLINE}' as nome, m as mes, if(m > date '2025-06-01', 11, 10) as preco, 30 as vendidas, 20 as dias from {serie}
        union all select 'AWP | Asiimov (Field-Tested)', m, if(m > date '2025-06-01', 90, 10), 9, 9 from {serie}
        union all select 'Souvenir AWP | Dragon Lore (Field-Tested)', m, if(m > date '2025-06-01', 900, 10), 50, 20 from {serie}""")
    tabelas.monta(tmp_path / "m.parquet", BASE, tmp_path)
    c = analises.abre(tmp_path)
    for n in ("04_mais_caras", "08_maiores_altas", "09_destaques_do_ano", "12_distancia_do_recorde"):
        colunas, linhas = analises.consulta(c, n)
        ultima = dict(zip(colunas, linhas[-1]))
        assert ultima.get("nome", REDLINE) == REDLINE and (ultima["fora_por_souvenir"], ultima["fora_por_poucas_vendas"]) == (1, 1), n
    fim = dict(zip(*[(r := analises.consulta(c, "07_desde_a_estreia"))[0], r[1][0]]))
    assert (fim["versoes"], fim["vezes_desde_o_3_mes"]) == (3, 9)


def test_subir_menos_que_a_taxa_nao_e_lucro(tmp_path):
    con = duckdb.connect()
    serie = "generate_series(date '2025-06-01', date '2026-12-01', interval 1 month) t(m)"
    grava(con, tmp_path / "m.parquet", f"""
        select '{REDLINE}' as nome, m as mes, if(m = date '2026-12-01', 11, 10) as preco, 10 as vendidas, 20 as dias from {serie}
        union all select 'AWP | Asiimov (Field-Tested)', m, if(m = date '2026-12-01', 12, 10), 10, 20 from {serie}
        union all select 'AWP | Asiimov (Well-Worn)', m, 10, 10, 20 from {serie} where m < date '2026-02-01'""")
    tabelas.monta(tmp_path / "m.parquet", BASE, tmp_path)
    colunas, linhas = analises.consulta(analises.abre(tmp_path), "11_doze_meses")
    fim = dict(zip(colunas, linhas[-1]))
    assert (fim["versoes"], fim["parte_subiu"], fim["parte_lucrou_depois_da_taxa"], fim["sem_preco_no_fim"]) == (2, 1, .5, 1)


def test_codigo_sem_caminho_da_maquina_de_ninguem():
    for arquivo in (*(RAIZ / "skinlytics").rglob("*.py"), *(RAIZ / "skinlytics").rglob("*.sql")):
        assert not re.search(r"/(home|tmp|root)/", arquivo.read_text(encoding="utf-8")), arquivo


def test_venda_do_primeiro_dia_nao_e_invalida(tmp_path):
    con = duckdb.connect()
    con.execute(f"copy (select '{REDLINE}' as nome, date '2013-08-13' as dia, 81.8::float as centavos, 1 as vendas) to '{tmp_path}/parte_0000.parquet' (format parquet)")
    con.execute(f"copy (select '{REDLINE}' as nome, 's' as skin_id, false as souvenir) to '{tmp_path}/catalogo.parquet' (format parquet)")
    assert confere_historico.confere(tmp_path, tmp_path / "catalogo.parquet")["invalidas"] == 0
