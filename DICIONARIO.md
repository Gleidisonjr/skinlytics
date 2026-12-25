# Dicionário dos dados

Preços em dólar, salvo onde se diz o contrário. **Versão** é uma skin em um nível de desgaste, normal, StatTrak ou Souvenir (ex.: `AK-47 | Redline (Field-Tested)`).
As tabelas dos preços diários do painel são outras: veja os [modelos SQL](skinlytics/sql/).

## 1. Histórico da Steam (branch `historico`)

`parte_*.parquet`: uma linha por versão e dia. Nos últimos 30 dias, aproximadamente, a Steam informa por hora, e o mesmo dia aparece em várias linhas.

| Campo | O que é |
|---|---|
| `nome` | Nome da versão no Mercado da Comunidade Steam |
| `dia` | Data da venda (UTC) |
| `centavos` | Preço mediano das vendas, em centavos (zero é falha da Steam e não entra na conta) da moeda em que a Steam respondeu à coleta. [`moeda.py`](skinlytics/moeda.py) mede quanto vale 1 dólar nela, parte por parte (1,4349 em 23/12/2026) |
| `vendas` | Unidades vendidas |

`lidos.json`: nome da versão → quantidade de leituras encontradas. Zero quer dizer que a página não trouxe vendas.

## 2. Tabelas de apoio (`dados_base/`)

Fotos feitas uma vez, em 22 e 23/12/2026. Somam 1,4 MB.

