-- Valores na moeda da base de origem, que não é dólar. A conversão é feita na leitura, em sql/7_historia.sql.
create temp table vendas as
select o.market_hash_name as nome, o.date as dia, o.price_median * 100 as centavos, o.volume as vendas, c.grupo,
  min(o.date) over (partition by o.market_hash_name) as estreia
from original o join catalogo c on c.nome = o.market_hash_name
where o.price_median > 0 and o.volume > 0;

-- Preço típico e vendas de cada item em cada mês.
create table mensal as
select nome, date_trunc('month', dia)::date as mes, round(median(centavos), 1) as centavos, sum(vendas)::int as vendas
from vendas group by all order by nome, mes;

-- Tamanho do mercado coberto pela base, por ano.
create table ano as
select year(dia) as ano, count(distinct nome) as itens, sum(vendas)::bigint as vendas, round(sum(vendas * centavos) / 100)::bigint as dolares
from vendas group by 1 order by 1;

-- Índice: variação mensal de cada skin, mediana entre as skins, encadeada mês a mês.
-- Uma skin só entra depois de um ano da estreia, porque quase todas despencam logo depois do lançamento.
-- Itens abaixo de 50 centavos da moeda da base (US$ 0,36) ficam fora: um centavo de diferença já seria uma variação grande.
create table indice_longo as
with ativos as (
  select m.nome, m.mes, m.centavos, c.grupo from mensal m join catalogo c using (nome)
  join (select distinct nome, estreia from vendas) e using (nome)
  where m.mes >= e.estreia + interval 1 year and m.mes < '2026-06-01'
), variacao as (
  select mes, grupo, centavos / lag(centavos) over w as v, datediff('month', lag(mes) over w, mes) as salto, lag(centavos) over w as antes
  from ativos window w as (partition by nome order by mes)
), base as (select * from variacao where salto = 1 and antes >= 50),
com_todas as (select mes, grupo, v from base union all select mes, 'Todas', v from base),
por_mes as (select grupo, mes, median(v) as v, count(*) as itens from com_todas group by all having count(*) >= 30)
select grupo, mes, v - 1 as variacao, exp(sum(ln(v)) over (partition by grupo order by mes)) * 100 as indice, itens
from por_mes order by grupo, mes;

-- Movimento de curto prazo: mediana dos 7 dias a partir da data contra a dos 7 dias anteriores, item a item.
create table semanal as
with janelas as (
  select nome, dia, grupo,
    median(centavos) over (partition by nome order by dia range between interval 0 day preceding and interval 6 day following) as depois,
    median(centavos) over (partition by nome order by dia range between interval 7 day preceding and interval 1 day preceding) as antes,
    count(*) over (partition by nome order by dia range between interval 7 day preceding and interval 6 day following) as leituras,
    sum(vendas) over (partition by nome order by dia range between interval 0 day preceding and interval 6 day following) as v_depois,
    sum(vendas) over (partition by nome order by dia range between interval 7 day preceding and interval 1 day preceding) as v_antes
  from vendas where dia >= estreia + 60
), validas as (select * from janelas where leituras >= 12 and antes >= 50),
com_todas as (select dia, grupo, depois / antes as v, v_depois, v_antes from validas
  union all select dia, 'Todas', depois / antes, v_depois, v_antes from validas)
select dia, grupo, median(v) - 1 as variacao, sum(v_depois) / sum(v_antes) - 1 as variacao_vendas, count(*) as itens
from com_todas where dia <= date '2026-06-09' group by all having count(*) >= 30 order by grupo, dia;

-- Vida de uma skin: preço em cada semana dividido pelo preço da primeira semana. As que já existiam no início da base ficam fora.
create table lancamento as
with semanas as (
  select nome, grupo, datediff('day', estreia, dia) // 7 as semana, median(centavos) as centavos
  from vendas where estreia > date '2013-12-31' and estreia < date '2025-06-01' and datediff('day', estreia, dia) < 7 * 105
  group by all
)
select s.grupo, s.semana, median(s.centavos / p.centavos) as razao, quantile_cont(s.centavos / p.centavos, .25) as q1,
  quantile_cont(s.centavos / p.centavos, .75) as q3, count(*) as itens
from semanas s join semanas p on p.nome = s.nome and p.semana = 0 and p.centavos >= 50
group by grouping sets ((s.grupo, s.semana), (s.semana)) having count(*) >= 20 order by all;
