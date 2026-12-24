-- Pergunta: Quanto dinheiro gira por mês?
-- A soma de 12 meses fica vazia até completar 12 meses. Mês incompleto não se compara com mês cheio.
select mes, completo as mes_completo, sum(vendidas)::bigint as unidades, sum(dinheiro) as dinheiro,
  case when count(*) over ano = 12 then sum(sum(dinheiro)) over ano end as dinheiro_12_meses,
  case when count(*) over ano = 12 then sum(sum(vendidas)) over ano end::bigint as unidades_12_meses
from mensal join meses using (mes) group by mes, completo window ano as (order by mes rows 11 preceding) order by mes;
