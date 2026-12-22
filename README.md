# Skinlytics

[![Testes](https://github.com/Gleidisonjr/skinlytics/actions/workflows/testes.yml/badge.svg)](https://github.com/Gleidisonjr/skinlytics/actions/workflows/testes.yml)
[![Coleta diária](https://github.com/Gleidisonjr/skinlytics/actions/workflows/coleta.yml/badge.svg)](https://github.com/Gleidisonjr/skinlytics/actions/workflows/coleta.yml)

**[Abrir o painel](https://gleidisonjr.github.io/skinlytics/)** · [Dados coletados](https://github.com/Gleidisonjr/skinlytics/tree/dados) · [Modelos SQL](skinlytics/sql/)

Quanto valem as skins de Counter-Strike 2. Um pipeline reúne 13 anos de vendas e coleta preços de cinco lojas todo dia, confere a
qualidade e alimenta um painel interativo com 1.974 skins, sem servidor e sem API paga.

[![Painel aberto na AK-47 Inheritance, com o preço em cada nível de desgaste](site/painel.png)](https://gleidisonjr.github.io/skinlytics/)

## O que os dados mostram

Retrato de 22/12/2026. O painel pode ter números mais novos.

- **Nenhuma das 42 caixas se paga.** Na mediana, voltam 52 centavos de cada dólar, e em 95% das vezes a skin vale menos que a abertura.
- **Skin nova despenca.** Um item comprado na semana do lançamento vale 55% do preço depois de 4 semanas e 27% depois de um ano.
- **O preço mora nas pontas do float.** A skin quase sem uso (abaixo de 0,01) custa 5,4 vezes a Testada em Campo. No pior float possível, volta a custar 1,5 vez.
- **Uma atualização separou o mercado.** Na semana em que cinco skins Ocultas passaram a virar faca, em outubro de 2025, elas subiram 36% e as de Nível Militar caíram 14%.
- **CSFloat tem o menor preço em 44%** das 10.668 skins comparadas entre lojas.

## O que dá para fazer no painel

- **Desgastar a página.** Arraste o float: o preço muda em degraus e a tela fica riscada como a skin. A cor é a da raridade dela.
- **Abrir mil caixas de mentira** e ver o saldo cair. O sorteio usa as chances publicadas pela Valve e preços reais.
- **Percorrer 13 anos de mercado**, com dez acontecimentos medidos semana a semana.
- **Ver quanto sobra** de uma skin comprada no lançamento.
- **Comparar cinco lojas** em cada skin, com histórico mensal, em dólar ou em real.

## Como funciona

```mermaid
flowchart LR
  A[Cinco lojas: vendas e anúncios] --> E[Coleta diária<br>GitHub Actions]
  B[Steam: anúncios, notícias e jogadores] --> E
  C[Catálogo do jogo] --> E
  D[Banco Central: dólar] --> E
  E -->|Parquet, branch dados| F[(DuckDB)]
  H[13 anos de vendas na Steam] -->|resumo, uma vez| F
  F -->|SQL e 17 checagens| G[Painel<br>GitHub Pages]
```

| Etapa | Onde | O que faz |
|---|---|---|
| Fontes | [`fontes.py`](skinlytics/fontes.py) | Lê cada API e respeita o limite de cada uma |
| Coleta | [`coleta.py`](skinlytics/coleta.py) | Grava um arquivo por dia. Uma resposta incompleta não apaga a anterior |
| Modelos | [`sql/`](skinlytics/sql/) | Oito arquivos: preparo, itens, mercado, comparações, lojas, caixas, história e float |
| Checagens | [`qualidade.py`](skinlytics/qualidade.py) | Dezessete regras. Se uma falha, nada é publicado |
| Painel | [`site/`](site/) | HTML, CSS e JavaScript, sem framework nem biblioteca de gráficos |

## Decisões que mudaram o resultado

- **O preço "de hoje" que não era de hoje.** A lista gratuita de preços da Steam trazia, em 22/12/2026, leituras de cerca de
  18 dias antes. Por isso o preço principal passou a ser o de vendas concluídas na Skinport, e todo preço da Steam aparece com a data da leitura.
- **Uma queda que não existiu.** A primeira versão do índice mostrava uma queda de mais de 30% até 3/12 e uma recuperação súbita no dia seguinte.
  Eram preços errados na fonte: parte das skins aparecia a um quarto do valor. Uma regra agora descarta os dias em que as skins
  deixam de andar juntas ([modelo](skinlytics/sql/1_preparo.sql)), e um teste garante que uma queda real do mercado não é descartada.
- **O simulador e o SQL precisam concordar.** O valor esperado de cada caixa é calculado no banco e o sorteio roda no navegador. Em 60 mil aberturas simuladas, os dois chegaram a resultados próximos.
- **Mediana, não média.** Uma única faca cara muda a média de um grupo inteiro.
- **Sem amostra, sem preço.** Item com menos de três vendas em 90 dias aparece como "poucas vendas".
- **Comparação só entre iguais.** O efeito do desgaste compara versões da mesma skin, nunca o conjunto das novas com o das gastas.

## Limites

- O histórico da Steam é o menor anúncio, não uma venda, e tem dias sem leitura. A Skinport não oferece histórico diário: essa série cresce a cada coleta.
- A mediana de 90 dias inclui a última semana, então a variação mostrada é um pouco menor que a real.
- Adesivos, padrão de pintura e float exato mudam o preço de uma unidade e não entram na conta. As taxas das lojas também não.
- As análises são descritivas. Nada aqui é previsão ou recomendação de compra.

## Rodar no seu computador

```bash
git clone https://github.com/Gleidisonjr/skinlytics && cd skinlytics
git clone -b dados --single-branch https://github.com/Gleidisonjr/skinlytics dados
pip install -r requirements.txt
python -m pytest testes            # testes
python -m skinlytics.exporta       # modelos, checagens e arquivos do painel
python -m http.server -d site      # abra http://localhost:8000
```

`python -m skinlytics.coleta` busca os preços de hoje (cerca de 7 minutos, por causa das pausas entre consultas à Steam).

## Dados coletados

| Dado | Cobertura | Fonte |
|---|---|---|
| Vendas na Steam por dia | 4.342 itens, de 2013 a 15/06/2026, 1,29 bilhão de vendas | [Conjunto aberto](https://github.com/open-data-benchmarks/cs2-skin-market-price-history-2013-2026), aqui só em resumo |
| Vendas concluídas | 21 mil itens por dia, desde 22/12/2026 | Skinport |
| Menor anúncio em cinco lojas | 33 mil itens por dia, desde 22/12/2026 | Skinport, CSFloat, Market.CSGO, Waxpeer e LIS-SKINS |
| Preço por float exato | Uma vez por semana | LIS-SKINS |
| Conteúdo das 42 caixas, adesivos e agentes | Catálogo atual | CSGO-API |
| Atualizações do jogo e jogadores online | Notícias desde 2012, jogadores desde 22/12/2026 | Steam |

O histórico de 2013 a 2026 cobre 521 das 1.452 skins de armas, sem facas nem luvas. Entre 15/06 e 6/10/2026 não há dados.

## Fontes e créditos

[Skinport](https://docs.skinport.com) (vendas e anúncios), CSFloat, Market.CSGO, Waxpeer e LIS-SKINS (anúncios), [Data by TastyRock](https://tastyrock.com) (histórico da Steam), Steam (anúncios das mais vendidas),
[CSGO-API](https://github.com/ByMykel/CSGO-API) (catálogo, licença MIT) e Banco Central do Brasil (dólar). Fonte Saira sob a [licença OFL](site/fontes/LICENCA.txt).

Projeto de estudo, sem vínculo com a Valve. Counter-Strike, Steam e as imagens das skins pertencem à Valve Corporation.

Feito por **Gleidison Jr**: [LinkedIn](https://www.linkedin.com/in/gleidisonjr/) · [GitHub](https://github.com/Gleidisonjr)
