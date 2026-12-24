-- Pergunta: Quanto a skin cai nos meses após a estreia?
-- Sempre as mesmas versões, com 24 meses ou mais de Steam e preço em todos os 24, comparadas com o próprio preço no 1º e no 3º mês. Sem Souvenir.
with vida as (
  select nome, datediff('month', estreia, mes) as meses_depois, preco, preco_estreia, preco_3_mes from historico
  where tipo <> 'Souvenir' and datediff('month', estreia, mes) <= 24 and preco_3_mes is not null qualify count(*) over (partition by nome) = 25
)
select meses_depois, count(*) as versoes, median(preco / preco_estreia) as vezes_desde_a_estreia, avg((preco < preco_estreia)::int) as parte_abaixo_da_estreia,
  case when meses_depois >= 2 then median(preco / preco_3_mes) end as vezes_desde_o_3_mes
from vida group by meses_depois order by meses_depois;
