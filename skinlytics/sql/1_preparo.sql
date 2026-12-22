-- Tabelas limpas a partir dos arquivos coletados. {dados} é a pasta com os Parquet. Preços em centavos de dólar.

create or replace table catalogo as
select *,
  -- facas e luvas saem de um sorteio à parte nas caixas e no jogo têm cor própria, por isso ficam em grupo separado
  case when categoria in ('Knives', 'Gloves') then 'Rara especial' else raridade end as grupo,
  list_position(['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'], desgaste) as ordem_desgaste
from '{dados}/catalogo.parquet';

create or replace table dolar as
select dia::date as dia, reais from '{dados}/dolar.parquet';

-- Um preço da Steam por item e dia de leitura. A consulta direta vale mais que a lista, e a lista mais que o histórico.
create or replace table steam_dia as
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
select nome, dia, centavos from tudo
semi join catalogo using (nome)
where centavos > 0
qualify row_number() over (partition by nome, dia order by prioridade, centavos) = 1;

create or replace table skinport_dia as
select parse_filename(filename, true)::date as dia, nome,
  round(mediana_1d * 100) as mediana_1d, vendas_1d, round(mediana_7d * 100) as mediana_7d, vendas_7d,
  round(mediana_30d * 100) as mediana_30d, vendas_30d, round(mediana_90d * 100) as mediana_90d, vendas_90d
from read_parquet('{dados}/skinport/*.parquet', filename = true)
semi join catalogo using (nome);
