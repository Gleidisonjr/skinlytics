"""Modelos conferidos com um mercado pequeno, de contas fáceis de refazer à mão."""
import datetime

import pytest

from skinlytics import coleta, modelos, qualidade

HOJE = datetime.date(2026, 12, 22)
FT, FN = "Field-Tested", "Factory New"


def skin(nome, sid, desgaste, st=False, categoria="Rifles"):
    return {"nome": nome, "skin_id": sid, "arma": "AK-47", "categoria": categoria, "pintura": sid, "raridade": "Covert",
            "desgaste": desgaste, "stattrak": st, "souvenir": False, "float_min": 0.0, "float_max": 1.0,
            "imagem": "u", "caixa": None, "colecao": None}


def venda(nome, p7, n7, p30, n30, p90, n90):
    return {"nome": nome, "mediana_1d": None, "vendas_1d": 0, "mediana_7d": p7, "vendas_7d": n7,
            "mediana_30d": p30, "vendas_30d": n30, "mediana_90d": p90, "vendas_90d": n90}


@pytest.fixture
def con(tmp_path):
    g = lambda linhas, arq: coleta.grava(linhas, tmp_path / arq)
    g([skin("x ft", "x", FT), skin("x fn", "x", FN), skin("st x ft", "x", FT, True), skin("faca", "k", FT, categoria="Knives")], "catalogo.parquet")
    g([venda("x ft", 9.0, 5, 10.0, 20, 12.0, 60), venda("x fn", 50.0, 2, 30.0, 8, 31.0, 25), venda("st x ft", None, 0, 15.0, 3, 15.0, 4),
       venda("faca", None, 0, None, 0, 200.0, 2)], f"skinport/{HOJE}.parquet")
    g([{"nome": "x ft", "menor_anuncio": 8.0, "a_venda": 3}], "anuncios.parquet")
    g([{"dia": "2026-12-22", "reais": 5.0}], "dolar.parquet")
    g([{"nome": "x ft", "dia": "2026-12-04", "centavos": 900, "anuncios": 1}], "steam_lista.parquet")
    g([{"nome": "x ft", "dia": "2026-12-22", "centavos": 1100}], f"steam/{HOJE}.parquet")
    g([{"nome": "x ft", "centavos": 1000, "mediana": 1000, "vendas_24h": 7}], f"steam_agora/{HOJE}.parquet")
    g([{"nome": "x ft", "dia": "2026-10-06", "centavos": 2000}, {"nome": "x ft", "dia": "2026-12-04", "centavos": 950}], "historico_steam.parquet")
    return modelos.monta(tmp_path)


def valor(con, sql):
    return con.execute(sql).fetchall()[0]


def test_preco_usa_a_janela_mais_curta_com_tres_vendas(con):
    assert valor(con, "select preco, janela from itens where nome = 'x ft'") == (900, 7)
    assert valor(con, "select preco, janela from itens where nome = 'x fn'") == (3000, 30)
    assert valor(con, "select preco, janela from itens where nome = 'faca'") == (None, None)


def test_leitura_direta_da_steam_vale_mais(con):
    assert con.execute("select dia::varchar, centavos from steam_dia order by dia").fetchall() == [
        ("2026-10-06", 2000), ("2026-12-04", 900), ("2026-12-22", 1000)]


def test_variacao_exige_amostra(con):
    assert valor(con, "select round(variacao, 2) from itens where nome = 'x ft'") == (-.25,)
    assert valor(con, "select variacao from itens where nome = 'x fn'") == (None,)


def test_comparacoes_entre_versoes_da_mesma_skin(con):
    assert valor(con, f"select razao from desgaste where desgaste = '{FN}'") == (3.0,)
    assert valor(con, "select razao from stattrak") == (1.5,)
    assert valor(con, "select razao from lojas") == (.8,)


def test_faca_fica_no_grupo_das_raras(con):
    assert valor(con, "select grupo from itens where nome = 'faca'") == ("Rara especial",)


def test_checagem_encontra_o_erro(con):
    regra = {"preço zerado ou negativo": qualidade.CHECAGENS["preço zerado ou negativo"]}
    assert qualidade.confere(con, regra) == []
    con.execute("update itens set preco = 0 where nome = 'x ft'")
    assert qualidade.confere(con, regra) == ["preço zerado ou negativo: 1"]


def test_dia_com_parte_dos_precos_errados_e_descartado(tmp_path, con):
    nomes = [f"s{i}" for i in range(120)]
    coleta.grava([skin(n, n, FT) for n in nomes] + [skin("x ft", "x", FT)], tmp_path / "catalogo.parquet")
    # no dia 26 todas caem 10%, o que é mercado. No dia 27, quatro em cada dez aparecem a um quarto do preço, o que é erro
    preco = lambda i, dia: {26: 900, 27: 250 if i % 10 < 4 else 1000}.get(dia, 1000)
    coleta.grava([{"nome": n, "dia": f"2026-11-{d}", "centavos": preco(i, d)} for i, n in enumerate(nomes) for d in range(20, 29)],
                 tmp_path / "historico_steam.parquet")
    novo = modelos.monta(tmp_path)
    assert novo.execute("select dia::varchar from dias_ruins").fetchall() == [("2026-11-27",)]
    assert valor(novo, "select count(*) from steam_dia where dia = '2026-11-26'") == (120,)
    assert valor(novo, "select count(*) from steam_dia where dia = '2026-11-27'") == (0,)
