"""Roda as etapas e grava as tabelas, os resumos do painel, as análises e as frases do README.

    python -m skinlytics.historia historico [--saida dados_analiticos]
"""
import argparse
import pathlib

from . import analises, leiame, mensal, painel, tabelas

p = argparse.ArgumentParser(prog="python -m skinlytics.historia", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("origem", help="pasta com os parte_*.parquet da branch historico")
p.add_argument("--base", default="dados_base", help="tabelas de apoio")
p.add_argument("--saida", default="dados_analiticos", help="pasta de destino")
p.add_argument("--ate", help="último dia que entra na conta (AAAA-MM-DD); sem isso, entra tudo")
a = p.parse_args()

bruto = pathlib.Path(a.saida) / "mensal_bruto.parquet"
mensal.resume(a.origem, bruto, a.ate, a.base)
tabelas.monta(bruto, a.base, a.saida)
bruto.unlink()
painel.resume(a.origem, a.saida, a.ate, a.base)
analises.responde(a.saida)
leiame.grava_frases(a.saida)
