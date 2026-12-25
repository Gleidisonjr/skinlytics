-- Pergunta: Souvenir vale mais que a normal?
-- Mesma skin e mesmo desgaste, Souvenir e normal, as duas com preço do próprio mês. Por raridade, só com 15 pares ou mais no mês.
-- Em 22/05/2026 a Souvenir passou a valer no contrato de troca e surgiram Souvenir novas: as colunas das antigas (estreia antes de maio de 2026, normal a partir de US$ 1) e das novas contam essa história mês a mês.
-- O resultado muda muito com o preço da normal: por isso as colunas por faixa (vazias com menos de 15 pares).
with pares as (
  select s.mes, s.raridade, s.preco / n.preco as vezes, n.preco as normal, s.estreia < date '2026-05-01' as antiga
  from proprio s join proprio n on n.skin_id = s.skin_id and n.desgaste = s.desgaste and n.mes = s.mes and n.tipo = 'Normal' where s.tipo = 'Souvenir'
), dois as (select mes, 'Todas' as raridade, vezes, normal, antiga from pares union all select * from pares)
select mes, raridade, count(*) as pares, median(vezes) as vezes_tipico, quantile_cont(vezes, .25) as quarto_menor, quantile_cont(vezes, .75) as quarto_maior,
  avg((vezes < 1)::int) as parte_mais_barata,
  case when count(*) filter (normal < 1) >= 15 then median(vezes) filter (normal < 1) end as vezes_normal_ate_1_dolar,
  case when count(*) filter (normal >= 1 and normal < 10) >= 15 then median(vezes) filter (normal >= 1 and normal < 10) end as vezes_normal_de_1_a_10,
  case when count(*) filter (normal >= 10 and normal < 100) >= 15 then median(vezes) filter (normal >= 10 and normal < 100) end as vezes_normal_de_10_a_100,
  case when count(*) filter (normal >= 100) >= 15 then median(vezes) filter (normal >= 100) end as vezes_normal_a_partir_de_100,
  case when count(*) filter (antiga and normal >= 1) >= 15 then median(vezes) filter (antiga and normal >= 1) end as vezes_das_antigas, count(*) filter (antiga and normal >= 1) as pares_das_antigas,
  case when count(*) filter (not antiga) >= 15 then median(vezes) filter (not antiga) end as vezes_das_novas
from dois group by mes, raridade having raridade = 'Todas' or count(*) >= 15 order by raridade = 'Todas' desc, raridade, mes;
