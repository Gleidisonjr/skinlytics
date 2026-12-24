-- Pergunta: Em que loja está mais barato?
-- Entre as versões à venda em três lojas ou mais. Em empate, conta para todas as empatadas, e as partes somam mais de 1.
with p as (unpivot (select nome, n_lojas, skinport, csfloat, market_csgo, waxpeer, lis_skins from lojas) on skinport, csfloat, market_csgo, waxpeer, lis_skins into name loja value preco),
o as (select *, preco = min(preco) over (partition by nome) as mais_barata from p)
select loja, count(*) as versoes_a_venda, count(*) filter (mais_barata and n_lojas >= 3) as vezes_mais_barata,
  vezes_mais_barata / (select count(*) from lojas where n_lojas >= 3) as parte_mais_barata
from o group by loja order by parte_mais_barata desc;
