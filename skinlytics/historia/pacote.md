# Pacote de dados do Skinlytics

{{skins}} skins, {{versoes}} versões, {{meses}} meses (2013-08 a 2026-12). Preços em dólar, até {{dia}}.
Gerado e conferido por `python -m skinlytics.historia.pacote`. Não edite à mão.

**Versão** é a skin em um desgaste, normal, StatTrak ou Souvenir. **Típico** é a mediana.

| Arquivo | Tamanho | Para quê |
|---|---:|---|
| `skins_leve.json` | {{kb:skins_leve.json}} | Fichas sem foto, em linhas: comece por aqui |
| `serie_skins.bin` | {{kb:serie_skins.bin}} | Preço, vendas e dinheiro por skin e mês |
| `analises.json` | {{kb:analises.json}} | As 28 perguntas com resposta, dado e aviso |
| `skins.json` | {{kb:skins.json}} | Ficha completa, com a URL da foto. Carregue depois |
| `versoes.json` | {{kb:versoes.json}} | Índice das séries por versão |
| `versoes/00.bin` a `{{ultimo}}.bin` | {{kb_versoes}} (cerca de {{kb_bloco}} cada) | Preço e vendas por versão e mês. Baixe só o bloco da skin aberta |

As skins vêm na mesma ordem em todos os arquivos: quem mais movimentou dinheiro em 12 meses primeiro.
JSON é comprimido pelo GitHub Pages; `.bin`, não.

## skins.json

Uma ficha por skin. `preco`, `variacao_1_ano`, `vezes_3_mes`, `recorde` e a série leve são todos da **versão de referência** (`versao`): a normal mais vendida no último ano que ainda tenha preço. Mostre qual é ela, por exemplo "Testada em Campo".

| Campo | O que é |
|---|---|
| `id`, `arma`, `nome`, `raridade`, `categoria` | `nome` é a pintura; vazio nas facas sem pintura |
| `origem`, `origem_tipo`, `caixa`, `colecao` | A caixa ou, sem ela, a coleção. Podem ser `null` |
| `estreia` | Primeiro mês com preço na Steam (qualquer versão). `lancamento` é a data no jogo, quando se sabe |
| `preco`, `vendas_mes`, `preco_repetido` | Versão de referência no último mês. `null` se está sem preço |
| `mediana_versoes`, `faixa` | Mediana, menor e maior preço entre as versões da skin no último mês |
| `dinheiro_12m`, `vendas_12m` | Soma de todas as versões, de {{de}} a {{ate}} (meses completos) |
| `variacao_1_ano` | Fração: -0.2 é queda de 20%. `null` se não havia preço |
| `vezes_3_mes` | Preço ÷ preço do 3º mês. `null` com menos de um ano ou sem preço no 3º mês |
| `recorde`, `recorde_mes` | Maior preço mensal com 10 vendas ou mais. O preço atual pode ser maior, se vendeu menos que isso |

## serie_skins.bin

Inteiros de 16 bits, little-endian, em três faixas: todos os preços, todas as vendas, todo o dinheiro.
Em cada faixa, as skins em ordem, cada uma do mês `inicio` até o último ({{meses}} − `inicio` valores).
O preço é da versão de referência; vendas e dinheiro somam todas as versões. Por isso preço × vendas não dá o dinheiro.

- **preço**: `exp(q / 4000) / 1000`. **0 é ausência**, nunca preço zero.
- **vendas**: `exp((q >> 1) / 2300) - 1`, arredondado. O bit 0 (`q & 1`) avisa que o preço do mês é repetido: houve menos de 3 dias de venda. Desenhe tracejado ou mais claro.
- **dinheiro**: `exp(q / 3800) - 1`.

```js
const leve = await (await fetch('dados/skins_leve.json')).json();
const u = new Uint16Array(await (await fetch('dados/serie_skins.bin')).arrayBuffer());
const M = leve.meses.length, INI = leve.campos.indexOf('inicio');
const total = leve.skins.reduce((t, s) => t + M - s[INI], 0);
let o = 0;
const series = leve.skins.map(s => {
  const ini = s[INI], de = o; o += M - ini;
  const q = (faixa, m) => m < ini ? 0 : u[faixa * total + de + m - ini];
  return {
    preco: m => { const v = q(0, m); return v ? Math.exp(v / 4000) / 1000 : null; },
    vendas: m => Math.round(Math.expm1((q(1, m) >> 1) / 2300)),
    repetido: m => (q(1, m) & 1) === 1,
    dinheiro: m => Math.expm1(q(2, m) / 3800),
  };
});
// series[0].preco(M - 1): preço da 1ª skin no último mês
```

## versoes.json e versoes/NN.bin

Cada skin tem `bloco` e `versoes`: `[desgaste, tipo, inicio, meses, byte]`. No bloco, a partir de `byte`, vêm `meses` preços e depois `meses` vendas, na mesma codificação. Fora desse trecho não há preço.

```js
const [desgaste, tipo, ini, n, byte] = skin.versoes[0];
const buf = await (await fetch(`dados/versoes/${String(skin.bloco).padStart(2, '0')}.bin`)).arrayBuffer();
const p = new Uint16Array(buf, byte, n), v = new Uint16Array(buf, byte + 2 * n, n);
const preco = [...p].map(q => q ? Math.exp(q / 4000) / 1000 : null); // preco[0] é meses[ini]
```

## analises.json

Cada item de `analises`: `id`, `arquivo` (SQL e CSV de origem), `pergunta`, `tema`, `resposta`, `destaque` (`valor` e `unidade`), `aviso` e `dados`.

| `dados.tipo` | Formato |
|---|---|
| `linha` | `series[].valores`, um por mês de `meses`; na pergunta 25, um por item de `categorias` |
| `barras` | `categorias` e `series[].valores` |
| `ranking` | `itens` com `posicao`, `nome`, `valor` e `skin` (o `id` da ficha; na 27, `arma`) |
| `marcos` | `itens` com `dia`, janela `de` e `ate`, `valor` |
| `grupos` | `grupos`: nome → um dos formatos acima (08, 09 e 28) |

Unidades: `usd`, `fracao` (0.25 é 25%), `vezes`, `unidades`, `versoes`, `skins`. Valor `null` é ausência: quebre a linha.

## Armadilhas

- **Dezembro de 2026 vai até o dia 23.** Vendas e dinheiro dele não se comparam com mês cheio; preço, sim. `ultimo_mes_parcial` avisa.
- **Agosto de 2013 começa no dia 13.**
- **A Steam tem teto de preço**: cerca de US$ 480 até abril de 2017 e US$ 2.000 a 2.500 depois. Skin mais cara que isso some ou fica sem preço, e parte da alta de 2017 é só o teto subindo.
- **A lista de versões muda todo mês.** O preço típico de todas não diz se o mercado subiu; para isso, use as perguntas 10, 15 e 19.
- **A StatTrak e a Souvenir** ficam fora do preço da ficha e dentro das vendas e do dinheiro.
- **Poucas vendas**: preço de mês com 2 ou 3 vendas oscila muito. Confira `vendas_mes`.
- **Lojas (20 a 23)** são preço pedido em um dia; não misture com o histórico, que é preço de venda.
- **Preço é o que o comprador paga.** Quem vende recebe menos: a taxa da Steam é de 15%.
- Preço em escala logarítmica: há skin de US$ 0,01 e de US$ 2.000 no mesmo gráfico.
- A foto vem do CDN da Steam e pode falhar: a tela precisa funcionar sem ela. Dá para pedir tamanho com `/256fx192f` no fim da URL.
