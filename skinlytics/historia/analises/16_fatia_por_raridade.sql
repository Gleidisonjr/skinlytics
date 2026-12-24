-- Pergunta: Que raridade fica com o dinheiro?
select mes, raridade, count(*) as versoes, count(*) / sum(count(*)) over (partition by mes) as parte_das_versoes,
  sum(dinheiro) as dinheiro, sum(dinheiro) / sum(sum(dinheiro)) over (partition by mes) as parte_do_dinheiro
from historico group by mes, raridade order by mes, raridade;
