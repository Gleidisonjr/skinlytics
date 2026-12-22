-- Como o mercado andou, por dois caminhos que não se misturam.

-- 1. Vendas concluídas na Skinport: mediana da última semana e do último mês contra a dos 90 dias, item a item.
create or replace table movimento as
with base as (
  select grupo, mediana_7d / mediana_90d as semana, mediana_30d / mediana_90d as mes
  from itens where vendas_7d >= 3 and vendas_90d >= 20 and mediana_90d >= 100
), todos as (select * from base union all by name select * replace ('Todas' as grupo) from base)
select grupo, count(*) as itens, median(semana) - 1 as semana, median(mes) - 1 as mes,
  avg((semana < 1)::int) as em_queda
from todos group by grupo;

-- 2. Anúncios na Steam: preço do dia dividido pelo preço do próprio item na base, e a mediana disso.
-- A mediana dá o mesmo peso a cada skin, então poucas facas caras não puxam o resultado.
create or replace table indice as
with
  limites as (select min(dia) as d0 from '{dados}/historico_steam.parquet'),
  -- base: preço de cada item nas duas primeiras semanas (mediana das leituras)
  base as (
    select nome, median(centavos) as base from steam_dia, limites
    where dia < d0::date + 14 group by nome having count(*) >= 2
  ),
  dias as (select dia from steam_dia semi join base using (nome) group by dia having count(*) >= 200),
  -- o preço do dia ou, se não houve leitura, o último dos sete dias anteriores
  precos as (
    select d.dia, b.nome, s.centavos / b.base as razao
    from (dias cross join base) b
    join dias d on d.dia = b.dia
    asof join steam_dia s on s.nome = b.nome and s.dia <= b.dia
    where s.dia > d.dia - 7
  ),
  com_grupo as (
    select dia, grupo, razao from precos join catalogo using (nome)
    union all select dia, 'Todas', razao from precos
  )
select grupo, dia, median(razao) * 100 as indice, count(*) as itens
from com_grupo group by grupo, dia having count(*) >= 30
order by grupo, dia;
