"""Etapa 3: uma pergunta por arquivo SQL, uma tabela CSV por resposta.

A primeira linha de cada SQL traz a pergunta. Só contagens, medianas, somas, percentuais e rankings."""
import csv
import pathlib

import duckdb

from .tabelas import TABELAS

PASTA = pathlib.Path(__file__).parent / "analises"


def perguntas():
    """Nome da análise -> pergunta."""
    return {a.stem: a.read_text(encoding="utf-8").split("\n", 1)[0].removeprefix("-- Pergunta: ") for a in sorted(PASTA.glob("*.sql"))}


def abre(pasta):
    c = duckdb.connect()
    for t in (*TABELAS, "por_dia", "coleta"):
        c.execute(f"create view {t} as from '{pasta}/{t}.parquet'")
    # o mês mais recente e a ficha de cada versão ao lado do preço
    c.execute("create view agora as select * from mensal join versoes using (nome) where mes = (select max(mes) from mensal)")
    c.execute("create view historico as select * from mensal join versoes using (nome)")
    # preço do próprio mês: houve 3 dias ou mais de venda. É o que vale para "quanto custa hoje" e para comparar dois meses
    c.execute("create view proprio as select * from historico where not preco_repetido")
    c.execute("create view hoje as select * from proprio where mes = (select max(mes) from mensal)")
    # para rankings e recordes: preço do próprio mês com 10 unidades ou mais, sem Souvenir
    c.execute("create view firmes as select * from historico where vendidas >= 10 and not preco_repetido and tipo <> 'Souvenir'")
    c.execute("create view meses as select date_trunc('month', dia)::date as mes, max(dia) = last_day(max(dia)) as completo from por_dia group by 1")
    return c


def consulta(c, nome):
    r = c.execute((PASTA / f"{nome}.sql").read_text(encoding="utf-8"))
    return [d[0] for d in r.description], r.fetchall()


def responde(pasta="dados_analiticos"):
    c, destino = abre(pasta), pathlib.Path(pasta) / "analises"
    destino.mkdir(exist_ok=True)
    for nome, pergunta in perguntas().items():
        colunas, linhas = consulta(c, nome)
        with open(destino / f"{nome}.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(colunas)
            w.writerows([round(v, 4) if isinstance(v, float) else v for v in linha] for linha in linhas)
        print(f"{nome}: {pergunta} ({len(linhas)} linhas)")
