-- Quanto volta, em média, ao abrir uma caixa. É a conta de valor esperado: chance de cada raridade vezes o preço médio dela.
-- Chances publicadas pela Valve: 79,92% Militar, 15,98% Restrito, 3,20% Secreto, 0,64% Oculto e 0,26% rara especial.
-- Uma em cada dez skins sai com StatTrak. A chave custa US$ 2,49.
create or replace table caixa_skins as
with precos as (
  -- preço por skin e versão: média dos desgastes, com peso igual à parte de cada um nas unidades à venda
  -- as fases de Doppler contam como uma skin só, porque o catálogo de preços não as separa
  select i.arma || coalesce(' | ' || i.pintura, '') as skin, i.stattrak, sum(coalesce(i.preco, l.meio) * o.a_venda) / sum(o.a_venda) as centavos
  from itens i join lojas_oferta o using (nome)
  -- sem vendas suficientes, vale a mediana do menor anúncio entre as lojas
  left join (select nome, median(centavos) as meio from lojas_dia group by nome) l using (nome)
  where not i.souvenir and coalesce(i.preco, l.meio) > 0 and o.a_venda > 0
  group by all
)
select c.caixa, c.skin, c.rara, case when c.rara then 'Rara especial' else c.raridade end as grupo,
  n.centavos as comum, s.centavos as com_contador
from (select distinct caixa, replace(skin, '★ ', '') as skin, raridade, rara from '{dados}/caixas_conteudo.parquet') c
left join precos n on n.skin = c.skin and not n.stattrak
left join precos s on s.skin = c.skin and s.stattrak;

create or replace table caixas as
with chance(grupo, p) as (values ('Mil-Spec Grade', .7992), ('Restricted', .1598), ('Classified', .032), ('Covert', .0064), ('Rara especial', .0026)),
por_grupo as (
  -- luvas não têm StatTrak: nesse caso vale o preço comum
  select caixa, grupo, avg(.9 * comum + .1 * coalesce(com_contador, comum)) as centavos, count(comum) / count(*) as cobertura
  from caixa_skins group by all
), valor as (
  select caixa, sum(p * centavos) as retorno, sum(p * centavos) filter (grupo = 'Rara especial') as parte_rara,
    min(cobertura) as cobertura, count(*) as grupos
  from por_grupo join chance using (grupo) group by caixa
), preco_caixa as (
  select o.nome as caixa, o.lancamento, median(l.centavos) as caixa_centavos
  from outros o join lojas_dia l using (nome) where o.subtipo = 'Case' group by all
)
select v.caixa, p.lancamento, p.caixa_centavos, p.caixa_centavos + 249 as custo, v.retorno, v.parte_rara / v.retorno as parte_rara,
  v.retorno / (p.caixa_centavos + 249) as devolve
from valor v join preco_caixa p using (caixa) where v.grupos = 5 and v.cobertura >= .8;

-- Chance de a skin sorteada valer mais do que custou abrir a caixa.
create or replace table caixas_chance as
with chance(grupo, p) as (values ('Mil-Spec Grade', .7992), ('Restricted', .1598), ('Classified', .032), ('Covert', .0064), ('Rara especial', .0026)),
por_skin as (select s.caixa, s.grupo, c.p / count(*) over (partition by s.caixa, s.grupo) as p, s.comum, s.com_contador
  from caixa_skins s join chance c using (grupo))
select caixa, sum(p * (.9 * (comum > custo)::int + .1 * (coalesce(com_contador, comum) > custo)::int)) as chance_de_lucro
from por_skin join caixas using (caixa) where comum is not null group by caixa;
