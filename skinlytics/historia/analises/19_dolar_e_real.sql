-- Pergunta: E para quem paga em reais?
-- A mesma cesta de janeiro de 2015 da pergunta por raridade, em dólar e em real, e o preço típico do mês em real.
with cesta as (select nome, preco as inicial from proprio where mes = date '2015-01-01'),
indice as (select mes, median(preco / inicial) as vezes from cesta join proprio using (nome) group by mes),
tipico as (select mes, median(preco) as preco from mensal group by mes)
select mes, reais_por_dolar, vezes as vezes_em_dolar,
  vezes * reais_por_dolar / (select reais_por_dolar from cambio where mes = date '2015-01-01') as vezes_em_real, preco * reais_por_dolar as preco_tipico_em_real
from tipico join cambio using (mes) left join indice using (mes) order by mes;
