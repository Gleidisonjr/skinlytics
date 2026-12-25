import io
import urllib.error

import pytest

from skinlytics import csmarketapi as api


def test_resumo_ignora_ponto_sem_preco():
    r = {"markets": {}, "series": {"BUFF163": [{"ask_price": 2, "fetched_at": "2026-02-01T00:00:00Z"}, {"ask_price": 1, "fetched_at": "2025-01-05T00:00:00Z"},
        {"fetched_at": "2024-01-01T00:00:00Z"}], "YOUPIN": []}}
    assert api.resumo(r) == {"BUFF163": ("2025-01-05", "2026-02-01", 2, 2)}


def test_sem_chave(monkeypatch):
    monkeypatch.delenv("CSMARKETAPI_KEY", raising=False)
    with pytest.raises(api.Falha, match="falta a chave"): api.pede("/v2/account")


def test_erro_nao_mostra_a_chave(monkeypatch):
    monkeypatch.setenv("CSMARKETAPI_KEY", "segredo123")
    def recusa(pedido, timeout): raise urllib.error.HTTPError(pedido.full_url, 403, "não", {}, io.BytesIO())
    monkeypatch.setattr(api.urllib.request, "urlopen", recusa)
    with pytest.raises(api.Falha) as e: api.pede("/v2/account")
    assert "segredo123" not in str(e.value) and e.value.__cause__ is None and e.value.__suppress_context__


def test_para_antes_de_gastar(monkeypatch, capsys):
    monkeypatch.setattr(api, "pede", lambda caminho, **_: {"usage": {"remaining": 100}} if caminho == "/v2/account" else pytest.fail("não devia consultar"))
    api.teste(); assert "poupar" in capsys.readouterr().out
