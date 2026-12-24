-- Pergunta: Que arma movimenta mais dinheiro?
-- Últimos 12 meses completos.
with cheios as (select mes from meses where completo order by mes desc limit 12)
select row_number() over (order by sum(dinheiro) desc, arma) as posicao, arma, count(distinct skin_id) as skins, sum(vendidas)::bigint as unidades, sum(dinheiro) as dinheiro,
  sum(dinheiro) / sum(sum(dinheiro)) over () as parte_do_dinheiro, sum(dinheiro) / sum(vendidas) as preco_medio_por_unidade, min(mes) as de, max(mes) as ate
from historico semi join cheios using (mes) group by arma having sum(vendidas) > 0 order by posicao;
