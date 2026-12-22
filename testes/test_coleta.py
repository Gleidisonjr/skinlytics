import datetime
import io
import json
import urllib.error

import pyarrow.parquet as pq
import pytest

from skinlytics import coleta, fontes


class Resposta(io.BytesIO):
    headers = {}


def erro(codigo, espera=None):
    return urllib.error.HTTPError("u", codigo, "x", {"Retry-After": espera} if espera else {}, None)


def test_espera_o_tempo_pedido_e_tenta_de_novo(monkeypatch):
    dormidas, respostas = [], [erro(429, "17"), Resposta(b'{"ok": 1}')]
    monkeypatch.setattr(fontes.time, "sleep", dormidas.append)

    def abre(*a, **k):
        r = respostas.pop(0)
        if isinstance(r, Exception):
            raise r
        return r
    assert fontes.baixa("https://x", abre=abre) == {"ok": 1}
    assert dormidas == [17]


def test_erro_do_pedido_nao_e_repetido(monkeypatch):
    chamadas = []

    def abre(*a, **k):
        chamadas.append(1)
        raise erro(404)
    with pytest.raises(urllib.error.HTTPError):
        fontes.baixa("https://x", abre=abre)
    assert len(chamadas) == 1


def test_steam_para_no_primeiro_limite(monkeypatch):
    respostas = [{"success": True, "lowest_price": "$1,028.19", "volume": "1,070", "median_price": "$29.29"}, erro(429), {"success": True}]

    def baixa(*a, **k):
        r = respostas.pop(0)
        if isinstance(r, Exception):
            raise r
        return r
    monkeypatch.setattr(fontes, "baixa", baixa)
    assert fontes.steam_agora(["a", "b", "c"], pausa=0) == [{"nome": "a", "centavos": 102819, "mediana": 2929, "vendas_24h": 1070}]
    assert len(respostas) == 1


def test_steam_da_lista_guarda_o_dia_da_leitura(monkeypatch):
    itens = [{"market_hash_name": "a", "price_cents": 5, "volume": 1, "updated_at": 1796405068}, {"market_hash_name": "b", "updated_at": 1}]
    monkeypatch.setattr(fontes, "baixa", lambda u: {"items": itens})
    assert fontes.precos_steam() == [{"nome": "a", "dia": "2026-12-04", "centavos": 5, "anuncios": 1}]


def test_vendas_ignoram_versoes_especiais_e_itens_parados(monkeypatch):
    v = lambda n: {"median": 2.5, "volume": n}
    item = lambda nome, versao, n: {"market_hash_name": nome, "version": versao, **{f"last_{k}": v(n) for k in ("24_hours", "7_days", "30_days", "90_days")}}
    monkeypatch.setattr(fontes, "baixa", lambda u: [item("a", None, 4), item("a", "Ruby", 9), item("b", None, 0)])
    assert [(l["nome"], l["vendas_90d"]) for l in fontes.vendas_skinport()] == [("a", 4)]


def test_coleta_incompleta_nao_apaga_a_anterior(tmp_path):
    destino = tmp_path / "x.parquet"
    coleta.grava([{"a": 1}, {"a": 2}], destino, 2)
    with pytest.raises(ValueError):
        coleta.grava([{"a": 9}], destino, 2)
    assert pq.read_table(destino).num_rows == 2


def test_so_leituras_recentes_da_steam_entram_no_historico(tmp_path, monkeypatch):
    monkeypatch.setattr(coleta, "MINIMO", dict.fromkeys(coleta.MINIMO, 1))
    venda = {"nome": "a", "vendas_90d": 9}
    monkeypatch.setattr(fontes, "catalogo", lambda: [{"nome": "a"}])
    monkeypatch.setattr(fontes, "vendas_skinport", lambda: [venda, {"nome": "adesivo", "vendas_90d": 99}])
    monkeypatch.setattr(fontes, "anuncios_skinport", lambda: [{"nome": "a"}])
    monkeypatch.setattr(fontes, "dolar", lambda: [{"dia": "2026-12-22", "reais": 5.0}])
    monkeypatch.setattr(fontes, "precos_steam", lambda: [{"nome": "a", "dia": "2026-12-04", "centavos": 5}])
    pedidas = []
    monkeypatch.setattr(fontes, "steam_agora", lambda nomes: pedidas.extend(nomes) or [])
    coleta.coleta_do_dia(tmp_path, datetime.date(2026, 12, 22))
    assert pedidas == ["a"]
    assert not (tmp_path / "steam").exists() and (tmp_path / "steam_lista.parquet").exists()
    assert pq.read_table(tmp_path / "skinport" / "2026-12-22.parquet").num_rows == 1
