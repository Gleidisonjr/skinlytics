import datetime
import http.client
import io
import json
import urllib.error

import pyarrow as pa
import pyarrow.parquet as pq
import pytest

from skinlytics import confere_historico as confere
from skinlytics import historico_oficial as oficial

DIA = 86400
GRUPO = "https://steamcommunity.com/market/listings/730/G0A1B"


def serie(nome, pontos):
    precos = ",".join(f'{{"time":{t},"price_median":{p},"purchases":{v}}}' for t, p, v in pontos)
    return f'{{"state":{{"data":{{"prices":[{precos}]}},"status":"success"}},"queryKey":["market","pricehistory",730,"{nome}"]}}'


def pagina(*series, escapada=True):
    texto = "[" + ",".join(series) + ',{"queryKey":["market","outra"]}]'
    return "<script>" + (texto.replace('"', '\\"') if escapada else texto) + "</script>"


@pytest.fixture
def steam(monkeypatch):
    paginas, pedidos = {}, []

    def baixa(nome):
        pedidos.append(nome)
        resposta = paginas[nome]
        return resposta.pop(0) if isinstance(resposta, list) else resposta
    monkeypatch.setattr(oficial, "baixa", baixa)
    monkeypatch.setattr(oficial.time, "sleep", lambda s: None)
    return paginas, pedidos


def catalogo(pasta, grupos):
    linhas = [(n, f"s{i}", n.startswith("Souvenir"), "StatTrak" in n) for i, g in enumerate(grupos) for n in g]
    nome, skin, souvenir, stattrak = zip(*linhas)
    pq.write_table(pa.table({"nome": nome, "skin_id": skin, "souvenir": souvenir, "stattrak": stattrak}), pasta / "catalogo.parquet")
    pq.write_table(pa.table({"nome": ["Caixa"], "tipo": ["Adesivo"]}), pasta / "outros_itens.parquet")
    return pasta


def grava(pasta, numero, linhas):
    nome, dia, preco, vendas = zip(*linhas)
    pq.write_table(pa.table({"nome": nome, "dia": pa.array(dia, pa.date32()), "centavos": pa.array(preco, pa.float32()), "vendas": pa.array(vendas, pa.int32())}), pasta / f"parte_{numero:04d}.parquet")


def le_partes(pasta):
    return [tuple(l.values()) for p in sorted(pasta.glob("parte_*.parquet")) for l in pq.read_table(p).to_pylist()]


@pytest.mark.parametrize("escapada", [True, False])
def test_nomes_especiais_e_facas_sem_pintura(escapada):
    nomes = ["★ StatTrak™ Karambit", "★ Karambit", "M4A4 | 龍王 (Dragon King) (Factory New)", "Dreams & Nightmares Case"]
    achou = oficial.series(pagina(*(serie(n, [(DIA, "1.5e-2", 3)]) for n in nomes), escapada=escapada))
    assert achou == {n: [(DIA, .015, 3)] for n in nomes}


@pytest.mark.parametrize("escrito", ["\\u2605 StatTrak\\u2122 Karambit", "\\\\u2605 StatTrak\\\\u2122 Karambit"])
def test_nome_com_caracteres_escapados(escrito):
    assert list(oficial.series(pagina(serie(escrito, [(DIA, 1, 1)]), escapada=False))) == ["★ StatTrak™ Karambit"]


def test_precos_de_outra_consulta_nao_vao_para_o_item_errado():
    outra = '{"data":{"prices":[]},"queryKey":["market","orderbook"]}'
    assert oficial.series(pagina(outra, '{"data":null,"queryKey":["market","pricehistory",730,"a"]}')) == {}


def test_ponto_nao_reconhecido_vira_erro_e_ponto_nulo_e_ignorado():
    with pytest.raises(oficial.PaginaRuim):
        oficial.series(pagina(serie("a", [(DIA, 1, 1), (DIA, '"1"', 1)])))
    assert oficial.series(pagina(serie("a", [(DIA, 1, 1), (DIA, "null", 0)]))) == {"a": [(DIA, 1, 1)]}


def test_so_404_significa_pagina_inexistente(monkeypatch):
    dormidas = []
    monkeypatch.setattr(oficial.time, "sleep", dormidas.append)

    def respostas(*lista):
        def abre(*a, **k):
            r = lista_restante.pop(0)
            if isinstance(r, Exception):
                raise r
            return r
        lista_restante = list(lista)
        monkeypatch.setattr(oficial.urllib.request, "urlopen", abre)
    erro = lambda codigo, **h: urllib.error.HTTPError("u", codigo, "x", h, None)
    respostas(erro(404))
    assert oficial.baixa("a") == (None, "") and dormidas == []
    pagina_boa = io.BytesIO(b"ok")
    pagina_boa.headers, pagina_boa.geturl = {}, lambda: "u"
    respostas(erro(403), erro(429, **{"Retry-After": "Wed, 23 Dec 2026"}), http.client.IncompleteRead(b""), pagina_boa)
    assert oficial.baixa("a") == ("u", "ok") and dormidas == [60, 1200, 60]
    respostas(*[erro(429)] * 6)
    with pytest.raises(SystemExit):
        oficial.baixa("a")


