-- Pergunta: Quais são as mais caras à venda nas lojas?
-- Menor preço entre as lojas em 22/12/2026, só versões em três lojas ou mais e com venda na Skinport em 90 dias.
select row_number() over (order by menor_preco desc, nome) as posicao, nome, raridade, menor_preco, n_lojas, vendas_90d,
  row_number() over (partition by skin_id order by menor_preco desc, nome) = 1 as mais_cara_da_skin
from lojas join versoes using (nome) where n_lojas >= 3 and vendas_90d > 0 order by posicao limit 100;
