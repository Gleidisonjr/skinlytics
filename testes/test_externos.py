"""Preços de fora da Steam: limpeza do dado diário e a regra de nunca emendar origens."""
import csv
import pathlib

import pandas as pd
import pytest

from skinlytics.historia import externos

RAIZ = pathlib.Path(__file__).resolve().parent.parent


def dias(nome, mes, quantos, preco, comeca=1):
    return [{"nome": nome, "dia": pd.Timestamp(f"{mes}-{d:02}"), "preco_local": preco, "anuncios": 5} for d in range(comeca, comeca + quantos)]


def test_mes_precisa_de_dez_dias_e_o_ultimo_mes_tem_de_estar_inteiro():
    d = pd.DataFrame(dias("a", "2023-01", 31, 700) + dias("a", "2023-02", 9, 700) + dias("a", "2023-03", 31, 700) + dias("a", "2023-04", 16, 700))
    m = externos.mensal(d, pd.Series(7.0, pd.date_range("2023-01-01", periods=4, freq="MS")))
    assert [str(x)[:7] for x in m.mes] == ["2023-01", "2023-03"]  # fevereiro tem 9 dias; abril para no dia 16
    assert list(m.preco) == [100, 100]  # yuan dividido pelo câmbio do mês


def test_preco_zero_pico_de_um_dia_e_mes_absurdo_saem():
    d = dias("a", "2023-01", 31, 700) + dias("a", "2023-02", 28, 70000) + dias("a", "2023-03", 31, 700) + dias("a", "2023-04", 30, 700)
    d[0]["preco_local"], d[1]["preco_local"] = 0, 70000  # um zero e um anúncio absurdo em janeiro
    m = externos.mensal(pd.DataFrame(d), pd.Series(7.0, pd.date_range("2023-01-01", periods=4, freq="MS")))
    assert [str(x)[:7] for x in m.mes] == ["2023-01", "2023-03", "2023-04"] and set(m.preco) == {100}
    assert m.dias.iloc[0] == 29


def test_cambio_e_do_mes_nunca_fixo():
    c = {l["mes"]: float(l["moeda_por_dolar"]) for l in csv.DictReader(open(RAIZ / "dados_base/cambio_externos.csv", encoding="utf-8"))}
    assert len(set(c.values())) > 20 and 6 < min(c.values()) < max(c.values()) < 7.5


def test_origens_nao_se_emendam_e_a_steam_fica_abaixo_do_teto():
    t = pd.read_csv(RAIZ / "dados_analiticos/analises/29_acima_do_teto.csv")
    assert set(t.origem) == {"Steam", "Buff163", "Lojas"} and not t.duplicated(["nome", "mes", "origem"]).any()
    assert set(t[t.origem == "Steam"].tipo_de_preco) == {"venda"} and set(t[t.origem != "Steam"].tipo_de_preco) == {"anúncio"}
    assert t[t.origem == "Steam"].preco.max() < 2600  # o maior preço diário do histórico é US$ 2.526
    assert t[t.origem == "Buff163"].mes.max() == "2024-01-01" and t[t.origem == "Lojas"].mes.min() == "2026-12-01"  # a lacuna de 2024 a 2026 é real
    conf = pd.read_csv(RAIZ / "dados_base/conferencia_externos.csv")
    assert conf.razao_tipica.between(.6, .9).all()  # o anúncio de fora fica abaixo do preço da Steam, sempre na mesma faixa
