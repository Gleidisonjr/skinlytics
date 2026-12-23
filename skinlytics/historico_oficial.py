"""Histórico diário oficial de vendas da Steam, da estreia de cada item até hoje.

    python -m skinlytics.historico_oficial dados saida
    python -m skinlytics.historico_oficial dados saida --repescagem
    python -m skinlytics.historico_oficial dados saida --skins         (só skins: coleta e, em seguida, repescagem)

A página pública de cada skin traz a mediana e as vendas de todos os desgastes e versões, na moeda que a Steam escolher
(ver skinlytics.moeda, que acha o fator para dólar).
Lê uma página por vez, com 12 s de pausa. Se a Steam limita (429), espera 20 minutos; depois de seis esperas seguidas, para. Rodar de novo continua de onde parou.
A repescagem relê, pelo nome, só o que faltou ou ficou com 0 pontos, e anota o resultado em situacao.json:
"vazia" (a página traz a série, sem vendas), "ausente" (a página do próprio item não traz a série) ou "sem página" (404).
"""
import gzip, http.client, json, os, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request, zlib
import duckdb, pyarrow as pa, pyarrow.parquet as pq

PAGINA, PAUSA, LOTE, LIMITE = "https://steamcommunity.com/market/listings/730/", 12, 25, 5.4 * 3600
SERIE = re.compile(r'"prices":\[([^\]]*)\](?:(?!"prices":|"queryKey":).)*"queryKey":\["market","pricehistory",730,"((?:[^"\\]|\\.)*)"\]', re.S)
PONTO = re.compile(r'"time":(\d+),"price_median":([\d.eE+-]+),"purchases":(\d+)')

class PaginaRuim(Exception): pass

def espera_pedida(valor, padrao):
    return int(valor) if valor and valor.strip().isdigit() else padrao

def baixa(nome):
    """(endereço final, texto); endereço None só quando a Steam diz que a página não existe."""
    pedido = urllib.request.Request(PAGINA + urllib.parse.quote(nome, safe=""),
        headers={"User-Agent": "skinlytics/3 (github.com/Gleidisonjr/skinlytics)", "Accept-Language": "en", "Accept-Encoding": "gzip"})
    for n in range(1, 7):
        try:
            with urllib.request.urlopen(pedido, timeout=90) as r:
                corpo = r.read()
                return r.geturl(), (gzip.decompress(corpo) if r.headers.get("Content-Encoding") == "gzip" else corpo).decode("utf8", "replace")
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return None, ""
            espera = max(espera_pedida(e.headers.get("Retry-After"), 0), 1200 if e.code == 429 else 60 * n)
        except (OSError, EOFError, zlib.error, http.client.HTTPException): espera = 20 * n
        print(f"  espera de {espera}s", flush=True); time.sleep(espera)
    raise SystemExit("a Steam pediu para parar")

def nome_limpo(texto):
    for _ in range(3):
        if "\\" not in texto: break
        try: texto = json.loads(f'"{texto}"')
        except ValueError: break
    return texto

def series(texto):
    """Nome do item -> [(segundos, preço, vendas)]. Página pela metade ou formato novo vira erro, não lista vazia."""
    texto, achou = texto.replace('\\"', '"'), {}
    for s, n in SERIE.findall(texto):
        pontos = [(int(t), float(p), int(v)) for t, p, v in PONTO.findall(s)]
        esperados = s.count("{") - s.count('"price_median":null')
        if len(pontos) != esperados: raise PaginaRuim(f"{n}: {esperados} pontos na página, {len(pontos)} lidos")
        achou[nome_limpo(n)] = pontos
    if '"prices":[{' in texto and not any(achou.values()): raise PaginaRuim("há preços na página, mas nenhum foi reconhecido")
    return achou

def moedas(texto, vistas=set()):
    """Mostra no registro o que a página diz sobre moeda e câmbio, só na primeira vez que muda."""
    for m in re.findall(r'"[A-Za-z_]*(?:[Cc]urrency|[Rr]ate|[Cc]ountry)[A-Za-z_]*":[^,{}\[\]]{1,30}', texto.replace('\\"', '"')):
        if m not in vistas and len(vistas) < 40: vistas.add(m); print("  moeda:", m, flush=True)

def le(nome, tentativas=3):
    """(endereço, séries). Página de erro ou cortada é relida; se insistir, vem (None, None) e o item continua como não lido."""
    for n in range(1, tentativas + 1):
        url, texto = baixa(nome); time.sleep(PAUSA)
        if not url: return None, {}
        try:
            achou = series(texto)
            if achou or "queryKey" in texto: moedas(texto); return url, achou
            motivo = "página sem dados"
        except PaginaRuim as e: motivo = e
        print(f"  {nome}: {motivo}", flush=True)
        if n < tentativas: time.sleep(20 * n)
    return None, None

