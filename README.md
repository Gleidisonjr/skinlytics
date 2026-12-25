# Skinlytics: 13 anos do mercado de skins em dados

[![Testes](https://github.com/Gleidisonjr/skinlytics/actions/workflows/testes.yml/badge.svg)](https://github.com/Gleidisonjr/skinlytics/actions/workflows/testes.yml)
[![Coleta diária](https://github.com/Gleidisonjr/skinlytics/actions/workflows/coleta.yml/badge.svg)](https://github.com/Gleidisonjr/skinlytics/actions/workflows/coleta.yml)

Quanto custam, quanto vendem e quanto valorizaram as skins de Counter-Strike, de agosto de 2013 a dezembro de 2026.
O projeto coleta o histórico diário de vendas da Steam, confere, converte para dólar, organiza em tabelas e responde a 29 perguntas em SQL.

**Python, DuckDB, SQL e GitHub Actions** · [Dicionário dos dados](DICIONARIO.md) · [Painel de preços](https://gleidisonjr.github.io/skinlytics/) ([como funciona](docs/painel.md))

## O que os dados mostram

Números de dezembro de 2026, até o dia 23. "Skin" é o visual de uma arma, faca ou luva; o catálogo tem 1.974. "Versão" é uma skin em um nível de desgaste, normal, StatTrak ou Souvenir. "Típico" é a mediana. O preço de um mês só vale se houve venda em 3 dias ou mais dele.

- **A maior parte custa pouco.** A versão típica custa US$ 3,65. As de menos de US$ 1 são 75% das unidades vendidas e 5,4% do dinheiro.
- **O dinheiro se concentra.** Em novembro de 2026, 53% do dinheiro passou por 10% das skins, somando todas as versões de cada uma. A arma que mais movimenta é a AK-47, com 14% dos US$ 872 milhões dos 12 meses até novembro de 2026.
- **O preço típico caiu 32% em 2026.** Em 2025, subiu 29%. A conta segue as mesmas versões de dezembro a dezembro.
- **Subir não é lucrar.** Em 12 meses, 16% das versões subiram de preço, e 11% dariam lucro depois da taxa de 15% da Steam. Outras 1.325 versões ficaram sem preço no fim e não entram na conta.
- **Na estreia se paga caro.** Um ano depois, a versão típica vale 55% do preço do mês de estreia, e 78% das versões estão abaixo dele. Por isso as contas de valorização partem do 3º mês: de lá até hoje, a versão típica vale 1,10 vezes o preço daquele mês.
- **As Ocultas e as facas.** Em 22 de outubro de 2025, cinco skins Ocultas de coleções com faca ou luva passaram a poder ser trocadas por uma delas (cinco StatTrak dão só faca StatTrak). De setembro a dezembro, a Oculta típica subiu 73%, as facas e luvas caíram 39% e as demais subiram 14%. Em dezembro de 2026, a Oculta típica está 17% acima do preço de antes.
- **Em real a conta é outra.** As versões já vendidas em janeiro de 2015 valem 3,5 vezes o preço da época em dólar e 7,7 vezes em real.
- **O calendário pesa pouco.** O dia mais forte é sábado, 6,7% acima da média da semana, e o mês mais forte é março, 12% acima da média do ano.
- **StatTrak custa mais; a Souvenir mudou em 2026.** Na mesma skin e no mesmo desgaste, a StatTrak típica custa 1,27 vezes a normal. A Souvenir custava 32% do preço da normal em abril de 2026. Em 22 de maio ela passou a valer no contrato de troca e, em dezembro de 2026, custa 100% (Souvenir que já existiam, normal a partir de US$ 1). A coincidência de datas não prova a causa.
- **As mais caras não cabem na Steam.** 151 versões passam do teto de cerca de US$ 1.800 e somem do histórico dela. Para 146, o projeto usa o menor anúncio mensal do Buff163, de agosto de 2021 a janeiro de 2024, e o anúncio das lojas em dezembro de 2026; de fevereiro de 2024 a novembro de 2026 não há dado. Onde as duas fontes têm preço, o anúncio do Buff163 fica em 76% do preço de venda da Steam (68% a 85%, conforme o mês).

## O caminho dos dados

```mermaid
flowchart LR
  A[Steam: vendas por dia] -->|1. coleta| B[(branch historico)]
  B -->|2. conferência| C[3. conversão para dólar]
  C --> D[4. mensal]
  E[dados_base: catálogo, lojas, câmbio e marcos] --> F
  D --> F[5. tabelas limpas]
  F -->|6. SQL| G[29 respostas em CSV]
  G -->|7. frases| H[README]
```

### 1. Coleta

| Dado | Cobertura | Fonte |
|---|---|---|
| Preço e unidades vendidas por dia | 16.524 versões de 1.974 skins, de 13/08/2013 a 23/12/2026 (33.988.860 linhas) | Páginas públicas do Mercado da Comunidade Steam |
| Preço pedido em cinco lojas | 22/12/2026 | Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS |
| Catálogo | 1.974 skins, 20.775 versões | [CSGO-API](https://github.com/ByMykel/CSGO-API) (licença MIT) |
| Câmbio | Dias úteis, de 2013 a 18/12/2026 | Federal Reserve, tabela H.10 |
| Menor anúncio no Buff163, só versões acima do teto da Steam | Resumo mensal, de agosto de 2021 a janeiro de 2024 | [buff-price-history-archive](https://github.com/atalantus/buff-price-history-archive), dado cedido por cantryde; a base bruta não é republicada. Yuan convertido pelo câmbio médio de cada mês (Federal Reserve H.10, via [exchange-rates](https://github.com/datasets/exchange-rates)) |

[`historico_oficial.py`](skinlytics/historico_oficial.py) lê uma página por vez, com pausa, e continua de onde parou. O resultado fica na branch [`historico`](https://github.com/Gleidisonjr/skinlytics/tree/historico).

### 2. Conferência

[`confere_historico.py`](skinlytics/confere_historico.py) compara a coleta com o catálogo e procura versão não lida, série perdida, linha repetida, valor inválido e buraco no calendário. Se algo falta, sai com erro. A única exceção é a Souvenir sem venda ainda não relida, que gera aviso (ver Limites).

### 3. Moeda

A Steam responde na moeda de quem lê, sem avisar: parte da coleta veio em dólar e parte em outra moeda, 1,4349 vez maior.
A taxa foi achada nos próprios preços: em boa parte dos dias com uma única venda, o preço dividido pela taxa certa dá centavos inteiros de dólar.
[`moeda.py`](skinlytics/moeda.py) mede a taxa em cada parte. Comparadas com outra base pública da Steam, já em dólar, as partes diferem menos de 0,01%.

### 4 e 5. Tabelas

[`mensal.py`](skinlytics/historia/mensal.py) junta os dias em meses e [`tabelas.sql`](skinlytics/historia/tabelas.sql) aplica as regras de limpeza. Se uma checagem falha, nada é gravado.

| Tabela | Uma linha por |
|---|---|
| `mensal` | versão e mês: preço, unidades e dinheiro |
| `versoes` | versão do catálogo: raridade, desgaste, tipo e estreia |
| `cambio` | mês: reais por dólar |
| `lojas` | versão: preço em cinco lojas em um dia |
| `acontecimentos` | marco do jogo ou liquidação da Steam |
| `externos` | versão acima do teto, mês e origem: menor anúncio fora da Steam |
| `conferencia_externos` | origem e mês: anúncio de fora dividido pelo preço da Steam |
| `por_dia` | dia: unidades e dinheiro do mercado inteiro |
| `coleta` | tudo: quanto foi lido e de quando a quando |

### 6. Análises

Uma pergunta por arquivo SQL, uma tabela por resposta. Só contagem, soma, mediana, percentual e ranking.
[`recalculo.py`](testes/recalculo.py) refaz as 29 respostas em pandas, por outro caminho, e compara.

| Pergunta | Tabela |
|---|---|
| [Quanto custa e quanto vende uma skin?](skinlytics/historia/analises/01_preco_tipico.sql) | `01_preco_tipico.csv` |
| [O dinheiro se concentra em poucas skins?](skinlytics/historia/analises/02_concentracao.sql) | `02_concentracao.csv` |
| [Quanto dinheiro gira por mês?](skinlytics/historia/analises/03_movimento.sql) | `03_movimento.csv` |
| [Quais são as skins mais caras?](skinlytics/historia/analises/04_mais_caras.sql) | `04_mais_caras.csv` |
| [Quais skins vendem mais?](skinlytics/historia/analises/05_mais_vendidas.sql) | `05_mais_vendidas.csv` |
| [Quais skins movimentam mais dinheiro?](skinlytics/historia/analises/06_maior_giro.sql) | `06_maior_giro.csv` |
| [Quanto o preço multiplicou desde a estreia?](skinlytics/historia/analises/07_desde_a_estreia.sql) | `07_desde_a_estreia.csv` |
| [Quais skins mais valorizaram desde a estreia?](skinlytics/historia/analises/08_maiores_altas.sql) | `08_maiores_altas.csv` |
| [Quem mais subiu em cada ano?](skinlytics/historia/analises/09_destaques_do_ano.sql) | `09_destaques_do_ano.csv` |
| [Qual foi o melhor e o pior ano?](skinlytics/historia/analises/10_ano_a_ano.sql) | `10_ano_a_ano.csv` |
| [Quem guardou uma skin por um ano ganhou?](skinlytics/historia/analises/11_doze_meses.sql) | `11_doze_meses.csv` |
| [Quão longe do próprio recorde estão as skins?](skinlytics/historia/analises/12_distancia_do_recorde.sql) | `12_distancia_do_recorde.csv` |
| [Skin velha vale mais?](skinlytics/historia/analises/13_idade.sql) | `13_idade.csv` |
| [Quantas skins existem e quando chegaram?](skinlytics/historia/analises/14_estreias.sql) | `14_estreias.csv` |
| [Qual raridade valorizou mais?](skinlytics/historia/analises/15_indice_por_raridade.sql) | `15_indice_por_raridade.csv` |
| [Que raridade fica com o dinheiro?](skinlytics/historia/analises/16_fatia_por_raridade.sql) | `16_fatia_por_raridade.csv` |
| [StatTrak vale quanto a mais?](skinlytics/historia/analises/17_stattrak.sql) | `17_stattrak.csv` |
| [Nova de Fábrica vale quanto a mais?](skinlytics/historia/analises/18_desgaste.sql) | `18_desgaste.csv` |
| [E para quem paga em reais?](skinlytics/historia/analises/19_dolar_e_real.sql) | `19_dolar_e_real.csv` |
| [Quanto as outras lojas pedem?](skinlytics/historia/analises/20_precos_nas_lojas.sql) | `20_precos_nas_lojas.csv` |
| [Quanto o preço da mesma skin muda de loja para loja?](skinlytics/historia/analises/21_diferenca_entre_lojas.sql) | `21_diferenca_entre_lojas.csv` |
| [Em que loja está mais barato?](skinlytics/historia/analises/22_loja_mais_barata.sql) | `22_loja_mais_barata.csv` |
| [Quais são as mais caras à venda nas lojas?](skinlytics/historia/analises/23_mais_caras_nas_lojas.sql) | `23_mais_caras_nas_lojas.csv` |
| [O que aconteceu com os preços em volta de cada marco?](skinlytics/historia/analises/24_acontecimentos.sql) | `24_acontecimentos.csv` |
| [Quanto a skin cai nos meses após a estreia?](skinlytics/historia/analises/25_depois_da_estreia.sql) | `25_depois_da_estreia.csv` |
| [Souvenir vale mais que a normal?](skinlytics/historia/analises/26_souvenir.sql) | `26_souvenir.csv` |
| [Que arma movimenta mais dinheiro?](skinlytics/historia/analises/27_armas.sql) | `27_armas.csv` |
| [Em que mês e dia da semana se vende mais?](skinlytics/historia/analises/28_calendario.sql) | `28_calendario.csv` |
| [Quanto valem as skins que não cabem na Steam?](skinlytics/historia/analises/29_acima_do_teto.sql) | `29_acima_do_teto.csv` |

### 7. Este texto

Os números deste README saem das tabelas. [`leiame.py`](skinlytics/historia/leiame.py) preenche o [modelo](docs/README.modelo.md) e para com erro se faltar algum.

## Automação

| Workflow | Quando roda | O que faz |
|---|---|---|
| [Coleta diária](.github/workflows/coleta.yml) | Todo dia, 6h23 em Brasília | Preços das lojas e da Steam, na branch `dados` |
| [Histórico oficial](.github/workflows/historico.yml) | Manual | Coleta e confere o histórico, na branch `historico` |
| [Refazer as tabelas e análises](.github/workflows/historia.yml) | Manual | Confere, monta tudo e guarda o resultado para baixar |
| [Testes](.github/workflows/testes.yml) | A cada mudança | Contas, moeda, coleta e modelos |
| [Publicar o painel](.github/workflows/publicar.yml) | Depois da coleta ou de mudança | Testa, checa e publica o painel |

## Refazer do zero

```bash
git clone --single-branch https://github.com/Gleidisonjr/skinlytics && cd skinlytics
git clone --depth 1 -b historico --single-branch https://github.com/Gleidisonjr/skinlytics historico
git clone --depth 1 -b dados --single-branch https://github.com/Gleidisonjr/skinlytics dados
pip install -r requirements.txt

python -m pytest -q testes
python -m skinlytics.confere_historico historico dados/catalogo.parquet
python -m skinlytics.historia historico --ate 2026-12-23   # grava dados_analiticos/
python -m skinlytics.historia.leiame           # preenche este README
```

## Limites

- **A Steam limita o preço.** Até abril de 2017, o maior preço diário do histórico é US$ 484; de maio de 2017 em diante, US$ 2.526, e quase nada passa de US$ 2.000. Nas skins mais caras, parte da alta de 2017 pode ser só esse limite subindo. As skins que valem mais que isso quase não aparecem no histórico; para elas, a pergunta 29 junta o anúncio do Buff163 (2021 a 2024) e o das lojas (dezembro de 2026). Anúncio não é venda e Buff163 não é a mesma loja: as três origens nunca viram uma linha só. [`externos.py`](skinlytics/historia/externos.py) aceita outra fonte para cobrir 2024 a 2026.
- **O último mês vai até o dia 23.** Unidades e dinheiro dele não se comparam com os de um mês cheio. A coluna `mes_completo` avisa.
- **A lista de skins muda todo mês.** O preço típico de um mês não serve para dizer se o mercado subiu. Para isso, as perguntas 10 e 15 seguem as mesmas versões.
- **O mês de estreia tem preço inflado.** As perguntas 07 e 08 partem do 3º mês.
- Uma versão entra com 6 meses de preço ou, se estreou há pouco, com 2. 15.147 das 20.775 versões do catálogo cumprem a regra.
- Mês com menos de 3 dias de venda repete o último preço, por até 6 meses. A coluna `preco_repetido` marca esses casos. O preço repetido serve para somar dinheiro e desenhar a série; as fotos do mês e as comparações entre dois meses (01, 07, 10, 11, 13, 15, 17, 18, 19, 24 e 26) usam só o preço do próprio mês.
- O preço é o que o comprador paga. Quem vende na Steam recebe menos: a [taxa é de 15%](https://csdb.gg/trading-site/steam/). A pergunta 11 mostra as duas contas. O dinheiro da venda fica como saldo da carteira Steam.
- Nas skins raras, o preço do mês pode vir de poucas vendas. Por isso os rankings de preço e de alta (04, 08 e 09) e o recorde (12) só usam meses com 10 unidades ou mais e deixam Souvenir de fora. Cada tabela diz quantas versões ficaram fora.
- Os valores em dólar e em real não descontam a inflação.
- O preço das lojas é o pedido em um único dia, sem taxas de depósito ou de saque. Não entra na mesma conta que o histórico. São cinco lojas; Buff163, YouPin e DMarket ficaram de fora. As comparações entre lojas (21 e 22) usam só versões à venda nas cinco. No ranking das mais caras (23), padrões raros, fases de Doppler e adesivos não entram.
- 4.251 versões do catálogo não mostram venda na Steam, quase todas Souvenir. As 42 que não são Souvenir foram lidas uma a uma; das Souvenir, só parte, e algumas podem ter tido vendas que não aparecem aqui.
- Adesivos e padrão de pintura mudam o preço de uma unidade e não entram na conta.
- As análises descrevem o passado. Nada é previsão ou recomendação de compra.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| [`skinlytics/`](skinlytics/) | Coleta, conferência, moeda e modelos do painel |
| [`skinlytics/historia/`](skinlytics/historia/) | Do histórico diário às análises |
| [`dados_base/`](dados_base/) | Tabelas de apoio: catálogo, lojas, câmbio e marcos (1,4 MB) |
| `dados_analiticos/` | Tabelas limpas, resumos do painel e as 29 respostas |
| [`site/`](site/) | Painel de preços |
| [`testes/`](testes/) | Testes automáticos |

---

Feito por **Gleidison Jr**: [LinkedIn](https://www.linkedin.com/in/gleidisonjr/) · [GitHub](https://github.com/Gleidisonjr)

Projeto de estudo, sem vínculo com a Valve. Counter-Strike, Steam e as imagens das skins pertencem à Valve Corporation.
