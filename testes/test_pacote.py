"""O pacote das páginas interativas, montado com as tabelas publicadas e lido de volta."""
import json
import pathlib

import duckdb
import numpy as np
import pytest

from skinlytics.historia import pacote

RAIZ = pathlib.Path(__file__).resolve().parent.parent
REDLINE = "AK-47 | Redline (Field-Tested)"


@pytest.fixture(scope="module")
def pasta(tmp_path_factory):
    saida = tmp_path_factory.mktemp("pacote")
    pacote.grava(RAIZ / "dados_analiticos", RAIZ / "dados_base", saida)
    return saida


def test_ausencia_preco_repetido_e_valores_sobrevivem_ao_binario():
    preco, vendas = np.array([.0049, 1, np.nan, 2105.46]), np.array([259013, 1, 0, 7])
    p, v, r = pacote.decodifica(*pacote.codifica(preco, vendas, np.array([0, 1, 0, 0])))
    assert p == pytest.approx(preco, rel=.0002, nan_ok=True)
    assert v == pytest.approx(vendas, rel=.0003) and list(r) == [False, True, False, False]


def test_ficha_usa_uma_versao_so(pasta):
    skins = json.loads((pasta / "skins.json").read_text(encoding="utf-8"))["skins"]
    ficha = next(s for s in skins if (s["arma"], s["nome"]) == ("AK-47", "Redline"))
    assert ficha["versao"]["nome"] == REDLINE
    hoje, antes = (duckdb.connect().execute(f"select preco from '{RAIZ}/dados_analiticos/mensal.parquet' where nome = '{REDLINE}' and mes = date '{m}'").fetchone()[0] for m in ("2026-12-01", "2025-12-01"))
    assert ficha["preco"] == pytest.approx(hoje, rel=1e-3) and ficha["variacao_1_ano"] == pytest.approx(hoje / antes - 1, abs=1e-3)
    porskin, porversao = pacote.le(pasta)
    assert porskin[ficha["id"]][1][-1] == porversao[ficha["id"], "Testada em Campo", "Normal"][1][-1] == pytest.approx(hoje, rel=2e-4)


def test_28_respostas_prontas_para_a_tela(pasta):
    p = json.loads((pasta / "analises.json").read_text(encoding="utf-8"))
    assert [a["id"] for a in p["analises"]] == [f"{i:02}" for i in range(1, 29)]
    ids = {s["id"] for s in json.loads((pasta / "skins.json").read_text(encoding="utf-8"))["skins"]}
    for a in p["analises"]:
        assert a["resposta"].endswith(".") and len(a["resposta"]) < 150 and "\n" not in a["aviso"], a["id"]
        for d in a["dados"].get("grupos", {"": a["dados"]}).values():
            assert d["tipo"] in ("linha", "barras", "ranking", "marcos")
            for s in d.get("series", []):
                assert len(s["valores"]) == len(d.get("categorias", p["meses"])), a["id"]
            assert all(i["skin"] in ids for i in d.get("itens", []) if "skin" in i), a["id"]
