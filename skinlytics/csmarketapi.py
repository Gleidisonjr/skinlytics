"""Preço das lojas de fora da Steam pelo CSMarketAPI (precisa da chave em CSMARKETAPI_KEY).

    python -m skinlytics.csmarketapi teste

O teste usa poucas skins caras, mostra até quando vai o histórico em cada loja e quantos créditos cada consulta custa. Não guarda preço nenhum."""
import datetime
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://api.csmarketapi.com"
LOJAS = ("BUFF163", "YOUPIN", "CSFLOAT", "SKINPORT")
SKINS = ("AWP | Dragon Lore (Factory New)", "★ Karambit | Doppler (Factory New)")
RESERVA = 15_000  # o teste para se restarem menos créditos que isto no mês

class Falha(RuntimeError): pass

def pede(caminho, **campos):
    """A chave vai na URL, como a API exige; por isso nenhum erro mostra a URL."""
    chave = os.environ.get("CSMARKETAPI_KEY")
    if not chave: raise Falha("falta a chave: salve o segredo CSMARKETAPI_KEY no repositório")
    url = f"{BASE}{caminho}?{urllib.parse.urlencode({**campos, 'key': chave}, doseq=True)}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "skinlytics"}), timeout=90) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        motivo = {403: "chave recusada", 404: "sem dado", 429: "limite atingido"}.get(e.code, "erro")
        raise Falha(f"{caminho}: {motivo} ({e.code})") from None
    except urllib.error.URLError as e: raise Falha(f"{caminho}: sem conexão ({type(e.reason).__name__})") from None

def restam(): return pede("/v2/account")["usage"]["remaining"]

def resumo(resposta):
    """Por loja: primeiro dia, último dia, observações e meses com preço."""
    saida = {}
    for loja, pontos in resposta["series"].items():
        dias = sorted(p["fetched_at"][:10] for p in pontos if p.get("ask_price"))
        if dias: saida[loja] = (dias[0], dias[-1], len(dias), len({d[:7] for d in dias}))
    return saida

def teste():
    antes = restam(); print(f"créditos no mês: {antes}")
    hoje = datetime.datetime.now(datetime.timezone.utc)
    consultas = [(SKINS[0], "7 dias", 7), (SKINS[0], "1 ano", 365), (SKINS[0], "tudo", None), (SKINS[1], "tudo", None)]
    for nome, rotulo, dias in consultas:
        if antes < RESERVA: print("parou para poupar créditos"); return
        desde = {"since": (hoje - datetime.timedelta(days=dias)).strftime("%Y-%m-%dT00:00:00Z")} if dias else {}
        try: lojas = resumo(pede("/v2/listings/history/aggregate", market_hash_name=nome, markets=LOJAS, currency="USD", **desde))
        except Falha as e: print(f"{nome}, {rotulo}: {e}"); continue
        depois = restam(); print(f"{nome}, {rotulo}: {antes - depois} créditos"); antes = depois
        for loja, (de, ate, n, meses) in sorted(lojas.items()): print(f"    {loja}: {de} a {ate}, {n} observações, {meses} meses")
        time.sleep(1)

if __name__ == "__main__":
    if sys.argv[1:] != ["teste"]: sys.exit(__doc__)
    try: teste()
    except Falha as e: sys.exit(str(e))
