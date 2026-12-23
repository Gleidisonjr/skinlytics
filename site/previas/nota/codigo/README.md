# Análises da nota técnica "Um item, cinco preços"

Pergunta: a mesma skin custa o mesmo em toda loja? Dados de **um único dia de coleta (22/12/2026)**.

## Como rodar

```sh
cd analises
python3 00_prepara.py                                  # tabelas derivadas (derivados/painel.parquet, derivados/itens.parquet)
LC_ALL=C.UTF-8 Rscript 01_modelo_lojas.R               # modelo de efeito fixo de item (fixest) -> resultados/01_modelo_lojas.json
for f in 02_fig_efeito_loja 03_loja_mais_barata 04_matriz_pares 05_gap_por_tipo 06_gap_preco_liquidez \
         07_cobertura 08_premio_steam 09_liquido_de_taxa 10_bootstrap_ranking 11_tabelas; do python3 $f.py; done
python3 12_monta_site.py                               # monta ../site (dados.js, tabelas e index.html a partir de ../site_src)
# ou tudo de uma vez: sh roda_tudo.sh  (RSCRIPT=/opt/renv/bin/Rscript se o R não estiver no PATH)
```

Requisitos: Python 3 (pandas, numpy, scipy, statsmodels, matplotlib, pyarrow) e R 4.5 (data.table, arrow, fixest, jsonlite). Tudo roda em cerca de 2 minutos com 2 núcleos.

## Arquivos

| Script | O que faz | Saída |
|---|---|---|
| `estilo.py` | Folha de estilo única das figuras (rcParams, paleta, título "Figura N –", Fonte e Nota), bootstrap por skin | |
| `00_prepara.py` | Junta lojas, catálogo, Skinport e Steam; define anúncio plausível e amostra principal | `derivados/` |
| `01_modelo_lojas.R` | ln p = efeito fixo de item + efeito de loja; por faixa; robustez; controle de estoque | `resultados/01_modelo_lojas.json` |
| `02_fig_efeito_loja.py` | Figura 1 | `figuras/fig1_*` |
| `03_loja_mais_barata.py` | Figura 2: quem tem o menor anúncio, por faixa e tipo | `fig2_*` |
| `04_matriz_pares.py` | Figura 3: matriz de pares de lojas | `fig3_*` |
| `05_gap_por_tipo.py` | Figura 4 (nova): diferença por tipo de item | `fig4_*` |
| `06_gap_preco_liquidez.py` | Figura 5 (nova): curva ajustada com IC, preço × liquidez | `fig5_*` |
| `07_cobertura.py` | Figura 6 (nova): cobertura e diferença, com efeito fixo de par de lojas | `fig6_*` |
| `08_premio_steam.py` | Figura 7 (nova): prêmio da Steam por faixa e raridade | `fig7_*` |
| `09_liquido_de_taxa.py` | Figura 8 (nova): Skinport × Waxpeer líquido de taxa | `fig8_*` |
| `10_bootstrap_ranking.py` | Figura 9 (nova): estabilidade do ranking por bootstrap de skins | `fig9_*` |
| `11_tabelas.py` | Tabela 1 (lojas) e Tabela 2 (20 itens líquidos com maior diferença em dólares) | `resultados/11_tabelas.json` |
| `12_monta_site.py` | Preenche todo número do texto a partir dos JSON; falha se faltar algum | `../site/` |

## Fontes dos dados (não alteradas)

- `/home/claude/v3/dados_novos/`: `lojas_longo`, `itens_hoje`, `dim_item`, `taxas_lojas.csv`, `dolar_diario` (ver `DICIONARIO.md` lá).
- `/home/claude/skinlytics/dados/steam_agora/2026-12-22.parquet`: 85 consultas diretas à Steam.

## Ressalvas que valem para tudo

Um dia de coleta; preço pedido (menor anúncio), não venda; valores brutos, exceto a Figura 8, que usa as duas únicas taxas de venda conferidas em fonte pública (Skinport 8%, Waxpeer 6% ou 2%); o nome do item não fixa float, padrão nem adesivos; a lista da Steam é de 04 a 07/12/2026.
