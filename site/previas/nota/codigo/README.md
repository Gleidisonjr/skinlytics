# Análises de "Um item, cinco preços"

Pergunta: a mesma skin custa o mesmo em toda loja? Preços de **um único dia (22/12/2026)**, preço pedido, sem taxas.
Só contas simples: divisões, medianas, contagens e percentuais (pandas) e gráficos de barras (matplotlib).

## Como rodar

```sh
cd analises
sh roda_tudo.sh          # cerca de 20 segundos; refaz tabelas, figuras e o site em ../site
```

Ou passo a passo: `python3 00_prepara.py` e depois cada script numerado. Requisitos: Python 3 com pandas, numpy, pyarrow e matplotlib.

## Arquivos

| Script | Pergunta que responde | Saída |
|---|---|---|
| `estilo.py` | Estilo único das figuras: fundo branco, um destaque azul, resto cinza, rótulo direto | |
| `conhecidas.py` | Lista das 20 skins conhecidas (escolha editorial) | |
| `00_prepara.py` | Junta os anúncios das cinco lojas e a Steam; tira anúncios fora da curva; calcula menor, maior e preço típico por item | `derivados/` |
| `01_exemplo_conhecidas.py` | Onde uma AK-47 \| Redline está mais barata? E 20 skins conhecidas? | Figura 1, Tabela 2 |
| `02_mesmo_preco.py` | A mesma skin custa o mesmo em toda loja? | Figura 2 |
| `03_lojas.py` | Qual loja costuma ter o menor preço? Existe uma sempre mais barata? | Figuras 3 e 4, Tabela 1 |
| `04_barata_ou_cara.py` | A diferença é maior em skin barata ou cara? | Figura 5 |
| `05_outros_itens.py` | E em adesivos e outros itens? | Figura 6 |
| `06_steam.py` | A Steam é mais cara que as lojas? | Figura 7 |
| `07_economia_e_taxas.py` | Quanto dá para economizar? E a taxa de quem vende? | Figura 8, Tabela 3 |
| `08_monta_site.py` | Preenche todos os números do texto a partir dos resultados e monta o site | `../site/` |

## Definições (as mesmas em todos os scripts)

- **Preço**: o anúncio mais barato do item em cada loja, em dólares.
- **Preço típico**: a mediana desses anúncios entre as lojas.
- **Anúncio fora da curva**: menos da metade ou mais do dobro do preço típico; fica de fora.
- **Diferença**: anúncio mais caro ÷ mais barato − 1.
- **Base principal**: skins de US$ 1 ou mais à venda nas cinco lojas (7.665).

## Fontes (não alteradas)

`/home/claude/v3/dados_novos/` (`lojas_longo`, `itens_hoje`), `/home/claude/skinlytics/dados/steam_agora/2026-12-22.parquet` (85 consultas à Steam no dia) e `/home/claude/versoes/catalogo.json` (endereço das miniaturas).
Taxas de venda: só Skinport (8%) e Waxpeer (6%), lidas nas páginas das lojas em 23/12/2026.