| Arquivo | Tamanho | Linhas | Campos | Origem |
|---|---:|---:|---|---|
| `itens.parquet` | 145 KB | 20.775 versões | `nome`, `skin_id`, `grupo` (raridade; faca e luva são "Rara especial"), `desgaste`, `stattrak`, `souvenir` | CSGO-API |
| `skins.parquet` | 190 KB | 2.246 skins e fases | `skin_id`, `arma`, `pintura`, `grupo`, `lancamento`, `colecao`, `caixa_principal`, `imagem` | CSGO-API; `lancamento` usa também a primeira venda no [conjunto aberto 2013-2026](https://github.com/open-data-benchmarks/cs2-skin-market-price-history-2013-2026) |
| `itens_2026-12-22.parquet` | 409 KB | 33.864 itens | `nome`, `tipo_item`, `menor_centavos` (menor preço entre as lojas), `a_venda`, `skinport_vendas_90d`, `skinport_mediana_90d` | Coleta própria, branch `dados` |
| `lojas_2026-12-22.parquet` | 634 KB | 136.217 preços | `nome`, `loja`, `centavos` (menor anúncio) | Coleta própria, branch `dados` |
| `dolar.csv` | 60 KB | 3.344 dias úteis, até 18/12/2026 | `dia`, `reais` (por dólar) | Federal Reserve H.10, via [exchange-rates](https://github.com/datasets/exchange-rates) (domínio público) |
| `eventos.csv` | 2 KB | 15 janelas | `dia`, `fim`, `titulo`, `meses_antes` e `meses_depois` (janela comparada), `verificacao` (em quantas fontes a data foi conferida), `fonte` | Uma fonte por linha |

## 3. Tabelas limpas (`dados_analiticos/`)

Geradas por [`skinlytics/historia/`](skinlytics/historia/). Preços em dólar.

`mensal.parquet`: uma linha por versão e mês.

| Campo | O que é |
|---|---|
| `nome`, `mes` | Versão e primeiro dia do mês |
| `preco` | Mediana dos preços diários. No dia com várias leituras, vale a média ponderada pelas unidades |
| `vendidas` | Unidades vendidas |
| `dinheiro` | Soma de preço × unidades de cada dia do mês |
| `dias` | Dias com venda |
| `preco_repetido` | O mês teve menos de 3 dias de venda, ou nenhum, e repete o último preço, por até 6 meses |

Só entra a versão com 6 meses de preço próprio, ou com 2 se estreou nos últimos 6 meses.

`versoes.parquet`: uma linha por versão do catálogo.

| Campo | O que é |
|---|---|
| `nome`, `skin_id`, `arma`, `pintura` | Identificação |
| `raridade` | Consumidor, Industrial, Militar, Restrito, Secreto, Oculto, Contrabandeado ou Faca ou luva (facas e luvas foram separadas das Ocultas; no jogo, faca é Oculta e luva é Extraordinária) |
| `desgaste` | De Nova de Fábrica a Veterana de Guerra, ou Sem desgaste |
| `tipo` | Normal, StatTrak ou Souvenir |
| `colecao`, `caixa_principal`, `lancamento` | Origem da skin |
| `estreia`, `ultimo_mes`, `preco_estreia` | Primeiro mês com 3 dias ou mais de venda na Steam, último mês com preço (próprio ou repetido) e o preço do primeiro. Não é a data de lançamento, que está em `lancamento` |
| `preco_3_mes` | Preço próprio no 3º mês (dois meses depois do mês de estreia). Vazio se houve menos de 3 dias de venda |
| `no_historico` | A versão tem preço suficiente para entrar nas análises |

`cambio.parquet`: `mes` e `reais_por_dolar` (média dos dias úteis).

`lojas.parquet`: uma linha por versão de skin com anúncio em alguma das cinco lojas, em 22/12/2026. Preço pedido.

| Campo | O que é |
|---|---|
| `menor_preco`, `n_lojas` | Menor preço e quantas lojas têm a versão |
| `skinport`, `csfloat`, `market_csgo`, `waxpeer`, `lis_skins` | Menor anúncio em cada loja |
| `a_venda` | Unidades à venda, somando as lojas |
| `vendas_90d`, `mediana_90d` | Vendas e preço mediano na Skinport em 90 dias |

`acontecimentos.parquet`: igual a `dados_base/eventos.csv`.

`externos.parquet`: igual a `dados_base/precos_externos.csv`, o resumo mensal feito por [`externos.py`](skinlytics/historia/externos.py). Só versões que passam do teto de preço da Steam (cerca de US$ 1.800).

| Campo | O que é |
|---|---|
| `origem` | De onde vem o ponto: `Buff163` (outras fontes podem entrar) |
| `nome`, `mes` | Versão e primeiro dia do mês |
| `preco` | Mediana do menor anúncio de cada dia, em dólar pelo câmbio médio do mês (`dados_base/cambio_externos.csv`: `mes`, `moeda_por_dolar`) |
| `dias`, `anuncios` | Dias com anúncio no mês (mínimo 10) e quantidade típica de anúncios; vazio quando a fonte não informa |

`conferencia_externos.parquet`: `origem`, `mes`, `versoes`, `razao_tipica`, `quarto_menor` e `quarto_maior` da divisão anúncio de fora ÷ preço da Steam, nas versões de US$ 10 ou mais com 30 vendas ou mais na Steam no mês.

`por_dia.parquet`: `dia`, `unidades` e `dinheiro` de todas as versões do catálogo, inclusive as que não têm meses suficientes para entrar no `mensal`.

`coleta.parquet`: uma linha com `linhas`, `versoes_com_venda`, `skins_com_venda`, `primeiro_dia`, `ultimo_dia`, `maior_preco_ate_abril_de_2017`, `maior_preco_depois` (o limite de preço da Steam mudou nessa época), `skins_lidas` e `skins_no_catalogo`.

`frases.json`: os valores que preenchem o [modelo do README](docs/README.modelo.md).

### Resumos do painel (`dados_analiticos/painel/`)

Feitos por [`painel.py`](skinlytics/historia/painel.py). `grupo` é a raridade em inglês, como no catálogo; `Rara especial` são facas e luvas, e `Todas` junta tudo. Sem Souvenir, menos em `ano`. Preço de partida de US$ 0,36 ou mais.

| Arquivo | Uma linha por | Campos |
|---|---|---|
| `ano.parquet` | ano | `vendas`, `dolares` e `ate` (último dia) |
| `indice.parquet` | grupo e mês | `variacao` (mediana contra o mês anterior), `indice` (variações encadeadas; o mês anterior ao primeiro vale 100), `itens`. Versões com mais de um ano |
| `lancamento.parquet` | grupo e semana de vida (0 a 104) | `razao` (preço ÷ preço da primeira semana, mediana), `q1`, `q3`, `itens`. Estreias de 2014 a dezembro de 2024 |
| `semanal.parquet` | grupo e dia | `variacao` (7 dias a partir da data contra os 7 anteriores), `variacao_vendas`, `itens` |

### Pacote para páginas interativas

`python -m skinlytics.historia.pacote` junta fichas, séries compactas e as 28 respostas em uma pasta `pacote/`, fora do repositório. Os formatos estão em [`pacote.md`](skinlytics/historia/pacote.md).

## 4. Respostas (`dados_analiticos/analises/`)

Um CSV por pergunta, com o nome do [arquivo SQL](skinlytics/historia/analises/). A lista das perguntas está no [README](README.md#6-análises).
Partes e variações são frações: 0,25 é 25%. Valores com 4 casas.

Quem entra em cada conta:

| Perguntas | Recorte |
|---|---|
| 01 | Todas as versões com preço do próprio mês. A lista muda todo mês; para tendência, use 10 e 15 |
| 01, 07, 10, 11, 13, 15, 17, 18, 19, 24, 26 | Só preço do próprio mês (3 dias ou mais de venda), nunca o repetido. Nas comparações, nas duas pontas |
| 02 | Por skin: soma de todas as versões. A conta por versão fica nas colunas `versoes_no_topo` e `parte_dos_10_por_cento_das_versoes` |
| 04, 08, 09, 12 | Só meses com 10 unidades ou mais e preço do próprio mês, sem Souvenir. Nas comparações, a regra vale para os dois meses |
| 04, 08, 09 | Uma versão por skin, a mais bem colocada |
| 09 | 30 unidades ou mais nos dois meses |
| 05, 06 | Soma de todas as versões da skin, inclusive StatTrak e Souvenir |
| 07, 08 | Estreia há 12 meses ou mais. Partem do 3º mês, porque o mês de estreia tem preço inflado |
| 09 | Preço inicial de US$ 1 ou mais |
| 11 | Lucro: preço ÷ 1,15 maior que o preço pago |
| 12 | O recorde é o maior preço mensal, não o maior preço de um dia |
| 13, 17, 26 | `Todas` e cada raridade com 15 versões ou pares, ou mais |
| 24 | As colunas até o fim seguem as mesmas versões até o mês mais recente |
| 25 | Sem Souvenir; só versões com 24 meses de Steam e preço em todos eles |
| 27 | Últimos 12 meses completos |
| 28 | Anos e semanas completos. O dia é o que a Steam informa, em UTC |
| 15 | Versões com preço em janeiro de 2015; raridade com menos de 15 fica fora |
| 18 | Só versões normais; mês com menos de 30 pares fica fora |
| 21, 22 | Versões à venda nas cinco lojas. Faixas pelo menor preço |
| 24 | Ocultas: só as de coleções que saem de caixa, as que dão faca ou luva no contrato de troca. As outras Ocultas ficam fora dos três grupos |
| 29 | Versões com menor anúncio de US$ 1.800 ou mais em 3 lojas, ou acima disso na fonte de fora. Um ponto por versão, mês e origem; origens diferentes não se emendam |
| 23 | 3 lojas ou mais. Preço de entrada da versão: padrões raros, fases e adesivos não entram |

| Coluna | O que é |
|---|---|
| `mes` | Primeiro dia do mês |
| `ano` | Ano |
| `posicao` | Lugar no ranking |
| `nome` | Versão |
| `raridade` | Raridade, ou `Todas` |
| `desgaste` | Nível de desgaste |
| `versoes` | Versões que entram na conta |
| `skins` | Skins diferentes |
| `preco` | Preço típico no mês mais recente |
| `vendidas` | Unidades no mês mais recente |
| `fora_por_souvenir` | Versões com preço que ficaram fora por serem Souvenir |
| `fora_por_poucas_vendas` | Versões que ficaram fora por terem menos de 10 unidades ou preço repetido |
| `skin` | Skin, somando todas as versões |
| `versoes_vendidas` | Versões da skin com venda no mês |
| `versao_principal` | Versão da skin que mais pesou na soma |
| `dinheiro` | Dinheiro do mês: soma de preço × unidades de cada dia |
| `preco_tipico` | Mediana dos preços |
| `quarto_mais_barato` | Um quarto das versões custa menos que isto |
| `quarto_mais_caro` | Um quarto custa mais que isto |
| `maior_preco` | Maior preço do mês |
| `parte_versoes_ate_1_dolar` | Parte das versões que custa menos de US$ 1 |
| `parte_unidades_ate_1_dolar` | Parte das unidades vendidas por menos de US$ 1 |
| `parte_dinheiro_ate_1_dolar` | Parte do dinheiro que passa por versões de menos de US$ 1 |
| `acima_de_100` | Versões a partir de US$ 100 |
| `acima_de_1000` | Versões a partir de US$ 1.000 |
| `skins_no_topo` | Quantas skins formam os 10% com mais dinheiro |
| `parte_dos_10_por_cento` | Parte do dinheiro que passa por elas |
| `versoes_no_topo` | Quantas versões formam os 10% com mais dinheiro |
| `parte_dos_10_por_cento_das_versoes` | Parte do dinheiro que passa por essas versões |
| `vezes_normal_ate_1_dolar`, `vezes_normal_de_1_a_10`, `vezes_normal_de_10_a_100`, `vezes_normal_a_partir_de_100` | `vezes_tipico` só nos pares em que a normal custa menos de US$ 1, de 1 a 10, de 10 a 100 e US$ 100 ou mais. Vazio com menos de 15 pares |
| `faixa` | Faixa do menor preço entre as lojas, ou `Todas` (21) |
| `parte_ate_1_dolar`, `parte_de_1_a_10`, `parte_a_partir_de_10` | `parte_mais_barata` (22) só nas versões da faixa |
| `vezes_das_antigas`, `pares_das_antigas` | Souvenir ÷ normal só nas Souvenir que estrearam antes de maio de 2026, com a normal a partir de US$ 1, e quantos pares (26). Em 22/05/2026 a Souvenir passou a valer no contrato de troca |
| `vezes_das_novas` | O mesmo nas Souvenir que estrearam de maio de 2026 em diante, a qualquer preço (26) |
| `variacao_facas_e_luvas`, `variacao_das_demais` | Mediana das facas e luvas e das que não são Ocultas nem facas ou luvas (24) |
| `facas_e_luvas_ate_o_fim`, `demais_ate_o_fim` | O mesmo, até o mês mais recente |
| `mes_completo` | O histórico cobre o mês até o último dia |
| `unidades` | Unidades vendidas no período |
| `dinheiro_12_meses` | Soma dos últimos 12 meses; vazio até haver 12 |
| `unidades_12_meses` | Soma dos últimos 12 meses; vazio até haver 12 |
| `vezes_tipico` | Mediana da divisão: StatTrak ÷ normal (17) ou Souvenir ÷ normal (26) |
| `vezes_desde_o_3_mes` | Mediana de preço ÷ preço do 3º mês |
| `parte_abaixo_do_3_mes` | Parte que vale menos que no 3º mês |
| `vezes_desde_a_estreia` | Mediana de preço ÷ preço do mês de estreia |
| `sem_preco_no_3_mes` | Versões sem preço próprio no 3º mês, fora da conta |
| `parte_abaixo_da_estreia` | Parte que vale menos que no mês de estreia |
| `parte_dobrou` | Parte que vale pelo menos o dobro do 3º mês |
| `parte_multiplicou_por_10` | Parte que vale pelo menos dez vezes o 3º mês |
| `recorte` | `todas` ou `3º mês a partir de US$ 1` (08); `mês` ou `dia da semana` (28) |
| `estreia` | Primeiro mês com preço |
| `preco_estreia` | Preço típico no mês de estreia |
| `preco_3_mes` | Preço típico no 3º mês |
| `vezes` | Preço ÷ preço do 3º mês |
| `preco_inicial` | Preço em dezembro do ano anterior |
| `preco_final` | Preço no fim do ano |
| `variacao` | Variação no período |
| `de` | Mês inicial da comparação |
| `ate` | Mês final da comparação |
| `variacao_tipica` | Mediana das variações |
| `parte_subiu` | Parte das versões que subiu |
| `incompleto` | O ano ainda não chegou a dezembro. Dezembro de 2026 conta como mês, com dados até o dia 23 |
| `parte_lucrou_depois_da_taxa` | Parte que daria lucro descontada a taxa de 15% da Steam |
| `sem_preco_no_fim` | Versões com preço no começo e sem preço no fim, fora da conta |
| `quarto_pior` | Um quarto variou menos que isto |
| `quarto_melhor` | Um quarto variou mais que isto |
| `distancia_tipica` | Mediana da distância entre o preço e o maior preço mensal que a versão já teve |
| `parte_a_menos_de_10_por_cento` | Parte a menos de 10% do recorde |
| `parte_abaixo_da_metade` | Parte que vale menos da metade do recorde |
| `idade` | Tempo desde a estreia na Steam |
| `parte_abaixo_do_tipico_de_2_a_5_anos` | Parte que custa menos que a típica de 2 a 5 anos da mesma raridade |
| `versoes_novas` | Versões que estrearam no ano |
| `skins_com_versao_nova` | Skins dessas versões |
| `versoes_acumuladas` | Soma das estreias até o ano |
| `com_preco_no_fim_do_ano` | Versões com preço no último mês do ano |
| `vezes_o_preco_de_2015` | Mediana de preço ÷ preço da mesma versão em janeiro de 2015 |
| `parte_das_versoes` | Parte das versões que é da raridade |
| `parte_do_dinheiro` | Parte do dinheiro que fica com a raridade |
| `pares` | Pares comparados |
| `quarto_menor` | Um quarto fica abaixo disto |
| `quarto_maior` | Um quarto fica acima disto |
| `parte_mais_barata` | StatTrak (17) ou Souvenir (26) mais barata que a normal; parte das vezes em que a loja tem o menor preço (22) |
| `vezes_a_testada_em_campo` | Mediana de preço ÷ preço da Testada em Campo da mesma skin |
| `reais_por_dolar` | Média do mês |
| `vezes_em_dolar` | Vezes o preço de janeiro de 2015, em dólar |
| `vezes_em_real` | O mesmo, em real |
| `preco_tipico_em_real` | Preço típico do mês em real |
| `grupo` | `Todas`, `Armas` ou `Facas e luvas` |
| `com_venda_em_90_dias` | Versões com venda na Skinport em 90 dias |
| `preco_tipico_com_venda` | Preço típico só delas |
| `tambem_no_historico` | Versões que também estão no histórico da Steam |
| `dinheiro_90_dias_skinport` | Vendas × preço mediano na Skinport em 90 dias |
| `diferenca_tipica` | Mediana de loja mais cara ÷ mais barata, menos 1 |
| `loja` | Loja |
| `versoes_a_venda` | Versões à venda na loja |
| `vezes_mais_barata` | Vezes em que tem o menor preço; empate conta para todas as empatadas |
| `menor_preco` | Menor preço entre as lojas |
| `origem` | `Steam`, `Buff163` ou `Lojas` (29) |
| `tipo_de_preco` | `venda` (Steam) ou `anúncio` (Buff163 e lojas) |
| `n_lojas` | Lojas com a versão à venda |
| `vendas_90d` | Vendas na Skinport em 90 dias |
| `mais_cara_da_skin` | É a versão mais cara daquela skin |
| `dia` | Data do marco |
| `titulo` | Marco |
| `variacao_ocultas` | Variação típica só das Ocultas |
| `variacao_secretas` | Só das Secretas |
| `variacao_das_outras` | De todas menos as Ocultas |
| `variacao_ate_o_fim` | Variação típica do mês inicial até o mês mais recente |
| `ocultas_ate_o_fim` | O mesmo, só das Ocultas |
| `outras_ate_o_fim` | O mesmo, menos as Ocultas |
| `unidades_no_mes_do_marco` | Unidades no mês do marco contra o mês inicial |
| `unidades_2_meses_contra_2_anteriores` | Unidades no mês do marco e no seguinte contra os dois anteriores |
| `verificacao` | Em quantas fontes a data foi conferida |
| `fonte` | Endereço da fonte |
| `meses_depois` | Meses depois do mês de estreia; 0 é a estreia e 2 é o 3º mês |
| `arma` | Arma |
| `preco_medio_por_unidade` | Dinheiro ÷ unidades |
| `ordem` | Número do mês ou do dia da semana (1 é segunda) |
| `quando` | Mês ou dia da semana |
| `periodos` | Anos ou semanas na conta |
| `vezes_a_media` | Mediana de unidades por dia ÷ média do próprio ano ou da própria semana |
| `parte_acima_da_media` | Parte dos anos ou semanas em que ficou acima da média |
