-- Pergunta: Quais são as skins mais caras?
-- Mês mais recente, com a versão mais cara de cada skin. Só versões com 10 unidades ou mais no mês, sem Souvenir.
with fora as (
  select count(*) filter (tipo = 'Souvenir') as fora_por_souvenir, count(*) filter (tipo <> 'Souvenir' and (vendidas < 10 or preco_repetido)) as fora_por_poucas_vendas from agora
)
select row_number() over (order by preco desc, nome) as posicao, nome, raridade, preco, vendidas, dinheiro, fora_por_souvenir, fora_por_poucas_vendas
from (select * from firmes where mes = (select max(mes) from mensal) qualify row_number() over (partition by skin_id order by preco desc, nome) = 1), fora
order by posicao limit 20;
