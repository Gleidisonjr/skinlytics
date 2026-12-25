-- Pergunta: Souvenir vale mais que a normal?
-- Mesma skin e mesmo desgaste, Souvenir e normal, as duas com preço do próprio mês. Por raridade, só com 15 pares ou mais no mês.
-- O resultado muda muito com o preço da normal: por isso as colunas por faixa (vazias com menos de 15 pares).
with pares as (
  select s.mes, s.raridade, s.preco / n.preco as vezes, n.preco as normal
  from proprio s join proprio n on n.skin_id = s.skin_id and n.desgaste = s.desgaste and n.mes = s.mes and n.tipo = 'Normal' where s.tipo = 'Souvenir'
), dois as (select mes, 'Todas' as raridade, vezes, normal from pares union all select * from pares)
select mes, raridade, count(*) as pares, median(vezes) as vezes_tipico, quantile_cont(vezes, .25) as quarto_menor, quantile_cont(vezes, .75) as quarto_maior,
  avg((vezes < 1)::int) as parte_mais_barata,
  case when count(*) filter (normal < 1) >= 15 then median(vezes) filter (normal < 1) end as vezes_normal_ate_1_dolar,
  case when count(*) filter (normal >= 1 and normal < 10) >= 15 then median(vezes) filter (normal >= 1 and normal < 10) end as vezes_normal_de_1_a_10,
  case when count(*) filter (normal >= 10 and normal < 100) >= 15 then median(vezes) filter (normal >= 10 and normal < 100) end as vezes_normal_de_10_a_100,
  case when count(*) filter (normal >= 100) >= 15 then median(vezes) filter (normal >= 100) end as vezes_normal_a_partir_de_100
from dois group by mes, raridade having raridade = 'Todas' or count(*) >= 15 order by raridade = 'Todas' desc, raridade, mes;
