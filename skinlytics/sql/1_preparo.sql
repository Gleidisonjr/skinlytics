-- Tabelas limpas a partir dos arquivos coletados. {dados} é a pasta com os Parquet. Preços em centavos de dólar.

create or replace table catalogo as
select *,
  -- facas e luvas saem de um sorteio à parte nas caixas e no jogo têm cor própria, por isso ficam em grupo separado
  case when categoria in ('Knives', 'Gloves') then 'Rara especial' else raridade end as grupo,
  list_position(['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'], desgaste) as ordem_desgaste
from '{dados}/catalogo.parquet';

create or replace table dolar as
select dia::date as dia, reais from '{dados}/dolar.parquet';

-- Todas as leituras da Steam. A consulta direta vale mais que a lista, e a lista mais que o histórico.
create or replace table steam_leituras as
with tudo as (
  select nome, parse_filename(filename, true)::date as dia, centavos, 1 as prioridade
  from read_parquet('{dados}/steam_agora/*.parquet', filename = true)
  union all by name
  select nome, dia::date as dia, centavos, 2 as prioridade from '{dados}/steam/*.parquet'
  union all by name
  select nome, dia::date as dia, centavos, 2 as prioridade from '{dados}/steam_lista.parquet'
  union all by name
  select nome, dia::date as dia, centavos, 3 as prioridade from '{dados}/historico_steam.parquet'
)
select nome, dia, centavos, prioridade from tudo
semi join catalogo using (nome)
where centavos > 0
qualify row_number() over (partition by nome, dia order by prioridade, centavos) = 1;

-- Dias em que a fonte errou parte dos preços. Em um dia normal, quase todas as skins andam juntas: a razão entre o preço
-- do dia e o preço típico da própria skin fica em uma faixa estreita. Quando o quarto mais baixo se descola do mais alto,
-- há preços errados no meio. Foi o que houve de 26/11 a 3/12/2026, com skins a um quarto do valor.
create or replace table dias_ruins as
with tipico as (select nome, median(centavos) as tipico from steam_leituras group by nome having count(*) >= 5)
select dia, count(*) as leituras,
  quantile_cont(centavos / tipico, .25) / quantile_cont(centavos / tipico, .75) as faixa
from steam_leituras join tipico using (nome)
where prioridade > 1
group by dia having count(*) >= 100 and faixa < .75;

create or replace table steam_dia as
select nome, dia, centavos from steam_leituras
where prioridade = 1 or dia not in (select dia from dias_ruins);

create or replace table skinport_dia as
select parse_filename(filename, true)::date as dia, nome,
  round(mediana_1d * 100) as mediana_1d, vendas_1d, round(mediana_7d * 100) as mediana_7d, vendas_7d,
  round(mediana_30d * 100) as mediana_30d, vendas_30d, round(mediana_90d * 100) as mediana_90d, vendas_90d
from read_parquet('{dados}/skinport/*.parquet', filename = true)
semi join (select nome from catalogo union select nome from '{dados}/outros_itens.parquet') using (nome);

-- Menor anúncio de cada item em cada loja, na coleta mais recente.
create or replace table lojas_dia as
with dia as (select * from read_parquet('{dados}/lojas/*.parquet', filename = true, union_by_name = true)
  qualify filename = max(filename) over ())
unpivot (select nome, skinport, csfloat, market_csgo, waxpeer, lis_skins from dia)
on skinport, csfloat, market_csgo, waxpeer, lis_skins into name loja value centavos;

create or replace table lojas_oferta as
with dia as (select * from read_parquet('{dados}/lojas/*.parquet', filename = true, union_by_name = true)
  qualify filename = max(filename) over ())
select nome, coalesce(skinport_n, 0) as skinport_n,
  coalesce(skinport_n, 0) + coalesce(csfloat_n, 0) + coalesce(market_csgo_n, 0) + coalesce(waxpeer_n, 0) + coalesce(lis_skins_n, 0) as a_venda
from dia;

create or replace table outros as select * from '{dados}/outros_itens.parquet';
