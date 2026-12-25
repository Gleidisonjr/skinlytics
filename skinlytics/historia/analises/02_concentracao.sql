-- Pergunta: O dinheiro se concentra em poucas skins?
-- Por skin: soma de todas as versões (desgastes, StatTrak e Souvenir). A conta por versão fica ao lado.
with skin as (select mes, skin_id, sum(dinheiro) as dinheiro from historico group by mes, skin_id),
s as (select mes, dinheiro, row_number() over (partition by mes order by dinheiro desc) as posicao, round_even(count(*) over (partition by mes) * .1, 0) as corte from skin),
v as (select mes, dinheiro, row_number() over (partition by mes order by dinheiro desc) as posicao, round_even(count(*) over (partition by mes) * .1, 0) as corte from mensal),
ps as (select mes, max(corte)::int as skins_no_topo, sum(dinheiro) filter (posicao <= corte) / sum(dinheiro) as parte_dos_10_por_cento from s group by mes),
pv as (select mes, max(corte)::int as versoes_no_topo, sum(dinheiro) filter (posicao <= corte) / sum(dinheiro) as parte_dos_10_por_cento_das_versoes from v group by mes)
select * from ps join pv using (mes) order by mes;
