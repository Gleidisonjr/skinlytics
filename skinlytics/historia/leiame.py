"""Etapa 4: as frases do README saem das tabelas, não são digitadas.

    python -m skinlytics.historia.leiame [--pasta dados_analiticos] [--modelo docs/README.modelo.md] [--saida README.md]

Troca cada {{marcador}} do modelo pelo valor de frases.json. Para com erro se faltar algum."""
import argparse
import csv
import json
import pathlib
import re

import duckdb

from .analises import perguntas

MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
MARCADOR = re.compile(r"\{\{([^{}]+)\}\}")


def numero(v, casas=0):
    return f"{float(v):,.{casas}f}".translate(str.maketrans(",.", ".,"))


def parte(v):
    v = abs(float(v or 0)) * 100
    return numero(v, 1 if 0 < v < 10 else 0).removesuffix(",0") + "%"


def mudou(v, subiu="subiu", caiu="caiu"):
    """0,41 -> subiu 41%; -0,28 -> caiu 28%."""
    v = float(v)
    return "ficou igual" if abs(v) < .0005 else f"{subiu if v > 0 else caiu} {parte(v)}"


def frases(pasta="dados_analiticos"):
    pasta = pathlib.Path(pasta)
    t = {n[:2]: list(csv.DictReader(open(pasta / "analises" / f"{n}.csv", encoding="utf-8"))) for n in perguntas()}
    fim = {k: linhas[-1] for k, linhas in t.items()}
    todas = lambda k: [l for l in t[k] if l["raridade"] == "Todas"]
    with duckdb.connect() as con:
        r = con.execute(f"from '{pasta}/coleta.parquet'")
        coleta = dict(zip([d[0] for d in r.description], r.fetchall()[0]))
        conferencia = con.execute(f"select median(razao_tipica), min(razao_tipica), max(razao_tipica) from '{pasta}/conferencia_externos.parquet'").fetchone()
    ultimo = coleta["ultimo_dia"]
    falta = coleta["skins_no_catalogo"] - coleta["skins_lidas"]
    ano, anterior = t["10"][-1], t["10"][-2]
    facas = next(l for l in t["24"] if "viram faca" in l["titulo"])
    um_ano = next(l for l in t["25"] if l["meses_depois"] == "12")
    maior = lambda recorte: max((l for l in t["28"] if l["recorte"] == recorte), key=lambda l: float(l["vezes_a_media"]))
    cheio = [l for l in t["03"] if l["mes_completo"] == "True"][-1]
    return {
        "aviso_parcial": f"> **Coleta em andamento.** Os números abaixo usam {numero(coleta['skins_lidas'])} das {numero(coleta['skins_no_catalogo'])} skins do catálogo e vão mudar.\n\n" if falta > 0 else "",
        "perguntas.total": str(len(t)),
        "perguntas.tabela": "\n".join(f"| [{p}](skinlytics/historia/analises/{n}.sql) | `{n}.csv` |" for n, p in perguntas().items()),
        "mes": f"{MESES[ultimo.month - 1]} de {ultimo.year}",
        "ultimo_dia_do_mes": str(ultimo.day),
        "ultimo_dia": f"{ultimo:%d/%m/%Y}",
        "primeiro_dia": f"{coleta['primeiro_dia']:%d/%m/%Y}",
        "coleta.linhas": numero(coleta["linhas"]),
        "coleta.versoes": numero(coleta["versoes_com_venda"]),
        "coleta.skins": numero(coleta["skins_com_venda"]),
        "teto.antes": numero(coleta["maior_preco_ate_abril_de_2017"] or 0),
        "teto.depois": numero(coleta["maior_preco_depois"] or 0),
        "01.preco_tipico": numero(fim["01"]["preco_tipico"], 2),
        "01.unidades_ate_1": parte(fim["01"]["parte_unidades_ate_1_dolar"]),
        "01.dinheiro_ate_1": parte(fim["01"]["parte_dinheiro_ate_1_dolar"]),
        "02.topo": parte(next(l for l in t["02"] if l["mes"] == cheio["mes"])["parte_dos_10_por_cento"]),
        "03.dinheiro_12_meses": numero(float(cheio["dinheiro_12_meses"] or 0) / 1e6),
        "03.mes_cheio": f"{MESES[int(cheio['mes'][5:7]) - 1]} de {cheio['mes'][:4]}",
        "07.desde_o_3_mes": numero(todas("07")[0]["vezes_desde_o_3_mes"], 2),
        "10.ano": ano["ano"],
        "10.variacao": mudou(ano["variacao_tipica"]),
        "10.ano_anterior": anterior["ano"],
        "10.variacao_anterior": mudou(anterior["variacao_tipica"]),
        "11.subiu": parte(fim["11"]["parte_subiu"]),
        "11.lucrou": parte(fim["11"]["parte_lucrou_depois_da_taxa"]),
        "11.sem_preco": numero(fim["11"]["sem_preco_no_fim"]),
        "14.versoes": numero(fim["14"]["versoes_acumuladas"]),
        "17.vezes": numero(todas("17")[-1]["vezes_tipico"], 2),
        "19.vezes_em_dolar": numero(fim["19"]["vezes_em_dolar"], 1),
        "19.vezes_em_real": numero(fim["19"]["vezes_em_real"], 1),
        "24.ocultas": mudou(facas["variacao_ocultas"]),
        "24.facas": mudou(facas["variacao_facas_e_luvas"], "subiram", "caíram"),
        "24.demais": mudou(facas["variacao_das_demais"], "subiram", "caíram"),
        "24.ocultas_ate_o_fim": parte(facas["ocultas_ate_o_fim"]) + (" acima" if float(facas["ocultas_ate_o_fim"]) >= 0 else " abaixo"),
        "25.um_ano": parte(um_ano["vezes_desde_a_estreia"]),
        "25.abaixo": parte(um_ano["parte_abaixo_da_estreia"]),
        "26.antes": parte(next((l["vezes_das_antigas"] for l in todas("26") if l["mes"] == "2026-04-01"), 0) or 0),
        "26.agora": parte(todas("26")[-1]["vezes_das_antigas"] or 0),
        "29.versoes": numero(len({l["nome"] for l in t["29"]})),
        "29.com_fonte": numero(len({l["nome"] for l in t["29"] if l["origem"] not in ("Steam", "Lojas")})),
        "29.razao": parte(conferencia[0] or 0), "29.razao_min": parte(conferencia[1] or 0), "29.razao_max": parte(conferencia[2] or 0),
        "27.arma": t["27"][0]["arma"],
        "27.parte": parte(t["27"][0]["parte_do_dinheiro"]),
        "28.dia": maior("dia da semana")["quando"],
        "28.dia_quanto": parte(float(maior("dia da semana")["vezes_a_media"]) - 1),
        "28.mes_quanto": parte(float(maior("mês")["vezes_a_media"]) - 1),
        "28.mes": maior("mês")["quando"],
    }


def grava_frases(pasta="dados_analiticos"):
    destino = pathlib.Path(pasta) / "frases.json"
    destino.write_text(json.dumps(frases(pasta), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{destino}: valores do README")


def preenche(modelo, valores):
    if faltam := sorted(set(MARCADOR.findall(modelo)) - set(valores)):
        raise SystemExit("marcador sem valor: " + ", ".join(faltam))
    texto = MARCADOR.sub(lambda m: valores[m[1]], modelo)
    return re.sub(r"\A<!--.*?-->\n", "", texto, flags=re.S)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--pasta", default="dados_analiticos", help="onde está o frases.json")
    p.add_argument("--modelo", default="docs/README.modelo.md")
    p.add_argument("--saida", default="README.md")
    a = p.parse_args()
    valores = json.loads((pathlib.Path(a.pasta) / "frases.json").read_text(encoding="utf-8"))
    pathlib.Path(a.saida).write_text(preenche(pathlib.Path(a.modelo).read_text(encoding="utf-8"), valores), encoding="utf-8")
    print(f"{a.saida} preenchido")
