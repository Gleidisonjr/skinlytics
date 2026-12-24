-- Pergunta: Quanto o preço multiplicou desde a estreia?
-- O preço do mês de estreia é inflado pela novidade. Por isso a conta principal parte do 3º mês; a que parte da estreia fica ao lado.
-- Versões com um ano ou mais de Steam e venda no 3º mês. As que não têm preço próprio no 3º mês são contadas em sem_preco_no_3_mes.
select coalesce(raridade, 'Todas') as raridade, count(preco_3_mes) as versoes, median(preco / preco_3_mes) as vezes_desde_o_3_mes,
  avg((preco < preco_3_mes)::int) as parte_abaixo_do_3_mes, avg((preco >= 2 * preco_3_mes)::int) as parte_dobrou, avg((preco >= 10 * preco_3_mes)::int) as parte_multiplicou_por_10,
  median(preco / preco_estreia) filter (preco_3_mes is not null) as vezes_desde_a_estreia,
  avg((preco < preco_estreia)::int) filter (preco_3_mes is not null) as parte_abaixo_da_estreia, count(*) - count(preco_3_mes) as sem_preco_no_3_mes
from agora where estreia <= mes - interval 12 month
group by grouping sets ((), (raridade)) order by grouping(raridade) desc, versoes desc;
