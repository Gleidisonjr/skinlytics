# As skins campeãs · análises

Scripts em Python (DuckDB, pandas, matplotlib), um por pergunta do site.

| Script | O que faz | Usado em |
|---|---|---|
| `00_prepara.py` | preço mediano do mês por item; preço de estreia; uma versão por skin | todos |
| `01_mais_caras.py` | skins mais caras nas lojas em 22/12/2026 | perguntas 1, 2 e 3 |
| `02_valorizacao.py` | maiores altas em 5 anos e desde a estreia; maiores quedas | perguntas 4 e 8 |
| `07_raridade.py` | valorização mediana por raridade, antes e depois de set/2025 | pergunta 5 |
| `08_armas_campeas.py` | armas entre as 50 que mais valorizaram | pergunta 6 |
| `06_faixas_de_preco.py` | valorização por faixa de preço | pergunta 7 |
| `03_classicas.py` | skins de 2013 e 2014: estreia contra maio/2026 | pergunta 9 |
| `04_famosas.py` | quatro skins conhecidas: US$ 100 de 2016 e de 2020 | pergunta 10 |
| `05_mais_vendidas.py` | mais vendidas e mais dinheiro em 12 meses | pergunta 11 |
| `09_conferencia.py` | compara o histórico (maio/2026) com os preços de dezembro/2026 | fecho |
| `99_monta_site.py` | monta `site/index.html` com os números de `resultados/*.json` | site |

`estilo.py` tem o tema único dos gráficos e os formatos de número; `base.py`, os filtros comuns.

## Como rodar

```sh
sh roda_tudo.sh        # cerca de 1 minuto
```

Precisa do histórico diário da Steam em `/tmp/hist/precos.parquet` e das tabelas em
`/home/claude/v3/dados_novos/` (caminhos em `estilo.py`). O histórico é de terceiros e não tem
licença declarada: os scripts publicam só resultados calculados. As tabelas intermediárias ficam
em `../tmp/` e não vão para o site.

## Regras usadas nos rankings

- Preço = mediana do mês (0,10% dos preços diários da fonte são erros de mais de 10 vezes).
- Valorização em 5 anos: maio/2021 contra maio/2026; preço inicial de US$ 1 ou mais; 100 vendas
  ou mais no mês em cada ponta; skin com pelo menos 1 ano de mercado em maio/2021.
- Desde a estreia: mediana dos primeiros 90 dias; US$ 1 ou mais; 500 vendas nos 90 dias; lançada até maio/2023.
- Uma versão por skin: a comum (sem StatTrak) mais vendida de junho/2025 a maio/2026.
- Lojas: item anunciado em 3 ou mais lojas e com 10 ou mais unidades; preço = mediana do menor anúncio de cada loja.
