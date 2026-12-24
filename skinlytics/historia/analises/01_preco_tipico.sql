-- Pergunta: Quanto custa e quanto vende uma skin?
-- A lista de skins muda todo mês: para ver se os preços sobem ou caem, use as perguntas 10 e 15, que seguem as mesmas versões.
select mes, count(*) as versoes, count(distinct skin_id) as skins,
  median(preco) as preco_tipico, quantile_cont(preco, .25) as quarto_mais_barato, quantile_cont(preco, .75) as quarto_mais_caro, max(preco) as maior_preco,
  avg((preco < 1)::int) as parte_versoes_ate_1_dolar,
  sum(vendidas) filter (preco < 1) / sum(vendidas) as parte_unidades_ate_1_dolar,
  sum(dinheiro) filter (preco < 1) / sum(dinheiro) as parte_dinheiro_ate_1_dolar,
  count(*) filter (preco >= 100) as acima_de_100, count(*) filter (preco >= 1000) as acima_de_1000
from historico group by mes order by mes;
