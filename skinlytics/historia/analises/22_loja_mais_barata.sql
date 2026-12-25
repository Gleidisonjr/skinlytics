-- Pergunta: Em que loja está mais barato?
-- Só versões à venda nas cinco lojas, para nenhuma loja ganhar por ter mais itens. Em empate, conta para todas as empatadas, e as partes somam mais de 1.
-- A loja mais barata muda com o preço: por isso as colunas por faixa, pelo menor preço. Preço de vitrine, sem taxa de depósito ou de saque.
with p as (unpivot (select nome, n_lojas, least(skinport, csfloat, market_csgo, waxpeer, lis_skins) as menor, skinport, csfloat, market_csgo, waxpeer, lis_skins from lojas) on skinport, csfloat, market_csgo, waxpeer, lis_skins into name loja value preco),
o as (select *, preco = menor and n_lojas = 5 as ganha from p)
select loja, count(*) as versoes_a_venda, count(*) filter (ganha) as vezes_mais_barata,
  vezes_mais_barata / (select count(*) from lojas where n_lojas = 5) as parte_mais_barata,
  count(*) filter (ganha and menor < 1) / nullif((select count(*) from lojas where n_lojas = 5 and least(skinport, csfloat, market_csgo, waxpeer, lis_skins) < 1), 0) as parte_ate_1_dolar,
  count(*) filter (ganha and menor >= 1 and menor < 10) / nullif((select count(*) from lojas where n_lojas = 5 and least(skinport, csfloat, market_csgo, waxpeer, lis_skins) >= 1 and least(skinport, csfloat, market_csgo, waxpeer, lis_skins) < 10), 0) as parte_de_1_a_10,
  count(*) filter (ganha and menor >= 10) / nullif((select count(*) from lojas where n_lojas = 5 and least(skinport, csfloat, market_csgo, waxpeer, lis_skins) >= 10), 0) as parte_a_partir_de_10
from o group by loja order by parte_mais_barata desc, loja;
