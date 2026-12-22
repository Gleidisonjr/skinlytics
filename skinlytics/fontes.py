"""Acesso às fontes públicas. Nenhuma exige chave."""
import datetime
import gzip
import json
import time
import urllib.error
import urllib.parse
import urllib.request

import brotli

AGENTE = "skinlytics/3"
TASTYROCK = "https://tastyrock.com/api/public"
SKINPORT = "https://api.skinport.com/v1"
CATALOGO = "https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en"
BANCO_CENTRAL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados"


def baixa(url, tentativas=4, espera=5, abre=urllib.request.urlopen):
    """Lê um JSON. Em 429 ou erro do servidor, respeita a espera pedida antes de tentar de novo."""
    pedido = urllib.request.Request(url, headers={"User-Agent": AGENTE, "Accept-Encoding": "br, gzip"})
    for n in range(1, tentativas + 1):
        try:
            with abre(pedido, timeout=120) as r:
                corpo, tipo = r.read(), r.headers.get("Content-Encoding")
            if tipo == "br":
                corpo = brotli.decompress(corpo)
            elif tipo == "gzip":
                corpo = gzip.decompress(corpo)
            return json.loads(corpo)
        except urllib.error.HTTPError as erro:
            if (erro.code != 429 and erro.code < 500) or n == tentativas:
                raise
            time.sleep(min(300, int(erro.headers.get("Retry-After") or espera * n)))
        except (urllib.error.URLError, TimeoutError):
            if n == tentativas:
                raise
            time.sleep(espera * n)


def precos_steam():
    """Menor preço à venda na Steam hoje, em centavos de dólar, para todos os itens."""
    return [
        {"nome": i["market_hash_name"], "centavos": i["price_cents"], "volume": i.get("volume")}
        for i in baixa(f"{TASTYROCK}/prices/730")["items"]
        if i.get("price_cents")
    ]


def historico_steam(nome):
    """Preços diários passados de um item."""
    d = baixa(f"{TASTYROCK}/items/730/{urllib.parse.quote(nome, safe='')}/history?days=0")
    return [{"nome": nome, "dia": p["day"], "centavos": p["price_cents"]} for p in d["steam"]]


def vendas_skinport():
    """Vendas concluídas na Skinport nos últimos 1, 7, 30 e 90 dias. Só a versão comum de cada item."""
    linhas = []
    for i in baixa(f"{SKINPORT}/sales/history?app_id=730&currency=USD"):
        if i["version"] is not None or not i["last_90_days"]["volume"]:
            continue
        linha = {"nome": i["market_hash_name"]}
        for dias, chave in ((1, "last_24_hours"), (7, "last_7_days"), (30, "last_30_days"), (90, "last_90_days")):
            linha[f"mediana_{dias}d"] = i[chave]["median"]
            linha[f"vendas_{dias}d"] = i[chave]["volume"]
        linhas.append(linha)
    return linhas


def catalogo():
    """Uma linha por item vendável: arma, raridade, desgaste, imagem, caixa e coleção de origem."""
    origem = {s["id"]: s for s in baixa(f"{CATALOGO}/skins.json")}
    linhas, vistos = [], set()
    for i in baixa(f"{CATALOGO}/skins_not_grouped.json"):
        nome = i.get("market_hash_name")
        if not nome or nome in vistos:
            continue
        vistos.add(nome)
        s = origem.get(i["skin_id"], {})
        linhas.append({
            "nome": nome, "skin_id": i["skin_id"], "arma": (i.get("weapon") or {}).get("name"),
            "categoria": (i.get("category") or {}).get("name"), "pintura": (i.get("pattern") or {}).get("name"),
            "raridade": (i.get("rarity") or {}).get("name"), "desgaste": (i.get("wear") or {}).get("name"),
            "stattrak": bool(i.get("stattrak")), "souvenir": bool(i.get("souvenir")),
            "float_min": i.get("min_float"), "float_max": i.get("max_float"), "imagem": i.get("image"),
            "caixa": next((c["name"] for c in s.get("crates") or []), None),
            "colecao": next((c["name"] for c in s.get("collections") or []), None),
        })
    return linhas


def dolar(dias=120):
    """Dólar comercial de venda (PTAX), do Banco Central."""
    fim = datetime.date.today()
    ini = fim - datetime.timedelta(days=dias)
    url = f"{BANCO_CENTRAL}?formato=json&dataInicial={ini:%d/%m/%Y}&dataFinal={fim:%d/%m/%Y}"
    return [{"dia": "-".join(reversed(p["data"].split("/"))), "reais": float(p["valor"])} for p in baixa(url)]
