# Painel de preços por skin

[Abrir o painel](https://gleidisonjr.github.io/skinlytics/) · [Voltar ao projeto](../README.md)

Preço de cada skin por desgaste e em cinco lojas, com coleta diária. O histórico de 13 anos
é o mesmo descrito no README.

[![Painel aberto na AK-47 Inheritance, com o preço em cada nível de desgaste](../site/painel.png)](https://gleidisonjr.github.io/skinlytics/)

## Como funciona

```mermaid
flowchart LR
  A[Cinco lojas: vendas e anúncios] --> E[Coleta diária<br>GitHub Actions]
  B[Steam: anúncios, notícias e jogadores] --> E
  C[Catálogo do jogo] --> E
  D[Banco Central: dólar] --> E
  E -->|Parquet, branch dados| F[(DuckDB)]
  H[13 anos de vendas na Steam<br>dados_analiticos] --> F
  F -->|SQL e 17 checagens| G[Painel<br>GitHub Pages]
```

| Etapa | Onde | O que faz |
|---|---|---|
| Fontes | [`fontes.py`](../skinlytics/fontes.py) | Lê cada API e respeita o limite de cada uma |
| Coleta | [`coleta.py`](../skinlytics/coleta.py) | Grava um arquivo por dia. Uma resposta incompleta não apaga a anterior |
| Modelos | [`sql/`](../skinlytics/sql/) | Oito arquivos: preparo, itens, mercado, comparações, lojas, caixas, história e float |
| Resumos dos 13 anos | [`historia/painel.py`](../skinlytics/historia/painel.py) | Calcula o índice, a queda depois do lançamento, a variação semanal e o dinheiro por ano |
| Checagens | [`qualidade.py`](../skinlytics/qualidade.py) | Dezessete regras. Se uma falha, nada é publicado |
| Painel | [`site/`](../site/) | HTML, CSS e JavaScript, sem framework nem biblioteca de gráficos |

## Decisões que mudaram o resultado

- **A base de 13 anos agora é a nossa.** Até 24/12/2026 o painel usava um conjunto de terceiros: 521 skins, só armas, até junho de 2026. Hoje usa o histórico coletado
  por este projeto: 1.974 skins, com facas e luvas, até 23/12/2026. Nas 4.342 versões que estão nas duas bases, o preço mensal difere menos de 1% em 99,5% dos meses e as unidades são as mesmas.
  O que mudou nos gráficos veio da cobertura: o dinheiro por ano mais que dobrou, e a queda depois do lançamento ficou menor, porque entraram facas, luvas e mais armas, que caem menos que as da base antiga.
  No índice, as mesmas versões chegam a maio de 2026 em 2,4 vezes o começo de 2015 nas duas bases; com todas, são 3,0 vezes, puxadas pelas armas mais baratas.
- **Índice encadeado não é cesta fixa.** O índice do painel encadeia a variação de cada mês e inclui toda versão com mais de um ano. O [README](../README.md) segue só as que já existiam em janeiro de 2015. Por isso os dois números são diferentes.
- **O preço "de hoje" que não era de hoje.** A lista gratuita de preços da Steam trazia, em 22/12/2026, leituras de cerca de
  18 dias antes. Por isso o preço principal passou a ser o de vendas concluídas na Skinport, e todo preço da Steam aparece com a data da leitura.
- **Uma queda que não existiu.** A primeira versão do índice mostrava uma queda de mais de 30% até 3/12 e uma recuperação súbita no dia seguinte.
  Eram preços errados na fonte: parte das skins aparecia a um quarto do valor. Uma regra agora descarta os dias em que as skins
  deixam de andar juntas ([modelo](../skinlytics/sql/1_preparo.sql)), e um teste garante que uma queda real do mercado não é descartada.
- **O simulador e o SQL precisam concordar.** O valor esperado de cada caixa é calculado no banco e o sorteio roda no navegador. Em 60 mil aberturas simuladas, os dois chegaram a resultados próximos.
- **Mediana, não média.** Uma única faca cara muda a média de um grupo inteiro.
- **Sem amostra, sem preço.** Item com menos de três vendas em 90 dias aparece como "poucas vendas".
- **Comparação só entre iguais.** O efeito do desgaste compara versões da mesma skin, nunca o conjunto das novas com o das gastas.

## Limites

- O histórico da Steam desde outubro de 2026 é o menor anúncio, não uma venda, e tem dias sem leitura. A Skinport não oferece histórico diário: essa série cresce a cada coleta.
- A mediana de 90 dias inclui a última semana, então a variação mostrada é um pouco menor que a real.
- Adesivos, padrão de pintura e float exato mudam o preço de uma unidade e não entram na conta. As taxas das lojas também não.
- As análises são descritivas. Nada aqui é previsão ou recomendação de compra.

## Dados coletados

| Dado | Cobertura | Fonte |
|---|---|---|
| Vendas na Steam por dia | 16.524 versões de 1.974 skins, de 13/08/2013 a 23/12/2026 | Coleta própria, branch [`historico`](https://github.com/Gleidisonjr/skinlytics/tree/historico) |
| Vendas concluídas | 21 mil itens por dia, desde 22/12/2026 | Skinport |
| Menor anúncio em cinco lojas | 33 mil itens por dia, desde 22/12/2026 | Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS |
| Preço por float exato | Uma vez por semana | LIS-SKINS |
| Conteúdo das 42 caixas, adesivos e agentes | Catálogo atual | CSGO-API |
| Atualizações do jogo e jogadores online | Notícias desde 2012, jogadores desde 22/12/2026 | Steam |

O histórico de 13 anos não se atualiza sozinho: para avançar a data, rode de novo a coleta e `python -m skinlytics.historia`. O índice, a semana e o lançamento deixam Souvenir de fora.

## Rodar no seu computador

```bash
git clone https://github.com/Gleidisonjr/skinlytics && cd skinlytics
git clone -b dados --single-branch https://github.com/Gleidisonjr/skinlytics dados
pip install -r requirements.txt
python -m pytest testes            # testes
python -m skinlytics.exporta       # modelos, checagens e site/dados
python -m http.server -d site      # abra http://localhost:8000
```

`python -m skinlytics.coleta` busca os preços de hoje (cerca de 7 minutos, por causa das pausas entre consultas à Steam).

## Fontes e créditos

[Skinport](https://docs.skinport.com) (vendas e anúncios), CSFloat, Market.CSGO, Waxpeer e LIS-SKINS (anúncios), [Data by TastyRock](https://tastyrock.com) (menor anúncio na Steam por dia), Steam (vendas desde 2013 e anúncios das mais vendidas),
[CSGO-API](https://github.com/ByMykel/CSGO-API) (catálogo, licença MIT) e Banco Central do Brasil (dólar). Fonte Saira sob a [licença OFL](../site/fontes/LICENCA.txt).
