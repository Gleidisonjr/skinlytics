-- Pergunta: Quais são as mais caras à venda nas lojas?
-- Menor preço entre as lojas em 22/12/2026, só versões em três lojas ou mais. É anúncio, não venda.
-- Padrões raros, fases de Doppler (Ruby, Sapphire...) e adesivos valem mais e não entram: o preço é o de entrada de cada versão.
select row_number() over (order by menor_preco desc, nome) as posicao, nome, raridade, menor_preco, n_lojas, vendas_90d,
  row_number() over (partition by skin_id order by menor_preco desc, nome) = 1 as mais_cara_da_skin
from lojas join versoes using (nome) where n_lojas >= 3 order by posicao limit 100;
