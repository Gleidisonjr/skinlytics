-- Treze anos de mercado, já resumidos por historico_longo.py.
-- A base de origem se diz em dólar, mas não está: 1 dólar vale 1,3986 da moeda dela, em todos os anos (testes/test_moeda_historia.py).
-- Os arquivos ficam como vieram e a conversão é feita só aqui. Índice, lançamento e variação semanal são razões e não mudam.
create or replace macro em_dolar(valor) as valor / 1.3986;
create or replace view historia_ano as select * replace (round(em_dolar(dolares))::bigint as dolares) from '{dados}/historia_ano.parquet';
create or replace view historia_indice as from '{dados}/historia_indice_longo.parquet';
create or replace view historia_mensal as select * replace (em_dolar(centavos) as centavos) from '{dados}/historia_mensal.parquet';
create or replace view historia_lancamento as select coalesce(grupo, 'Todas') as grupo, * exclude (grupo) from '{dados}/historia_lancamento.parquet';
create or replace view historia_semanal as from '{dados}/historia_semanal.parquet';

create or replace table noticias as select dia::date as dia, titulo, texto, link from '{dados}/noticias.parquet';

-- As maiores viradas: o dia mais forte de cada episódio, com ao menos 45 dias entre um e outro.
create or replace table viradas as
with recursive fortes as (
  select dia, variacao, variacao_vendas, itens, row_number() over (order by abs(ln(1 + variacao)) desc) as posicao
  from historia_semanal where grupo = 'Todas' and itens >= 300
), escolha as (
  select posicao, [dia] as dias from fortes where posicao = 1
  union all
  select f.posicao, case when len(list_filter(e.dias, lambda d: abs(datediff('day', d, f.dia)) < 45)) = 0 then list_append(e.dias, f.dia) else e.dias end
  from escolha e join fortes f on f.posicao = e.posicao + 1 where f.posicao <= 600 and len(e.dias) < 14
)
select f.dia, f.variacao, f.variacao_vendas, f.itens from fortes f
where list_contains((select dias from escolha order by posicao desc limit 1), f.dia) order by dia;

-- Datas conhecidas, com a variação medida na semana seguinte. A coincidência de datas não prova a causa.
create or replace view eventos as
select e.dia, e.titulo, e.texto, e.fonte, s.variacao, s.itens,
  (select variacao from historia_semanal o where o.grupo = 'Covert' and o.dia = e.medir_em) as ocultas,
  (select variacao from historia_semanal m where m.grupo = 'Mil-Spec Grade' and m.dia = e.medir_em) as militares
from read_csv('{pacote}/eventos.csv', header = true) e
join historia_semanal s on s.grupo = 'Todas' and s.dia = e.medir_em
order by e.dia;
