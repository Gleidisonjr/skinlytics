-- Pergunta: Souvenir vale mais que a normal?
-- Mesma skin e mesmo desgaste, Souvenir e normal. Por raridade, só com 15 pares ou mais no mês.
with pares as (
  select s.mes, s.raridade, s.preco / n.preco as vezes
  from historico s join historico n on n.skin_id = s.skin_id and n.desgaste = s.desgaste and n.mes = s.mes and n.tipo = 'Normal' where s.tipo = 'Souvenir'
), dois as (select mes, 'Todas' as raridade, vezes from pares union all select * from pares)
select mes, raridade, count(*) as pares, median(vezes) as vezes_tipico, quantile_cont(vezes, .25) as quarto_menor, quantile_cont(vezes, .75) as quarto_maior,
  avg((vezes < 1)::int) as parte_mais_barata
from dois group by mes, raridade having raridade = 'Todas' or count(*) >= 15 order by raridade = 'Todas' desc, raridade, mes;
