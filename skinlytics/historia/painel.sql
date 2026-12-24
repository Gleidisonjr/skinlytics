-- Resumos do painel (site/). {pasta} tem o mensal e o por_dia; `vendas` é o histórico diário em dólar, sem Souvenir, com a data da primeira venda.
-- Souvenir fica fora do índice, da semana e do lançamento: vende pouco, e poucas vendas fazem o preço oscilar. Entra no dinheiro por ano.
-- Preço de partida abaixo de US$ 0,36 também fica fora: um centavo de diferença já seria uma variação grande.

-- Dinheiro e unidades do mercado inteiro.
create or replace table ano as
select year(dia) as ano, sum(unidades)::bigint as vendas, round(sum(dinheiro))::bigint as dolares, max(dia) as ate from '{pasta}/por_dia.parquet' group by 1 order by 1;

-- Índice: variação mensal de cada versão, mediana entre as versões, encadeada mês a mês.
-- Uma versão só entra quando completa um ano inteiro desde o mês de estreia, porque quase todas despencam logo depois do lançamento. Só preço do próprio mês.
create or replace table indice as
with variacao as (
  select m.mes, i.grupo, m.preco / lag(m.preco) over w as v, datediff('month', lag(m.mes) over w, m.mes) as salto, lag(m.preco) over w as antes
  from '{pasta}/mensal.parquet' m join itens i using (nome) join '{pasta}/versoes.parquet' f using (nome)
  where not i.souvenir and not m.preco_repetido and m.mes > f.estreia + interval 1 year
  window w as (partition by m.nome order by m.mes)
), base as (select * from variacao where salto = 1 and antes >= .36),
com_todas as (select mes, grupo, v from base union all select mes, 'Todas', v from base),
por_mes as (select grupo, mes, median(v) as v, count(*) as itens from com_todas group by all having count(*) >= 30)
select grupo, mes, v - 1 as variacao, exp(sum(ln(v)) over (partition by grupo order by mes)) * 100 as indice, itens from por_mes order by grupo, mes;

-- Vida de uma versão: preço em cada semana dividido pelo preço da primeira semana. Só versões com dois anos completos de histórico;
-- as que já existiam no começo da coleta ficam fora.
create or replace table lancamento as
select coalesce(s.grupo, 'Todas') as grupo, s.semana, median(s.preco / p.preco) as razao, quantile_cont(s.preco / p.preco, .25) as q1,
  quantile_cont(s.preco / p.preco, .75) as q3, count(*) as itens
from semanas s join semanas p on p.nome = s.nome and p.semana = 0 and p.preco >= .36
group by grouping sets ((s.grupo, s.semana), (s.semana)) having count(*) >= 20 order by all;

-- Movimento de curto prazo: mediana dos 7 dias a partir da data contra a dos 7 dias anteriores, versão a versão.
create or replace table semanal as
with com_todas as (select * from janelas union all select dia, 'Todas', v, v_depois, v_antes from janelas)
select dia, grupo, round(median(v) - 1, 4) as variacao, round(sum(v_depois) / sum(v_antes) - 1, 4) as variacao_vendas, count(*) as itens
from com_todas group by all having count(*) >= 30 order by grupo, dia;