def fila(dados, com_outros=True):
    con = duckdb.connect()
    skins = con.execute(f"select list(nome order by stattrak, souvenir, nome) from '{dados}/catalogo.parquet' group by skin_id order by min(nome)").fetchall()
    if not com_outros: return [f[0] for f in skins]
    outros = con.execute(f"""select [nome] from '{dados}/outros_itens.parquet' where tipo not in ('Adesivo', 'adesivo', 'Grafite', 'grafite')
        and lower(tipo) not like '%adesivo%' and lower(tipo) not like '%grafite%' and lower(tipo) not like '%sticker%' and lower(tipo) not like '%graffiti%' order by nome""").fetchall()
    return [f[0] for f in skins + outros]

class Caderno:
    """O que já foi lido. Só acrescenta partes; nunca reescreve nem apaga uma."""
    def __init__(self, saida):
        self.pasta = pathlib.Path(saida); self.pasta.mkdir(parents=True, exist_ok=True)
        self.lidos, self.situacao = self._abre("lidos.json"), self._abre("situacao.json")
        self.linhas, self.novos, self.inicio = [], 0, time.time()
        if list(self.pasta.glob("parte_*.parquet")):
            real = dict(duckdb.sql(f"select nome, count(*) from '{self.pasta}/parte_*.parquet' group by 1").fetchall())
            self.lidos = {n: v for n, v in self.lidos.items() if not v or n in real} | real

    def _abre(self, nome):
        arquivo = self.pasta / nome
        return json.loads(arquivo.read_text("utf8")) if arquivo.exists() else {}

    def _escreve(self, nome, conteudo):
        provisorio = self.pasta / f"{nome}.tmp"
        provisorio.write_text(json.dumps(conteudo, ensure_ascii=False), "utf8"); os.replace(provisorio, self.pasta / nome)

    def anota(self, achou):
        for n, pontos in achou.items():
            if self.lidos.get(n): continue
            self.lidos[n] = len(pontos)
            self.linhas += [(n, t // 86400, round(p * 100, 1), v) for t, p, v in pontos]
            if pontos: self.situacao.pop(n, None)
            else: self.situacao[n] = "vazia"

    def passo(self):
        self.novos += 1
        if self.novos >= LOTE: self.grava(); (self.pasta / "envia").touch()

    def grava(self):
        if self.linhas:
            nome, dia, preco, vendas = zip(*self.linhas)
            numero = max((int(p.stem[6:]) for p in self.pasta.glob("parte_*.parquet")), default=-1) + 1
            provisorio = self.pasta / "parte.tmp"
            pq.write_table(pa.table({"nome": pa.array(nome).dictionary_encode(), "dia": pa.array(dia, pa.date32()), "centavos": pa.array(preco, pa.float32()), "vendas": pa.array(vendas, pa.int32())}),
                provisorio, compression="zstd", compression_level=15)
            os.replace(provisorio, self.pasta / f"parte_{numero:04d}.parquet")
        self._escreve("lidos.json", self.lidos); self._escreve("situacao.json", self.situacao)
        print(f"{len(self.lidos)} itens, {len(self.linhas)} linhas neste lote, {(time.time() - self.inicio) / 60:.0f} min", flush=True)
        self.linhas, self.novos = [], 0

    def acabou_o_tempo(self): return time.time() - self.inicio > LIMITE

def coleta(todos, caderno):
    for grupo in todos:
        for nome in grupo:
            if nome in caderno.lidos: continue
            if caderno.acabou_o_tempo(): return
            url, achou = le(nome)
            if achou is None: continue
            caderno.anota(achou)
            if url is None: caderno.situacao[nome] = "sem página"
            caderno.lidos.setdefault(nome, 0)
            if url and re.search(r"/730/G[0-9A-F]+/?(\?|$)", url): # página do grupo; quem não veio nela fica para a repescagem
                for n in grupo: caderno.lidos.setdefault(n, 0)
            caderno.passo()

def pendentes(todos, caderno):
    """Faltando ou com 0 pontos sem confirmação; versões comuns e StatTrak antes das de lembrança."""
    nomes = [n for grupo in todos for n in grupo if not caderno.lidos.get(n) and n not in caderno.situacao]
    return sorted(nomes, key=lambda n: n.startswith("Souvenir "))

def repescagem(todos, caderno):
    nomes = pendentes(todos, caderno); print(len(nomes), "para repescar", flush=True)
    for nome in nomes:
        if caderno.lidos.get(nome) or nome in caderno.situacao: continue
        if caderno.acabou_o_tempo(): return
        url, achou = le(nome)
        if achou is None: continue
        caderno.anota(achou)
        if nome not in achou: caderno.lidos[nome] = 0; caderno.situacao[nome] = "ausente" if url else "sem página"
        caderno.passo()

def principal(dados, saida, modo=""):
    todos, caderno = fila(dados, not modo), Caderno(saida); print(len(todos), "skins e itens na fila", flush=True)
    try:
        if modo != "--repescagem": coleta(todos, caderno)
        if modo: repescagem(todos, caderno)
    finally: caderno.grava()

if __name__ == "__main__": principal(*sys.argv[1:4])
