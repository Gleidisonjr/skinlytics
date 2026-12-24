"""A base antiga (2013 a junho de 2026) é convertida para dólar na leitura; o que já veio em dólar fica como está."""
import pytest

from .test_modelos import con  # noqa: F401

TAXA = 1.3986


def test_taxa_da_base_antiga_bate_com_a_oficial():
    assert 1.4349 / 1.0259 == pytest.approx(TAXA, abs=0.0002)  # taxa da coleta oficial ÷ razão mediana entre as duas bases


def test_precos_e_dinheiro_da_base_antiga_saem_em_dolar(con):  # noqa: F811
    assert con.execute("select em_dolar(139.86)").fetchone()[0] == pytest.approx(100)
    assert con.execute("select centavos from historia_mensal").fetchone()[0] == pytest.approx(900 / TAXA)
    assert con.execute("select dolares from historia_ano").fetchone() == (10000,)


def test_razoes_e_leituras_em_dolar_nao_mudam(con):  # noqa: F811
    assert con.execute("select indice from historia_indice").fetchone() == (100,)
    assert con.execute("select razao from historia_lancamento").fetchone() == (1,)
    assert con.execute("select centavos from steam_dia where dia = '2026-10-06'").fetchone() == (2000,)
