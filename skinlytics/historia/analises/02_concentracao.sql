-- Pergunta: O dinheiro se concentra em poucas skins?
with ordem as (
  select mes, dinheiro, row_number() over (partition by mes order by dinheiro desc) as posicao, round_even(count(*) over (partition by mes) * .1, 0) as corte
  from mensal
)
select mes, max(corte)::int as versoes_no_topo, sum(dinheiro) filter (posicao <= corte) / sum(dinheiro) as parte_dos_10_por_cento
from ordem group by mes order by mes;
