-- Pergunta: Quão longe do próprio recorde estão as skins?
-- O preço do mês e o recorde vêm só de meses com 10 unidades ou mais, sem Souvenir.
with d as (select mes, nome, preco / max(preco) over (partition by nome order by mes) - 1 as distancia from firmes),
fora as (
  select mes, count(*) filter (tipo = 'Souvenir') as fora_por_souvenir, count(*) filter (tipo <> 'Souvenir' and (vendidas < 10 or preco_repetido)) as fora_por_poucas_vendas
  from historico group by mes
)
select mes, count(*) as versoes, median(distancia) as distancia_tipica, avg((distancia > -.1)::int) as parte_a_menos_de_10_por_cento,
  avg((distancia < -.5)::int) as parte_abaixo_da_metade, any_value(fora_por_souvenir) as fora_por_souvenir, any_value(fora_por_poucas_vendas) as fora_por_poucas_vendas
from d join fora using (mes) group by mes order by mes;