def test_pagina_de_erro_nao_marca_o_item_como_lido(tmp_path, steam):
    paginas, pedidos = steam
    paginas["a"] = paginas["b"] = (GRUPO, "<html>There was an error</html>")
    oficial.principal(catalogo(tmp_path, [["a", "b"]]), tmp_path / "h")
    assert json.loads((tmp_path / "h" / "lidos.json").read_text()) == {} and pedidos == ["a"] * 3 + ["b"] * 3


def test_repescagem_recupera_versao_que_nao_veio_no_grupo(tmp_path, steam):
    paginas, pedidos = steam
    a, b, c, d = "x (A)", "x (B)", "Souvenir x (A)", "Souvenir x (B)"
    dados, h = catalogo(tmp_path, [[a, b, c, d]]), tmp_path / "h"
    paginas[a] = (GRUPO, pagina(serie(a, [(DIA, 2, 1), (DIA + 3600, 3, 4)]), serie(c, [])))
    oficial.principal(dados, h)
    assert pedidos == [a] and json.loads((h / "lidos.json").read_text()) == {a: 2, b: 0, c: 0, d: 0}
    assert [f[3] for f in confere.confere(h, dados / "catalogo.parquet")["faltas"]].count("0 pontos sem confirmação") == 2

    antes = (h / "parte_0000.parquet").read_bytes()
    paginas[b] = (GRUPO, pagina(serie(a, [(DIA, 2, 1)]), serie(b, [(5 * DIA, 7, 2)])))
    paginas[d] = (GRUPO, pagina(serie(a, [(DIA, 2, 1)])))
    oficial.principal(dados, h, "--repescagem")
    assert pedidos == [a, b, d] and (h / "parte_0000.parquet").read_bytes() == antes
    assert json.loads((h / "situacao.json").read_text()) == {c: "vazia", d: "ausente"}
    um = datetime.date(1970, 1, 2)
    assert le_partes(h) == [(a, um, 200, 1), (a, um, 300, 4), (b, datetime.date(1970, 1, 6), 700, 2)]
    oficial.principal(dados, h, "--repescagem")
    assert pedidos == [a, b, d]


def test_livro_e_acertado_pelo_que_esta_gravado(tmp_path):
    grava(tmp_path, 0, [("gravado", 16000, 5, 1)])
    (tmp_path / "lidos.json").write_text(json.dumps({"perdido": 9, "vazio": 0}))
    assert oficial.Caderno(tmp_path).lidos == {"gravado": 1, "vazio": 0}


def test_parte_nova_nunca_sobrescreve(tmp_path):
    grava(tmp_path, 3, [("a", 16000, 5, 1)])
    caderno = oficial.Caderno(tmp_path)
    caderno.anota({"b": [(16000 * DIA, .05, 1)]})
    caderno.grava()
    assert sorted(p.name for p in tmp_path.glob("parte_*")) == ["parte_0003.parquet", "parte_0004.parquet"]


def test_confere_aprova_historico_completo_com_pontos_horarios(tmp_path):
    catalogo(tmp_path, [["a", "Souvenir a"]])
    grava(tmp_path, 0, [("a", 20000 + d, 50, 2) for d in range(60)] + [("a", 20059, 51, 1)])
    (tmp_path / "lidos.json").write_text(json.dumps({"a": 61, "Souvenir a": 0}))
    (tmp_path / "situacao.json").write_text(json.dumps({"Souvenir a": "vazia"}))
    r = confere.confere(tmp_path, tmp_path / "catalogo.parquet")
    assert confere.aprovado(r) and r["dias_repetidos"] == 1 and r["duplicatas"] == 0 and r["buracos"] == [] and r["skins_com_venda"] == 1
    confere.mostra(r)


def test_confere_acusa_cada_problema(tmp_path):
    catalogo(tmp_path, [["a", "b", "c", "d"]])
    dias = [d for d in range(100) if not 40 <= d < 50]
    grava(tmp_path, 0, [("a", 20000 + d, 50, 2) for d in dias] + [("a", 20001, 50, 2), ("a", 20002, -1, 2)])
    grava(tmp_path, 1, [("a", 20099, 50, 0)])
    (tmp_path / "lidos.json").write_text(json.dumps({"a": 93, "b": 0, "c": 7}))
    r = confere.confere(tmp_path, tmp_path / "catalogo.parquet")
    assert {f[0]: f[3] for f in r["faltas"]} == {"b": "0 pontos sem confirmação", "c": "série perdida", "d": "não lida"}
    assert r["duplicatas"] == 2 and r["em_duas_partes"] == ["a"] and r["invalidas"] == 2 and [b[3] for b in r["buracos"]] == [11]
    assert not confere.aprovado(r)


@pytest.mark.parametrize("taxa", [1, 1.435])
def test_descobre_a_moeda_da_coleta(tmp_path, taxa):
    grava(tmp_path, 0, [("a", 20000, round((10 + i % 200) * taxa, 1), 1) for i in range(2000)])
    assert confere.fator(confere.duckdb.connect(), tmp_path / "parte_0000.parquet") == pytest.approx(taxa, abs=.002)
