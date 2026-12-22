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
STEAM = "https://steamcommunity.com/market/priceoverview/"
STEAM_WEB = "https://api.steampowered.com"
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
    """Menor preço à venda na Steam, em centavos de dólar, com o dia em que a TastyRock o leu.

    A data importa: em dezembro de 2026 a lista trazia preços de 18 dias antes como se fossem atuais.
    """
    return [
        {"nome": i["market_hash_name"], "dia": f"{datetime.datetime.fromtimestamp(i['updated_at'], datetime.UTC):%Y-%m-%d}",
         "centavos": i["price_cents"], "anuncios": i.get("volume")}
        for i in baixa(f"{TASTYROCK}/prices/730")["items"]
        if i.get("price_cents") and i.get("updated_at")
    ]


def _em_centavos(texto):
    return round(float(texto.replace("$", "").replace(",", "")) * 100) if texto else None


def steam_agora(nomes, pausa=4):
    """Preço do momento direto na Steam, uma skin por vez. Ao primeiro sinal de limite, para e fica com o que tem."""
    linhas = []
    for nome in nomes:
        try:
            d = baixa(f"{STEAM}?appid=730&currency=1&market_hash_name={urllib.parse.quote(nome, safe='')}", tentativas=1)
        except urllib.error.HTTPError as erro:
            if erro.code == 429:
                print(f"a Steam pediu pausa depois de {len(linhas)} skins")
                break
            d = None
        except (urllib.error.URLError, TimeoutError):
            d = None
        if d and d.get("success") and d.get("lowest_price"):
            linhas.append({"nome": nome, "centavos": _em_centavos(d["lowest_price"]),
                           "mediana": _em_centavos(d.get("median_price")),
                           "vendas_24h": int(d["volume"].replace(",", "")) if d.get("volume") else None})
        time.sleep(pausa)
    return linhas


def anuncios_com_float():
    """Cada unidade à venda na LIS-SKINS, com preço e float exato. São 200 MB, por isso só uma vez por semana.

    Unidades com adesivo ou nome próprio ficam fora, porque isso muda o preço por outro motivo.
    """
    for i in baixa("https://lis-skins.com/market_export_json/api_csgo_full.json")["items"]:
        if i.get("item_float") and i.get("price") and not i.get("stickers") and not i.get("name_tag"):
            yield i["name"], float(i["item_float"]), round(float(i["price"]) * 100)


def _loja(loja, linhas):
    return [{"nome": n, "loja": loja, "centavos": round(float(c)), "a_venda": int(q or 0)} for n, c, q in linhas if n and c and float(c) > 0]


# Cada loja publica um arquivo com o menor anúncio de cada item. As unidades mudam: dólar, centavo ou milésimo de dólar.
LOJAS = {
    "skinport": lambda: ((i["market_hash_name"], (i["min_price"] or 0) * 100, i["quantity"])
                         for i in baixa(f"{SKINPORT}/items?app_id=730&currency=USD&tradable=0") if i["version"] is None),
    "csfloat": lambda: ((i["market_hash_name"], i["min_price"], i["quantity"])
                        for i in baixa("https://csfloat.com/api/v1/listings/price-list")),
    "market_csgo": lambda: ((i["market_hash_name"], float(i["price"]) * 100, i["volume"])
                            for i in baixa("https://market.csgo.com/api/v2/prices/USD.json")["items"]),
    "waxpeer": lambda: ((i["name"], i["min"] / 10, i["count"])
                        for i in baixa("https://api.waxpeer.com/v1/prices?game=csgo&minified=0")["items"]),
    "lis_skins": lambda: ((i["name"], float(i["price"]) * 100, i["count"])
                          for i in baixa("https://lis-skins.com/market_export_json/csgo.json")),
}


def anuncios(lojas=None):
    """Menor anúncio e quantidade à venda em cada loja agora. Uma loja fora do ar não derruba as outras."""
    linhas, falhas = [], []
    for loja, le in (lojas or LOJAS).items():
        try:
            melhores = {}
            for l in _loja(loja, le()):
                if l["nome"] not in melhores or l["centavos"] < melhores[l["nome"]]["centavos"]:
                    melhores[l["nome"]] = l
            linhas += melhores.values()
        except Exception as erro:
            falhas.append(loja)
            print(f"{loja} não respondeu: {type(erro).__name__}: {str(erro)[:120]}")
    return linhas, falhas


def jogadores():
    """Pessoas jogando Counter-Strike 2 neste momento, segundo a Steam."""
    return baixa(f"{STEAM_WEB}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=730")["response"]["player_count"]


def noticias():
    """Comunicados oficiais do jogo desde 2012. O texto vem cortado em 3.000 caracteres."""
    d = baixa(f"{STEAM_WEB}/ISteamNews/GetNewsForApp/v2/?appid=730&count=2000&maxlength=3000&feeds=steam_community_announcements")
    return [{"id": i["gid"], "dia": f"{datetime.datetime.fromtimestamp(i['date'], datetime.UTC):%Y-%m-%d}",
             "titulo": i["title"], "texto": i["contents"], "link": i["url"]} for i in d["appnews"]["newsitems"]]


TIPOS = {"crates": "Caixa", "stickers": "Adesivo", "agents": "Agente", "keychains": "Chaveiro", "music_kits": "Kit de música",
         "patches": "Emblema", "graffiti": "Grafite", "collectibles": "Colecionável", "highlights": "Chaveiro de lance",
         "sticker_slabs": "Adesivo em chaveiro", "keys": "Chave"}


def outros_itens():
    """Tudo o que se vende no jogo além das skins, e o conteúdo de cada caixa."""
    itens, conteudo = {}, []
    for arquivo, tipo in TIPOS.items():
        for i in baixa(f"{CATALOGO}/{arquivo}.json"):
            nome = i.get("market_hash_name")
            if nome and nome not in itens:
                itens[nome] = {"nome": nome, "tipo": tipo, "subtipo": i["type"] if isinstance(i.get("type"), str) else None,
                               "raridade": (i.get("rarity") or {}).get("name"), "lancamento": i.get("first_sale_date"), "imagem": i.get("image")}
            if arquivo == "crates" and i.get("type") == "Case":
                for chave, rara in (("contains", False), ("contains_rare", True)):
                    conteudo += [{"caixa": nome, "skin": c["name"], "raridade": (c.get("rarity") or {}).get("name"), "rara": rara,
                                  "fase": c.get("phase")} for c in i.get(chave) or []]
    return list(itens.values()), conteudo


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
